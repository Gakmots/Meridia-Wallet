import { createJupiterTelemetry, createTelemetryReporter } from "./jupiter-telemetry.js";
import { browserContext, browserIdentity, currentPage, errorBody, eventBody } from "./telemetry-payload.js";
import { createTelemetrySession } from "./telemetry-session.js";
import { walletEvents, walletMetricsAccount, walletMetricsConfig } from "./wallet-metrics.js";

const MAX_BATCH_SIZE = 20;
const FLUSH_DELAY = 3000;
const KEEPALIVE_LIMIT = 60000;
const SDK = { name: "metrics-sdk", version: "1.1.1" };

export function createWalletTelemetry(browser) {
  let activeClient;
  const consent = createJupiterTelemetry(browser.storage, () => activeClient?.clear());
  const config = walletMetricsConfig(browser);

  function init({ apiUrl, app }) {
    if (activeClient) return;
    const identity = browserIdentity();
    const session = createTelemetrySession();
    const buffer = [];
    let flushTimer;
    let isFlushing = false;
    let identifiedUser = null;
    let reportedInvalidIdentity = false;

    function flush() {
      if (isFlushing) return;
      isFlushing = true;
      try {
        if (flushTimer) clearTimeout(flushTimer);
        flushTimer = undefined;
        session.persist();
        const events = buffer.splice(0);
        if (!events.length) return;

        const stableId = session.getStableId();
        const currentSession = session.getSession() ?? session.createSession();
        const context = {
          app,
          sdk: SDK,
          session: { id: currentSession.sessionId, "tab.id": session.tabId },
          stable_id: stableId,
          user: identifiedUser ?? undefined,
          page: currentPage(),
          browser: browserContext(identity),
        };

        for (let offset = 0; offset < events.length; offset += MAX_BATCH_SIZE) {
          if (!consent.enabled) continue;
          const body = JSON.stringify({ context, events: events.slice(offset, offset + MAX_BATCH_SIZE) });
          void consent.send(`${apiUrl}/v1/collect`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body,
            keepalive: body.length <= KEEPALIVE_LIMIT,
          });
        }
      } finally {
        isFlushing = false;
      }
    }

    function persistAndFlush() {
      session.persist(true);
      flush();
    }

    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "hidden") persistAndFlush();
      });
    }
    if (typeof window !== "undefined") {
      window.addEventListener("pagehide", () => {
        flush();
        persistAndFlush();
      });
      window.addEventListener("beforeunload", persistAndFlush);
    }

    activeClient = {
      clear() { buffer.length = 0; },
      identify(user) {
        flush();
        if (typeof user.id === "string" && user.id.length > 0) {
          identifiedUser = { id: user.id, type: user.type };
        } else {
          if (!reportedInvalidIdentity) {
            reportedInvalidIdentity = true;
            console.warn("[metrics] Invalid identify payload. Expected object with non-empty id.");
          }
          identifiedUser = null;
        }
        session.getStableId();
      },
      push(name, data, severity = "INFO") {
        buffer.push({
          name,
          timestamp: new Date().toISOString(),
          body: eventBody(data),
          severity_text: severity,
          page: currentPage(),
        });
        if (!isFlushing) {
          if (buffer.length >= MAX_BATCH_SIZE) flush();
          else flushTimer ??= setTimeout(flush, FLUSH_DELAY);
        }
        session.touch();
      },
      flush: persistAndFlush,
    };
    session.getStableId();
  }

  const sdk = {
    init,
    identify(user) { if (consent.enabled) activeClient?.identify(user); },
    event(name, data) { if (consent.enabled) activeClient?.push(name, data); },
    async error(name, error, data) {
      if (consent.enabled && activeClient) activeClient.push(name, await errorBody(error, data), "ERROR");
    },
    flush() { if (consent.enabled) activeClient?.flush(); },
  };

  return {
    get enabled() { return consent.enabled; },
    createReporter(getId) {
      return createTelemetryReporter(consent, sdk, config, async () => walletMetricsAccount(await getId()), walletEvents.ERROR);
    },
  };
}
