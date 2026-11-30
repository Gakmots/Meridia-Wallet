export const MNEMONIC_WORD_COUNTS = Object.freeze([12, 15, 18, 21, 24]);

export function normalizeMnemonic(mnemonic) {
  if (typeof mnemonic !== "string") throw new Error("Enter a valid BIP-39 seed phrase.");
  const normalized = mnemonic.normalize("NFKD").trim().toLowerCase().split(/\s+/u).join(" ");
  if (!MNEMONIC_WORD_COUNTS.includes(normalized.split(" ").length)) {
    throw new Error("A seed phrase must contain 12, 15, 18, 21, or 24 words.");
  }
  return normalized;
}

export function normalizePassphrase(passphrase = "") {
  if (typeof passphrase !== "string") throw new Error("Invalid BIP-39 passphrase.");
  return passphrase.normalize("NFKD");
}

export async function deriveMnemonicSeed(mnemonic, passphrase = "") {
  const encoder = new TextEncoder();
  const phraseBytes = encoder.encode(normalizeMnemonic(mnemonic));
  const salt = encoder.encode("mnemonic" + normalizePassphrase(passphrase));
  try {
    const key = await crypto.subtle.importKey("raw", phraseBytes, "PBKDF2", false, ["deriveBits"]);
    const seed = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-512", salt, iterations: 2048 }, key, 512);
    return new Uint8Array(seed);
  } finally {
    phraseBytes.fill(0);
    salt.fill(0);
  }
}
