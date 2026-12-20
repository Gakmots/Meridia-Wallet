import { isAddress } from "../../shared/solana-kit.js";

const PLACEHOLDER_SOL = "So" + "1".repeat(41);
const WRAPPED_SOL = "So11111111111111111111111111111111111111112";
const MAX_ROWS = 120000;
const MAX_ADDRESSES = 150000;
const INDEX_TTL = 24 * 60 * 60 * 1000;

function normalizeRows(rows) {
  const seen = new Set();
  return rows.flatMap(([slug, candidates]) => {
    if (seen.has(slug)) return [];
    seen.add(slug);
    const addresses = candidates.filter(address => !address.startsWith("0x") && isAddress(address))
      .map(address => address === PLACEHOLDER_SOL ? WRAPPED_SOL : address);
    return addresses.length ? [[slug, addresses]] : [];
  });
}

export function createCoinMarketCapIndex(storage, Mutex) {
  const mutex = new Mutex();
  const index = storage.defineItem("session:cmc_token_index", { fallback: null });

  return {
    async get() {
      return mutex.runExclusive(async () => {
        const stored = await index.getValue();
        return stored && Date.now() - stored.fetchedAt < INDEX_TTL ? stored.rows : null;
      });
    },

    async put({ rows }) {
      const addressCount = rows.reduce((total, [, addresses]) => total + addresses.length, 0);
      if (rows.length > MAX_ROWS || addressCount > MAX_ADDRESSES) throw new Error("CMC index too large");
      const normalized = normalizeRows(rows);
      if (rows.length && !normalized.length) console.warn(`CMC index yielded no Solana mints across ${rows.length} slugs`);
      return mutex.runExclusive(async () => {
        await index.setValue({ fetchedAt: Date.now(), rows: normalized });
        return normalized;
      });
    },
  };
}
