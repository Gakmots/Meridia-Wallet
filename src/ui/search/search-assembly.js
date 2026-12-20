import { useQuery } from "../vendor/query.js";
import { useNavigate } from "../vendor/router.js";
import { buildWalletSearchResultUrl } from "./result-url.js";
import { createSearchScreen } from "./search-screen.js";

export function createWalletSearch({
  PageHeader, SearchHistory, SearchLinkResult, SearchTokenResult, VerifiedSearchSwitch, WalletClient, walletEvents, SearchApi,
  useAmounts, useBack, useMetrics, useSearchSettings,
}) {
  return createSearchScreen({
    PageHeader, History: SearchHistory, LinkResult: SearchLinkResult, TokenResult: SearchTokenResult,
    VerifiedSwitch: VerifiedSearchSwitch, WalletClient,
    submitMetric: walletEvents.SEARCH_QUERY_SUBMITTED,
    fetchTrending: () => SearchApi.getTopCategoryAssets("toptrending", "24h"),
    searchAssets: query => SearchApi.getGlobalSearch(query),
    buildResultUrl: buildWalletSearchResultUrl,
    useAmounts, useBack, useMetrics, useNavigate, useQuery, useSearchSettings,
  });
}
