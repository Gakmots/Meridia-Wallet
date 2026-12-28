import { t } from "./i18n/index.js";
import { extensionMessenger } from "./runtime/extension-transport.js";
import { SigningPromptCancelled } from "./signing-passphrase-sheet.js";
import { WalletRoute } from "./wallet-routes.js";

export function createWalletClient({
  browserApi, viewMode, viewModes, assertWalletViewSender, AddressFlaggedError, signingPassphraseSheet,
}) {
  return class WalletClient {
    static #navigate = null;
    static #pendingApprovalRoute = null;
    static #tickerNavigationListener = null;
    static #pendingTickerRoute = null;
    static #autoEarnDepositListener = null;
    static #accountListListener = null;
    static #addressFlaggedListener = null;
    static #lockStateListener = null;
    static #approvalCompleteListener = null;
    static async init() {
      extensionMessenger.onMessage("accountListChanged", ({ data, sender }) => {
        assertWalletViewSender(sender);
        this.#accountListListener?.(data?.followAddress);
        return {};
      });

      extensionMessenger.onMessage("walletLockStateChanged", ({ sender }) => {
        try {
          assertWalletViewSender(sender);
        } catch (error) {
          console.error("Rejected wallet lock state push", error);
          throw error;
        }
        this.#lockStateListener?.();
        return {};
      });

      if (viewMode !== viewModes.POPUP && viewMode !== viewModes.SIDE_PANEL) return;
      if (viewMode !== viewModes.POPUP) browserApi.runtime.connect({ name: "panel" });

      extensionMessenger.onMessage("navigateToApproval", ({ data, sender }) => {
        assertWalletViewSender(sender);
        const query = new URLSearchParams({ id: data.requestId, origin: data.origin });
        if (data.account) query.set("account", data.account);
        const path = `${data.path}?${query}`;
        if (this.#navigate) this.#navigate(path);
        else this.#pendingApprovalRoute = path;
        return {};
      });

      extensionMessenger.onMessage("tickerNavigationIntentReady", ({ data, sender }) => {
        assertWalletViewSender(sender);
        if (this.#tickerNavigationListener) this.#tickerNavigationListener(data.path);
        else this.#pendingTickerRoute = data.path;
        return {};
      });

      extensionMessenger.onMessage("approvalCompleted", ({ data, sender }) => {
        assertWalletViewSender(sender);
        this.#approvalCompleteListener?.(data.requestId);
        if (this.#navigate) this.#navigate(WalletRoute.HOME);
        else this.#pendingApprovalRoute = WalletRoute.HOME;
        return {};
      });

      extensionMessenger.onMessage("autoEarnDeposited", ({ data, sender }) => {
        try {
          assertWalletViewSender(sender);
        } catch (error) {
          console.error("Rejected auto earn deposit push", error);
          throw error;
        }
        this.#autoEarnDepositListener?.(data.address, data.mints);
        return {};
      });
    }
    static getWalletState(request = {}) {
      return extensionMessenger.sendMessage("getWalletState", request);
    }
    static import(request) {
      return this.decodeFlagged(extensionMessenger.sendMessage("import", request));
    }
    static export(request) {
      return extensionMessenger.sendMessage("export", request);
    }
    static lock(request = {}) {
      return extensionMessenger.sendMessage("lock", request);
    }
    static unlock(request) {
      return extensionMessenger.sendMessage("unlock", request);
    }
    static verifyPassword(request) {
      return extensionMessenger.sendMessage("verifyPassword", request);
    }
    static registerPasskey(request) {
      return extensionMessenger.sendMessage("registerPasskey", request);
    }
    static unlockWithPasskey(request) {
      return extensionMessenger.sendMessage("unlockWithPasskey", request);
    }
    static previewMnemonicImport(request) {
      return extensionMessenger.sendMessage("previewMnemonicImport", request);
    }
    static removePasskey(request) {
      return extensionMessenger.sendMessage("removePasskey", request);
    }
    static registerPasskeyPopup(request) {
      return extensionMessenger.sendMessage("registerPasskeyPopup", request);
    }
    static setBiometricSigning(request) {
      return extensionMessenger.sendMessage("setBiometricSigning", request);
    }
    static connect(request) {
      return extensionMessenger.sendMessage("connect", request);
    }
    static disconnect(request) {
      return extensionMessenger.sendMessage("disconnect", request);
    }
    static signTransactions(request) {
      return this.signFromWallet("signTransactions", request);
    }
    static signMessages(request) {
      return this.signFromWallet("signMessages", request);
    }
    static signFromWallet(type, request) {
      const sign = passphrase => this.decodeFlagged(extensionMessenger.sendMessage(type, passphrase === undefined
        ? request : { ...request, signingPassphrase: passphrase }));
      return request.skipApproval ? signingPassphraseSheet.run(sign) : sign();
    }
    static signOffchainMessage(request) {
      return this.decodeFlagged(extensionMessenger.sendMessage("signOffchainMessage", request));
    }
    static getAccounts(request = {}) {
      return extensionMessenger.sendMessage("getAccounts", request);
    }
    static async approve(request) {
      return extensionMessenger.sendMessage("approve", request);
    }
    static async approveReviewedSignature(id, alert) {
      const request = { id, isApproved: true };
      try {
        await signingPassphraseSheet.run(passphrase => this.approve(passphrase === undefined
          ? request : { ...request, signingPassphrase: passphrase }));
      } catch (error) {
        if (!(error instanceof SigningPromptCancelled)) {
          alert({ title: t("Could not approve signing"), content: t("Review the request and try again.") });
        }
      }
    }
    static async getPendingTransaction(request) {
      return extensionMessenger.sendMessage("getPendingTransaction", request);
    }
    static getPendingMessage(request) {
      return extensionMessenger.sendMessage("getPendingMessage", request);
    }
    static updateUserSettings(request) {
      return extensionMessenger.sendMessage("updateUserSettings", {
        ...request,
        sourceViewMode: viewMode
      });
    }
    static getUserSettings(request = {}) {
      return extensionMessenger.sendMessage("getUserSettings", request);
    }
    static getMetricsIdentity(request = {}) {
      return extensionMessenger.sendMessage("getMetricsIdentity", request);
    }
    static getPopupCache(request) {
      return extensionMessenger.sendMessage("getPopupCache", request);
    }
    static setPopupCache(request) {
      return extensionMessenger.sendMessage("setPopupCache", request);
    }
    static getCachedAccountBalances() {
      return extensionMessenger.sendMessage("getCachedAccountBalances", {});
    }
    static refreshAccountBalances() {
      return extensionMessenger.sendMessage("refreshAccountBalances", {});
    }
    static setCachedAccountBalance(request) {
      return extensionMessenger.sendMessage("setCachedAccountBalance", request);
    }
    static getConnectedApps(request) {
      return extensionMessenger.sendMessage("getConnectedApps", request);
    }
    static removeConnectedApps(request) {
      return extensionMessenger.sendMessage("removeConnectedApps", request);
    }
    static trezorGetAddresses(request) {
      return extensionMessenger.sendMessage("trezor:getAddresses", request);
    }
    static trezorSignTransaction(request) {
      return extensionMessenger.sendMessage("trezor:signTransaction", request);
    }
    static trezorSignOffchainMessage(request) {
      return extensionMessenger.sendMessage("trezor:signOffchainMessage", request);
    }
    static resetLockAlarm(request) {
      return extensionMessenger.sendMessage("resetLockAlarm", request);
    }
    static updatePassword(request) {
      return extensionMessenger.sendMessage("updatePassword", request);
    }
    static factoryReset(request) {
      return extensionMessenger.sendMessage("factoryReset", request);
    }
    static getAutoEarnSettings(request) {
      return extensionMessenger.sendMessage("getAutoEarnSettings", request);
    }
    static upsertAutoEarnSettings(request) {
      return extensionMessenger.sendMessage("upsertAutoEarnSettings", {
        ...request,
        sourceViewMode: viewMode
      });
    }
    static getAutoApproveConfig(request = {}) {
      return extensionMessenger.sendMessage("getAutoApproveConfig", request);
    }
    static setAutoApproveConfig(request) {
      return extensionMessenger.sendMessage("setAutoApproveConfig", {
        ...request,
        sourceViewMode: viewMode
      });
    }
    static listSavedContacts(request = {}) {
      return extensionMessenger.sendMessage("listSavedContacts", request);
    }
    static upsertSavedContact(request) {
      return extensionMessenger.sendMessage("upsertSavedContact", request);
    }
    static deleteSavedContact(request) {
      return extensionMessenger.sendMessage("deleteSavedContact", request);
    }
    static reorderSavedContacts(request) {
      return extensionMessenger.sendMessage("reorderSavedContacts", request);
    }
    static listRecentContacts(request = {}) {
      return extensionMessenger.sendMessage("listRecentContacts", request);
    }
    static upsertRecentContact(request) {
      return extensionMessenger.sendMessage("upsertRecentContact", request);
    }
    static deleteRecentContact(request) {
      return extensionMessenger.sendMessage("deleteRecentContact", request);
    }
    static getRecentRecipientsCursor(request) {
      return extensionMessenger.sendMessage("getRecentRecipientsCursor", request);
    }
    static recordRecentRecipients(request) {
      return extensionMessenger.sendMessage("recordRecentRecipients", request);
    }
    static listGlobalSearchHistory(request = {}) {
      return extensionMessenger.sendMessage("listGlobalSearchHistory", request);
    }
    static upsertGlobalSearchHistory(request) {
      return extensionMessenger.sendMessage("upsertGlobalSearchHistory", request);
    }
    static resetGlobalSearchHistory(request = {}) {
      return extensionMessenger.sendMessage("resetGlobalSearchHistory", request);
    }
    static getSearchVerifiedOnly(request = {}) {
      return extensionMessenger.sendMessage("getSearchVerifiedOnly", request);
    }
    static setSearchVerifiedOnly(request) {
      return extensionMessenger.sendMessage("setSearchVerifiedOnly", {
        ...request,
        sourceViewMode: viewMode
      });
    }
    static getTriggerAuthToken(request) {
      return extensionMessenger.sendMessage("getTriggerAuthToken", request);
    }
    static setTriggerAuthToken(request) {
      return extensionMessenger.sendMessage("setTriggerAuthToken", request);
    }
    static clearTriggerAuthToken(request) {
      return extensionMessenger.sendMessage("clearTriggerAuthToken", request);
    }
    static isTriggerVaultRegistered(request) {
      return extensionMessenger.sendMessage("isTriggerVaultRegistered", request);
    }
    static markTriggerVaultRegistered(request) {
      return extensionMessenger.sendMessage("markTriggerVaultRegistered", request);
    }
    static screenAddresses(request) {
      return extensionMessenger.sendMessage("screenAddresses", request);
    }
    static registerNavigate(listener) {
      this.#navigate = listener;
      if (this.#pendingApprovalRoute) {
        listener(this.#pendingApprovalRoute);
        this.#pendingApprovalRoute = null;
      }
    }
    static unregisterNavigate() {
      this.#navigate = null;
    }
    static registerAutoEarnDeposited(listener) {
      this.#autoEarnDepositListener = listener;
    }
    static unregisterAutoEarnDeposited() {
      this.#autoEarnDepositListener = null;
    }
    static onTickerNavigationIntentReady(listener) {
      this.#tickerNavigationListener = listener;
      if (this.#pendingTickerRoute) {
        const route = this.#pendingTickerRoute;
        this.#pendingTickerRoute = null;
        listener(route);
      }
    }
    static onAccountListChanged(listener) {
      this.#accountListListener = listener;
    }
    static registerAddressFlagged(listener) {
      this.#addressFlaggedListener = listener;
    }
    static unregisterAddressFlagged() {
      this.#addressFlaggedListener = null;
    }
    static notifyAddressFlagged(address) {
      this.#addressFlaggedListener?.(address);
    }
    static async decodeFlagged(response) {
      try {
        return await response;
      } catch (error) {
        const flagged = AddressFlaggedError.from(error);
        if (flagged) this.notifyAddressFlagged(flagged.address);
        throw flagged ?? error;
      }
    }
    static onWalletLockStateChanged(listener) {
      this.#lockStateListener = listener;
    }
    static onApprovalCompleted(listener) {
      this.#approvalCompleteListener = listener;
    }
  };
}
