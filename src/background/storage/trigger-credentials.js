const EXPIRY_MARGIN_SECONDS = 10;

function tokenExpiry(token) {
  const segments = token.split(".");
  if (segments.length !== 3) return null;
  try {
    const encoded = segments[1].replace(/-/g, "+").replace(/_/g, "/");
    const length = Math.ceil(encoded.length / 4) * 4;
    const { exp } = JSON.parse(atob(encoded.padEnd(length, "=")));
    return typeof exp === "number" ? exp : null;
  } catch {
    return null;
  }
}

export function createTriggerStores(storage, Mutex) {
  const tokenMutex = new Mutex();
  const tokens = storage.defineItem("session:trigger_jwt", { fallback: {} });
  const vaultMutex = new Mutex();
  const vaults = storage.defineItem("session:trigger_vault", { fallback: {} });

  const TriggerAuthTokenStore = {
    async get(address) {
      return tokenMutex.runExclusive(async () => {
        const entries = await tokens.getValue();
        const credential = entries[address];
        if (!credential) return null;
        const now = Math.floor(Date.now() / 1000);
        if (credential.exp <= now + EXPIRY_MARGIN_SECONDS) {
          const remaining = { ...entries };
          delete remaining[address];
          await tokens.setValue(remaining);
          return null;
        }
        return credential.token;
      });
    },
    async set(address, token) {
      const exp = tokenExpiry(token);
      if (exp === null) throw new Error("invalid trigger auth token");
      return tokenMutex.runExclusive(async () => {
        const entries = await tokens.getValue();
        const credential = entries[address];
        if (credential?.token === token && credential.exp === exp) return;
        await tokens.setValue({ ...entries, [address]: { token, exp } });
      });
    },
    async clear(address) {
      return tokenMutex.runExclusive(async () => {
        const entries = await tokens.getValue();
        if (!(address in entries)) return;
        const remaining = { ...entries };
        delete remaining[address];
        await tokens.setValue(remaining);
      });
    },
    async clearAll() {
      return tokenMutex.runExclusive(async () => { await tokens.setValue({}); });
    },
  };

  const TriggerVaultRegistrationStore = {
    async isRegistered(address) {
      return vaultMutex.runExclusive(async () => (await vaults.getValue())[address] === true);
    },
    async markRegistered(address) {
      return vaultMutex.runExclusive(async () => {
        const entries = await vaults.getValue();
        if (entries[address] !== true) await vaults.setValue({ ...entries, [address]: true });
      });
    },
    async clearAll() {
      return vaultMutex.runExclusive(async () => { await vaults.setValue({}); });
    },
  };

  return { TriggerAuthTokenStore, TriggerVaultRegistrationStore };
}
