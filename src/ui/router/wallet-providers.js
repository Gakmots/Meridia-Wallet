import { createComponent, createEffect, ErrorBoundary, on, onCleanup, onMount } from "../runtime/solid-reactivity.js";
import { updateWalletHeaderMark } from "../shell.js";
import { WalletRoute } from "../wallet-routes.js";

function WalletFeatureProviders(props) {
  function render(index) {
    const entry = props.values[index];
    if (!entry) return props.children;
    const [context, value] = Array.isArray(entry) ? entry : [entry, undefined];
    const Provider = typeof context === "function" ? context : context.Provider;
    const children = { get children() { return render(index + 1); } };
    return createComponent(Provider, Array.isArray(entry) ? Object.assign(children, { value }) : children);
  }
  return render(0);
}

export function createWalletAppProviders({
  WalletBoundary, FeatureError, QueryProvider, ScreenBoundary, contexts,
  WalletClient, createQueryClient, initHistory, invalidatePortfolio, screeningKey, resetSigningPrompt,
  useNavigate, useLocation, expanded, sidePanel,
}) {
  return function WalletAppProviders(props) {
    const client = createQueryClient();
    const navigate = useNavigate();
    const location = useLocation();
    createEffect(() => updateWalletHeaderMark(location.pathname === WalletRoute.UNLOCK));
    createEffect(on(() => location.pathname + location.search, resetSigningPrompt, { defer: true }));
    onCleanup(resetSigningPrompt);

    if (expanded) {
      createEffect(on(() => location.pathname, () => {
        document.getElementById("root").scrollTop = 0;
      }, { defer: true }));
    }

    onMount(() => {
      initHistory();
      WalletClient.registerAutoEarnDeposited((address, mints) => {
        void invalidatePortfolio(client, address, mints);
      });
      WalletClient.registerAddressFlagged(address => {
        if (location.pathname === WalletRoute.ONBOARD) {
          navigate(`${WalletRoute.ONBOARD}?blocked=${address}`, { replace: true });
        } else {
          client.invalidateQueries({ queryKey: screeningKey(address) });
        }
      });
    });
    onCleanup(() => WalletClient.unregisterAutoEarnDeposited());
    onCleanup(() => WalletClient.unregisterAddressFlagged());

    if (sidePanel) {
      onMount(() => WalletClient.registerNavigate(path => navigate(path)));
      onCleanup(() => WalletClient.unregisterNavigate());
    }

    return createComponent(WalletBoundary, {
      get children() {
        return createComponent(ErrorBoundary, {
          fallback: (error, reset) => createComponent(FeatureError, { error, reset }),
          get children() {
            return createComponent(QueryProvider, {
              client,
              get children() {
                return createComponent(WalletFeatureProviders, {
                  values: contexts,
                  get children() {
                    return createComponent(ScreenBoundary, {
                      get children() { return props.children; },
                    });
                  },
                });
              },
            });
          },
        });
      },
    });
  };
}
