const DAILY_REFRESH_INTERVAL = 86_400_000;

function finiteValueOrFallback(value, fallback) {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof fallback === "number" && Number.isFinite(fallback)) return fallback;
}

export function createAccountBalanceCache(storage, Mutex, accounts) {
  const mutex = new Mutex();
  const record = storage.defineItem("local:account_balances", { fallback: { balances: {} } });

  return {
    async list() {
      return mutex.runExclusive(async () => (await record.getValue()).balances);
    },
    async upsert(address, balance) {
      return mutex.runExclusive(async () => {
        if (!(await accounts.get(address))) return;
        const cache = await record.getValue();
        const stored = cache.balances[address];
        const tokens = finiteValueOrFallback(balance.tokens, stored?.tokens);
        const defi = finiteValueOrFallback(balance.defi, stored?.defi);
        const hasTokens = balance.hasTokens ?? stored?.hasTokens;

        if (tokens === undefined && defi === undefined && hasTokens === undefined) {
          if (!Object.hasOwn(cache.balances, address)) return;
          delete cache.balances[address];
          return record.setValue(cache);
        }

        const current = {};
        if (tokens !== undefined) current.tokens = tokens;
        if (defi !== undefined) current.defi = defi;
        if (hasTokens !== undefined) current.hasTokens = hasTokens;
        return record.setValue({ ...cache, balances: { ...cache.balances, [address]: current } });
      });
    },
    async claimDailyRefresh(now = Date.now()) {
      return mutex.runExclusive(async () => {
        const cache = await record.getValue();
        const lastAttempt = cache.lastDailyRefreshAttemptAt;
        if (lastAttempt != null && now - lastAttempt < DAILY_REFRESH_INTERVAL) return false;
        await record.setValue({ ...cache, lastDailyRefreshAttemptAt: now });
        return true;
      });
    },
    async delete(address) {
      return mutex.runExclusive(async () => {
        const cache = await record.getValue();
        delete cache.balances[address];
        return record.setValue(cache);
      });
    },
    async reset() {
      return mutex.runExclusive(async () => {
        await record.setValue({ balances: {} });
      });
    },
  };
}

export function createTickerNavigationIntent(storage, ttlMs) {
  const storedIntent = storage.defineItem("session:ticker_navigation_intent", { init: () => null });
  return {
    async set(path) {
      await storedIntent.setValue({ path, createdAt: Date.now() });
    },
    async get() {
      try {
        const intent = await storedIntent.getValue();
        if (!intent) return null;
        await storedIntent.removeValue();
        return Date.now() - intent.createdAt > ttlMs ? null : intent.path;
      } catch (error) {
        console.error("Failed to read ticker navigation intent", error);
        return null;
      }
    },
    async clear() {
      try {
        await storedIntent.removeValue();
      } catch (error) {
        console.error("Failed to clear ticker navigation intent", error);
      }
    },
  };
}
