import { HTTPError } from "../shared/http.js";
import { initializeWalletHistory, restorePanelHistory } from "./router/session-navigation.js";
import { createWalletAppProviders } from "./router/wallet-providers.js";
import { walletRouteTable } from "./router/wallet-route-table.js";
import { createUnlockRouter, createWalletRouter } from "./router/wallet-router.js";
import { QueryClient, QueryClientProvider } from "./vendor/query.js";
import { createMemoryHistory, HashRouter, MemoryRouter, Route, useLocation, useNavigate } from "./vendor/router.js";

function shouldRetryQuery(failureCount, error) {
  return failureCount < 3 && !(error instanceof HTTPError && error.response.status === 429);
}

export function createWalletApplication({ screens, providers, view, walletClient }) {
  const { UnlockScreen, ForgotPasswordScreen, ...walletScreens } = screens;
  const UnlockRouter = createUnlockRouter({ UnlockScreen, ForgotPasswordScreen });
  const Root = createWalletAppProviders({
    ...providers,
    WalletClient: walletClient,
    QueryProvider: QueryClientProvider,
    createQueryClient: () => new QueryClient({ defaultOptions: { queries: { retry: shouldRetryQuery } } }),
    initHistory: initializeWalletHistory,
    useNavigate,
    useLocation,
    expanded: view.expanded,
    sidePanel: view.sidePanel,
  });
  const Router = createWalletRouter({
    getRouter: () => view.sidePanel ? MemoryRouter : HashRouter,
    history: view.sidePanel ? restorePanelHistory(createMemoryHistory) : undefined,
    Root,
    Route,
    routes: walletRouteTable({ ...walletScreens, UnlockRouter }),
  });

  return {
    get isPopup() { return view.isPopup; },
    walletClient,
    Router,
  };
}
