import { createAutoEarnSettings } from "../storage/auto-earn-settings.js";
import { createContactStores } from "../storage/contacts.js";
import { createSearchHistory } from "../storage/search-history.js";
import { ExtensionStorage } from "../runtime/storage.js";
import { WalletSettings } from "./setup.js";
import { SolanaTransaction } from "../approval/solana-transaction.js";
import { parseHostname } from "../services/site-policy.js";
import { createAutoApproveSettings } from "../storage/auto-approve-settings.js";
import { createAutoApproveSessions } from "../storage/auto-approve-sessions.js";
import { Mutex } from "../vendor/concurrency.js";
import { createConnectedSites } from "../storage/connected-sites.js";
import { createTransactionRequestPolicy } from "../approval/transaction-request.js";

const AutoApproveSettings = createAutoApproveSettings(ExtensionStorage, Mutex, WalletSettings);
const AutoApproveSessions = createAutoApproveSessions(ExtensionStorage, Mutex);
const AutoEarnSettings = createAutoEarnSettings(ExtensionStorage, Mutex);
const ConnectedSites = createConnectedSites(ExtensionStorage, Mutex, parseHostname);
const { RecentContacts, SavedContacts } = createContactStores(ExtensionStorage, Mutex);
const SearchHistory = createSearchHistory(ExtensionStorage, Mutex);

const TransactionRequest = createTransactionRequestPolicy(
  (transaction, signerAddress) => SolanaTransaction.validate(transaction, signerAddress),
);
const JUPITER_ORIGIN = "https://jup.ag";
const AUTO_EARN_MAX_RETRIES = 5;
const AUTO_EARN_CONCURRENT_DEPOSITS = 2;
const AUTO_EARN_RETRY_DELAY_MS = 1_000;
const MAX_OFFCHAIN_MESSAGE_BYTES = 64 * 1024;

export {
  AUTO_EARN_CONCURRENT_DEPOSITS, AUTO_EARN_MAX_RETRIES, AUTO_EARN_RETRY_DELAY_MS,
  AutoApproveSessions, AutoApproveSettings, AutoEarnSettings, ConnectedSites, SearchHistory, JUPITER_ORIGIN,
  MAX_OFFCHAIN_MESSAGE_BYTES, RecentContacts, SavedContacts, TransactionRequest,
};
