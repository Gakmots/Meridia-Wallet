export const WALLET_MESSAGE_NAMESPACE = "meridia-wallet-v1.21.0";

export function checkWalletWindowMessage(event, expectedWindow, expectedOrigin, namespace) {
  const payload = event.data;
  if (typeof payload !== "object" || payload === null || payload.namespace !== namespace) return "ignore";
  return event.source === expectedWindow && event.origin === expectedOrigin ? "allow" : "block";
}

const errorConstructorEntries = [EvalError, RangeError, ReferenceError, SyntaxError, TypeError, URIError, globalThis.DOMException, globalThis.AssertionError, globalThis.SystemError].filter(Boolean).map(constructor => [constructor.name, constructor]),
  errorConstructors = new Map(errorConstructorEntries);
class ln extends Error {
  name = "NonError";
  constructor(value) {
    super(ln._prepareSuperMessage(value));
  }
  static _prepareSuperMessage(value) {
    try {
      return JSON.stringify(value);
    } catch {
      return String(value);
    }
  }
}
const errorProperties = [{
    property: "name",
    enumerable: !1
  }, {
    property: "message",
    enumerable: !1
  }, {
    property: "stack",
    enumerable: !1
  }, {
    property: "code",
    enumerable: !0
  }, {
    property: "cause",
    enumerable: !1
  }],
  serializingToJSON = new WeakSet(),
  callToJSON = value => {
    serializingToJSON.add(value);
    const json = value.toJSON();
    return serializingToJSON.delete(value), json;
  },
  getErrorConstructor = name => errorConstructors.get(name) ?? Error,
  copyError = ({
    from: source,
    seen: ancestors,
    to: target,
    forceEnumerable: forceEnumerable,
    maxDepth: maxDepth,
    depth: depth,
    useToJSON: useToJSON,
    serialize: serialize
  }) => {
    if (!target) if (Array.isArray(source)) target = [];else if (!serialize && hasErrorProperties(source)) {
      const ErrorConstructor = getErrorConstructor(source.name);
      target = new ErrorConstructor();
    } else target = {};
    if (ancestors.push(source), depth >= maxDepth) return target;
    if (useToJSON && typeof source.toJSON == "function" && !serializingToJSON.has(source)) return callToJSON(source);
    const copyChild = value => copyError({
      from: value,
      seen: [...ancestors],
      forceEnumerable: forceEnumerable,
      maxDepth: maxDepth,
      depth: depth,
      useToJSON: useToJSON,
      serialize: serialize
    });
    for (const [key, value] of Object.entries(source)) {
      if (value && value instanceof Uint8Array && value.constructor.name === "Buffer") {
        target[key] = "[object Buffer]";
        continue;
      }
      if (value !== null && typeof value == "object" && typeof value.pipe == "function") {
        target[key] = "[object Stream]";
        continue;
      }
      if (typeof value != "function") {
        if (!value || typeof value != "object") {
          try {
            target[key] = value;
          } catch {}
          continue;
        }
        if (!ancestors.includes(source[key])) {
          depth++, target[key] = copyChild(source[key]);
          continue;
        }
        target[key] = "[Circular]";
      }
    }
    for (const {
      property: key,
      enumerable: enumerable
    } of errorProperties) typeof source[key] < "u" && source[key] !== null && Object.defineProperty(target, key, {
      value: hasErrorProperties(source[key]) ? copyChild(source[key]) : source[key],
      enumerable: forceEnumerable ? !0 : enumerable,
      configurable: !0,
      writable: !0
    });
    return target;
  };
function serializeError(value, options = {}) {
  const {
    maxDepth: maxDepth = Number.POSITIVE_INFINITY,
    useToJSON: useToJSON = !0
  } = options;
  return typeof value == "object" && value !== null ? copyError({
    from: value,
    seen: [],
    forceEnumerable: !0,
    maxDepth: maxDepth,
    depth: 0,
    useToJSON: useToJSON,
    serialize: !0
  }) : typeof value == "function" ? `[Function: ${value.name || "anonymous"}]` : value;
}
function deserializeError(value, options = {}) {
  const {
    maxDepth: maxDepth = Number.POSITIVE_INFINITY
  } = options;
  if (value instanceof Error) return value;
  if (isErrorObject(value)) {
    const ErrorConstructor = getErrorConstructor(value.name);
    return copyError({
      from: value,
      seen: [],
      to: new ErrorConstructor(),
      maxDepth: maxDepth,
      depth: 0,
      serialize: !1
    });
  }
  return new ln(value);
}
function hasErrorProperties(value) {
  return !!value && typeof value == "object" && "name" in value && "message" in value && "stack" in value;
}
function isErrorObject(value) {
  return !!value && typeof value == "object" && "message" in value && !Array.isArray(value);
}
var defineProperty = Object.defineProperty,
  defineProperties = Object.defineProperties,
  getOwnDescriptors = Object.getOwnPropertyDescriptors,
  getOwnSymbols = Object.getOwnPropertySymbols,
  hasOwn = Object.prototype.hasOwnProperty,
  isEnumerable = Object.prototype.propertyIsEnumerable,
  assignProperty = (target, key, value) => key in target ? defineProperty(target, key, {
    enumerable: !0,
    configurable: !0,
    writable: !0,
    value: value
  }) : target[key] = value,
  copyProperties = (target, source) => {
    for (var key in source || (source = {})) hasOwn.call(source, key) && assignProperty(target, key, source[key]);
    if (getOwnSymbols) for (var key of getOwnSymbols(source)) isEnumerable.call(source, key) && assignProperty(target, key, source[key]);
    return target;
  },
  copyDescriptors = (target, source) => defineProperties(target, getOwnDescriptors(source)),
  runAsyncGenerator = (receiver, args, generate) => new Promise((resolve, reject) => {
    const iterator = generate.apply(receiver, args);
    function advance(step) {
      if (step.done) resolve(step.value);
      else Promise.resolve(step.value).then(resume, throwIntoGenerator);
    }
    function resume(value) {
      try {
        advance(iterator.next(value));
      } catch (error) {
        reject(error);
      }
    }
    function throwIntoGenerator(error) {
      try {
        advance(iterator.throw(error));
      } catch (failure) {
        reject(failure);
      }
    }
    advance(iterator.next());
  });
function defineMessaging(transport) {
  let disposeRootListener,
    listeners = {};
  function disposeIfUnused() {
    Object.entries(listeners).length === 0 && (disposeRootListener?.(), disposeRootListener = void 0);
  }
  let messageId = Math.floor(Math.random() * 1e4);
  function nextMessageId() {
    return messageId++;
  }
  return {
    sendMessage(type, data, ...destination) {
      return runAsyncGenerator(this, null, function* () {
        var verifyMessageData, verifiedMessage, requestLogger, responseLogger;
        const message = {
            id: nextMessageId(),
            type: type,
            data: data,
            timestamp: Date.now()
          },
          outgoingMessage = (verifiedMessage = yield (verifyMessageData = transport.verifyMessageData) == null ? void 0 : verifyMessageData.call(transport, message)) != null ? verifiedMessage : message;
        (requestLogger = transport.logger) == null || requestLogger.debug(`[messaging] sendMessage {id=${outgoingMessage.id}} ─ᐅ`, outgoingMessage, ...destination);
        const response = yield transport.sendMessage(outgoingMessage, ...destination),
          {
            res: result,
            err: error
          } = response ?? {
            err: new Error("No response")
          };
        if ((responseLogger = transport.logger) == null || responseLogger.debug(`[messaging] sendMessage {id=${outgoingMessage.id}} ᐊ─`, {
          res: result,
          err: error
        }), error != null) throw deserializeError(error);
        return result;
      });
    },
    onMessage(type, handleMessage) {
      var setupLogger, duplicateLogger, listenerLogger;
      if (disposeRootListener == null && ((setupLogger = transport.logger) == null || setupLogger.debug(`[messaging] "${type}" initialized the message listener for this context`), disposeRootListener = transport.addRootListener(message => {
        var formatLogger, receiveLogger;
        if (typeof message.type != "string" || typeof message.timestamp != "number") {
          if (transport.breakError) return;
          const error = Error(`[messaging] Unknown message format, must include the 'type' & 'timestamp' fields, received: ${JSON.stringify(message)}`);
          throw (formatLogger = transport.logger) == null || formatLogger.error(error), error;
        }
        (receiveLogger = transport?.logger) == null || receiveLogger.debug("[messaging] Received message", message);
        const listener = listeners[message.type];
        if (listener == null) return;
        const response = listener(message);
        return Promise.resolve(response).then(result => {
          var verifyMessageData, verifiedResult;
          return (verifiedResult = (verifyMessageData = transport.verifyMessageData) == null ? void 0 : verifyMessageData.call(transport, result)) != null ? verifiedResult : result;
        }).then(result => {
          var logger;
          return (logger = transport?.logger) == null || logger.debug(`[messaging] onMessage {id=${message.id}} ─ᐅ`, {
            res: result
          }), {
            res: result
          };
        }).catch(error => {
          var logger;
          return (logger = transport?.logger) == null || logger.debug(`[messaging] onMessage {id=${message.id}} ─ᐅ`, {
            err: error
          }), {
            err: serializeError(error)
          };
        });
      })), listeners[type] != null) {
        const error = Error(`[messaging] In this JS context, only one listener can be setup for ${type}`);
        throw (duplicateLogger = transport.logger) == null || duplicateLogger.error(error), error;
      }
      return listeners[type] = handleMessage, (listenerLogger = transport.logger) == null || listenerLogger.log(`[messaging] Added listener for ${type}`), () => {
        delete listeners[type], disposeIfUnused();
      };
    },
    removeAllListeners() {
      Object.keys(listeners).forEach(type => {
        delete listeners[type];
      }), disposeIfUnused();
    }
  };
}
for (var idOffset = 256, hexValues = [], poolByteCount = 256, idPool; idOffset--;) hexValues[idOffset] = (idOffset + 256).toString(16).substring(1);
function nextInstanceId(unused) {
  var index = 0,
    idLength = 11;
  if (!idPool || idOffset + idLength > poolByteCount * 2) for (idPool = "", idOffset = 0; index < poolByteCount; index++) idPool += hexValues[Math.random() * 256 | 0];
  return idPool.substring(idOffset, idOffset++ + idLength);
}
const REQUEST_TYPE = "@webext-core/messaging/window";
const RESPONSE_TYPE = "@webext-core/messaging/window/response";

export function createWindowMessenger(options) {
  const { namespace } = options;
  const instanceId = nextInstanceId();
  let responseDisposers = [];

  function sendRequest(message, targetOrigin) {
    return new Promise(resolve => {
      function onResponse(event) {
        if (event.data.type === RESPONSE_TYPE && event.data.namespace === namespace &&
            event.data.instanceId !== instanceId && event.data.message.type === message.type) {
          resolve(event.data.response);
          dispose();
        }
      }
      const dispose = () => window.removeEventListener("message", onResponse);
      responseDisposers.push(dispose);
      window.addEventListener("message", onResponse);
      window.postMessage({
        type: REQUEST_TYPE,
        message,
        senderOrigin: location.origin,
        namespace,
        instanceId,
      }, targetOrigin ?? "*");
    });
  }

  const messenger = defineMessaging(copyDescriptors(copyProperties({}, options), {
    sendMessage(message, targetOrigin) {
      return sendRequest(message, targetOrigin);
    },
    addRootListener(handleMessage) {
      const listener = event => runAsyncGenerator(this, null, function* () {
        if (event.data.type !== REQUEST_TYPE || event.data.namespace !== namespace || event.data.instanceId === instanceId) return;
        const response = yield handleMessage(event.data.message);
        window.postMessage({
          type: RESPONSE_TYPE,
          response,
          instanceId,
          message: event.data.message,
          namespace,
        }, event.data.senderOrigin);
      });
      window.addEventListener("message", listener);
      return () => window.removeEventListener("message", listener);
    },
    verifyMessageData(message) {
      return structuredClone(message);
    },
  }));

  return copyDescriptors(copyProperties({}, messenger), {
    removeAllListeners() {
      messenger.removeAllListeners();
      responseDisposers.forEach(dispose => dispose());
      responseDisposers = [];
    },
  });
}
