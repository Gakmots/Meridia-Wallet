import { extensionBrowser } from "../runtime/browser.js";
import { isSolanaAddress } from "../runtime/extension-and-solana.js";
import {
  isTickerSite, requireExtensionSender, isTickerTab, TickerSitePatterns, TickerSymbolPattern, RWA_CACHE_TTL_MS, requireExtensionPage,
} from "../services/site-policy.js";
import { WalletMetrics } from "../services/transaction-risk-and-telemetry.js";
import { AddressScreening } from "../services/address-screening.js";
import { DataApi } from "../services/datapi.js";
import { RuntimeMessenger } from "./runtime-messenger.js";
import { ApprovalWindowManager, CoinMarketCapIndex } from "../wallet/account-and-request-state.js";
import { fetchStockIssuers, STOCK_ISSUERS_TTL_MS } from "../services/stock-issuers.js";
import { AssetSearchCache, ExpiringRequestCache } from "./ticker-request-cache.js";
import { WalletService } from "../wallet/wallet-service.js";
import { Semaphore } from "../vendor/concurrency.js";
import { authorizeWalletRequest } from "../wallet-policy.js";

const ASSET_SEARCH_TTL = 60000;
const FAST_SEARCH_TTL = 10000;
const ASSET_SEARCH_CACHE_CAPACITY = 300;
const RWA_CACHE_CAPACITY = 100;
const MAX_CONCURRENT_SEARCHES = 8;
const SHIELD_CHECK = { FULL: 1, EXISTS: 0 };
class BackgroundMessenger {
  static #assetSearch = new AssetSearchCache(ASSET_SEARCH_CACHE_CAPACITY);
  static #rwaCache = new ExpiringRequestCache(RWA_CACHE_CAPACITY);
  static #searchConcurrency = new Semaphore(MAX_CONCURRENT_SEARCHES);
  static #stockIssuers = new ExpiringRequestCache(1);
  static assertIsTickerSite(sender) {
    requireExtensionSender(sender);
    if (!isTickerSite(sender.url) || !isTickerTab(sender.tab?.url) || sender.frameId !== 0) throw new Error("unauthorized");
  }
  static assertIsCoinMarketCap(sender) {
    const url = sender?.url;
    if (!url || !TickerSitePatterns.coinMarketCap.test(url)) throw new Error("unauthorized");
  }
  static assertTickerMetricEvent(event) {
    if (event !== "hovered" && event !== "clicked" && event !== "opened" && event !== "cta_clicked" && event !== "popover_result" && event !== "popover_interaction") throw new Error("invalid ticker metric event");
  }
  static parseUrl(url) {
    try {
      return new URL(url);
    } catch {
      throw new Error("unauthorized");
    }
  }
  static getSenderTickerSite(sender) {
    const site = Object.keys(TickerSitePatterns).find(name => TickerSitePatterns[name].test(sender.url ?? ""));
    if (!site) throw new Error("unauthorized");
    return site;
  }
  static authenticateWalletRequest(request, sender) {
    return authorizeWalletRequest(request, sender, extensionBrowser.runtime);
  }
  static init() {
    this.#assetSearch = new AssetSearchCache(ASSET_SEARCH_CACHE_CAPACITY);
    this.#rwaCache = new ExpiringRequestCache(RWA_CACHE_CAPACITY);
    this.#searchConcurrency = new Semaphore(MAX_CONCURRENT_SEARCHES);
    this.#stockIssuers = new ExpiringRequestCache(1);
    RuntimeMessenger.onMessage("connect", ({ data: request, sender }) => WalletService.connect(request, this.authenticateWalletRequest(request, sender)));
    RuntimeMessenger.onMessage("disconnect", ({ data: request, sender }) => {
      this.authenticateWalletRequest(request, sender);
      return WalletService.disconnect(request);
    });
    RuntimeMessenger.onMessage("signMessages", ({ data: request, sender }) => WalletService.signMessages(request, this.authenticateWalletRequest(request, sender)));
    RuntimeMessenger.onMessage("signOffchainMessage", ({ data: request, sender }) => WalletService.signOffchainMessage(request, this.authenticateWalletRequest(request, sender)));
    RuntimeMessenger.onMessage("signTransactions", ({ data: request, sender }) => WalletService.signTransactions(request, this.authenticateWalletRequest(request, sender)));
    RuntimeMessenger.onMessage("signAndSendTransactions", ({ data: request, sender }) => WalletService.signAndSendTransactions(request, this.authenticateWalletRequest(request, sender)));
    RuntimeMessenger.onMessage("signIn", ({ data: request, sender }) => WalletService.signIn(request, this.authenticateWalletRequest(request, sender)));
    const fromPage = (type, handle) => RuntimeMessenger.onMessage(type, ({ data, sender }) => {
      requireExtensionPage(sender);
      return handle(data);
    });

    fromPage("getWalletState", request => WalletService.getWalletState(request));
    fromPage("previewMnemonicImport", request => WalletService.previewMnemonicImport(request));
    RuntimeMessenger.onMessage("import", async ({ data: request, sender }) => {
      requireExtensionPage(sender);
      const imported = await WalletService.import(request);
      void ApprovalWindowManager.notifyAccountListChanged();
      return imported;
    });
    fromPage("export", request => WalletService.export(request));
    fromPage("lock", request => WalletService.lock(request));
    fromPage("unlock", request => WalletService.unlock(request));
    fromPage("verifyPassword", request => WalletService.verifyPassword(request));
    fromPage("registerPasskey", request => WalletService.registerPasskey(request));
    fromPage("unlockWithPasskey", request => WalletService.unlockWithPasskey(request));
    fromPage("removePasskey", request => WalletService.removePasskey(request));
    fromPage("registerPasskeyPopup", request => WalletService.registerPasskeyViaPopup(request));
    RuntimeMessenger.onMessage("setBiometricSigning", ({ data, sender }) => {
      requireExtensionPage(sender);
      return WalletService.setBiometricSigning(data);
    });
    fromPage("getAccounts", request => WalletService.getAccounts(request));
    fromPage("getPendingTransaction", request => WalletService.getPendingTransaction(request));
    fromPage("getPendingMessage", request => WalletService.getPendingMessage(request));
    fromPage("updateUserSettings", request => WalletService.updateUserSettings(request));
    fromPage("getUserSettings", request => WalletService.getUserSettings(request));
    RuntimeMessenger.onMessage("getContentSettings", async ({ sender }) => {
      requireExtensionSender(sender);
      const { phantomCompat, tickerWidget, tickerDisabledSites } = await WalletService.getUserSettings({});
      return { phantomCompat, tickerWidget, tickerDisabledSites };
    });
    fromPage("getMetricsIdentity", request => WalletService.getMetricsIdentity(request));
    fromPage("getPopupCache", request => WalletService.getPopupCache(request));
    fromPage("setPopupCache", request => WalletService.setPopupCache(request));
    fromPage("getCachedAccountBalances", () => WalletService.getCachedAccountBalances());
    fromPage("refreshAccountBalances", () => WalletService.refreshAccountBalances());
    fromPage("setCachedAccountBalance", request => WalletService.setCachedAccountBalance(request));
    fromPage("getConnectedApps", request => WalletService.getConnectedApps(request));
    fromPage("removeConnectedApps", request => WalletService.removeConnectedApps(request));
    fromPage("listSavedContacts", () => WalletService.listSavedContacts());
    fromPage("upsertSavedContact", request => WalletService.upsertSavedContact(request));
    fromPage("deleteSavedContact", request => WalletService.deleteSavedContact(request));
    fromPage("reorderSavedContacts", request => WalletService.reorderSavedContacts(request));
    fromPage("listRecentContacts", () => WalletService.listRecentContacts());
    fromPage("upsertRecentContact", request => WalletService.upsertRecentContact(request));
    fromPage("deleteRecentContact", request => WalletService.deleteRecentContact(request));
    fromPage("getRecentRecipientsCursor", request => WalletService.getRecentRecipientsCursor(request));
    fromPage("recordRecentRecipients", request => WalletService.recordRecentRecipients(request));
    fromPage("listGlobalSearchHistory", () => WalletService.listGlobalSearchHistory());
    fromPage("upsertGlobalSearchHistory", request => WalletService.upsertGlobalSearchHistory(request));
    fromPage("resetGlobalSearchHistory", () => WalletService.resetGlobalSearchHistory());
    fromPage("getSearchVerifiedOnly", request => WalletService.getSearchVerifiedOnly(request));
    fromPage("setSearchVerifiedOnly", request => WalletService.setSearchVerifiedOnly(request));
    fromPage("getTriggerAuthToken", request => WalletService.getTriggerAuthToken(request));
    fromPage("setTriggerAuthToken", request => WalletService.setTriggerAuthToken(request));
    fromPage("clearTriggerAuthToken", request => WalletService.clearTriggerAuthToken(request));
    fromPage("isTriggerVaultRegistered", request => WalletService.isTriggerVaultRegistered(request));
    fromPage("markTriggerVaultRegistered", request => WalletService.markTriggerVaultRegistered(request));
    RuntimeMessenger.onMessage("screenAddresses", async ({ data: request, sender }) => {
      requireExtensionPage(sender);
      return { flagged: await AddressScreening.screen(request.addresses) };
    });
    fromPage("trezor:getAddresses", request => WalletService.trezorGetAddresses(request));
    fromPage("trezor:signTransaction", request => WalletService.trezorSignTransaction(request));
    fromPage("trezor:signOffchainMessage", request => WalletService.trezorSignOffchainMessage(request));
    fromPage("resetLockAlarm", request => WalletService.resetLockAlarm(request));
    fromPage("updatePassword", request => WalletService.updatePassword(request));
    fromPage("factoryReset", request => WalletService.factoryReset(request));
    fromPage("getAutoEarnSettings", request => WalletService.getAutoEarnSettings(request));
    fromPage("upsertAutoEarnSettings", request => WalletService.upsertAutoEarnSettings(request));
    fromPage("getAutoApproveConfig", request => WalletService.getAutoApproveConfig(request));
    fromPage("setAutoApproveConfig", request => WalletService.setAutoApproveConfig(request));
    RuntimeMessenger.onMessage("openTickerWidget", ({ data: request, sender }) => {
      this.assertIsTickerSite(sender);
      return WalletService.openTickerWidget(request, sender.tab?.windowId);
    });
    RuntimeMessenger.onMessage("recordTickerWidgetMetric", ({ data: request, sender }) => {
      this.assertIsTickerSite(sender);
      this.assertTickerMetricEvent(request.event);
      return WalletMetrics.recordTickerWidgetMetric(request, this.parseUrl(sender.url).hostname);
    });
    RuntimeMessenger.onMessage("updateTickerSettings", ({ data: request, sender }) => {
      this.assertIsTickerSite(sender);
      return WalletService.updateTickerSettings(request, this.getSenderTickerSite(sender));
    });
    RuntimeMessenger.onMessage("cmcIndex:get", async ({ sender }) => {
      this.assertIsTickerSite(sender);
      this.assertIsCoinMarketCap(sender);
      return { rows: await CoinMarketCapIndex.get() };
    });
    RuntimeMessenger.onMessage("cmcIndex:put", async ({ data: request, sender }) => {
      this.assertIsTickerSite(sender);
      this.assertIsCoinMarketCap(sender);
      const validRow = row => Array.isArray(row) && row.length === 2 && typeof row[0] === "string"
        && Array.isArray(row[1]) && row[1].every(value => typeof value === "string");
      if (!Array.isArray(request?.rows) || !request.rows.every(validRow)) throw new Error("invalid CMC index");
      return {
        rows: await CoinMarketCapIndex.put(request)
      };
    });
    RuntimeMessenger.onMessage("datapi:search", async ({ data: request, sender }) => {
      this.assertIsTickerSite(sender);
      if (typeof request?.query != "string") throw new Error("invalid datapi request");
      const full = request.detail === "full";
      const addressesOnly = request.query.split(",").every(isSolanaAddress);
      const params = {
        query: request.query,
        limit: full ? "8" : request.sortBy === "stocks" ? "5" : "1",
        ...(!addressesOnly && { searchFields: "symbol" }),
        ...(request.filters === "verified" && { filters: request.filters }),
        ...(request.sortBy === "stocks" && { sortBy: request.sortBy }),
      };
      const priority = full ? SHIELD_CHECK.FULL : SHIELD_CHECK.EXISTS;
      const load = () => DataApi.search(params, {
        throwHttpErrors: true,
        retry: full ? { limit: 2, statusCodes: [] } : 0,
      });
      const ttl = full ? FAST_SEARCH_TTL : ASSET_SEARCH_TTL;
      const tokens = await this.#assetSearch.load(params, ttl, () => this.#searchConcurrency.runExclusive(load, 1, priority));
      return { tokens };
    });
    RuntimeMessenger.onMessage("datapi:getChart", ({ data: request, sender }) => {
      this.assertIsTickerSite(sender);
      if (typeof request?.mint != "string" || !isSolanaAddress(request.mint)) throw new Error("invalid datapi request");
      return DataApi.getChart({
        mint: request.mint,
        interval: "5_MINUTE",
        candles: 288,
        type: "price",
        to: Date.now()
      });
    });
    RuntimeMessenger.onMessage("datapi:getShield", ({ data: request, sender }) => {
      this.assertIsTickerSite(sender);
      if (!Array.isArray(request?.addresses) || !request.addresses.every(address => typeof address === "string" && isSolanaAddress(address))) throw new Error("invalid datapi request");
      return DataApi.getShield(request.addresses);
    });
    RuntimeMessenger.onMessage("datapi:getRwa", ({ data: request, sender }) => {
      this.assertIsTickerSite(sender);
      if (typeof request?.symbol != "string" || !TickerSymbolPattern.test(request.symbol)) throw new Error("invalid datapi request");
      return this.#rwaCache.load(request.symbol.toLowerCase(), RWA_CACHE_TTL_MS, () => DataApi.getRwa(request.symbol));
    });
    RuntimeMessenger.onMessage("jupiter:getStockIssuers", ({ sender }) => {
      this.assertIsTickerSite(sender);
      return this.#stockIssuers.load("issuers", STOCK_ISSUERS_TTL_MS, fetchStockIssuers);
    });
  }
}

export { BackgroundMessenger };
