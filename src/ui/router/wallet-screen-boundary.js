import { createComponent, createMemo, createRenderEffect, Show } from "../runtime/solid-reactivity.js";
import { insert } from "../runtime/dom-slots.js";
import { WalletRoute } from "../wallet-routes.js";

export function createWalletScreenBoundary({
  useLocation, useWallet, useScreening, isScreenedRoute, expanded,
  Loading, Header, BlockedAddress, GlobalDialogs,
}) {
  return function WalletScreenBoundary(props) {
    const location = useLocation();
    const { isReady, isSwitching, isRestoringAccountPage, selectedAccount } = useWallet();
    const addressToScreen = createMemo(() => {
      const account = selectedAccount();
      return account?.type === "readonly" ? undefined : account?.address;
    });
    const { query: screening } = useScreening(addressToScreen);
    const isBlocked = createMemo(() => screening.data === true && isScreenedRoute(location.pathname));
    const isSetup = createMemo(() => location.pathname.startsWith(WalletRoute.ONBOARD) || location.pathname === WalletRoute.UNLOCK);
    const canShowRoute = () => !expanded || isReady();
    const route = document.createElement("div");
    route.className = "flex flex-col";

    createRenderEffect(() => {
      route.inert = isSwitching();
      route.classList.toggle("min-h-100%", isSetup());
      route.classList.toggle("min-h-[calc(100%-3.25rem)]", !isSetup());
      route.classList.toggle("ring-0.5", !isSetup());
      route.classList.toggle("ring-zinc-700", !isSetup());
      if (expanded) route.classList.toggle("meridia-desktop-route", location.pathname !== WalletRoute.HOME);
    });

    insert(route, createComponent(Show, {
      get when() { return !isRestoringAccountPage() && canShowRoute(); },
      get children() {
        return createComponent(Show, {
          get when() { return isBlocked(); },
          get fallback() { return props.children; },
          get children() {
            const blocked = document.createElement("div");
            blocked.className = "flex flex-1 flex-col p-4";
            insert(blocked, createComponent(BlockedAddress, {
              get address() { return addressToScreen(); },
            }));
            return blocked;
          },
        });
      },
    }));

    return [
      createComponent(Loading, { get isVisible() { return !isReady(); } }),
      createComponent(Show, {
        get when() { return !isSetup() && canShowRoute(); },
        get children() { return createComponent(Header, {}); },
      }),
      route,
      createComponent(GlobalDialogs, {}),
    ];
  };
}
