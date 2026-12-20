import { EXPANDED_WALLET_PAGE } from "../desktop-portfolio.js";
import { useLocation, useNavigate } from "../vendor/router.js";
import { validExpandedRoute, WalletRoute } from "../wallet-routes.js";
import { browserApi, isExpandedWallet, useSettings, walletViewMode } from "./wallet-environment.js";
import { WalletViewMode } from "./wallet-view-client.js";

export function useViewModeSwitcher() {
  const navigate = useNavigate();
  const location = useLocation();
  const { updateUserSettings } = useSettings();

  function useStandaloneMode(path) {
    if (isExpandedWallet) {
      if (path) navigate(path);
      return;
    }
    const url = new URL(browserApi.runtime.getURL(EXPANDED_WALLET_PAGE));
    url.hash = path ?? (validExpandedRoute(location.pathname) ? location.pathname + location.search : WalletRoute.HOME);
    window.open(url.href, "_blank", "noopener");
    if (walletViewMode !== WalletViewMode.WINDOW) window.close();
  }

  async function useSidepanelMode() {
    const opening = browserApi.sidebarAction ? browserApi.sidebarAction.open() : null;
    const windowId = (await browserApi.windows.getCurrent()).id ?? -1;
    try {
      await updateUserSettings({ type: "setUiMode", mode: "sidepanel", windowId });
      if (opening) await opening;
      else if (browserApi.sidePanel !== undefined) await browserApi.sidePanel.open({ windowId });
      if (walletViewMode !== WalletViewMode.WINDOW) window.close();
    } catch (error) {
      console.error("[useModeSwitcher] Sidepanel switch failed:", error);
    }
  }

  async function usePopupMode() {
    browserApi.action.setPopup({ popup: "popup.html" });
    const opening = browserApi.action.openPopup();
    const windowId = (await browserApi.windows.getCurrent()).id ?? -1;
    await updateUserSettings({ type: "setUiMode", mode: "popup", windowId });
    try { await opening; } catch {}
    if (walletViewMode === WalletViewMode.SIDE_PANEL) window.close();
  }

  return { useStandaloneMode, useSidepanelMode, usePopupMode };
}
