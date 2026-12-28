import { configureTicker } from "./ticker/locale.js";
const PROVIDER_PATH = "/src/provider/solana.js";

export function createContentScript({
  browser, bridge, ignoredOrigins, injectProvider, sitePatterns,
  loadSites, loadSiteContext, loadCandidateResolver,
}) {
  return {
    matches: ["<all_urls>"],
    runAt: "document_start",
    excludeGlobs: ["*chrome-extension*"],
    allFrames: true,

    async main(context) {
      if (ignoredOrigins.includes(window.location.origin)) return;

      bridge.init();
      const providerUrl = browser.runtime.getURL(PROVIDER_PATH);
      const alreadyInjected = [...document.scripts].some(script => script.src === providerUrl)
        && document.readyState !== "loading";
      const injection = alreadyInjected ? Promise.resolve() : injectProvider(PROVIDER_PATH);
      const settings = bridge.getContentSettings();
      const [, contentSettings] = await Promise.all([injection, settings]);
      if (context.isInvalid) return;

      const { tickerWidget, tickerDisabledSites } = contentSettings;
      if (tickerWidget === "disable" || window.self !== window.top) return;

      const page = window.location.href;
      const { SITES: sites } = await loadSites();
      const matchingSites = sites.filter(site =>
        !tickerDisabledSites.includes(site.site) && sitePatterns[site.site].test(page),
      );
      if (matchingSites.length === 0) return;
      await configureTicker(browser.storage?.local);

      const { SiteContextManager } = await loadSiteContext();
      const { CandidateResolver, MAX_PROBES_PER_WINDOW } = await loadCandidateResolver();
      if (context.isInvalid) return;

      const maxProbes = Math.max(MAX_PROBES_PER_WINDOW, ...matchingSites.map(site => site.maxProbesPerWindow ?? 0));
      let managers = [];
      let visibility;

      function destroyManagers() {
        for (const manager of managers) manager.destroy();
      }
      context.onInvalidated(destroyManagers);

      function updateVisibility(next) {
        if (context.isInvalid || next === visibility) return;

        const initialized = visibility !== undefined;
        visibility = next;
        if (initialized && matchingSites.every(site => site.config.requireVerified)) return;

        destroyManagers();
        const resolver = new CandidateResolver(next, maxProbes);
        managers = matchingSites.map(site =>
          new SiteContextManager(site.config, next, resolver, site.site, updateVisibility),
        );
        for (const manager of managers) manager.init();
      }

      if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", () => updateVisibility(tickerWidget), { once: true });
      } else {
        updateVisibility(tickerWidget);
      }
    },
  };
}
