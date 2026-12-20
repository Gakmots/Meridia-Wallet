import { WalletRoute } from "../wallet-routes.js";

const historyKey = "jup_initial_history_depth";
const depth = () => window.history.state?._depth ?? window.history.length - 1;

export function initializeWalletHistory() {
  if (sessionStorage.getItem(historyKey) === null) sessionStorage.setItem(historyKey, String(depth()));
}

export function createBackNavigation({ useNavigate, isSidePanel }) {
  return function useBack({ fallback = WalletRoute.HOME } = {}) {
    const navigate = useNavigate();
    return () => {
      const initialDepth = Number(sessionStorage.getItem(historyKey) || "0");
      return navigate(isSidePanel() || depth() > initialDepth ? -1 : fallback);
    };
  };
}

const savedParams = {
  [WalletRoute.HOME]: ["tab", "source"],
  [WalletRoute.ASSETS("")]: ["source"],
  [WalletRoute.PNL]: [],
  [WalletRoute.SEARCH]: [],
  [WalletRoute.ORDERS]: ["tab"],
  [WalletRoute.RECEIVE]: ["chain", "token"],
  [WalletRoute.SWAP]: ["mode", "sell", "buy", "source"],
  [WalletRoute.SEND]: ["recipient"],
  [WalletRoute.SETTINGS]: [],
  [WalletRoute.ADDRESS_BOOK]: ["tab"],
  [WalletRoute.ADDRESS_BOOK_SAVE]: ["type", "label", "address"],
};

export function routeForWalletChange(url, address) {
  if (!url) return WalletRoute.HOME;
  const [path, ...search] = url.split("?");
  if (path.startsWith(WalletRoute.ORDERS + "/")) {
    return path.startsWith(WalletRoute.ORDER_DETAIL("dca", "")) ? WalletRoute.ORDERS + "?tab=recurring" : WalletRoute.ORDERS;
  }
  if (path.startsWith(WalletRoute.NFT_DETAIL(""))) return WalletRoute.HOME + "?tab=NFTs";
  const key = path.startsWith(WalletRoute.ASSETS("")) ? WalletRoute.ASSETS("") : path;
  if (!Object.keys(savedParams).some(route => key === route || key.startsWith(route + "/"))) return WalletRoute.HOME;

  const query = new URLSearchParams();
  for (const [name, value] of new URLSearchParams(search.join("?"))) {
    if (savedParams[key]?.includes(name) && !(name === "recipient" && value.trim() === address)) {
      query.append(name, value);
    }
  }
  return query.size ? path + "?" + query : path;
}

const popupRoutes = new Set([
  WalletRoute.SEND, WalletRoute.SWAP, WalletRoute.RECEIVE, WalletRoute.ONBOARD, WalletRoute.PNL,
  WalletRoute.ADDRESS_BOOK, WalletRoute.ADDRESS_BOOK_SAVE, WalletRoute.TOKEN_RECLAIM,
]);

export function canOpenWalletRoute(path) {
  return path.startsWith("/approve/") || path.startsWith("/assets/") || path.startsWith(WalletRoute.SETTINGS) || popupRoutes.has(path);
}

export function createTickerIntentReader(storage) {
  return async function takeTickerIntent() {
    try {
      const entry = await storage.getValue();
      if (!entry) return null;
      await storage.removeValue();
      return Date.now() - entry.createdAt > 60_000 ? null : entry.path;
    } catch (error) {
      console.error("Failed to read ticker navigation intent", error);
      return null;
    }
  };
}
