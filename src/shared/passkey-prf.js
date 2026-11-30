export const PRF_BYTES = 32;

export function decodeBase64(value) {
  return Uint8Array.from(atob(value), character => character.charCodeAt(0));
}

export function encodeBase64(bytes) {
  return btoa(String.fromCharCode(...bytes));
}

export function decodeCredentialId(id) {
  if (typeof id !== "string" || !/^[A-Za-z0-9_-]{1,1364}$/.test(id)) throw new Error("Invalid passkey credential ID.");
  const base64 = id.replaceAll("-", "+").replaceAll("_", "/");
  return decodeBase64(base64.padEnd(Math.ceil(base64.length / 4) * 4, "="));
}

export function decodePrfInput(salt) {
  if (typeof salt !== "string" || salt.length !== 44) throw new Error("Invalid passkey PRF input.");
  const input = decodeBase64(salt);
  if (input.length !== PRF_BYTES) throw new Error("Invalid passkey PRF input.");
  return input;
}

export async function derivePasskeyWrappingKey(output, salt) {
  if (output.byteLength !== PRF_BYTES) throw new Error("Invalid passkey PRF output.");
  const material = await crypto.subtle.importKey("raw", output, "HKDF", false, ["deriveKey"]);
  return crypto.subtle.deriveKey({
    name: "HKDF",
    hash: "SHA-256",
    salt: decodePrfInput(salt),
    info: new TextEncoder().encode("meridia-wallet/passkey-prf/v2"),
  }, material, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}
