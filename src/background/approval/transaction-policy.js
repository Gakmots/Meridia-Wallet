import { isDurableNonceTransaction } from "../../shared/durable-nonce.js";
import { SolanaTransaction } from "./solana-transaction.js";

export { assertSupportedTransactionVersions } from "../../shared/hardware-transaction-version.js";

export function isDurableNonce(transaction) {
  return isDurableNonceTransaction(SolanaTransaction, transaction);
}
