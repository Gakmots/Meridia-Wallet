export class ExpiringRequestCache {
  #entries = new Map();
  #inFlight = new Map();

  constructor(capacity, now = Date.now) {
    this.capacity = capacity;
    this.now = now;
  }

  async load(key, ttl, fetchValue) {
    const entry = this.#entries.get(key);
    if (entry) {
      this.#entries.delete(key);
      if (entry.expiresAt > this.now()) {
        this.#entries.set(key, entry);
        if (entry.value !== undefined) return entry.value;
      }
    }

    const existing = this.#inFlight.get(key);
    if (existing) return existing;

    const request = fetchValue();
    this.#inFlight.set(key, request);
    try {
      const value = await request;
      this.#entries.delete(key);
      this.#entries.set(key, { value, expiresAt: this.now() + ttl });
      if (this.#entries.size > this.capacity) this.#entries.delete(this.#entries.keys().next().value);
      return value;
    } finally {
      this.#inFlight.delete(key);
    }
  }
}

export class AssetSearchCache {
  #cache;

  constructor(capacity) {
    this.#cache = new ExpiringRequestCache(capacity);
  }

  load({ query, filters, limit, sortBy, searchFields }, ttl, fetchResults) {
    const key = JSON.stringify([query, filters, limit, sortBy, searchFields]);
    return this.#cache.load(key, ttl, fetchResults);
  }
}
