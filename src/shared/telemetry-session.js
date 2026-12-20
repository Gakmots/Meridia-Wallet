import { Encoding } from "./solana-encoding.js";

const SESSION_KEYS = ["metrics-sdk.session", "jup-metrics.session"];
const STABLE_ID_KEYS = ["metrics-sdk.stable-id", "jup-metrics.stable-id"];
const LEGACY_USER_KEY = "jup-metrics.anon-user-id";
const STABLE_ID_COOKIE = "metrics.stable_id";
const SESSION_IDLE_LIMIT = 30 * 60 * 1000;
const SESSION_WRITE_INTERVAL = 15 * 1000;
const COOKIE_MAX_AGE = 60 * 60 * 24 * 365;
const server = () => typeof self === "undefined";
const browser = () => typeof window !== "undefined";

function metricsId() {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  const now = Date.now();
  for (let index = 0; index < 6; index++) bytes[index] = now / 256 ** (5 - index);
  bytes[6] = (bytes[6] & 15) | 112;
  bytes[8] = (bytes[8] & 63) | 128;

  const hex = Encoding.marshalHex(bytes);
  return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join("-");
}

function readLocal(key) {
  try {
    const saved = localStorage.getItem(key);
    return saved ? JSON.parse(saved) : null;
  } catch {
    return null;
  }
}

function writeLocal(keys, value) {
  for (const key of keys) {
    try {
      const json = JSON.stringify(value);
      if (localStorage.getItem(key) !== json) localStorage.setItem(key, json);
    } catch {}
  }
}

function readCookie() {
  if (typeof document === "undefined") return null;
  for (const cookie of (document.cookie ?? "").split(";")) {
    const [key, ...parts] = cookie.trim().split("=");
    if (key === STABLE_ID_COOKIE) {
      const value = parts.join("=");
      return value ? decodeURIComponent(value) : null;
    }
  }
  return null;
}

function writeCookie(value) {
  if (typeof document === "undefined") return;
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${STABLE_ID_COOKIE}=${encodeURIComponent(value)}; Path=/; Max-Age=${COOKIE_MAX_AGE}; SameSite=Lax${secure}`;
}

function readSession(key) {
  const entry = readLocal(key);
  if (typeof entry?.sessionId !== "string" || !Number.isFinite(entry.lastActivity)) return null;
  return { sessionId: entry.sessionId, lastActivity: entry.lastActivity };
}

function sameSession(first, second) {
  if (!first || !second) return first === second;
  return first.sessionId === second.sessionId && first.lastActivity === second.lastActivity;
}

function latestSession(first, second) {
  if (!first || !second) return first ?? second;
  return second.lastActivity > first.lastActivity ? second : first;
}

function active(session) {
  return session && Date.now() - session.lastActivity < SESSION_IDLE_LIMIT ? session : null;
}

export function createTelemetrySession() {
  const tabId = server() ? "server" : metricsId();
  let stableId = null;
  let cachedSession = null;
  let persistedSession = null;
  let needsRefresh = false;

  if (browser()) {
    window.addEventListener("storage", event => {
      if (event.storageArea !== localStorage) return;
      if (event.key === null || SESSION_KEYS.includes(event.key)) needsRefresh = true;
      if (event.key === null || STABLE_ID_KEYS.includes(event.key) || event.key === LEGACY_USER_KEY) stableId = null;
    });
  }

  function loadStableId() {
    for (const key of [...STABLE_ID_KEYS, LEGACY_USER_KEY]) {
      const value = readLocal(key);
      if (typeof value !== "string") continue;
      // An empty value was previously treated as missing, but still ended the key search.
      if (!value) break;
      writeLocal(STABLE_ID_KEYS, value);
      writeCookie(value);
      return value;
    }
    const cookie = readCookie();
    if (cookie) writeLocal(STABLE_ID_KEYS, cookie);
    return cookie;
  }

  function getStableId() {
    if (server()) return "server";
    if (stableId) return stableId;
    if (browser()) stableId = loadStableId();
    if (!stableId) {
      stableId = metricsId();
      if (browser()) {
        writeLocal(STABLE_ID_KEYS, stableId);
        writeCookie(stableId);
      }
    }
    return stableId;
  }

  function commit(session) {
    if (browser()) writeLocal(SESSION_KEYS, session);
    persistedSession = session;
  }

  function persist(force = false) {
    cachedSession = active(cachedSession);
    if (!cachedSession || sameSession(persistedSession, cachedSession)) return;
    if (!force && persistedSession?.sessionId === cachedSession.sessionId
      && cachedSession.lastActivity - persistedSession.lastActivity < SESSION_WRITE_INTERVAL) return;
    commit(cachedSession);
  }

  function loadSession() {
    if (!browser()) return null;
    const [primary, legacy] = SESSION_KEYS.map(readSession);
    const latest = latestSession(primary, legacy);
    if (latest && (!sameSession(primary, latest) || !sameSession(legacy, latest))) writeLocal(SESSION_KEYS, latest);
    return latest;
  }

  function getSession() {
    cachedSession = active(cachedSession);
    if (cachedSession && !needsRefresh) return cachedSession;
    persistedSession = loadSession();
    needsRefresh = false;
    cachedSession = latestSession(cachedSession, active(persistedSession));
    if (cachedSession) persist();
    return cachedSession;
  }

  return {
    tabId,
    getStableId,
    getSession,
    createSession() {
      cachedSession = { sessionId: metricsId(), lastActivity: Date.now() };
      commit(cachedSession);
      return cachedSession;
    },
    touch() {
      const session = getSession();
      if (!session) return;
      cachedSession = { ...session, lastActivity: Date.now() };
      persist();
    },
    persist,
  };
}
