import { isSignature as isTransactionSignature } from "../runtime/extension-and-solana.js";

export function normalizeAddressForComparison(address) {
  return (address.slice(0, 4) + address.slice(-4)).toLowerCase();
}

export function resemblesAnotherContact(address, { recent, saved, wallets }) {
  const normalized = normalizeAddressForComparison(address);
  const trusted = [...saved, ...wallets];
  return !trusted.some(contact => contact.address === address)
    && [...recent, ...trusted].some(contact =>
      contact.address !== address && normalizeAddressForComparison(contact.address) === normalized
    );
}

export function isRecipientsCursor(cursor) {
  return /^[1-9A-HJ-NP-Za-km-z]+$/.test(cursor) && isTransactionSignature(cursor);
}
