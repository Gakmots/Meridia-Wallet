import {
  WALLET_MESSAGE_NAMESPACE, checkWalletWindowMessage, createWindowMessenger,
} from "../shared/window-messaging.js";

  const WindowMessenger = createWindowMessenger({
      namespace: WALLET_MESSAGE_NAMESPACE
    }),
    RELOAD_PROMPT_INTERVAL_MS = 1e3;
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
    },
    PING_TIMEOUT_MS = 2e3;
export class ProviderMessenger {
    static #accountChangedListener = null;

    static init() {
      window.addEventListener("message", event => {
        if (checkWalletWindowMessage(event, window, window.location.origin, WALLET_MESSAGE_NAMESPACE) === "block") {
          event.stopImmediatePropagation();
        }
      }, { capture: true });

      WindowMessenger.onMessage("accountChanged", async ({ data }) => {
        this.#accountChangedListener?.(data);
        return {};
      });
    }

    static async #sendWalletRequest(type, request) {
      try {
        await Promise.race([
          WindowMessenger.sendMessage("ping", {}),
          new Promise((resolve, reject) => {
            setTimeout(() => reject(new Error("Jupiter extension can't be reached. Reload the page to continue.")), PING_TIMEOUT_MS);
          }),
        ]);
      } catch (error) {
        offerReload();
        throw error;
      }
      return WindowMessenger.sendMessage(type, request);
    }

    static connect(request) {
      return this.#sendWalletRequest("connect", request);
    }

    static disconnect(request) {
      return this.#sendWalletRequest("disconnect", request);
    }

    static signTransactions(request) {
      return this.#sendWalletRequest("signTransactions", request);
    }

    static signAndSendTransactions(request) {
      return this.#sendWalletRequest("signAndSendTransactions", request);
    }

    static signMessages(request) {
      return this.#sendWalletRequest("signMessages", request);
    }

    static signOffchainMessage(request) {
      return this.#sendWalletRequest("signOffchainMessage", request);
    }

    static signIn(request) {
      return this.#sendWalletRequest("signIn", request);
    }

    static getPhantomCompatSetting(request = {}) {
      return WindowMessenger.sendMessage("getPhantomCompatSetting", request);
    }

    static registerAccountChangedListener(listener) {
      this.#accountChangedListener = listener;
    }
  }
