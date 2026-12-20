// Keep the runtime message envelope compatible with existing approval clients.
const errorConstructors = new Map([
  EvalError, RangeError, ReferenceError, SyntaxError, TypeError, URIError,
  globalThis.DOMException, globalThis.AssertionError, globalThis.SystemError,
].filter(Boolean).map(ErrorType => [ErrorType.name, ErrorType]));

const errorFields = ["name", "message", "stack", "code", "cause"];
const activeJsonConversions = new WeakSet();

function isErrorLike(value) {
  return value != null && typeof value === "object"
    && "name" in value && "message" in value && "stack" in value;
}

function createError(name) {
  const ErrorType = errorConstructors.get(name) ?? Error;
  return new ErrorType();
}

function copyErrorTree(source, { serialize, ancestors = [], target }) {
  if (serialize && typeof source.toJSON === "function" && !activeJsonConversions.has(source)) {
    activeJsonConversions.add(source);
    try {
      return source.toJSON();
    } finally {
      activeJsonConversions.delete(source);
    }
  }

  target ??= Array.isArray(source) ? [] : !serialize && isErrorLike(source) ? createError(source.name) : {};
  const parents = [...ancestors, source];

  function copyValue(value) {
    if (value instanceof Uint8Array && value.constructor.name === "Buffer") return "[object Buffer]";
    if (value === null || typeof value !== "object") return value;
    if (typeof value.pipe === "function") return "[object Stream]";
    if (parents.includes(value)) return "[Circular]";
    return copyErrorTree(value, { serialize, ancestors: parents });
  }

  for (const [name, value] of Object.entries(source)) {
    if (typeof value === "function") continue;
    Object.defineProperty(target, name, {
      value: copyValue(value), enumerable: true, configurable: true, writable: true,
    });
  }

  for (const name of errorFields) {
    const value = source[name];
    if (value == null) continue;
    Object.defineProperty(target, name, {
      value: isErrorLike(value) ? copyValue(value) : value,
      enumerable: serialize || name === "code",
      configurable: true,
      writable: true,
    });
  }
  return target;
}

class NonError extends Error {
  name = "NonError";

  constructor(value) {
    let message;
    try {
      message = JSON.stringify(value);
    } catch {
      message = String(value);
    }
    super(message);
  }
}

export function serializeMessageError(error) {
  if (typeof error === "function") return `[Function: ${error.name || "anonymous"}]`;
  return error != null && typeof error === "object"
    ? copyErrorTree(error, { serialize: true })
    : error;
}

export function deserializeMessageError(error) {
  if (error instanceof Error) return error;
  if (error != null && typeof error === "object" && "message" in error && !Array.isArray(error)) {
    return copyErrorTree(error, { serialize: false, target: createError(error.name) });
  }
  return new NonError(error);
}
