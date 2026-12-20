const dataApi = "_datapi";
const chainalysisRatings = new Set(["Severe", "High", "Medium", "Low"]);

export function createSearchApi(http, assetDataApi) {
  return {
    async search(query, options = {}) {
      return assetDataApi.search(query, options);
    },
    async getPnl({ addresses, assetIds }) {
      return http.get(`${dataApi}/v1/pnl?addresses=${addresses.join(",")}&assetIds=${assetIds.join(",")}`).json();
    },
    async getTopCategoryAssets(category, timeframe, searchParams) {
      return http.get(`${dataApi}/v1/assets/${category}/${timeframe}`, { searchParams, throwHttpErrors: false }).json();
    },
    async getGlobalSearch(searchParams) {
      return http.get(`${dataApi}/v2/search`, { searchParams, throwHttpErrors: false }).json();
    },
    async resolveDomain(domain) {
      return http.get(`${dataApi}/v1/domains/resolve`, { searchParams: { domain } }).json();
    },
    async getChainalysisRisk(address) {
      const result = await http.get(`${dataApi}/v1/chainalysis/${address}`, { timeout: 5000, retry: 0 }).json();
      if (!result || typeof result !== "object" || !("risk" in result) || !chainalysisRatings.has(result.risk)) {
        throw new Error("Invalid chainalysis response");
      }
      return result;
    },
  };
}
