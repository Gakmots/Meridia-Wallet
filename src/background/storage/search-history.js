const DEFAULT_PREFERENCES = { history: [], verifiedOnly: false };
const HISTORY_LIMIT = 5;

export function createSearchHistory(storage, Mutex) {
  const mutex = new Mutex();
  const preferences = storage.defineItem("local:global_search_history", {
    init: () => DEFAULT_PREFERENCES,
    version: 3,
    migrations: {
      2: history => ({ ...DEFAULT_PREFERENCES, history }),
      3: ({ history, verifiedOnly }) => Array.isArray(history) ? { history, verifiedOnly } : {
        history: Array.isArray(history?.history) ? history.history : DEFAULT_PREFERENCES.history,
        verifiedOnly: verifiedOnly || (history?.verifiedOnly ?? DEFAULT_PREFERENCES.verifiedOnly),
      },
    },
  });

  return {
    async get() {
      return mutex.runExclusive(async () => preferences.getValue());
    },

    async update(changes) {
      return mutex.runExclusive(async () => {
        const previous = await preferences.getValue();
        const current = { ...previous, ...changes };
        await preferences.setValue(current);
        return { previous, current };
      });
    },

    async upsertHistory(entry) {
      return mutex.runExclusive(async () => {
        const current = await preferences.getValue();
        const history = current.history.filter(item => item.id !== entry.id);
        history.unshift({ ...entry, lastClicked: new Date().toISOString() });
        if (history.length > HISTORY_LIMIT) history.pop();
        return preferences.setValue({ ...current, history });
      });
    },

    async reset() {
      return mutex.runExclusive(async () => preferences.setValue(DEFAULT_PREFERENCES));
    },
  };
}
