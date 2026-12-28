import { t } from "../i18n/index.js";
import { batch, createComponent, createMemo } from "../runtime/solid-reactivity.js";
import { renderSeedPhraseImport } from "./seed-phrase-import.js";
import { renderNewSeedPhrase, renderSeedPhraseWarning, renderWalletChoices } from "./wallet-choice.js";
import { firstMnemonicAccount, generateWalletPhrase } from "./wallet-keys.js";

export function createWalletSetupScreens({
  Heading, steps, types, useOnboarding, useWallet, useClipboardFeedback,
  useModal, isFirefox, previewMnemonic, prefetchScreening,
}) {
  function CreateWalletOptions() {
    const { setStep } = useOnboarding();
    const currentAccounts = useWallet().accounts();
    const canReusePhrase = currentAccounts.some(account => account.type === "mnemonic" && !account.requiresPassphrase);
    const existingPhrase = {
      title: t("Existing Seed Phrase"),
      icon: "i-tabler:list-letters",
      description: canReusePhrase
        ? t("Create a new wallet from an existing seed phrase that you already have.")
        : t("Requires a wallet created from a seed phrase. Private key, hardware and watch-only wallets don't have one."),
      disabled: !canReusePhrase,
      select: () => setStep(steps.EXISTING_SEED_PHRASE),
    };
    const newPhrase = {
      title: t("New Seed Phrase"),
      description: t("24 word seed phrase, portable across any wallet. Fastest execution and more secure."),
      icon: "i-tabler:seedling",
      select: () => setStep(steps.CREATE_SEED_PHRASE_WARNING),
    };
    return renderWalletChoices({
      heading: Heading({ title: t("Create New Wallet"), previousStep: steps.MAIN }),
      options: canReusePhrase ? [existingPhrase, newPhrase] : currentAccounts.length ? [newPhrase, existingPhrase] : [newPhrase],
      creation: true,
    });
  }

  function SeedPhraseWarning() {
    const { setStep } = useOnboarding();
    return renderSeedPhraseWarning({
      heading: Heading({ title: t("Before You Begin"), previousStep: steps.CREATE_TYPE }),
      continueToPhrase: () => setStep(steps.CREATE_SEED_PHRASE_VIEW),
    });
  }

  function ShowNewSeedPhrase() {
    const { importForm, updateImportForm, setStep } = useOnboarding();
    const { copyToClipboard, showCheckmark } = useClipboardFeedback();
    const phrase = createMemo(() => {
      const form = importForm();
      return form.type === types.SEED_PHRASE && form.mnemonic ? form.mnemonic : generateWalletPhrase();
    });

    async function continueToWallet() {
      const account = await firstMnemonicAccount(phrase());
      prefetchScreening([account.address]);
      updateImportForm({
        type: types.SEED_PHRASE, mnemonic: phrase(), accounts: [account],
        isNew: true, requiresPassphrase: false,
      });
      setStep(steps.SHARED_LABEL_WALLET);
    }

    return renderNewSeedPhrase({
      heading: Heading({ title: t("Your Seed Phrase"), previousStep: steps.CREATE_SEED_PHRASE_WARNING }),
      phrase, copy: copyToClipboard, copied: showCheckmark, continueToWallet,
    });
  }

  function ImportWalletOptions() {
    const { setStep } = useOnboarding();
    const firefox = isFirefox();
    return renderWalletChoices({
      heading: Heading({ title: t("Import Existing Wallet"), previousStep: steps.MAIN }),
      options: [
        { title: t("Seed Phrase"), description: t("Import your existing seed phrase"), icon: "i-tabler:seedling",
          select: () => setStep(steps.IMPORT_SEED_PHRASE) },
        { title: t("Private Key"), description: t("Import your existing private key"), icon: "i-tabler:key",
          select: () => setStep(steps.IMPORT_PRIVATE_KEY) },
        {
          title: t("Hardware Wallet"),
          description: firefox ? t("Firefox does not support hardware wallets. Please use a Chromium-based browser.") : t("Connect to your existing hardware wallet"),
          icon: "i-tabler:device-usb", iconClass: "rounded-full", disabled: firefox,
          select: () => setStep(steps.IMPORT_HARDWARE_WALLET),
        },
        { title: t("Watch Address"), description: t("Track any wallet without access to its keys"),
          icon: "i-tabler:spy", iconClass: "rounded-full", select: () => setStep(steps.IMPORT_READONLY) },
      ],
    });
  }

  function ImportSeedPhrase() {
    const { alert } = useModal();
    const { setStep, updateImportForm } = useOnboarding();
    return renderSeedPhraseImport({
      heading: createComponent(Heading, { title: t("Import Seed Phrase"), previousStep: steps.IMPORT_TYPE }),
      preview: previewMnemonic,
      onPreview: ({ mnemonic, path, accounts, requiresPassphrase }) => batch(() => {
        updateImportForm({
          type: types.SEED_PHRASE, mnemonic, customDerivationPath: path, requiresPassphrase, isNew: false, accounts,
        });
        setStep(steps.SHARED_CHOOSE_ADDRESSES);
      }),
      showError: alert,
    });
  }

  return { CreateWalletOptions, SeedPhraseWarning, ShowNewSeedPhrase, ImportWalletOptions, ImportSeedPhrase };
}
