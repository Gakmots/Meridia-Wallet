import { ed25519, Bip32Key, Slip10Key } from "../../background/vendor/key-derivation.js";
import { englishWordlist, generateMnemonic, mnemonicToSeedSync } from "../../background/vendor/bip39.js";
import { AccountDerivation } from "../../background/wallet/account-derivation.js";
import { Encoding, getUtf8Decoder } from "../runtime/codecs.js";

const bip32TestKey = Bip32Key.fromMasterSeed(new Uint8Array(32));
const slip10TestKey = Slip10Key.fromMasterSeed(new Uint8Array(32));

function supportsPath(key, path) {
  try {
    key.derive(path);
    return true;
  } catch {
    return false;
  }
}

export function isBip32Path(path) {
  return supportsPath(bip32TestKey, path);
}

export function isSlip10Path(path) {
  return supportsPath(slip10TestKey, path);
}

export function generateWalletPhrase() {
  return generateMnemonic(englishWordlist, 256);
}

export function addressFromPrivateKey(privateKey) {
  return Encoding.marshalBase58(ed25519.getPublicKey(privateKey));
}

export async function firstMnemonicAccount(mnemonic) {
  const { path, privateKey } = AccountDerivation.derive(mnemonic, { type: "current", index: 0 });
  try {
    return {
      address: addressFromPrivateKey(privateKey),
      path,
      privateKey: Encoding.marshalBase64(privateKey),
    };
  } finally {
    privateKey.fill(0);
  }
}

function decodePrivateKey(value) {
  const decoders = [
    key => {
      const array = JSON.parse(key.startsWith("[") && key.endsWith("]") ? key : `[${key}]`);
      if (!Array.isArray(array) || !array.every(byte => typeof byte === "number" && byte >= 0 && byte <= 255)) return;
      if (array.length === 32 || array.length === 64) return Uint8Array.from(array);
    },
    Encoding.unmarshalHex, Encoding.unmarshalBase58, Encoding.unmarshalBase64,
  ];
  for (const decode of decoders) {
    try {
      const bytes = decode(value);
      if (bytes != null) return bytes;
    } catch {
      // Try the next supported representation.
    }
  }
}

export function normalizePrivateKey(value) {
  const bytes = decodePrivateKey(value);
  if (bytes?.length === 32 || bytes?.length === 64) {
    return Encoding.marshalBase64(bytes.subarray(0, 32));
  }
}

export function formatPrivateKeyForSync(value, address) {
  const normalized = typeof value === "string" ? normalizePrivateKey(value) : undefined;
  if (typeof value === "string" && !normalized) throw new Error("Invalid private key");
  const bytes = normalized ? Encoding.unmarshalBase64(normalized) : value;
  if (bytes.length !== 32) throw new Error("Invalid private key");
  return Encoding.marshalBase64(new Uint8Array([...bytes, ...Encoding.unmarshalBase58(address)]));
}

export function verifyMnemonicAccount(mnemonic, path, privateKey) {
  const tryBip32 = path.split("/").length === 6;
  const seed = mnemonicToSeedSync(mnemonic);
  try {
    const normalized = normalizePrivateKey(privateKey);
    if (tryBip32) {
      const node = Bip32Key.fromMasterSeed(seed).derive(path);
      if (!node.privateKey) return false;
      if (Encoding.marshalBase64(node.privateKey) === normalized) return true;
    }
    const node = Slip10Key.fromMasterSeed(seed).derive(path, tryBip32);
    return !!node.privateKey && Encoding.marshalBase64(node.privateKey) === normalized;
  } finally {
    seed.fill(0);
  }
}

export function encodeMnemonic(mnemonic) {
  return Encoding.marshalBase64(new TextEncoder().encode(mnemonic));
}

export function decodeMnemonic(encoded) {
  return getUtf8Decoder().decode(Encoding.unmarshalBase64(encoded));
}
