import { t } from "../i18n/index.js";
import { indexedWalletLabel, maxWalletNameGraphemes } from "../../shared/wallet-labels.js";
import { LabelField, walletNameError } from "../components/label-field.js";
import { createComponent, createMemo, createSignal } from "../runtime/solid-reactivity.js";
import { createPassphraseField } from "../passphrase-field.js";
import { AddressFlaggedError, useModal, useSettings, useWallet, WalletClient } from "../runtime/wallet-environment.js";
import { SettingsToggle, useWalletLabelBiometrics } from "./biometric-setup.js";
import { OnboardingHeading, useOnboarding } from "./onboarding-context.js";
import { OnboardingStep, WalletImportType } from "./setup-state.js";
import { renderWalletLabel } from "./wallet-label.js";

const walletNameField = "wallet-name-input";
const passwordField = "password-input";
const confirmPasswordField = "confirm-password-input";
const minimumPasswordLength = 6;

const hardwareImportTypes = {
  [WalletImportType.LEDGER]: "ledger",
  [WalletImportType.KEYSTONE]: "keystone",
  [WalletImportType.TREZOR]: "trezor",
};

function backStep(draft) {
  if (draft.type === WalletImportType.EXISTING_SEED_PHRASE) return OnboardingStep.EXISTING_SEED_PHRASE;
  if (draft.type === WalletImportType.SEED_PHRASE && draft.isNew) return OnboardingStep.CREATE_SEED_PHRASE_VIEW;
  if (draft.type === WalletImportType.READONLY) return OnboardingStep.IMPORT_READONLY;
  return OnboardingStep.SHARED_CHOOSE_ADDRESSES;
}

async function saveWalletAccounts(importWallet, draft, label, password, passphrase) {
  let lastAddress;
  async function saveAccount(request) {
    const reply = await importWallet(request);
    lastAddress = reply?.address ?? request.address ?? lastAddress;
  }
  if (draft.type === WalletImportType.READONLY && draft.address) {
    await saveAccount({ type: "readonly", label, password, address: draft.address });
  }
  if (draft.type === WalletImportType.PRIVATE_KEY && draft.privateKey) {
    await saveAccount({ type: "standalone", label, password, privateKey: draft.privateKey });
  }
  if (draft.type === WalletImportType.SEED_PHRASE && draft.mnemonic && draft.accounts) {
    for (const [index, account] of draft.accounts.entries()) {
      await saveAccount({
        type: "mnemonic",
        label: indexedWalletLabel(label, index),
        password: index === 0 ? password : undefined,
        ...(account.derivationType ? {
          address: account.address, derivationType: account.derivationType, passphrase,
        } : { privateKey: account.privateKey }),
        mnemonic: draft.mnemonic,
        path: account.path,
      });
      if (draft.isNew) {
        WalletClient.setCachedAccountBalance({ address: account.address, hasTokens: false })
          .catch(error => console.error("Failed to cache a fresh wallet as empty", error));
      }
    }
  }
  if (draft.type === WalletImportType.EXISTING_SEED_PHRASE && draft.mfp) {
    await saveAccount({ type: "mnemonic_existing", label, mfp: draft.mfp, customDerivationPath: draft.customDerivationPath });
  }
  const hardwareType = hardwareImportTypes[draft.type];
  if (hardwareType && draft.accounts) {
    for (const [index, account] of draft.accounts.entries()) {
      await saveAccount({
        type: hardwareType,
        label: indexedWalletLabel(label, index),
        password: index === 0 ? password : undefined,
        address: account.address,
        path: account.path,
        ...(hardwareType === "keystone" && { mfp: account.mfp }),
      });
    }
  }
  return lastAddress;
}

export function WalletLabelStep() {
  const modal = useModal();
  const { importWallet, accounts } = useWallet();
  const { updateUserSettings, isPasskeySupported } = useSettings();
  const { importForm, setStep } = useOnboarding();
  const [saving, setSaving] = createSignal(false);
  const [createdFirstWallet, setCreatedFirstWallet] = createSignal(false);
  const [passwordInput, setPasswordInput] = createSignal("");
  const [confirmationInput, setConfirmationInput] = createSignal("");
  const biometric = useWalletLabelBiometrics();
  const passphraseConfirmation = createPassphraseField({
    label: t("Confirm BIP-39 passphrase"),
    required: true,
    description: t("Re-enter the passphrase used to preview these addresses. The wallet will not save it."),
  });
  const form = document.createElement("form");
  const busy = createMemo(() => saving() || biometric.status() !== null);
  const canRegister = createMemo(() => isPasskeySupported() && passwordInput().length >= minimumPasswordLength && passwordInput() === confirmationInput());
  const biometricDisabled = createMemo(() => busy() || !biometric.hasPendingCredential() && !canRegister());
  const biometricDescription = createMemo(() => {
    if (!isPasskeySupported()) return t("Not available on this device");
    if (biometric.status() === "registering") return t("Registering...");
    if (biometric.status() === "verifying") return t("Verifying...");
    if (saving()) return t("Saving your wallet...");
    if (canRegister()) return t("Turning this on creates your wallet and continues to the next step");
    return t("Enter and confirm your password to enable biometric unlock");
  });
  const hasWallet = createMemo(() => accounts().length > 0);
  // Keep the password fields mounted during submission, even when the account list refreshes.
  const hidePasswords = createMemo(previous => busy() ? previous : hasWallet(), true);
  const previousStep = createMemo(() => backStep(importForm()));
  const [labelInput, setLabelInput] = createSignal();
  const labelError = createMemo(() => {
    const label = labelInput();
    if (label !== undefined) return walletNameError(label);
  });

  function validatePassword(password, confirmation) {
    if (!password) return false;
    if (password !== confirmation) {
      modal.alert({ title: t("Passwords Do Not Match"), content: t("Please ensure that your passwords match.") });
      return false;
    }
    if (password.length < minimumPasswordLength) {
      modal.alert({
        title: t("Password Too Short"),
        content: t`Your password must be at least ${minimumPasswordLength} characters long.`,
      });
      return false;
    }
    return true;
  }

  async function save(registerBiometric) {
    if (busy()) return;
    const fields = new FormData(form);
    const label = fields.get(walletNameField)?.toString() ?? "";
    const password = fields.get(passwordField)?.toString();
    const confirmation = fields.get(confirmPasswordField)?.toString();
    setLabelInput(label);
    if (labelError()) return;
    const firstWallet = !hasWallet();
    if (firstWallet && !validatePassword(password, confirmation)) return;

    const draft = importForm();
    const requiresPassphrase = draft.type === WalletImportType.SEED_PHRASE && draft.requiresPassphrase;
    const passphrase = requiresPassphrase ? passphraseConfirmation.input.value : undefined;
    if (requiresPassphrase && !passphrase) {
      passphraseConfirmation.input.reportValidity();
      return;
    }

    if (registerBiometric) {
      try {
        await biometric.enable();
      } catch (error) {
        console.error("Biometric registration failed", error);
        modal.alert({ title: t("Setup Failed"), content: t("Biometric registration failed. Try again or use your password.") });
        return;
      }
      if (!biometric.hasPendingCredential()) return;
    }

    passphraseConfirmation.input.value = "";
    if (firstWallet) setCreatedFirstWallet(true);
    setSaving(true);
    const importedAddress = await saveWalletAccounts(importWallet, draft, label.trim(), password, passphrase);
    const address = importedAddress ?? accounts().at(-1)?.address;
    if (address) await updateUserSettings({ type: "setSelectedAccount", address, followSelected: true });

    if (!createdFirstWallet()) {
      setStep(OnboardingStep.FINAL_STEP);
      return;
    }
    if (biometric.hasPendingCredential()) {
      try {
        await biometric.save(password);
      } catch (error) {
        console.error("Failed to save biometric unlock", error);
        modal.alert({ title: t("Setup Failed"), content: t("Biometric unlock could not be saved. You can enable it later in Settings.") });
      }
    }
    setStep(OnboardingStep.SHARED_RECOMMEMDED_SETTINGS);
  }

  async function submit(registerBiometric = false) {
    try {
      await save(registerBiometric);
    } catch (error) {
      biometric.reset();
      if (!(error instanceof AddressFlaggedError)) {
        const content = document.createElement("div");
        content.className = "break-words";
        content.textContent = error instanceof Error ? error.message : String(error);
        modal.alert({ title: t("Failed to Add Wallet"), content });
      }
      setSaving(false);
    }
  }

  const biometricToggle = createMemo(() => {
    if (hasWallet() && !createdFirstWallet()) return null;
    return SettingsToggle({
      get checked() { return biometric.hasPendingCredential(); },
      get disabled() { return biometricDisabled(); },
      onChange(enabled) {
        if (biometricDisabled()) return;
        if (enabled) void submit(true);
        else biometric.reset();
      },
      cardClass: "bg-zinc-800",
      title: t("Biometric Unlock"),
      get description() { return biometricDescription(); },
    });
  });

  return renderWalletLabel({
    form,
    heading: OnboardingHeading({
      title: t("Label Your Wallet"), get previousStep() { return previousStep(); }, get disabled() { return busy(); },
    }),
    labelInput: createComponent(LabelField, {
      class: "transition-100 w-full rounded-xl bg-zinc-950 p-3 ring-1 ring-zinc-800 outline-none",
      placeholder: t("eg. Trading, Savings, Investments"),
      name: walletNameField,
      get disabled() { return busy(); },
      get input() { return labelInput(); },
      setInput: setLabelInput,
      maxGraphemes: maxWalletNameGraphemes,
      get error() { return labelError(); },
    }),
    hidePasswords,
    enterPassword: {
      label: t("Enter Password"), name: passwordField, placeholder: t("At least 6 characters"),
      readOnly: hasWallet, onInput: event => setPasswordInput(event.currentTarget.value),
    },
    confirmPassword: {
      label: t("Confirm Password"), name: confirmPasswordField, placeholder: t("Re-enter your password"),
      readOnly: hasWallet, onInput: event => setConfirmationInput(event.currentTarget.value),
    },
    confirmation: () => importForm().type === WalletImportType.SEED_PHRASE && importForm().requiresPassphrase
      ? passphraseConfirmation.field : undefined,
    biometricToggle, busy, saving,
    submit: () => void submit(),
  });
}
