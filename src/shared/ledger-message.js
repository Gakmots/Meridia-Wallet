import { equalBytes } from "./byte-comparison.js";
import { Encoding } from "./solana-encoding.js";

const bytesToHex = bytes => Encoding.marshalHex(bytes);

export const LEDGER_OFFCHAIN_UNSUPPORTED = "Off-chain message signing requires Solana app 1.16.0 or later on your Ledger. Please update the Solana app via Ledger Live.";
export const LEDGER_OFFCHAIN_ENVELOPE_LIMIT = 15 * 1024 - 48;

const prefix = new Uint8Array([255, ...new TextEncoder().encode("solana offchain")]);
const signerCountOffset = prefix.length + 1;
const signersOffset = signerCountOffset + 1;
const ADDRESS_BYTES = 32;

export function decodeLedgerSignature(bytes) {
  return { signature: bytes.subarray(1, 65), signedMessage: bytes.subarray(65) };
}

function parseHeader(bytes) {
  if (!equalBytes(bytes.subarray(0, prefix.length), prefix) || bytes[prefix.length] !== 1) return null;
  const signerCount = bytes[signerCountOffset];
  const bodyOffset = signersOffset + signerCount * ADDRESS_BYTES;
  return signerCount && bodyOffset <= bytes.length ? { signerCount, bodyOffset } : null;
}

export function ledgerMessageMatches(bytes, expectedBody) {
  const header = parseHeader(bytes);
  return header !== null && equalBytes(bytes.subarray(header.bodyOffset), expectedBody);
}

export function ledgerSignersMatch(bytes, expectedSigners) {
  const header = parseHeader(bytes);
  const signers = expectedSigners.map(bytesToHex).sort();
  if (!header || header.signerCount !== signers.length || new Set(signers).size !== signers.length) return false;
  return signers.every((publicKey, index) => {
    const offset = signersOffset + index * ADDRESS_BYTES;
    return bytesToHex(bytes.subarray(offset, offset + ADDRESS_BYTES)) === publicKey;
  });
}
