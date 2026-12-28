import { deserializeMessageError, serializeMessageError } from "./message-errors.js";

// These identifiers are part of the page/extension protocol, not release numbers.
export const WALLET_MESSAGE_NAMESPACE = "meridia-wallet-v1.21.0";
const REQUEST_TYPE = "@webext-core/messaging/window";
const RESPONSE_TYPE = "@webext-core/messaging/window/response";

export function checkWalletWindowMessage(event, expectedWindow, expectedOrigin, namespace) {
  const payload = event.data;
  if (typeof payload !== "object" || payload === null || payload.namespace !== namespace) return "ignore";
  return event.source === expectedWindow && event.origin === expectedOrigin ? "allow" : "block";
}

export function createWindowMessenger({ namespace }) {
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  const instanceId = Array.from(bytes, byte => byte.toString(16).padStart(2, "0")).join("").slice(0, 11);
  const handlers = new Map();
  const pending = new Map();
  let sequence = Math.floor(Math.random() * 10_000);

  function listen() {
    window.addEventListener("message", receive);
  }

  function stopIfIdle() {
    if (!pending.size && !handlers.size) window.removeEventListener("message", receive);
  }

  function receive(event) {
    if (checkWalletWindowMessage(event, window, location.origin, namespace) !== "allow") return;
    const { type, instanceId: sender, message, response } = event.data;
    if (sender === instanceId || typeof message?.type !== "string" || typeof message.timestamp !== "number") return;
    if (type === RESPONSE_TYPE) {
      // Several requests of the same type can be in flight at once.
      const request = pending.get(message.id);
      if (!request || request.type !== message.type || request.timestamp !== message.timestamp) return;
      pending.delete(message.id);
      stopIfIdle();
      request.resolve(response);
    } else if (type === REQUEST_TYPE) {
      const handler = handlers.get(message.type);
      if (handler) void respond(message, handler, event.origin);
    }
  }

  async function respond(message, handler, origin) {
    let response;
    try {
      response = { res: structuredClone(await handler(message)) };
    } catch (error) {
      response = { err: serializeMessageError(error) };
    }
    window.postMessage({ type: RESPONSE_TYPE, response, instanceId, message, namespace }, origin);
  }

  async function sendMessage(type, data, targetOrigin = "*", signal) {
    const message = structuredClone({ id: sequence++, type, data, timestamp: Date.now() });
    signal?.throwIfAborted();
    const cancel = () => {
      pending.get(message.id)?.reject(signal.reason);
      pending.delete(message.id);
      stopIfIdle();
    };
    const response = await new Promise((resolve, reject) => {
      signal?.addEventListener("abort", cancel, { once: true });
      pending.set(message.id, { type, timestamp: message.timestamp, resolve, reject });
      listen();
      try {
        window.postMessage({ type: REQUEST_TYPE, message, senderOrigin: location.origin, namespace, instanceId }, targetOrigin);
      } catch (error) {
        pending.delete(message.id);
        stopIfIdle();
        reject(error);
      }
    }).finally(() => signal?.removeEventListener("abort", cancel));
    if (response == null) throw new Error("No response");
    if (response.err != null) throw deserializeMessageError(response.err);
    return response.res;
  }

  function onMessage(type, handler) {
    if (handlers.has(type)) throw new Error(`[messaging] In this JS context, only one listener can be setup for ${type}`);
    handlers.set(type, handler);
    listen();
    return () => {
      if (handlers.get(type) === handler) handlers.delete(type);
      stopIfIdle();
    };
  }

  function removeAllListeners() {
    handlers.clear();
    for (const { reject } of pending.values()) reject(new Error("Wallet messaging stopped"));
    pending.clear();
    stopIfIdle();
  }

  return { sendMessage, onMessage, removeAllListeners };
}
