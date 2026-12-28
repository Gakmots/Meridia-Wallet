import { useQuery } from "../vendor/query.js";
import { useNavigate } from "../vendor/router.js";
import { createWalletSettings } from "./settings-screens.js";

export function createSettingsScreens({
  PageHeader, SiteIcon, AutoApprovePanel, NumberInput, TokenImage, WalletClient, WalletApi, browserApi,
  wellKnownTokens, defaultReserveAmount, minimumEarnReserve, jupiterLinks, explorers, registerBiometrics,
  useAmounts, useTokenPortfolio, useAutoApproveConfig, useBack, useBlockExplorer, useModal, useSettings, useToast, useWallet,
}) {
  return createWalletSettings({
    PageHeader, SiteIcon, WalletClient, AutoApprovePanel, NumberInput, TokenIcon: TokenImage,
    nativeToken: wellKnownTokens.SOL, defaultReserveAmount, minimumReserve: minimumEarnReserve,
    faqUrl: jupiterLinks.EARN_FAQ, manageDepositsUrl: () => jupiterLinks.LEND("auto_earn_manage"),
    useAmounts, useTokenPortfolio, fetchLendMarkets: () => WalletApi.getLendMarkets(),
    explorers,
    feedbackUrl: () => jupiterLinks.FEEDBACK(),
    manifestVersion: () => browserApi.runtime.getManifest().version,
    registerBiometrics,
    useAutoApproveConfig,
    useBack,
    useBlockExplorer,
    useModal,
    useNavigate,
    useQuery,
    useSettings,
    useToast,
    useWallet,
  });
}
