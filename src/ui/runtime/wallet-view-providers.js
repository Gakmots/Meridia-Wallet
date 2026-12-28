import { t } from "../i18n/index.js";
import { html } from "../vendor/lit-html.js";
import { createFeatureContext } from "./feature-context.js";
import { renderView } from "./render-view.js";
import { createEffect, createStore, onCleanup, onMount, untrack } from "./solid-reactivity.js";

function tradeEntryMetrics(search) {
  const query = new URLSearchParams(search);
  const values = {};
  for (const [param, key] of [["source", "source"], ["sell", "input_mint"], ["buy", "output_mint"]]) {
    const value = query.get(param);
    if (value) values[key] = value;
  }
  return values;
}

export function createWalletMetrics({ createReporter, walletClient, viewMode, useLocation, events }) {
  const [MetricsProvider, useMetrics] = createFeatureContext("useMetrics", () => {
    const reporter = createReporter(async () => (await walletClient.getMetricsIdentity()).id);
    const location = useLocation();
    let opened = false;

    function sendEvent(event, data) {
      reporter.sendEvent(event, { ...data, view_mode: viewMode });
    }

    function recordOpen(trigger) {
      if (opened) return;
      opened = true;
      sendEvent(events.open, { trigger });
    }

    createEffect(() => sendEvent(events.page, {
      route: location.pathname,
      ...untrack(() => tradeEntryMetrics(location.search)),
    }));
    return { sendEvent, recordOpen, recordError: (error, data) => reporter.recordError(error, data) };
  });

  function FeatureError(props) {
    const { recordError } = useMetrics();
    onMount(() => {
      recordError(props.error);
      console.error(props.error);
    });
    const view = document.createElement("div");
    view.className = "flex h-full flex-col items-center justify-center gap-4 text-center";
    return renderView(view, () => {
      const error = props.error;
      const message = error && typeof error === "object" && typeof error.message === "string"
        ? error.message : `"Unknown error: ${error}`;
      return html`
        <div class="text-5xl">🤕</div>
        <div class="text-lg">${t("Something went wrong!")}</div>
        <div class="w-full rounded bg-zinc-900 p-3 text-left font-mono text-red-300">${message}</div>
        <button class="transition-100 cursor-pointer rounded-full bg-zinc-800 px-6 py-2 font-semibold active:bg-zinc-800/75"
          @click=${() => props.reset()}>${t("Refresh")}</button>`;
    });
  }

  return [MetricsProvider, useMetrics, FeatureError];
}

export function createAutoLockActivityProvider(walletClient) {
  const [AutoLockActivityProvider] = createFeatureContext("AutoLockActivity", () => {
    const reset = () => { void walletClient.resetLockAlarm({}); };
    onMount(reset);
    window.addEventListener("click", reset);
    onCleanup(() => window.removeEventListener("click", reset));
    return {};
  });
  return AutoLockActivityProvider;
}

export function createSearchSettings(walletClient) {
  return createFeatureContext("useSearchSettings", () => {
    const [search, setSearch] = createStore({ verifiedOnly: false });

    async function refresh() {
      try {
        const { value } = await walletClient.getSearchVerifiedOnly();
        setSearch("verifiedOnly", value);
      } catch (error) {
        console.error("Failed to load search settings:", error);
      }
    }

    async function setVerifiedOnly(value) {
      try {
        await walletClient.setSearchVerifiedOnly({ value });
        await refresh();
      } catch (error) {
        console.error("Failed to persist search verified flag:", error);
      }
    }

    window.addEventListener("focus", refresh);
    onCleanup(() => window.removeEventListener("focus", refresh));
    return { search, setVerifiedOnly, refresh };
  });
}
