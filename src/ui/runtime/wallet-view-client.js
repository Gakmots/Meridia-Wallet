import { t } from "../i18n/index.js";
import { EXPANDED_WALLET_PAGE } from "../desktop-portfolio.js";
import { createWalletClient } from "../wallet-client.js";
import { SigningPassphraseSheet } from "../signing-passphrase-sheet.js";

export const WalletViewMode = Object.freeze({
  POPUP: "popup",
  SIDE_PANEL: "sidepanel",
  WINDOW: "window",
});

const autoApproveHosts = new Set([
  "jup.ag", "lock.jup.ag", "verified.jup.ag", "vote.jup.ag", "www.meteora.ag", "app.meteora.ag", "orbmarkets.io",
]);

export function isAutoApproveHost(value) {
  if (autoApproveHosts.has(value)) return true;
  if (!value.startsWith("https://")) return false;
  try {
    return autoApproveHosts.has(new URL(value).hostname);
  } catch {
    return false;
  }
}

export function createWalletViewClient({ browserApi, isSolanaAddress }) {
  const popup = browserApi.extension.getViews({ type: "popup" }).includes(window);
  const sidePanel = document.getElementById("__SIDE_PANEL_CONTEXT__DO_NOT_REMOVE__") !== null;
  const mode = popup ? WalletViewMode.POPUP : sidePanel ? WalletViewMode.SIDE_PANEL : WalletViewMode.WINDOW;
  const expanded = window.location.pathname === EXPANDED_WALLET_PAGE;

  function isExtensionUrl(value) {
    try {
      const target = new URL(value);
      const extension = new URL(browserApi.runtime.getURL(""));
      return target.protocol === extension.protocol && target.host === extension.host;
    } catch {
      return false;
    }
  }

  function assertWalletViewSender(sender) {
    if (sender !== undefined && sender.id === browserApi.runtime.id
      && sender.url !== undefined && isExtensionUrl(sender.url)) return;
    throw new Error("unauthorized");
  }

  class AddressFlaggedError extends Error {
    name = "AddressFlaggedError";

    constructor(address) {
      super(t("This address has been flagged as high-risk."));
      this.address = address;
    }

    static from(error) {
      if (typeof error !== "object" || error === null) return null;
      const { name, address } = error;
      return name === "AddressFlaggedError" && typeof address === "string" && isSolanaAddress(address)
        ? new AddressFlaggedError(address) : null;
    }
  }

  const signingPassphraseSheet = new SigningPassphraseSheet();
  const walletClient = createWalletClient({
    browserApi, viewMode: mode, viewModes: WalletViewMode,
    assertWalletViewSender, AddressFlaggedError, signingPassphraseSheet,
  });

  return { mode, expanded, walletClient, AddressFlaggedError, isExtensionUrl, signingPassphraseSheet };
}
