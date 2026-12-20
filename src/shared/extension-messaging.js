import { deserializeMessageError, serializeMessageError } from "./message-errors.js";

export function createExtensionMessenger(browser) {
  const handlers = new Map();
  let nextMessageId = Math.floor(Math.random() * 10_000);

  function receiveMessage(payload, sender) {
    if (typeof payload?.type !== "string" || typeof payload.timestamp !== "number") {
      throw new Error(`[messaging] Unknown message format, must include the 'type' & 'timestamp' fields, received: ${JSON.stringify(payload)}`);
    }

    const handler = handlers.get(payload.type);
    if (!handler) return;
    const result = handler({ ...payload, sender });
    return Promise.resolve(result).then(
      response => ({ res: response }),
      error => ({ err: serializeMessageError(error) }),
    );
  }

  return {
    async sendMessage(type, data, destination) {
      const message = { id: nextMessageId++, type, data, timestamp: Date.now() };
      let reply;
      if (destination == null) {
        reply = await browser.runtime.sendMessage(message);
      } else {
        const target = typeof destination === "number" ? { tabId: destination } : destination;
        const options = target.frameId == null ? undefined : { frameId: target.frameId };
        reply = await browser.tabs.sendMessage(target.tabId, message, options);
      }

      if (reply == null) throw new Error("No response");
      if (reply.err != null) throw deserializeMessageError(reply.err);
      return reply.res;
    },

    onMessage(type, handler) {
      if (handlers.has(type)) {
        throw new Error(`[messaging] In this JS context, only one listener can be setup for ${type}`);
      }
      if (handlers.size === 0) browser.runtime.onMessage.addListener(receiveMessage);
      handlers.set(type, handler);
      return () => {
        if (handlers.get(type) !== handler) return;
        handlers.delete(type);
        if (handlers.size === 0) browser.runtime.onMessage.removeListener(receiveMessage);
      };
    },

    removeAllListeners() {
      if (handlers.size === 0) return;
      handlers.clear();
      browser.runtime.onMessage.removeListener(receiveMessage);
    },
  };
}
