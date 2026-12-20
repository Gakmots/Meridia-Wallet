import { createAccountAndContactScreens } from "./accounts/account-and-contact-screens.js";
import { createPortfolioScreens } from "./portfolio/portfolio-screens.js";
import { IndexScreen } from "./router/wallet-loading-screen.js";
import { Encoding } from "./runtime/codecs.js";
import { WalletViewMode } from "./runtime/wallet-view-client.js";
import { createWalletSearch } from "./search/search-assembly.js";
import { createSettingsScreens } from "./settings/settings-assembly.js";
import { createTradeScreens } from "./trade/trade-screens.js";
import { createUnlockScreens } from "./unlock/unlock-screen.js";
import { LightRays } from "./unlock/light-rays.js";
import { useSearchParams } from "./vendor/router.js";
import { WalletRoute } from "./wallet-routes.js";
import { WebAuthnPrf } from "./webauthn-prf.js";

export function createWalletRuntime(bindings) {
  const {
    WalletClient, walletViewMode, isExpandedWallet, signingPassphraseSheet,
    MetricsProvider, FeatureError, ScreenBoundary,
    SettingsProvider, SearchSettingsProvider, ModalProvider, ToastProvider,
    WalletSessionProvider, AutoLockActivityProvider, BlockExplorerProvider,
    invalidatePortfolio, screeningKey,
    BrandMark, SettingsToggle, registerBiometrics, useModal, useSettings, useWallet,
    Onboarding, ApproveConnectionScreen, ApproveTransactionScreen, ApproveMessageScreen,
    BlockedAddressScreen, ReceiveScreen, OrderDetailsScreen, EditSpendingLimit, TokenReclaimScreen,
  } = bindings;
  const { TransactionDetails, ...portfolioScreens } = createPortfolioScreens(bindings);
  const tradeScreens = createTradeScreens(bindings, TransactionDetails);
  const unlockScreens = createUnlockScreens({
    BrandMark, LightRays, SettingsToggle, WalletClient, WalletRoute, WebAuthnPrf,
    isSidePanel: () => walletViewMode === WalletViewMode.SIDE_PANEL,
    encodeBase64: value => Encoding.marshalBase64(value),
    registerBiometrics,
    useModal, useSearchParams, useSettings, useWallet,
  });

  return {
    walletClient: WalletClient,
    view: {
      expanded: isExpandedWallet,
      sidePanel: walletViewMode === WalletViewMode.SIDE_PANEL,
      isPopup: walletViewMode === WalletViewMode.POPUP,
    },
    providers: {
      WalletBoundary: MetricsProvider,
      FeatureError,
      ScreenBoundary,
      contexts: [
        SettingsProvider, SearchSettingsProvider, ModalProvider, ToastProvider,
        WalletSessionProvider, AutoLockActivityProvider, BlockExplorerProvider,
      ],
      invalidatePortfolio: (client, address, mints) => invalidatePortfolio(client, address, { affectsPositions: true, mints }),
      screeningKey,
      resetSigningPrompt: () => signingPassphraseSheet.resetView(),
    },
    screens: {
      IndexScreen,
      Onboarding,
      SearchScreen: createWalletSearch(bindings),
      ...portfolioScreens,
      ...tradeScreens,
      ...unlockScreens,
      ...createAccountAndContactScreens(bindings),
      ...createSettingsScreens(bindings),
      ApproveConnectionScreen,
      ApproveTransactionScreen,
      ApproveMessageScreen,
      BlockedAddressScreen,
      ReceiveScreen,
      OrderDetailsScreen,
      EditSpendingLimit,
      TokenReclaimScreen,
    },
  };
}
