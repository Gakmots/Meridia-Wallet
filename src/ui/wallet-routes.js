import { WalletRoute } from "../shared/wallet-routes.js";

export { WalletRoute };

const staticWalletRoutes = new Set(Object.values(WalletRoute).filter(route => typeof route === "string"));
export function validExpandedRoute(path) {
  return path !== WalletRoute.ROOT && path !== WalletRoute.UNLOCK && !path.startsWith("/approve/") &&
    (staticWalletRoutes.has(path) || ["/assets/", "/nft/", "/orders/", "/accounts/"].some(prefix => path.startsWith(prefix)));
}
