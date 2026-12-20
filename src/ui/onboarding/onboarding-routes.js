import { isAddress as isSolanaAddress } from "../../shared/solana-kit.js";
import { BlockedAddressNotice } from "../accounts/blocked-address-notice.js";
import { createAutoApprovePanel, createRecommendedSettingsStep } from "../auto-approve-panel.js";
import { BalanceAmount } from "../components/amount-display.js";
import { ScrollArea } from "../components/scroll-area.js";
import { ShortAddress } from "../components/short-address.js";
import { Avatar } from "../components/wallet-avatar.js";
import { createComponent, createMemo, createRenderEffect, delegateEvents, For, insert, onMount, Show, template } from "../extension-messenger.js";
import { useDomainResolution, WalletApi } from "../runtime/wallet-data.js";
import { KeystoneWallet, LedgerWallet } from "../runtime/wallet-devices.js";
import { prefetchScreening, screenAddresses, useMetrics, useModal, WalletClient } from "../runtime/wallet-environment.js";
import { formatSpendingLimit } from "../settings/spending-limit.js";
import { renderWalletWelcome } from "../shell.js";
import { mergeClasses } from "../vendor/classes.js";
import { useSearchParams } from "../vendor/router.js";
import { JupiterSyncBiometrics, SettingsToggle } from "./biometric-setup.js";
import { createConfirmAddresses } from "./confirm-addresses.js";
import { DeviceProgress } from "./device-progress.js";
import { createHardwareImportScreens } from "./hardware-import.js";
import { createAccountImportScreens } from "./import-account.js";
import { ChooseExistingSeedPhrase, CreateWalletOptions, EditSpendingLimit, ImportSeedPhrase, ImportWalletOptions, OnboardingCompletion, OnboardingFooter, OnboardingHeading, OnboardingProvider, SeedPhraseWarning, SelectHardwareWallet, ShowNewSeedPhrase, useAutoApproveConfig, useOnboarding } from "./onboarding-context.js";
import { createOnboardingScreen } from "./onboarding-screen.js";
import { OnboardingStep, WalletImportType } from "./setup-state.js";
import { JupiterSyncExport } from "./sync-export-screen.js";
import { JupiterSyncImport } from "./sync-import-screen.js";
import { JupiterSyncOptions } from "./sync-options-screen.js";
import { ImportTrezor } from "./trezor-import.js";
import { normalizePrivateKey } from "./wallet-keys.js";
import { WalletLabelStep } from "./wallet-label-step.js";

const { ImportKeystone, ImportLedger } = createHardwareImportScreens({
  Ledger: LedgerWallet, Keystone: KeystoneWallet, Heading: OnboardingHeading, ProgressBar: DeviceProgress, useOnboarding, useModal, useMetrics,
});

const { ImportPrivateKey, ImportWatchAddress } = createAccountImportScreens({
  Heading: OnboardingHeading, ShortAddress, steps: OnboardingStep, types: WalletImportType,
  validatePrivateKey: normalizePrivateKey, isSolanaAddress, useDomainResolution, useModal, useOnboarding,
});

const WelcomeScreen = () => {
  const {
    setStep,
    resetImportForm
  } = useOnboarding();
  onMount(resetImportForm);
  return renderWalletWelcome({
    create: () => setStep(OnboardingStep.CREATE_TYPE),
    restore: () => setStep(OnboardingStep.IMPORT_TYPE),
    sync: () => setStep(OnboardingStep.JUPITER_SYNC_TYPE)
  });
};

delegateEvents(["click"]);

const ChooseWalletAddresses = createConfirmAddresses({
  Heading: OnboardingHeading, ScrollArea, Avatar, ShortAddress, Amount: BalanceAmount,
  steps: OnboardingStep, types: WalletImportType, useOnboarding, useModal,
  getAccounts: () => WalletClient.getAccounts(), getAddressesExistence: addresses => WalletApi.getAddressesExistence(addresses),
  screenAddresses, prefetchScreening, notifyFlagged: result => WalletClient.notifyAddressFlagged(result),
});

const AutoApprovePanel = createAutoApprovePanel({
  useAutoApproveConfig,
  PlatformToggle: SettingsToggle,
  classNames: mergeClasses,
  formatSpendingLimit,
});

delegateEvents(["click"]);

const RecommendedSettingsStep = createRecommendedSettingsStep({
  useOnboarding,
  Header: OnboardingHeading,
  AutoApprovePanel,
  spendingLimitStep: OnboardingStep.SHARED_SPENDING_LIMIT,
  finalStep: OnboardingStep.FINAL_STEP,
});

delegateEvents(["click"]);

const stepDots = template('<div class="mt-3 flex items-center justify-center gap-1.5">');

const stepDot = template('<div class="h-2 w-2 rounded-full">');

const OnboardingProgress = () => {
  const {
      step
    } = useOnboarding(),
    activeStepIndex = createMemo(() => step() === OnboardingStep.IMPORT_TYPE || step() === OnboardingStep.CREATE_TYPE ? 1 : step().startsWith("import-") || step().startsWith("create-") || step().startsWith("jupiter-sync-") || step() === OnboardingStep.EXISTING_SEED_PHRASE ? 2 : step().startsWith("shared-") ? 3 : 0);
  return createComponent(Show, {
    get when() {
      return activeStepIndex() !== 0;
    },
    get children() {
      var indicators = stepDots();
      insert(indicators, createComponent(For, {
        each: [1, 2, 3],
        children: index => (() => {
          var indicator = stepDot();
          createRenderEffect(previous => {
            var isCurrent = index === activeStepIndex(),
              isOther = index !== activeStepIndex();
            isCurrent !== previous.e && indicator.classList.toggle("bg-primary-200", previous.e = isCurrent);
            isOther !== previous.t && indicator.classList.toggle("bg-zinc-600", previous.t = isOther);
            return previous;
          }, {
            e: undefined,
            t: undefined
          });
          return indicator;
        })()
      }));
      return indicators;
    }
  });
};

const Onboarding = createOnboardingScreen({
  Provider: OnboardingProvider,
  useOnboarding,
  useSearchParams,
  steps: OnboardingStep,
  importTypes: WalletImportType,
  BlockedImport: BlockedAddressNotice,
  Progress: OnboardingProgress,
  Footer: OnboardingFooter,
  views: [
    [OnboardingStep.MAIN, WelcomeScreen],
    [OnboardingStep.IMPORT_TYPE, ImportWalletOptions],
    [OnboardingStep.IMPORT_READONLY, ImportWatchAddress],
    [OnboardingStep.IMPORT_PRIVATE_KEY, ImportPrivateKey],
    [OnboardingStep.IMPORT_SEED_PHRASE, ImportSeedPhrase],
    [OnboardingStep.IMPORT_HARDWARE_WALLET, SelectHardwareWallet],
    [OnboardingStep.IMPORT_LEDGER, ImportLedger],
    [OnboardingStep.IMPORT_KEYSTONE, ImportKeystone],
    [OnboardingStep.IMPORT_TREZOR, ImportTrezor],
    [OnboardingStep.CREATE_TYPE, CreateWalletOptions],
    [OnboardingStep.CREATE_SEED_PHRASE_WARNING, SeedPhraseWarning],
    [OnboardingStep.CREATE_SEED_PHRASE_VIEW, ShowNewSeedPhrase],
    [OnboardingStep.EXISTING_SEED_PHRASE, ChooseExistingSeedPhrase],
    [OnboardingStep.JUPITER_SYNC_TYPE, JupiterSyncOptions],
    [OnboardingStep.JUPITER_SYNC_IMPORT, JupiterSyncImport],
    [OnboardingStep.JUPITER_SYNC_BIOMETRICS, JupiterSyncBiometrics],
    [OnboardingStep.JUPITER_SYNC_EXPORT, JupiterSyncExport],
    [OnboardingStep.SHARED_CHOOSE_ADDRESSES, ChooseWalletAddresses],
    [OnboardingStep.SHARED_LABEL_WALLET, WalletLabelStep],
    [OnboardingStep.SHARED_RECOMMEMDED_SETTINGS, RecommendedSettingsStep],
    [OnboardingStep.SHARED_SPENDING_LIMIT, () => createComponent(EditSpendingLimit, {
      variant: "step",
      get previousStep() { return OnboardingStep.SHARED_RECOMMEMDED_SETTINGS; },
    })],
    [OnboardingStep.FINAL_STEP, OnboardingCompletion],
  ],
});

export { AutoApprovePanel, Onboarding };
