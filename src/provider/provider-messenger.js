import {
  WALLET_MESSAGE_NAMESPACE, checkWalletWindowMessage, createWindowMessenger,
} from "../shared/window-messaging.js";
import { createReloadPrompt } from "../shared/reload-prompt.js";

const WindowMessenger = createWindowMessenger({ namespace: WALLET_MESSAGE_NAMESPACE });
const offerReload = createReloadPrompt();
const PING_TIMEOUT_MS = 2_000;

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
      await WindowMessenger.sendMessage("ping", {}, location.origin, AbortSignal.timeout(PING_TIMEOUT_MS));
    } catch (error) {
      offerReload();
      if (error.name === "TimeoutError") throw new Error("Jupiter extension can't be reached. Reload the page to continue.");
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
