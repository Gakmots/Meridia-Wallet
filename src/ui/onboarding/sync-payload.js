import { Encoding } from "../../shared/solana-encoding.js";
import { syncCrypto } from "../vendor/sync-crypto.js";

const PAIRING_SECRET_BYTES = 32;
const NONCE_BYTES = syncCrypto.box.nonceLength;
const PAIRING_PROTOCOL = "jupiter-sync:v1";

export function createSyncPairingSecret() {
  return Encoding.marshalBase64(syncCrypto.randomBytes(PAIRING_SECRET_BYTES));
}

export async function verifySyncPeer({ mac, pairingSecret, sessionId, extensionPublicKey, peerPublicKey }) {
  if (mac === undefined) return "untagged";

  let signature;
  try {
    signature = Encoding.unmarshalBase64(mac);
  } catch {
    return "invalid";
  }
  const key = await crypto.subtle.importKey(
    "raw", Encoding.unmarshalBase64(pairingSecret), { name: "HMAC", hash: "SHA-256" }, false, ["verify"],
  );
  const transcript = [PAIRING_PROTOCOL, sessionId, extensionPublicKey, peerPublicKey].join("\n");
  const verified = await crypto.subtle.verify("HMAC", key, signature, new TextEncoder().encode(transcript));
  return verified ? "authenticated" : "invalid";
}

export function encryptSyncPayload(text, sharedKey) {
  const nonce = syncCrypto.randomBytes(NONCE_BYTES);
  const ciphertext = syncCrypto.box.after(new TextEncoder().encode(text), nonce, sharedKey);
  const envelope = new Uint8Array(nonce.length + ciphertext.length);
  envelope.set(nonce);
  envelope.set(ciphertext, nonce.length);
  return Encoding.marshalBase64(envelope);
}

export function decryptSyncPayload(encoded, sharedKey) {
  try {
    const envelope = Encoding.unmarshalBase64(encoded);
    const plaintext = syncCrypto.box.open.after(envelope.slice(NONCE_BYTES), envelope.slice(0, NONCE_BYTES), sharedKey);
    return plaintext ? new TextDecoder().decode(plaintext) : null;
  } catch {
    return null;
  }
}
