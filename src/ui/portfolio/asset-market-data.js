import { http } from "../../shared/http.js";
import { stockRedemptionTerms } from "../../shared/stock-market.js";
export { hasStockIssuer, stockIssuerId, stockReference } from "../../shared/stock-market.js";


const dayMs = 86_400_000;
export function plainAssetDescription(description) {
  const template = document.createElement("template");
  template.innerHTML = description ?? "";
  return template.content.textContent ?? "";
}

export function createAssetMarketQueries({ useQuery, searchTokens, stockIssuersUrl, fetchStockVariants }) {
  function useTokenMarket(mint) {
    return useQuery(() => ({
      queryKey: ["asset", mint()], queryFn: async () => (await searchTokens({ query: mint() })).at(0), refetchInterval: 15_000,
    }));
  }

  function useStockIssuers(enabled) {
    return { query: useQuery(() => ({
      queryKey: ["stock_issuer_metadata"],
      async queryFn() {
        const reply = await http.get(stockIssuersUrl(), { retry: 0 }).json();
        if (!Array.isArray(reply?.enabled)) throw new Error("Invalid stock issuer metadata");
        return reply;
      },
      staleTime: 3_600_000, gcTime: dayMs, enabled: enabled(),
    })) };
  }

  function useStockRedemption(symbol) {
    return { query: useQuery(() => ({
      queryKey: ["stock_redemption", symbol()],
      async queryFn() {
        const { variants } = await fetchStockVariants(symbol());
        return stockRedemptionTerms(variants);
      },
      staleTime: 900_000, gcTime: dayMs, enabled: !!symbol(),
    })) };
  }

  return { useTokenMarket, useStockIssuers, useStockRedemption };
}
