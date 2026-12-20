import { PasswordCipher } from "../vault-cipher.js";
import { decodeCredentialId, derivePasskeyWrappingKey } from "../../shared/passkey-prf.js";

export function createWalletEncryption({ storage, Mutex, encoding, accountStore, walletSettings }) {
  return class WalletEncryption {
    static #mutex = new Mutex();
    static #sessionKey = storage.defineItem("session:encryption_key", { fallback: null });
    static #passwordHash = storage.defineItem("local:password_hash", { init: () => null });
    static #passkey = storage.defineItem("local:prf_wrapped_encryption_key", { init: () => null });

    static async assertHashMatchesCachedKey(expectedHash, storedKey) {
      const cipher = await PasswordCipher.fromJson(storedKey);
      if (encoding.marshalBase64(await cipher.hash()) !== expectedHash) throw new Error("unauthorized");
    }

    static async assertKeyDecryptsStoredKey(cipher) {
      const account = (await accountStore.list())
        .find(account => account.type === "mnemonic" || account.type === "standalone");
      if (!account) return;
      try {
        const encryptedMaterial = account.requiresPassphrase ? account.mnemonic : account.privateKey;
        const bytes = await cipher.decrypt(encoding.unmarshalBase64(encryptedMaterial));
        bytes.fill(0);
      } catch {
        throw new Error("unauthorized");
      }
    }

    static async verifyOrBackfillHash(cipher) {
      const hash = encoding.marshalBase64(await cipher.hash());
      const savedHash = await this.#passwordHash.getValue();
      if (savedHash) {
        if (savedHash !== hash) throw new Error("unauthorized");
        return;
      }
      const storedKey = await this.#sessionKey.getValue();
      if (storedKey) await this.assertHashMatchesCachedKey(hash, storedKey);
      else await this.assertKeyDecryptsStoredKey(cipher);
      await this.#passwordHash.setValue(hash);
    }

    static async unlock(password) {
      return this.#mutex.runExclusive(async () => {
        if (!password) throw new Error("unauthorized");
        const settings = await walletSettings.get();
        const salt = encoding.unmarshalBase64(settings.passwordSalt);
        const cipher = await PasswordCipher.fromPassword(password, salt);
        await this.verifyOrBackfillHash(cipher);
        await this.#sessionKey.setValue(await cipher.toJson());
      });
    }

    static async verifyPassword(password) {
      return this.#mutex.runExclusive(async () => {
        const storedKey = await this.#sessionKey.getValue();
        if (!storedKey) throw new Error("unauthorized");
        const settings = await walletSettings.get();
        const salt = encoding.unmarshalBase64(settings.passwordSalt);
        const cipher = await PasswordCipher.fromPassword(password, salt);
        const hash = encoding.marshalBase64(await cipher.hash());
        await this.assertHashMatchesCachedKey(hash, storedKey);
        if (!(await this.#passwordHash.getValue())) await this.#passwordHash.setValue(hash);
      });
    }

    static async reset(password) {
      return this.#mutex.runExclusive(async () => {
        const salt = PasswordCipher.generateSalt();
        await walletSettings.update({ passwordSalt: encoding.marshalBase64(salt) });
        const cipher = await PasswordCipher.fromPassword(password, salt);
        const hash = encoding.marshalBase64(await cipher.hash());
        await this.#passwordHash.setValue(hash);
        await this.#sessionKey.setValue(await cipher.toJson());
      });
    }

    static async resetHash() {
      return this.#mutex.runExclusive(async () => { await this.#passwordHash.setValue(null); });
    }

    static async get() {
      return this.#mutex.runExclusive(async () => {
        const storedKey = await this.#sessionKey.getValue();
        return storedKey ? PasswordCipher.fromJson(storedKey) : undefined;
      });
    }

    static async mustGet() {
      const cipher = await this.get();
      if (!cipher) throw new Error("Encryption key not found");
      return cipher;
    }

    static async encrypt(bytes) {
      return (await this.mustGet()).encrypt(bytes);
    }

    static async decrypt(bytes) {
      return (await this.mustGet()).decrypt(bytes);
    }

    static async lock() {
      return this.#mutex.runExclusive(async () => { await this.#sessionKey.setValue(null); });
    }

    static async enablePasskey({ credentialId, kdfSalt, secret }) {
      return this.#mutex.runExclusive(async () => {
        decodeCredentialId(credentialId);
        const storedKey = await this.#sessionKey.getValue();
        if (!storedKey) throw new Error("unauthorized");
        const key = await derivePasskeyWrappingKey(secret, kdfSalt);
        const plaintext = new TextEncoder().encode(JSON.stringify(storedKey));
        try {
          const wrappedKey = encoding.marshalBase64(await new PasswordCipher(key).encrypt(plaintext));
          await this.#passkey.setValue({ credentialId, kdfSalt, wrappedKey });
        } finally {
          plaintext.fill(0);
        }
      });
    }

    static async getPasskeySettings() {
      const record = await this.#passkey.getValue();
      return {
        passkeyCredentialId: record?.credentialId ?? null,
        passkeyKdfSalt: record?.kdfSalt ?? null,
      };
    }

    static async disablePasskey() {
      return this.#mutex.runExclusive(async () => {
        const wasEnabled = !!await this.#passkey.getValue();
        await this.clearLegacyPasskey();
        await this.#passkey.setValue(null);
        return { wasEnabled };
      });
    }

    static async unwrapFromPasskey(output) {
      return this.#mutex.runExclusive(async () => {
        const record = await this.#passkey.getValue();
        if (!record) throw new Error("No PRF passkey configured. Unlock with your wallet password.");
        const key = await derivePasskeyWrappingKey(output, record.kdfSalt);
        const plaintext = await new PasswordCipher(key).decrypt(encoding.unmarshalBase64(record.wrappedKey));
        try {
          const storedKey = JSON.parse(new TextDecoder().decode(plaintext));
          await this.verifyOrBackfillHash(await PasswordCipher.fromJson(storedKey));
          await this.#sessionKey.setValue(storedKey);
        } finally {
          plaintext.fill(0);
        }
      });
    }

    static async clearLegacyPasskey() {
      if (await storage.getItem("local:wrapped_encryption_key") != null) {
        await storage.removeItem("local:wrapped_encryption_key");
      }
    }

    static async clearWrappedKey() {
      return this.disablePasskey();
    }
  };
}
