export class PassphraseSession {
  #entries = new Map();
  #key;
  #epoch = new AbortController();

  get signal() {
    return this.#epoch.signal;
  }

  has(address) {
    return this.#entries.has(address);
  }

  clear() {
    this.#epoch.abort(new Error("Wallet locked. Enter your BIP-39 passphrase again."));
    for (const { ciphertext } of this.#entries.values()) ciphertext.fill(0);
    this.#entries.clear();
    this.#key = undefined;
    this.#epoch = new AbortController();
  }

  forget(address) {
    this.#entries.get(address)?.ciphertext.fill(0);
    this.#entries.delete(address);
  }

  async read(address, signal) {
    signal.throwIfAborted();
    const entry = this.#entries.get(address);
    if (!entry) return;
    const key = await this.#key;
    signal.throwIfAborted();
    const plaintext = new Uint8Array(await crypto.subtle.decrypt(this.#parameters(address, entry.iv), key, entry.ciphertext));
    if (signal.aborted) {
      plaintext.fill(0);
      signal.throwIfAborted();
    }
    return plaintext;
  }

  async remember(address, plaintext, signal) {
    signal.throwIfAborted();
    this.#key ??= crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
    const key = await this.#key;
    signal.throwIfAborted();
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const ciphertext = new Uint8Array(await crypto.subtle.encrypt(this.#parameters(address, iv), key, plaintext));
    if (signal.aborted) {
      ciphertext.fill(0);
      signal.throwIfAborted();
    }
    this.forget(address);
    this.#entries.set(address, { iv, ciphertext });
  }

  #parameters(address, iv) {
    return { name: "AES-GCM", iv, additionalData: new TextEncoder().encode(address) };
  }
}
