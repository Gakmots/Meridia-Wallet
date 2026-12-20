function emptySettings() {
  return { configs: {}, riskAccepted: false };
}

export function createAutoEarnSettings(storage, Mutex) {
  const mutex = new Mutex();
  const settings = storage.defineItem("local:auto_earn_settings", { init: emptySettings });

  return {
    async get(address) {
      return mutex.runExclusive(async () => {
        const { configs, riskAccepted } = await settings.getValue();
        return { config: configs[address] ?? null, riskAccepted };
      });
    },

    async set(address, config) {
      return mutex.runExclusive(async () => {
        const stored = await settings.getValue();
        const previous = stored.configs[address] ?? null;
        await settings.setValue({ ...stored, configs: { ...stored.configs, [address]: config } });
        return { previous, current: config };
      });
    },

    async remove(address) {
      return mutex.runExclusive(async () => {
        const stored = await settings.getValue();
        const { [address]: previous, ...configs } = stored.configs;
        await settings.setValue({ ...stored, configs });
        return { previous: previous ?? null, current: null };
      });
    },

    async list() {
      return mutex.runExclusive(async () => {
        const { configs } = await settings.getValue();
        return Object.entries(configs).map(([address, config]) => ({ address, config }));
      });
    },

    async setRiskAccepted(riskAccepted) {
      return mutex.runExclusive(async () => settings.setValue({ ...await settings.getValue(), riskAccepted }));
    },

    async reset() {
      return mutex.runExclusive(async () => { await settings.setValue(emptySettings()); });
    },
  };
}
