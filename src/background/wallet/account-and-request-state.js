import { createTriggerStores } from "../storage/trigger-credentials.js";
import { createCoinMarketCapIndex } from "../storage/coinmarketcap-index.js";
import { Encoding } from "../../shared/solana-encoding.js";
import { ExtensionStorage } from "../runtime/storage.js";
import { extensionBrowser } from "../runtime/browser.js";
import { WalletSettings } from "./setup.js";
import { isExtensionPage, isExtensionUrl } from "../services/site-policy.js";
import {
  RuntimeMessenger, TICKER_NAVIGATION_TTL_MS, detectOpera,
} from "../messaging/runtime-messenger.js";
import { createAccountBalanceCache, createTickerNavigationIntent } from "../storage/portfolio-state.js";
import { createEncryptedAccountStore } from "../storage/encrypted-accounts.js";
import { Mutex } from "../vendor/concurrency.js";
import { createWalletEncryption } from "../storage/wallet-encryption.js";
import { createApprovalWindowManager } from "../approval-windows.js";
import { createApprovalRequestStores } from "../storage/approval-requests.js";

const TickerNavigationIntent = createTickerNavigationIntent(ExtensionStorage, TICKER_NAVIGATION_TTL_MS);
const EncryptedAccountStore = createEncryptedAccountStore(ExtensionStorage, Mutex);
const WalletEncryption = createWalletEncryption({
  storage: ExtensionStorage,
  Mutex,
  encoding: Encoding,
  accountStore: EncryptedAccountStore,
  walletSettings: WalletSettings,
});
const ApprovalWindowManager = createApprovalWindowManager({
  browser: extensionBrowser, storage: ExtensionStorage, messenger: RuntimeMessenger, WalletSettings, WalletEncryption,
  isExtensionUrl, isExtensionPage, isOpera: detectOpera, navigationIntent: TickerNavigationIntent,
});
const AccountBalanceCache = createAccountBalanceCache(ExtensionStorage, Mutex, EncryptedAccountStore);
const { PendingMessages, PopupCache, PendingTransactions } = createApprovalRequestStores(
  ExtensionStorage, Mutex, message => Encoding.unmarshalBase64(message),
);
const { TriggerAuthTokenStore, TriggerVaultRegistrationStore } = createTriggerStores(ExtensionStorage, Mutex);
const CoinMarketCapIndex = createCoinMarketCapIndex(ExtensionStorage, Mutex);

export {
  AccountBalanceCache, ApprovalWindowManager, CoinMarketCapIndex, EncryptedAccountStore,
  PendingMessages, PendingTransactions, PopupCache, TriggerAuthTokenStore, TriggerVaultRegistrationStore, WalletEncryption,
};
