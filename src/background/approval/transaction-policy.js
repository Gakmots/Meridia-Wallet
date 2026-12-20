import { SolanaError, SOLANA_ERROR__TRANSACTION_ERROR__UNSUPPORTED_VERSION } from "../../shared/solana-kit.js";
import { isDurableNonceTransaction } from "../../shared/durable-nonce.js";
import { SolanaTransaction } from "./solana-transaction.js";

const versionOneAccounts = new Set(["standalone", "mnemonic"]);

export function isDurableNonce(transaction) {
  return isDurableNonceTransaction(SolanaTransaction, transaction);
}

export function assertSupportedTransactionVersions(transactions, accountType) {
  if (versionOneAccounts.has(accountType) || !transactions.some(({ version }) => version === 1)) return;
  const error = new SolanaError(SOLANA_ERROR__TRANSACTION_ERROR__UNSUPPORTED_VERSION);
  error.code = "SOLANA_TRANSACTION_VERSION_UNSUPPORTED";
  error.message = "Solana transaction version 1 is not supported";
  throw error;
}
