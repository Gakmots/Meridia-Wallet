export function createEncryptedAccountStore(storage, Mutex) {
  return class EncryptedAccountStore {
    static mutex = new Mutex();
    static #accounts = storage.defineItem("local:encrypted_keys", { init: () => [] });

    static async list() {
      return this.mutex.runExclusive(async () => this.#accounts.getValue());
    }

    static async get(address) {
      return (await this.list()).find(account => account.address === address);
    }

    static async mustGet(address) {
      const account = await this.get(address);
      if (!account) throw new Error(`Key with address ${address} not found`);
      return account;
    }

    static async append(...accounts) {
      return this.mutex.runExclusive(async () => {
        const stored = await this.#accounts.getValue();
        for (const account of accounts) {
          if (stored.some(existing => existing.address === account.address)) {
            throw new Error(`Address '${account.address}' already exists`);
          }
        }
        return this.#accounts.setValue([...stored, ...accounts]);
      });
    }

    static async delete(address) {
      return this.mutex.runExclusive(async () => {
        const stored = await this.#accounts.getValue();
        return this.#accounts.setValue(stored.filter(account => account.address !== address));
      });
    }

    static async update(address, changes) {
      return this.mutex.runExclusive(async () => {
        const stored = await this.#accounts.getValue();
        return this.#accounts.setValue(stored.map(account => account.address === address
          ? { ...account, ...changes }
          : account));
      });
    }

    static async reorder(addresses) {
      return this.mutex.runExclusive(async () => {
        const stored = await this.#accounts.getValue();
        if (addresses.length !== stored.length || new Set(addresses).size !== addresses.length) {
          throw new Error("Wallet order must list each stored wallet exactly once");
        }
        const reordered = [];
        for (const address of addresses) {
          const account = stored.find(existing => existing.address === address);
          if (!account) throw new Error(`Failed to find key with address ${address}`);
          reordered.push(account);
        }
        return this.#accounts.setValue(reordered);
      });
    }

    static async reset() {
      return this.mutex.runExclusive(async () => {
        await this.#accounts.setValue([]);
      });
    }
  };
}
