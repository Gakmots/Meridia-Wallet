const POPUP_CACHE_KEY_PREFIX = "session:popup_cache:";

function createPendingRequests(storage, Mutex, { key, capacity, prepare = request => request }) {
  const mutex = new Mutex();
  const cache = storage.defineItem(key, { fallback: [] });

  return {
    register(requestId, request) {
      const pending = { ...request, id: requestId };
      return mutex.runExclusive(async () => {
        const entries = (await cache.getValue()).filter(entry => entry.id !== requestId);
        entries.push(prepare(pending));
        while (entries.length > capacity) entries.shift();
        await cache.setValue(entries);
      });
    },
    get(requestId) {
      return mutex.runExclusive(async () => (await cache.getValue()).findLast(entry => entry.id === requestId));
    },
  };
}

export function createApprovalRequestStores(storage, Mutex, decodeBase64) {
  function displayMessage(message) {
    const decoder = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });
    try {
      return decoder.decode(decodeBase64(message));
    } catch {
      return message;
    }
  }

  const PendingMessages = createPendingRequests(storage, Mutex, {
    key: "session:messages_cache",
    capacity: 32,
    prepare: pending => ({ ...pending, messages: pending.messages.map(displayMessage) }),
  });
  const PopupCache = {
    set: (key, value) => storage.setItem(`${POPUP_CACHE_KEY_PREFIX}${key}`, value),
    get: key => storage.getItem(`${POPUP_CACHE_KEY_PREFIX}${key}`),
  };
  const PendingTransactions = createPendingRequests(storage, Mutex, {
    key: "session:transactions_cache",
    capacity: 64,
  });

  return { PendingMessages, PopupCache, PendingTransactions };
}
