export function createConnectedSites(storage, Mutex, normalizeOrigin) {
  return class ConnectedSites {
    static mutex = new Mutex();
    static #sites = storage.defineItem("local:connected_domains", {
      init: () => [],
      version: 2,
      migrations: {
        2: sites => sites.map(origin => normalizeOrigin(origin) || origin),
      },
    });

    static async validate(origin) {
      if (!origin) return false;
      return this.mutex.runExclusive(async () => (await this.#sites.getValue()).includes(origin));
    }

    static async append(origin) {
      if (origin) return this.mutex.runExclusive(async () => {
        const sites = await this.#sites.getValue();
        if (!sites.includes(origin)) this.#sites.setValue([...sites, origin]);
      });
    }

    static async delete(origins) {
      return this.mutex.runExclusive(async () => {
        const sites = await this.#sites.getValue();
        return this.#sites.setValue(sites.filter(origin => !origins.includes(origin)));
      });
    }

    static async reset() {
      return this.mutex.runExclusive(async () => this.#sites.setValue([]));
    }

    static async list() {
      return this.mutex.runExclusive(async () => this.#sites.getValue());
    }
  };
}
