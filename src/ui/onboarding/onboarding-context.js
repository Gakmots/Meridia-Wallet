import { DEFAULT_AUTO_APPROVE_SETTINGS } from "../../shared/auto-approve-defaults.js";
import { TrezorIcon } from "../accounts/account-type-badge.js";
import { NumberInput } from "../components/number-input.js";
import { ScrollArea } from "../components/scroll-area.js";
import { Avatar } from "../components/wallet-avatar.js";
import { isFirefox } from "../extension-messenger.js";
import { KeystoneIcon, LedgerIcon } from "../hardware/device-icons.js";
import { PageHeader } from "../router/wallet-header.js";
import { useClipboardFeedback } from "../runtime/clipboard-feedback.js";
import { jupiterLinks } from "../runtime/jupiter-links.js";
import { BrandMark, browserApi, prefetchScreening, useBack, useModal, useWallet, WalletClient } from "../runtime/wallet-environment.js";
import { createSpendingLimit } from "../settings/spending-limit.js";
import { round } from "../vendor/collection-utils.js";
import { Progress } from "../vendor/overlay-primitives.js";
import { useQuery } from "../vendor/query.js";
import { useSearchParams } from "../vendor/router.js";
import { renderOnboardingCompletion, renderOnboardingFooter } from "./onboarding-completion.js";
import { createImportSourceScreens } from "./select-import-source.js";
import { createOnboardingState, OnboardingStep, WalletImportType } from "./setup-state.js";
import { renderOnboardingHeading } from "./wallet-choice.js";
import { isBip32Path, isSlip10Path } from "./wallet-keys.js";
import { createWalletSetupScreens } from "./wallet-setup-screens.js";

const useAutoApproveConfig = () => {
    const autoApproveQuery = useQuery(() => ({
      queryKey: ["auto-approve-config"],
      queryFn: () => WalletClient.getAutoApproveConfig(),
      initialData: DEFAULT_AUTO_APPROVE_SETTINGS
    }));
    return {
      query: autoApproveQuery,
      update: async config => {
        await WalletClient.setAutoApproveConfig(config);
        await autoApproveQuery.refetch();
      }
    };
  };

const addressesPerPath = 20;

const { OnboardingProvider, useOnboarding } = createOnboardingState({ useSearchParams });

const OnboardingHeading = props => {
  const { setStep } = useOnboarding();
  return renderOnboardingHeading(props, setStep);
};

const EditSpendingLimit = createSpendingLimit({
  PageHeader, NumberInput, OnboardingHeading, useAutoApproveConfig, useOnboarding, useBack,
  round,
});

const { CreateWalletOptions, SeedPhraseWarning, ShowNewSeedPhrase, ImportWalletOptions, ImportSeedPhrase } = createWalletSetupScreens({
  Heading: OnboardingHeading, steps: OnboardingStep, types: WalletImportType, useOnboarding, useWallet, useClipboardFeedback,
  useModal, isFirefox, previewMnemonic: request => WalletClient.previewMnemonicImport(request), prefetchScreening,
});

const { ChooseExistingSeedPhrase, SelectHardwareWallet } = createImportSourceScreens({
  Avatar, Heading: OnboardingHeading, ScrollArea, steps: OnboardingStep, types: WalletImportType,
  devices: [
    { label: "Ledger", Icon: LedgerIcon, step: OnboardingStep.IMPORT_LEDGER, className: "size-8 fill-zinc-50 p-1" },
    { label: "Keystone", Icon: KeystoneIcon, step: OnboardingStep.IMPORT_KEYSTONE, className: "size-9 fill-zinc-50 p-1" },
    { label: "Trezor", Icon: TrezorIcon, step: OnboardingStep.IMPORT_TREZOR, className: "size-9 fill-zinc-50 p-1" },
  ],
  isSlip10Path, isDerivationPath: isBip32Path,
  useModal, useOnboarding, useWallet,
});

const OnboardingCompletion = () => renderOnboardingCompletion({
  BrandMark,
  getActionSettings: () => browserApi.action?.getUserSettings?.().catch(() => undefined),
});

const OnboardingFooter = () => renderOnboardingFooter({
  version: browserApi.runtime.getManifest().version,
  terms: jupiterLinks.TERMS,
  privacy: jupiterLinks.PRIVACY,
  support: jupiterLinks.SUPPORT,
});

Progress.Label;

Progress.ValueLabel;

export { ChooseExistingSeedPhrase, CreateWalletOptions, EditSpendingLimit, ImportSeedPhrase, ImportWalletOptions, OnboardingCompletion, OnboardingFooter, OnboardingHeading, OnboardingProvider, SeedPhraseWarning, SelectHardwareWallet, ShowNewSeedPhrase, addressesPerPath, useAutoApproveConfig, useOnboarding };
