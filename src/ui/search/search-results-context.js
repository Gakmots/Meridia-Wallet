import { useStockIssuers } from "../portfolio/wallet-portfolio-context.js";
import { WalletClient } from "../runtime/wallet-environment.js";
import { createSearchHistory, createSearchTokenResult } from "./search-result-widgets.js";

const SearchHistory = createSearchHistory(WalletClient);

const SearchTokenResult = createSearchTokenResult(useStockIssuers);

export { SearchHistory, SearchTokenResult };
