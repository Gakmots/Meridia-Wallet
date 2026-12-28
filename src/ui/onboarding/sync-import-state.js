import { t } from "../i18n/index.js";
import { createUuidV7 } from "../../shared/uuid-v7.js";
import { createSignal, onCleanup, onMount } from "../runtime/solid-reactivity.js";
import { OnboardingStep } from "./setup-state.js";
import { reviewSyncAccounts } from "./sync-accounts.js";
import { useSyncRelay } from "./sync-relay.js";

const passwordField = "password-input";
const confirmPasswordField = "confirm-password-input";
export const syncPasswordMinimum = 6;

export function useSyncImportState({
  WalletClient, AddressFlaggedError, createSyncSigningKey, screenAddresses, prefetchScreening,
  useOnboarding, useWallet, useSettings, useModal,
}) {
  const { setStep, setSyncPassword } = useOnboarding();
  const { connect } = useSyncRelay(createUuidV7);
  const [qrPayload, setQrPayload] = createSignal();
  const { accounts, importWallet } = useWallet();
  const { updateUserSettings, isPasskeySupported } = useSettings();
  const { alert } = useModal();
  const firstWallet = accounts().length === 0;
  const [reviewedAccounts, setReviewedAccounts] = createSignal();
  const [importing, setImporting] = createSignal(false);
  const [rejections, setRejections] = createSignal([]);
  const [disconnected, setDisconnected] = createSignal(false);
  const [hasPassword, setHasPassword] = createSignal(!firstWallet);
  let password;
  let lastImportedAddress;
  let connected = false;
  let closed = false;
  let resolveReview;
  let rejectReview;

  async function saveAccounts(event) {
    event.preventDefault();
    const reviewed = reviewedAccounts();
    if (closed || !reviewed?.length || importing()) return;
    setImporting(true);

    const flagged = await screenAddresses(reviewed.map(({ address }) => address));
    if (flagged) {
      setImporting(false);
      WalletClient.notifyAddressFlagged(flagged);
      return;
    }

    let unlockPassword = password;
    try {
      for (const account of reviewed) {
        if (closed) return;
        if (accounts().some(existing => existing.address === account.address)) continue;
        if (account.type === "private_key") {
          await importWallet({
            type: "standalone", source: "jupiter_sync", label: account.label, privateKey: account.privateKey,
            password: unlockPassword,
          });
        } else {
          await importWallet({
            type: "mnemonic", source: "jupiter_sync", label: account.label, privateKey: account.privateKey,
            mnemonic: account.mnemonic, path: account.path, password: unlockPassword,
          });
        }
        lastImportedAddress = account.address;
        unlockPassword = undefined;
      }
      if (closed) return;
      const selectedAddress = firstWallet ? reviewed[0]?.address : lastImportedAddress;
      if (selectedAddress) {
        await updateUserSettings({ type: "setSelectedAccount", address: selectedAddress, followSelected: true });
      }
      if (closed) return;
      const complete = resolveReview;
      resolveReview = undefined;
      rejectReview = undefined;
      complete?.();
    } catch (error) {
      console.warn("[JupiterSync] failed to persist reviewed accounts or selection");
      if (closed || error instanceof AddressFlaggedError) return;
      alert({
        title: t("Jupiter Sync Failed"),
        content: t("Some wallets could not be saved. Retry to finish importing the remaining wallets."),
      });
      setImporting(false);
    }
  }

  function connectToMobile() {
    if (connected) return;
    connected = true;
    connect({
      type: "import",
      onOpen: value => { setQrPayload(value); },
      onUnverifiedPairing() {
        alert({
          title: t("Could Not Verify Pairing"),
          content: t("Go back to start a new sync and scan the new QR code. If pairing still fails, update Jupiter Mobile and try again."),
        });
      },
      onDisconnected() { if (!closed) setDisconnected(true); },
      onInvalidPayload() {
        if (!closed) alert({
          title: t("Unreadable Wallet Data"),
          content: t("Your phone sent an invalid wallet list. No wallets were imported. Go back and start a new sync with an updated Jupiter Mobile app."),
        });
      },
      async onDecryptedMessage(payload) {
        const reviewed = await reviewSyncAccounts(payload, accounts().map(account => account.address), createSyncSigningKey);
        if (closed) return;
        setRejections(reviewed.rejectedAccounts);
        if (reviewed.accounts.length === 0 && reviewed.rejectedAccounts.length === 0) return;
        prefetchScreening(reviewed.accounts.map(({ address }) => address));
        await new Promise((resolve, reject) => {
          resolveReview = resolve;
          rejectReview = reject;
          setReviewedAccounts(reviewed.accounts);
        });
      },
      onDone({ acknowledged }) {
        if (closed) return;
        setImporting(false);
        if (!acknowledged) alert({
          title: t("Wallets Saved on Desktop"),
          content: t("The reviewed wallets are saved, but we could not confirm this to your phone. Your phone may report a sync failure. You can continue using these wallets on desktop."),
        });
        if (!firstWallet) setStep(OnboardingStep.FINAL_STEP);
        else if (accounts().length === 0) setStep(OnboardingStep.IMPORT_TYPE);
        else if (isPasskeySupported()) {
          setSyncPassword(password);
          setStep(OnboardingStep.JUPITER_SYNC_BIOMETRICS);
        } else {
          setStep(OnboardingStep.SHARED_RECOMMEMDED_SETTINGS);
        }
      },
    });
  }

  function confirmPassword(event) {
    event.preventDefault();
    const fields = new FormData(event.target);
    const entered = fields.get(passwordField)?.toString();
    const confirmed = fields.get(confirmPasswordField)?.toString();
    if (!entered) return;
    if (entered !== confirmed) {
      alert({ title: t("Passwords Do Not Match"), content: t("Please ensure that your passwords match.") });
      return;
    }
    if (entered.length < syncPasswordMinimum) {
      alert({ title: t("Password Too Short"), content: t`Your password must be at least ${syncPasswordMinimum} characters long.` });
      return;
    }
    password = entered;
    setHasPassword(true);
    connectToMobile();
  }

  onMount(() => { if (hasPassword()) connectToMobile(); });
  onCleanup(() => {
    closed = true;
    password = undefined;
    const cancelReview = rejectReview;
    resolveReview = undefined;
    rejectReview = undefined;
    cancelReview?.(new Error("Jupiter Sync import cancelled"));
  });

  function goBack() { setStep(OnboardingStep.JUPITER_SYNC_TYPE); }
  return { goBack, qrPayload, reviewedAccounts, importing, rejections, disconnected, hasPassword, saveAccounts, confirmPassword };
}
