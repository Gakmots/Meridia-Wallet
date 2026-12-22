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
    const site = Object.keys(TickerSitePatterns).find(r => TickerSitePatterns[r].test(sender.url ?? ""));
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
    RuntimeMessenger.onMessage("connect", ({
      data: request,
      sender
    }) => WalletService.connect(request, this.authenticateWalletRequest(request, sender)));
    RuntimeMessenger.onMessage("disconnect", ({
      data: request,
      sender
    }) => (this.authenticateWalletRequest(request, sender), WalletService.disconnect(request)));
    RuntimeMessenger.onMessage("signMessages", ({
      data: request,
      sender
    }) => WalletService.signMessages(request, this.authenticateWalletRequest(request, sender)));
    RuntimeMessenger.onMessage("signOffchainMessage", ({
      data: request,
      sender
    }) => WalletService.signOffchainMessage(request, this.authenticateWalletRequest(request, sender)));
    RuntimeMessenger.onMessage("signTransactions", ({
      data: request,
      sender
    }) => WalletService.signTransactions(request, this.authenticateWalletRequest(request, sender)));
    RuntimeMessenger.onMessage("signAndSendTransactions", ({
      data: request,
      sender
    }) => WalletService.signAndSendTransactions(request, this.authenticateWalletRequest(request, sender)));
    RuntimeMessenger.onMessage("signIn", ({
      data: request,
      sender
    }) => WalletService.signIn(request, this.authenticateWalletRequest(request, sender)));
    RuntimeMessenger.onMessage("getWalletState", ({
      data: request,
      sender
    }) => (requireExtensionPage(sender), WalletService.getWalletState(request)));
    RuntimeMessenger.onMessage("previewMnemonicImport", ({
      data: request,
      sender
    }) => (requireExtensionPage(sender), WalletService.previewMnemonicImport(request)));
    RuntimeMessenger.onMessage("import", async ({
      data: request,
      sender
    }) => {
      requireExtensionPage(sender);
      const r = await WalletService.import(request);
      return ApprovalWindowManager.notifyAccountListChanged(), r;
    });
    RuntimeMessenger.onMessage("export", ({
      data: request,
      sender
    }) => (requireExtensionPage(sender), WalletService.export(request)));
    RuntimeMessenger.onMessage("lock", ({
      data: request,
      sender
    }) => (requireExtensionPage(sender), WalletService.lock(request)));
    RuntimeMessenger.onMessage("unlock", ({
      data: request,
      sender
    }) => (requireExtensionPage(sender), WalletService.unlock(request)));
    RuntimeMessenger.onMessage("verifyPassword", ({
      data: request,
      sender
    }) => (requireExtensionPage(sender), WalletService.verifyPassword(request)));
    RuntimeMessenger.onMessage("registerPasskey", ({
      data: request,
      sender
    }) => (requireExtensionPage(sender), WalletService.registerPasskey(request)));
    RuntimeMessenger.onMessage("unlockWithPasskey", ({
      data: request,
      sender
    }) => (requireExtensionPage(sender), WalletService.unlockWithPasskey(request)));
    RuntimeMessenger.onMessage("removePasskey", ({
      data: request,
      sender
    }) => (requireExtensionPage(sender), WalletService.removePasskey(request)));
    RuntimeMessenger.onMessage("registerPasskeyPopup", ({
      data: request,
      sender
    }) => (requireExtensionPage(sender), WalletService.registerPasskeyViaPopup(request)));
    RuntimeMessenger.onMessage("setBiometricSigning", ({ data, sender }) => {
      requireExtensionPage(sender);
      return WalletService.setBiometricSigning(data);
    });
    RuntimeMessenger.onMessage("getAccounts", ({
      data: request,
      sender
    }) => (requireExtensionPage(sender), WalletService.getAccounts(request)));
    RuntimeMessenger.onMessage("getPendingTransaction", ({
      data: request,
      sender
    }) => (requireExtensionPage(sender), WalletService.getPendingTransaction(request)));
    RuntimeMessenger.onMessage("getPendingMessage", ({
      data: request,
      sender
    }) => (requireExtensionPage(sender), WalletService.getPendingMessage(request)));
    RuntimeMessenger.onMessage("updateUserSettings", ({
      data: request,
      sender
    }) => (requireExtensionPage(sender), WalletService.updateUserSettings(request)));
    RuntimeMessenger.onMessage("getUserSettings", ({
      data: request,
      sender
    }) => (requireExtensionPage(sender), WalletService.getUserSettings(request)));
    RuntimeMessenger.onMessage("getContentSettings", async ({
      sender
    }) => {
      requireExtensionSender(sender);
      const {
        phantomCompat: n,
        tickerWidget: r,
        tickerDisabledSites: s
      } = await WalletService.getUserSettings({});
      return {
        phantomCompat: n,
        tickerWidget: r,
        tickerDisabledSites: s
      };
    });
    RuntimeMessenger.onMessage("getMetricsIdentity", ({
      data: request,
      sender
    }) => (requireExtensionPage(sender), WalletService.getMetricsIdentity(request)));
    RuntimeMessenger.onMessage("getPopupCache", ({
      data: request,
      sender
    }) => (requireExtensionPage(sender), WalletService.getPopupCache(request)));
    RuntimeMessenger.onMessage("setPopupCache", ({
      data: request,
      sender
    }) => (requireExtensionPage(sender), WalletService.setPopupCache(request)));
    RuntimeMessenger.onMessage("getCachedAccountBalances", ({
      sender
    }) => (requireExtensionPage(sender), WalletService.getCachedAccountBalances()));
    RuntimeMessenger.onMessage("refreshAccountBalances", ({
      sender
    }) => (requireExtensionPage(sender), WalletService.refreshAccountBalances()));
    RuntimeMessenger.onMessage("setCachedAccountBalance", ({
      data: request,
      sender
    }) => (requireExtensionPage(sender), WalletService.setCachedAccountBalance(request)));
    RuntimeMessenger.onMessage("getConnectedApps", ({
      data: request,
      sender
    }) => (requireExtensionPage(sender), WalletService.getConnectedApps(request)));
    RuntimeMessenger.onMessage("removeConnectedApps", ({
      data: request,
      sender
    }) => (requireExtensionPage(sender), WalletService.removeConnectedApps(request)));
    RuntimeMessenger.onMessage("listSavedContacts", ({
      sender
    }) => (requireExtensionPage(sender), WalletService.listSavedContacts()));
    RuntimeMessenger.onMessage("upsertSavedContact", ({
      data: request,
      sender
    }) => (requireExtensionPage(sender), WalletService.upsertSavedContact(request)));
    RuntimeMessenger.onMessage("deleteSavedContact", ({
      data: request,
      sender
    }) => (requireExtensionPage(sender), WalletService.deleteSavedContact(request)));
    RuntimeMessenger.onMessage("reorderSavedContacts", ({
      data: request,
      sender
    }) => (requireExtensionPage(sender), WalletService.reorderSavedContacts(request)));
    RuntimeMessenger.onMessage("listRecentContacts", ({
      sender
    }) => (requireExtensionPage(sender), WalletService.listRecentContacts()));
    RuntimeMessenger.onMessage("upsertRecentContact", ({
      data: request,
      sender
    }) => (requireExtensionPage(sender), WalletService.upsertRecentContact(request)));
    RuntimeMessenger.onMessage("deleteRecentContact", ({
      data: request,
      sender
    }) => (requireExtensionPage(sender), WalletService.deleteRecentContact(request)));
    RuntimeMessenger.onMessage("getRecentRecipientsCursor", ({
      data: request,
      sender
    }) => (requireExtensionPage(sender), WalletService.getRecentRecipientsCursor(request)));
    RuntimeMessenger.onMessage("recordRecentRecipients", ({
      data: request,
      sender
    }) => (requireExtensionPage(sender), WalletService.recordRecentRecipients(request)));
    RuntimeMessenger.onMessage("listGlobalSearchHistory", ({
      sender
    }) => (requireExtensionPage(sender), WalletService.listGlobalSearchHistory()));
    RuntimeMessenger.onMessage("upsertGlobalSearchHistory", ({
      data: request,
      sender
    }) => (requireExtensionPage(sender), WalletService.upsertGlobalSearchHistory(request)));
    RuntimeMessenger.onMessage("resetGlobalSearchHistory", ({
      sender
    }) => (requireExtensionPage(sender), WalletService.resetGlobalSearchHistory()));
    RuntimeMessenger.onMessage("getSearchVerifiedOnly", ({
      data: request,
      sender
    }) => (requireExtensionPage(sender), WalletService.getSearchVerifiedOnly(request)));
    RuntimeMessenger.onMessage("setSearchVerifiedOnly", ({
      data: request,
      sender
    }) => (requireExtensionPage(sender), WalletService.setSearchVerifiedOnly(request)));
    RuntimeMessenger.onMessage("getTriggerAuthToken", ({
      data: request,
      sender
    }) => (requireExtensionPage(sender), WalletService.getTriggerAuthToken(request)));
    RuntimeMessenger.onMessage("setTriggerAuthToken", ({
      data: request,
      sender
    }) => (requireExtensionPage(sender), WalletService.setTriggerAuthToken(request)));
    RuntimeMessenger.onMessage("clearTriggerAuthToken", ({
      data: request,
      sender
    }) => (requireExtensionPage(sender), WalletService.clearTriggerAuthToken(request)));
    RuntimeMessenger.onMessage("isTriggerVaultRegistered", ({
      data: request,
      sender
    }) => (requireExtensionPage(sender), WalletService.isTriggerVaultRegistered(request)));
    RuntimeMessenger.onMessage("markTriggerVaultRegistered", ({
      data: request,
      sender
    }) => (requireExtensionPage(sender), WalletService.markTriggerVaultRegistered(request)));
    RuntimeMessenger.onMessage("screenAddresses", async ({
      data: request,
      sender
    }) => (requireExtensionPage(sender), {
      flagged: await AddressScreening.screen(request.addresses)
    }));
    RuntimeMessenger.onMessage("trezor:getAddresses", ({
      data: request,
      sender
    }) => (requireExtensionPage(sender), WalletService.trezorGetAddresses(request)));
    RuntimeMessenger.onMessage("trezor:signTransaction", ({
      data: request,
      sender
    }) => (requireExtensionPage(sender), WalletService.trezorSignTransaction(request)));
    RuntimeMessenger.onMessage("trezor:signOffchainMessage", ({
      data: request,
      sender
    }) => (requireExtensionPage(sender), WalletService.trezorSignOffchainMessage(request)));
    RuntimeMessenger.onMessage("resetLockAlarm", ({
      data: request,
      sender
    }) => (requireExtensionPage(sender), WalletService.resetLockAlarm(request)));
    RuntimeMessenger.onMessage("updatePassword", ({
      data: request,
      sender
    }) => (requireExtensionPage(sender), WalletService.updatePassword(request)));
    RuntimeMessenger.onMessage("factoryReset", ({
      data: request,
      sender
    }) => (requireExtensionPage(sender), WalletService.factoryReset(request)));
    RuntimeMessenger.onMessage("getAutoEarnSettings", ({
      data: request,
      sender
    }) => (requireExtensionPage(sender), WalletService.getAutoEarnSettings(request)));
    RuntimeMessenger.onMessage("upsertAutoEarnSettings", ({
      data: request,
      sender
    }) => (requireExtensionPage(sender), WalletService.upsertAutoEarnSettings(request)));
    RuntimeMessenger.onMessage("getAutoApproveConfig", ({
      data: request,
      sender
    }) => (requireExtensionPage(sender), WalletService.getAutoApproveConfig(request)));
    RuntimeMessenger.onMessage("setAutoApproveConfig", ({
      data: request,
      sender
    }) => (requireExtensionPage(sender), WalletService.setAutoApproveConfig(request)));
    RuntimeMessenger.onMessage("openTickerWidget", ({
      data: request,
      sender
    }) => (this.assertIsTickerSite(sender), WalletService.openTickerWidget(request, sender.tab?.windowId)));
    RuntimeMessenger.onMessage("recordTickerWidgetMetric", ({
      data: request,
      sender
    }) => (this.assertIsTickerSite(sender), this.assertTickerMetricEvent(request.event), WalletMetrics.recordTickerWidgetMetric(request, this.parseUrl(sender.url).hostname)));
    RuntimeMessenger.onMessage("updateTickerSettings", ({
      data: request,
      sender
    }) => (this.assertIsTickerSite(sender), WalletService.updateTickerSettings(request, this.getSenderTickerSite(sender))));
    RuntimeMessenger.onMessage("cmcIndex:get", async ({
      sender
    }) => (this.assertIsTickerSite(sender), this.assertIsCoinMarketCap(sender), {
      rows: await CoinMarketCapIndex.get()
    }));
    RuntimeMessenger.onMessage("cmcIndex:put", async ({
      data: request,
      sender
    }) => {
      if (this.assertIsTickerSite(sender), this.assertIsCoinMarketCap(sender), !Array.isArray(request?.rows) || request.rows.some(r => !Array.isArray(r) || r.length !== 2 || typeof r[0] != "string" || !Array.isArray(r[1]) || r[1].some(s => typeof s != "string"))) throw new Error("invalid CMC index");
      return {
        rows: await CoinMarketCapIndex.put(request)
      };
    });
    RuntimeMessenger.onMessage("datapi:search", async ({
      data: request,
      sender
    }) => {
      if (this.assertIsTickerSite(sender), typeof request?.query != "string") throw new Error("invalid datapi request");
      const r = request.detail === "full",
        s = request.query.split(",").every(isSolanaAddress),
        i = {
          query: request.query,
          limit: r ? "8" : request.sortBy === "stocks" ? "5" : "1",
          ...(!s && {
            searchFields: "symbol"
          }),
          ...(request.filters === "verified" && {
            filters: request.filters
          }),
          ...(request.sortBy === "stocks" && {
            sortBy: request.sortBy
          })
        };
      return {
        tokens: await this.#assetSearch.load(i, r ? FAST_SEARCH_TTL : ASSET_SEARCH_TTL, () => this.#searchConcurrency.runExclusive(() => DataApi.search(i, {
          throwHttpErrors: !0,
          retry: r ? {
            limit: 2,
            statusCodes: []
          } : 0
        }), 1, r ? SHIELD_CHECK.FULL : SHIELD_CHECK.EXISTS))
      };
    });
    RuntimeMessenger.onMessage("datapi:getChart", ({
      data: request,
      sender
    }) => {
      if (this.assertIsTickerSite(sender), typeof request?.mint != "string" || !isSolanaAddress(request.mint)) throw new Error("invalid datapi request");
      return DataApi.getChart({
        mint: request.mint,
        interval: "5_MINUTE",
        candles: 288,
        type: "price",
        to: Date.now()
      });
    });
    RuntimeMessenger.onMessage("datapi:getShield", ({
      data: request,
      sender
    }) => {
      if (this.assertIsTickerSite(sender), !Array.isArray(request?.addresses) || !request.addresses.every(r => typeof r == "string" && isSolanaAddress(r))) throw new Error("invalid datapi request");
      return DataApi.getShield(request.addresses);
    });
    RuntimeMessenger.onMessage("datapi:getRwa", ({
      data: request,
      sender
    }) => {
      if (this.assertIsTickerSite(sender), typeof request?.symbol != "string" || !TickerSymbolPattern.test(request.symbol)) throw new Error("invalid datapi request");
      return this.#rwaCache.load(request.symbol.toLowerCase(), RWA_CACHE_TTL_MS, () => DataApi.getRwa(request.symbol));
    });
    RuntimeMessenger.onMessage("jupiter:getStockIssuers", ({
      sender
    }) => (this.assertIsTickerSite(sender), this.#stockIssuers.load("issuers", STOCK_ISSUERS_TTL_MS, fetchStockIssuers)));
  }
}

export { BackgroundMessenger };
