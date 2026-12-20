import { createWalletSettings } from "../../background/storage/wallet-settings.js";
import { PasswordCipher } from "../../background/vault-cipher.js";
import { Mutex as WalletMutex } from "../../background/vendor/concurrency.js";
import { createExtensionStorage } from "../../shared/extension-storage.js";
import { isAddress as isSolanaAddress } from "../../shared/solana-kit.js";
import { createUuidV7 } from "../../shared/uuid-v7.js";
import { walletEvents } from "../../shared/wallet-metrics.js";
import { createWalletTelemetry } from "../../shared/wallet-telemetry.js";
import { createAddressScreening } from "../accounts/address-screening.js";
import { createBlockExplorerProvider } from "../accounts/block-explorers.js";
import { ScrollArea } from "../components/scroll-area.js";
import { createComponent, createContext, Encoding, useContext, WebAuthnPrf } from "../extension-messenger.js";
import { createBackNavigation, createTickerIntentReader } from "../router/session-navigation.js";
import { createChangelogPrompt } from "../settings/changelog-prompt.js";
import { createBrandMark } from "../shell.js";
import { Dialog } from "../vendor/overlay-primitives.js";
import { useLocation, useNavigate, useSearchParams } from "../vendor/router.js";
import { WalletRoute } from "../wallet-routes.js";
import { createWalletModal, createWalletToast } from "./wallet-overlays.js";
import { createWalletSession, walletStates } from "./wallet-session.js";
import { createWalletSettingsState } from "./wallet-settings-state.js";
import { createWalletViewClient, WalletViewMode } from "./wallet-view-client.js";
import { createAutoLockActivityProvider, createSearchSettings, createWalletMetrics } from "./wallet-view-providers.js";

function createContextProvider(t, e) {
  const n = createContext(e);
  return [r => createComponent(n.Provider, {
    value: t(r),
    get children() {
      return r.children;
    }
  }), () => useContext(n)];
}

const activeBrowser = globalThis.browser?.runtime?.id ? globalThis.browser : globalThis.chrome;

const browserApi = activeBrowser;

const walletEventTypes = walletEvents;

const walletTelemetry = createWalletTelemetry(browserApi);

const createWalletMetricsReporter = walletTelemetry.createReporter;

const {
  mode: walletViewMode, expanded: isExpandedWallet, walletClient: WalletClient,
  isExtensionUrl, AddressFlaggedError, signingPassphraseSheet,
} = createWalletViewClient({ browserApi: browserApi, isSolanaAddress });

const [MetricsProvider, useMetrics, FeatureError] = createWalletMetrics({
  createReporter: createWalletMetricsReporter,
  walletClient: WalletClient,
  viewMode: walletViewMode,
  useLocation: useLocation,
  events: { open: walletEventTypes.POPUP_OPENED, page: walletEventTypes.PAGE_VIEW },
});

const AutoLockActivityProvider = createAutoLockActivityProvider(WalletClient);

const walletStorage = createExtensionStorage(browserApi, WalletMutex);

const legacyWalletSettings = createWalletSettings({
  storage: walletStorage,
  Mutex: WalletMutex,
  createId: createUuidV7,
  createPasswordSalt: () => Encoding.marshalBase64(PasswordCipher.generateSalt()),
  additionalDefaults: { passkeyCredentialId: null, passkeyKdfSalt: null },
});

const [SettingsProvider, useSettings] = createWalletSettingsState({
  defaults: legacyWalletSettings.defaults,
  walletClient: WalletClient,
  supportsPasskey: () => WebAuthnPrf.isSupported(),
});

const [BlockExplorerProvider, useBlockExplorer] = createBlockExplorerProvider({ useSettings, useMetrics });

const [ModalProvider, useModal] = createWalletModal({ Dialog: Dialog, ScrollArea: ScrollArea });

const [SearchSettingsProvider, useSearchSettings] = createSearchSettings(WalletClient);

const [ToastProvider, useToast] = createWalletToast({ useLocation: useLocation });

const useBack = createBackNavigation({
  useNavigate, isSidePanel: () => walletViewMode === WalletViewMode.SIDE_PANEL,
});

const [WalletSessionProvider, useWallet] = createWalletSession({
  client: WalletClient,
  useBack: useBack, useLocation: useLocation, useNavigate, useSearchParams,
  useSettings: () => useSettings(), useSearchSettings: () => useSearchSettings(), useMetrics: () => useMetrics(),
  viewMode: () => ({
    context: walletViewMode,
    popup: walletViewMode === WalletViewMode.POPUP,
    sidePanel: walletViewMode === WalletViewMode.SIDE_PANEL,
    expanded: isExpandedWallet,
  }),
  async openOnboarding() {
    await browserApi.tabs.create({ url: "popup.html#" + WalletRoute.ONBOARD });
    window.close();
  },
  takeTickerIntent: createTickerIntentReader(walletStorage.defineItem("session:ticker_navigation_intent", { init: () => null })),
  isExtensionUrl,
});

const { screenAddresses, prefetchScreening, useScreening } = createAddressScreening(WalletClient);

const ChangelogPrompt = createChangelogPrompt({
  storage: walletStorage, browser: browserApi, client: WalletClient, useWallet, unlockedState: walletStates.UNLOCKED,
});

const BrandMark = createBrandMark;

export { AddressFlaggedError, AutoLockActivityProvider, BlockExplorerProvider, BrandMark, ChangelogPrompt, FeatureError, MetricsProvider, ModalProvider, SearchSettingsProvider, SettingsProvider, ToastProvider, WalletClient, WalletSessionProvider, browserApi, isExpandedWallet, isExtensionUrl, legacyWalletSettings, prefetchScreening, screenAddresses, signingPassphraseSheet, useBack, useBlockExplorer, useMetrics, useModal, useScreening, useSearchSettings, useSettings, useToast, useWallet, walletEventTypes, walletStorage, walletViewMode };
