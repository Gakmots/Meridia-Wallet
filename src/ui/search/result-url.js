import { decorateJupiterUrl, JUPITER_BASE_URL } from "../../shared/jupiter-links.js";

export function createSearchResultUrl({ base, decorate }) {
  return function buildResultUrl(value, surface) {
    try {
      const url = new URL(value, base);
      if (url.protocol !== "https:" && url.protocol !== "http:") return undefined;
      return decorate(url.href, { surface });
    } catch {
      return undefined;
    }
  };
}

export const buildWalletSearchResultUrl = createSearchResultUrl({
  base: JUPITER_BASE_URL,
  decorate: decorateJupiterUrl,
});

export function openSearchHistoryEntry(url) {
  if (!url) return;
  const target = buildWalletSearchResultUrl(url, "search_history");
  if (target) window.open(target, "_blank", "noopener");
}
