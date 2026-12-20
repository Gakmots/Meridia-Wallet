export function createWalletBridge({
  browser, windowMessenger, runtimeMessenger, assertBackgroundSender,
  checkWindowMessage, namespace, extensionOnlyFields,
}) {
  const RELOAD_PROMPT_INTERVAL_MS = 1e3;
  let lastReloadPromptAt = 0;
  const offerReload = () => {
    if (window !== window.top) return;
    if (document.visibilityState === "hidden") {
      document.addEventListener("visibilitychange", offerReload, {
        once: !0
      });
      return;
    }
    if (Date.now() - lastReloadPromptAt < RELOAD_PROMPT_INTERVAL_MS) return;
    const t = window.confirm("Meridia Wallet was updated or reloaded, so this page can no longer sign or send transactions. Reload it now?");
    lastReloadPromptAt = Date.now(), t && window.location.reload();
  };
  return class WalletBridge {
    static init() {
      window.addEventListener("message", event => {
        if (checkWindowMessage(event, window, window.location.origin, namespace) === "block") {
          event.stopImmediatePropagation();
        }
      }, { capture: true });

      const walletMessages = [
        "connect", "disconnect", "signAndSendTransactions", "signTransactions",
        "signMessages", "signOffchainMessage", "signIn",
      ];
      for (const type of walletMessages) {
        windowMessenger.onMessage(type, async ({ data: request }) => {
          if (request.origin !== window.location.origin) {
            alert(`WARNING: MALICIOUS SITE DETECTED!

The website at ${window.location.origin} attempted to impersonate another origin and is deemed as malicious. All pending actions will be cancelled.

If you think this is a mistake, please reach out to Jupiter.`);
            throw new Error("Malicious site detected");
          }
          request.origin = window.location.origin;
          extensionOnlyFields.forEach(field => {
            if (field in request) delete request[field];
          });
          try {
            return await runtimeMessenger.sendMessage(type, request);
          } catch (error) {
            if (browser.runtime.id == null) offerReload();
            throw error;
          }
        });
      }

      runtimeMessenger.onMessage("accountChanged", ({ data, sender }) => {
        assertBackgroundSender(sender);
        return windowMessenger.sendMessage("accountChanged", data);
      });
      windowMessenger.onMessage("ping", async () => ({}));
      windowMessenger.onMessage("getPhantomCompatSetting", async () => {
        const { phantomCompat } = await this.getContentSettings();
        return { enabled: phantomCompat };
      });
    }

    static getContentSettings(request = {}) {
      return runtimeMessenger.sendMessage("getContentSettings", request);
    }

    static updateTickerSettings(request) {
      return runtimeMessenger.sendMessage("updateTickerSettings", request);
    }

    static openTickerWidget(request) {
      return runtimeMessenger.sendMessage("openTickerWidget", request);
    }

    static recordTickerWidgetMetric(request) {
      return runtimeMessenger.sendMessage("recordTickerWidgetMetric", request);
    }

    static datapiSearch(request) {
      return runtimeMessenger.sendMessage("datapi:search", request);
    }

    static cmcIndexGet(request = {}) {
      return runtimeMessenger.sendMessage("cmcIndex:get", request);
    }

    static cmcIndexPut(request) {
      return runtimeMessenger.sendMessage("cmcIndex:put", request);
    }

    static datapiGetChart(request) {
      return runtimeMessenger.sendMessage("datapi:getChart", request);
    }

    static datapiGetShield(request) {
      return runtimeMessenger.sendMessage("datapi:getShield", request);
    }

    static datapiGetRwa(request) {
      return runtimeMessenger.sendMessage("datapi:getRwa", request);
    }

    static jupiterGetStockIssuers(request = {}) {
      return runtimeMessenger.sendMessage("jupiter:getStockIssuers", request);
    }
  };
}
