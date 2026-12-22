const v1AccountTypes = new Set(["standalone", "mnemonic", "privy", "ledger", "keystone", "trezor"]);

export const UNSUPPORTED_TRANSACTION_VERSION = "SOLANA_TRANSACTION_VERSION_UNSUPPORTED";

export function maxTransactionVersion(accountType) {
  return v1AccountTypes.has(accountType) ? 1 : 0;
}

export class UnsupportedTransactionVersionError extends Error {
  code = UNSUPPORTED_TRANSACTION_VERSION;

  constructor(options) {
    super("Solana transaction version 1 is not supported", options);
  }
}

export function assertSupportedTransactionVersions(transactions, accountType) {
  if (!maxTransactionVersion(accountType) && transactions.some(({ version }) => version === 1)) {
    throw new UnsupportedTransactionVersionError();
  }
}
