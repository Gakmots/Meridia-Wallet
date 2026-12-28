export const MAX_PROBES_PER_WINDOW = 50;

const MAX_CACHED_POSITIVES = 500;
const PROBE_WINDOW_MS = 60_000;
const LAUNCHPAD_SUFFIXES = ["pump", "bonk", "moon", "meta", "BAGS", "swrm", "here"];

const normalize = value => typeof value === "string" ? value.trim().replace(/^\$/, "").toUpperCase() : "";
const wrappedPairs = new Set(["SOL", "BTC", "ETH"]);

function matchRank(token, query, preferStocks) {
  const symbol = normalize(token.symbol);
  const underlying = normalize(token.stockData?.underlyingSymbol);
  if (preferStocks && token.stockData && (symbol === query || underlying === query)) return 3;
  if (symbol === query) return 2;
  if (underlying === query) return 1;
  if ((wrappedPairs.has(query) && symbol === `W${query}`) ||
      (wrappedPairs.has(symbol) && query === `W${symbol}`)) return 0;
  return -1;
}

export function eligibleToken(token, verifiedOnly) {
  return typeof token?.id === "string" && !!token.id.trim() && !token.audit?.isSus &&
    (!verifiedOnly || token.isVerified === true);
}

export function selectToken(tokens, candidate, sortBy, verifiedOnly) {
  const mint = candidate.mint ?? (candidate.kind === "address" ? candidate.query : null);
  const query = normalize(candidate.query);
  let best = null;
  let bestRank = -1;
  let bestCap = -1;
  for (const token of tokens) {
    if (!eligibleToken(token, verifiedOnly)) continue;
    if (mint) {
      if (token.id === mint) return token;
      continue;
    }
    if (!query) continue;
    const rank = matchRank(token, query, sortBy === "stocks");
    const cap = Number.isFinite(token.mcap) ? token.mcap : 0;
    if (rank >= 0 && (rank > bestRank || (rank === bestRank && cap > bestCap))) {
      best = token;
      bestRank = rank;
      bestCap = cap;
    }
  }
  return best;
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
      const key = `${candidate.kind}|${candidate.query}|${sortBy ?? ""}|${verifiedOnly}`;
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
      const token = selectToken(tokens, candidate, sortBy, verifiedOnly);
      if (!token) return null;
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
