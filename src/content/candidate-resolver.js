export const MAX_PROBES_PER_WINDOW = 50;

const MAX_CACHED_POSITIVES = 500;
const PROBE_WINDOW_MS = 60_000;
const LAUNCHPAD_SUFFIXES = ["pump", "bonk", "moon", "meta", "BAGS", "swrm", "here"];

export function matchesTokenSymbol(token, query) {
  if (!token.stockData) return true;
  const symbol = query.toUpperCase();
  return [token.symbol, token.stockData.underlyingSymbol].some(value => value?.toUpperCase() === symbol);
}

export function createCandidateResolver(searchTokens) {
  return class CandidateResolver {
    #visibility;
    #now;
    #maxProbes;
    #positiveCache = new Map();
    #pendingProbes = new Map();
    #probeTimes = [];

    constructor(visibility, maxProbes = MAX_PROBES_PER_WINDOW, now = Date.now) {
      this.#visibility = visibility;
      this.#now = now;
      this.#maxProbes = maxProbes;
    }

    resolve(candidate, sortBy, requireVerified = false) {
      const verifiedOnly = this.#visibility === "verified" || requireVerified;
      const key = `${candidate.query}|${sortBy ?? ""}|${verifiedOnly}`;
      const cached = this.#positiveCache.get(key);
      if (cached) {
        this.#remember(key, cached);
        return Promise.resolve({ checked: true, token: cached });
      }

      const pending = this.#pendingProbes.get(key);
      if (pending) return pending;
      if (!this.#hasBudget()) return Promise.resolve({ checked: false, reason: "budget" });

      this.#probeTimes.push(this.#now());
      const probe = this.#probe(candidate, sortBy, verifiedOnly)
        .then(token => {
          if (token) this.#remember(key, token);
          return { checked: true, token };
        })
        .catch(error => {
          console.error("Ticker candidate probe failed", candidate.query, error);
          return { checked: false, reason: "error" };
        })
        .finally(() => this.#pendingProbes.delete(key));
      this.#pendingProbes.set(key, probe);
      return probe;
    }

    #remember(key, token) {
      this.#positiveCache.delete(key);
      this.#positiveCache.set(key, token);
      if (this.#positiveCache.size > MAX_CACHED_POSITIVES) {
        this.#positiveCache.delete(this.#positiveCache.keys().next().value);
      }
    }

    #hasBudget() {
      const cutoff = this.#now() - PROBE_WINDOW_MS;
      while (this.#probeTimes.length > 0 && this.#probeTimes[0] <= cutoff) {
        this.#probeTimes.shift();
      }
      return this.#probeTimes.length < this.#maxProbes;
    }

    async #probe(candidate, sortBy, verifiedOnly) {
      const { tokens } = await searchTokens({
        query: candidate.query,
        detail: "exists",
        ...(verifiedOnly && { filters: "verified" }),
        ...(sortBy && { sortBy }),
      });
      const isAddress = candidate.kind === "address";
      const token = isAddress ? tokens[0] : tokens.find(item => matchesTokenSymbol(item, candidate.query));
      if (!token || (verifiedOnly && !token.isVerified) || (isAddress && token.audit?.isSus)) return null;
      return {
        id: token.id,
        symbol: token.symbol,
        isVerified: token.isVerified === true,
        isSus: token.audit?.isSus === true,
        isLaunchpad: token.launchpad != null || LAUNCHPAD_SUFFIXES.some(suffix => token.id.endsWith(suffix)),
        isStock: token.stockData != null,
      };
    }
  };
}
