const PASSWORD_ITERATIONS = 600_420;
const SALT_BYTES = 16;
const NONCE_BYTES = 12;
const CIPHER = "AES-GCM";
const KEY_PARAMETERS = { name: CIPHER, length: 256 };
const KEY_USAGES = ["encrypt", "decrypt"];

/** The vault format stores a 12-byte nonce before each AES-GCM ciphertext. */
export class PasswordCipher {
  #key;

  constructor(key) {
    this.#key = key;
  }

  static generateSalt() {
    return crypto.getRandomValues(new Uint8Array(SALT_BYTES));
  }

  static async fromPassword(password, salt) {
    const passwordBytes = new TextEncoder().encode(password);
    const material = await crypto.subtle.importKey("raw", passwordBytes, "PBKDF2", false, ["deriveKey"]);
    const key = await crypto.subtle.deriveKey(
      { name: "PBKDF2", hash: "SHA-256", iterations: PASSWORD_ITERATIONS, salt },
      material, KEY_PARAMETERS, true, KEY_USAGES
    );
    return new PasswordCipher(key);
  }

  async encrypt(plaintext) {
    const nonce = crypto.getRandomValues(new Uint8Array(NONCE_BYTES));
    const ciphertext = new Uint8Array(await crypto.subtle.encrypt(
      { name: CIPHER, iv: nonce }, this.#key, plaintext
    ));
    const stored = new Uint8Array(nonce.length + ciphertext.length);
    stored.set(nonce);
    stored.set(ciphertext, nonce.length);
    return stored;
  }

  async decrypt(stored) {
    const nonce = stored.slice(0, NONCE_BYTES);
    const ciphertext = stored.slice(NONCE_BYTES);
    const plaintext = await crypto.subtle.decrypt({ name: CIPHER, iv: nonce }, this.#key, ciphertext);
    return new Uint8Array(plaintext);
  }

  async toJson() {
    return crypto.subtle.exportKey("jwk", this.#key);
  }

  static async fromJson(json) {
    const key = await crypto.subtle.importKey("jwk", json, KEY_PARAMETERS, true, KEY_USAGES);
    return new PasswordCipher(key);
  }

  async hash() {
    const rawKey = await crypto.subtle.exportKey("raw", this.#key);
    return new Uint8Array(await crypto.subtle.digest("SHA-256", rawKey));
  }
}
