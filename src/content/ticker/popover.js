import { tickerTheme } from "./locale.js";
import { html, render } from "../../ui/vendor/lit-html-source.js";
import { decorateJupiterUrl } from "../../shared/jupiter-links.js";
import { popoverView } from "./popover-view.js";
import { createTickerChart } from "./ticker-chart.js";
import { loadTickerDetails } from "./token-data.js";
import { popoverStyles } from "./widget-styles.js";

const detailsTtl = 15_000;

export function createTickerPopover({ root, bridge, badge, visibility, sortBy, pageSurface, site, onVisibilityChange, enter, leave }) {
  const state = {
    status: "loading", token: null, similar: [], warnings: {}, similarOpen: false, warningsOpen: false,
    settingsOpen: false, settings: null, copied: false, hover: null,
  };
  const chart = createTickerChart(hover => {
    state.hover = hover;
    update();
  });
  const pendingSettings = new Map();
  let pendingVisibility;
  let loading = false;
  let disposed = false;
  let loadedAt = 0;
  let unreportedOpens = 0;
  let copyTimer;

  function metric(payload) {
    void bridge.recordTickerWidgetMetric({ symbol: badge.label, ...payload, pageSurface })
      .catch(error => console.error("Failed to record ticker widget metric", error));
  }

  function reportResults(status) {
    while (unreportedOpens > 0) {
      unreportedOpens--;
      metric({ event: "popover_result", state: status });
    }
  }

  async function load() {
    const previous = state.status === "success";
    if (!previous) state.status = "loading";
    loading = true;
    update();
    try {
      const details = await loadTickerDetails(bridge, badge, visibility, sortBy);
      if (disposed) return;
      if (!details) {
        if (!previous) state.status = "not_found";
        reportResults(state.status);
        return;
      }
      if (!(details.degraded && state.token?.id === details.main.id)) {
        state.token = details.main;
        state.similar = details.similar;
      }
      state.status = "success";
      loadedAt = Date.now();
      reportResults("success");
      const addresses = [details.main.id, ...state.similar.map(token => token.id)];
      void bridge.datapiGetShield({ addresses }).then(({ warnings }) => {
        if (disposed) return;
        state.warnings = warnings ?? {};
        update();
      }).catch(error => console.error("Failed to fetch shield warnings", error));
    } catch (error) {
      console.error("Failed to load token data", error);
      if (!previous) state.status = "error";
      reportResults(state.status);
    } finally {
      loading = false;
      update();
    }
  }

  function open(trigger) {
    metric({ event: "opened", trigger });
    unreportedOpens++;
    if (loading) return;
    if (state.status === "success" && Date.now() - loadedAt < detailsTtl) {
      reportResults("success");
    } else {
      void load();
    }
  }

  async function close() {
    state.settingsOpen = false;
    update();
    await Promise.allSettled([pendingSettings.get("verifiedOnly")]);
    const next = pendingVisibility;
    pendingVisibility = undefined;
    if (next && !disposed) onVisibilityChange(next);
  }

  async function copyAddress() {
    if (!state.token) return;
    try {
      await navigator.clipboard.writeText(state.token.id);
    } catch {
      return;
    }
    if (disposed) return;
    metric({ event: "popover_interaction", action: "copy_address" });
    state.copied = true;
    clearTimeout(copyTimer);
    copyTimer = setTimeout(() => { state.copied = false; update(); }, 1_000);
    update();
  }

  function openSwap(event, token, cta) {
    event.stopPropagation();
    event.preventDefault();
    metric({ event: "cta_clicked", symbol: token.symbol, mint: token.id, cta });
    void bridge.openTickerWidget({ mintAddress: token.id, source: "ticker_widget" })
      .catch(error => console.error("Failed to open ticker widget", error));
  }

  function openTokenPage(event) {
    event.stopPropagation();
    event.preventDefault();
    const token = state.token;
    if (!token) return;
    metric({ event: "cta_clicked", symbol: token.symbol, mint: token.id, cta: "token_page" });
    window.open(decorateJupiterUrl(`/tokens/${token.id}`, { surface: "ticker_token_page" }), "_blank", "noopener,noreferrer");
  }

  async function toggleSettings(event) {
    event.stopPropagation();
    event.preventDefault();
    state.settingsOpen = !state.settingsOpen;
    state.settings = null;
    update();
    if (!state.settingsOpen) return;
    try {
      const settings = await bridge.getContentSettings();
      state.settings = {
        siteEnabled: !settings.tickerDisabledSites.includes(site),
        verifiedOnly: settings.tickerWidget === "disable" ? null : settings.tickerWidget === "verified",
      };
    } catch (error) {
      console.error("Failed to load ticker settings", error);
      state.settingsOpen = false;
    }
    update();
  }

  async function updateSetting(name, next) {
    if (!state.settings || pendingSettings.has(name)) return;
    state.settings[name] = next;
    const request = bridge.updateTickerSettings({ [name]: next }).then(() => {
      if (name === "verifiedOnly") pendingVisibility = next ? "verified" : "enable";
    });
    pendingSettings.set(name, request);
    update();
    try {
      await request;
    } catch (error) {
      console.error("Failed to update ticker settings", error);
      if (state.settings) state.settings[name] = !next;
    } finally {
      pendingSettings.delete(name);
      update();
    }
  }

  function toggleSection(key, action) {
    if (!state[key]) metric({ event: "popover_interaction", action });
    state[key] = !state[key];
    update();
  }

  const actions = {
    copyAddress, openSwap, openTokenPage, toggleSettings, updateSetting,
    toggleSimilar: () => toggleSection("similarOpen", "expand_similar"),
    toggleWarnings: () => toggleSection("warningsOpen", "expand_warnings"),
  };

  function handleClick(event) {
    if (state.settingsOpen && !event.target.closest?.(".settings")) {
      state.settingsOpen = false;
      update();
    }
  }

  function update() {
    if (disposed) return;
    render(html`<style>${popoverStyles}</style>
      <div class="popover ${tickerTheme} wa-palette-default" @mouseenter=${enter} @mouseleave=${leave} @click=${{ handleEvent: handleClick, capture: true }}>
        ${popoverView(state, { actions, site, chartHost: chart.host })}
      </div>`, root);
    if (state.token) chart.update(state.token);
    const menu = root.querySelector(".settings-menu");
    if (menu) {
      menu.classList.remove("below");
      menu.classList.toggle("below", menu.getBoundingClientRect().top < 0);
    }
  }

  function dispose() {
    disposed = true;
    clearTimeout(copyTimer);
    chart.dispose();
  }

  update();
  return { open, close, dispose, metric };
}
