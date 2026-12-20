import { httpClient } from "../runtime/http-client.js";

const STOCK_METADATA_URL = "https://jup.ag/metadata/stock-issuer.json";
export const STOCK_ISSUERS_TTL_MS = 60 * 60 * 1000;

export async function fetchStockIssuers() {
  const metadata = await httpClient.get(STOCK_METADATA_URL, { retry: 0 }).json();
  if (!metadata || !Array.isArray(metadata.enabled)) throw new Error("Invalid stock issuer metadata");
  return metadata;
}
