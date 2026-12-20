const MAX_ERROR_BODY_SIZE = 8192;
const TRUNCATION_MARGIN = 50;

function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

export function currentPage() {
  if (typeof window === "undefined") return { url: "", path: "" };
  return {
    url: window.location.href,
    path: window.location.pathname,
    title: document.title || undefined,
    referrer: document.referrer || undefined,
  };
}

export function browserIdentity() {
  if (typeof self === "undefined") return undefined;
  return { user_agent: navigator.userAgent, language: navigator.language };
}

export function browserContext(identity) {
  if (typeof self === "undefined") return { user_agent: "server" };
  return {
    ...identity,
    "screen.width": typeof window === "undefined" ? undefined : window.screen?.width,
    "screen.height": typeof window === "undefined" ? undefined : window.screen?.height,
  };
}

function serialize(value, visited) {
  if (value === null) return null;
  if (value === undefined) return;
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") return value;
  if (typeof value === "bigint") return value.toString();
  if (value instanceof Date) return value.toISOString();
  if (Array.isArray(value)) return value.map(item => serialize(item, visited)).filter(item => item !== undefined);
  if (typeof value === "object") {
    if (visited.has(value)) return "[Circular]";
    visited.add(value);
    try {
      if (typeof value.toString === "function") {
        const display = value.toString();
        if (display !== "[object Object]") return display;
      }
      return serializeProperties(value, visited);
    } catch {
      return typeof value.toString === "function" ? value.toString() : "[Serialization Error]";
    } finally {
      visited.delete(value);
    }
  }
  if (typeof value !== "function" && typeof value !== "symbol") return String(value);
}

function serializeProperties(body, visited) {
  const properties = {};
  for (const [key, value] of Object.entries(body)) {
    const result = serialize(value, visited);
    if (result !== undefined) properties[key] = result;
  }
  return properties;
}

export function eventBody(data) {
  if (!data) return;
  let body;
  try {
    body = serializeProperties(data, new WeakSet());
  } catch (error) {
    console.warn("Failed to serialize metrics body:", error);
    body = {};
  }
  if (isRecord(body.error) && typeof body.error.stacktrace === "string" && body.error.stacktrace.length > 0) {
    const size = JSON.stringify(body).length;
    if (size > MAX_ERROR_BODY_SIZE) {
      const available = MAX_ERROR_BODY_SIZE - (size - body.error.stacktrace.length) - TRUNCATION_MARGIN;
      body.error.stacktrace = body.error.stacktrace.slice(0, Math.max(0, available)) + "... [truncated]";
    }
  }
  return JSON.stringify(body);
}

function messageFrom(value) {
  if (typeof value === "string") return value;
  if (value instanceof Error || (value && typeof value === "object" && typeof value.message === "string")) {
    return value.message;
  }
}

export async function errorBody(failure, data) {
  let responseMessage;
  if (failure && typeof failure === "object" && failure.response instanceof Response) {
    const reply = await failure.response.clone().json().catch(() => null);
    if (reply) responseMessage = messageFrom(reply);
  }
  const error = failure instanceof Error ? failure : new Error(messageFrom(failure));
  const body = { ...data };
  const details = { name: error.name };
  const message = responseMessage ?? error.message;
  if (message) details.message = message;
  if (error.stack) details.stacktrace = error.stack;
  if (isRecord(body.error)) Object.assign(details, body.error);
  delete body.error;
  body.error = details;
  return body;
}
