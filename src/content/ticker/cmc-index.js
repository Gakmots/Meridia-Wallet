import { http } from "../../shared/http-source.js";

const indexUrl = "https://s3.coinmarketcap.com/generated/core/crypto/web-search.json";

function readRows({ fields, values } = {}) {
  if (!Array.isArray(fields) || !fields.every(field => typeof field === "string") || !Array.isArray(values)) {
    throw new Error("CMC token index is not the expected shape");
  }
  const slugColumn = fields.indexOf("slug");
  const addressColumn = fields.indexOf("address");
  if (slugColumn === -1 || addressColumn === -1) throw new Error(`CMC token index is missing a required column: ${fields.join(",")}`);
  return values.flatMap(row => {
    if (!Array.isArray(row) || row.length !== fields.length || typeof row[slugColumn] !== "string") return [];
    const addresses = Array.isArray(row[addressColumn]) ? row[addressColumn].filter(address => typeof address === "string") : [];
    return [[row[slugColumn], addresses]];
  });
}

export function createCmcIndex(bridge) {
  let loading;
  let addressesBySlug;
  let slugByAddress;

  async function load() {
    try {
      const saved = await bridge.cmcIndexGet();
      const rows = saved.rows ?? (await bridge.cmcIndexPut({
        rows: readRows(await http.get(indexUrl, { timeout: 30_000, retry: 0 }).json()),
      })).rows;
      addressesBySlug = new Map(rows);
      slugByAddress = new Map(rows.flatMap(([slug, addresses]) => addresses.map(address => [address, slug])));
    } catch (error) {
      console.error("Failed to load the CMC token index", error);
    }
  }

  return {
    prepare: () => loading ??= load(),
    addressesFor: slug => addressesBySlug?.get(slug),
    slugFor: address => slugByAddress?.get(address),
  };
}
