import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { build } from "esbuild";
import { JSDOM } from "jsdom";

const root = new URL("../", import.meta.url);

test("wallet pages share one Solid browser runtime and no recovered DOM adapter", async () => {
  const pages = (await readdir(root)).filter(name => name.endsWith(".html"));
  const entryPoints = new Set();
  for (const page of pages) {
    const dom = new JSDOM(await readFile(new URL(page, root), "utf8"));
    try {
      for (const script of dom.window.document.querySelectorAll('script[type="module"][src]')) {
        entryPoints.add(script.getAttribute("src").replace(/^\//, ""));
      }
    } finally {
      dom.window.close();
    }
  }
  assert.ok(entryPoints.has("src/ui/wallet-app.js"));

  const { metafile } = await build({
    absWorkingDir: fileURLToPath(root), entryPoints: [...entryPoints],
    bundle: true, platform: "browser", format: "esm", outdir: "dist",
    write: false, metafile: true, logLevel: "silent",
  });
  const oldAdapter = /(?:^|\/)(?:dom-events|wallet-dom|router-dom|sortable-dom)\.js$/;
  const imports = new Set(Object.entries(metafile.inputs).flatMap(([file, entry]) =>
    [file, ...entry.imports.map(item => item.path)],
  ));
  assert.deepEqual([...imports].filter(file => oldAdapter.test(file.replaceAll("\\", "/"))), []);

  for (const consumer of ["router", "sortable", "query"]) {
    const vendor = metafile.inputs[`src/ui/vendor/${consumer}.js`];
    assert.ok(vendor.imports.some(entry => entry.path === "src/ui/vendor/solid-reactivity.js"), consumer);
  }

  const isRecoveryInput = file => file.startsWith("recovered/") || file.endsWith("/compatibility-runtime.js");
  assert.deepEqual([...imports].map(file => file.replaceAll("\\", "/")).filter(isRecoveryInput), []);

  // Check that the application actually reaches the feature modules.
  const modules = [
    "accounts/account-screens.js", "accounts/key-export-dialog.js", "address-book/address-book.js",
    "address-book/contact-editor.js", "onboarding/import-account.js", "onboarding/select-import-source.js",
    "portfolio/wallet-home.js", "portfolio/history-chart.js", "portfolio/collectible-details.js", "portfolio/pnl-screen.js",
    "router/wallet-providers.js", "router/wallet-route-table.js", "router/session-navigation.js", "runtime/wallet-session.js",
    "wallet-application.js", "wallet-runtime.js", "router/wallet-screen-boundary.js", "router/wallet-loading-screen.js",
    "accounts/account-and-contact-screens.js", "portfolio/portfolio-screens.js",
    "trade/trade-screens.js", "settings/settings-assembly.js", "search/search-assembly.js",
    "runtime/wallet-view-client.js", "runtime/wallet-view-providers.js", "runtime/wallet-settings-state.js",
    "runtime/wallet-overlays.js", "runtime/solana-transactions.js", "onboarding/sync-signing-key.js",
    "vendor/query.js", "vendor/router.js", "vendor/classes.js", "search/search-screen.js",
    "trade/orders-screen.js", "trade/send-screen.js", "trade/recipient-field.js", "trade/send-collectible.js", "trade/swap-screen.js",
    "onboarding/setup-state.js", "onboarding/wallet-keys.js", "onboarding/wallet-setup-screens.js", "onboarding/confirm-addresses.js",
    "portfolio/pnl-calendar.js", "portfolio/portfolio-queries.js", "portfolio/token-list.js",
    "trade/swap-api.js", "trade/trigger-orders-api.js", "trade/order-history.js",
    "trade/market-swap.js", "trade/order-list.js", "trade/order-details-screen.js", "trade/limit-order-intent.js",
    "trade/swap-state.js", "trade/swap-asset-picker.js", "trade/swap-asset-summary.js", "trade/quote-presentation.js",
    "trade/market-swap-form.js", "trade/limit-order-form.js", "trade/recurring-order-form.js", "trade/order-preview.js",
    "trade/limit-order-state.js", "trade/recurring-order-state.js", "trade/trigger-session.js", "trade/token-risk.js",
    "trade/order-presentation.js", "trade/order-details-content.js", "trade/order-edit.js",
    "portfolio/asset-data-api.js", "portfolio/asset-market-data.js", "portfolio/asset-details.js", "portfolio/asset-price-chart.js",
    "portfolio/asset-trades.js", "portfolio/defi-tab.js", "portfolio/paged-tabs.js", "portfolio/transaction-details.js", "portfolio/home-callouts.js",
    "onboarding/trezor-import.js", "onboarding/biometric-setup.js", "onboarding/wallet-label-step.js",
    "onboarding/sync-import-screen.js", "onboarding/sync-export-screen.js", "onboarding/sync-options-screen.js",
    "accounts/wallet-account-list.js", "router/wallet-header.js", "components/wallet-avatar.js",
    "portfolio/reclaim-selection-screen.js", "portfolio/reclaim-review-screen.js",
    "trade/recipient-suggestions.js", "trade/send-notices.js", "trade/send-asset-picker.js",
  ];
  const inputs = new Map(Object.entries(metafile.inputs).map(([file, value]) => [file.replaceAll("\\", "/"), value]));
  function dependencies(file, visited = new Set()) {
    if (visited.has(file)) return visited;
    visited.add(file);
    for (const item of inputs.get(file)?.imports ?? []) {
      if (!item.external) dependencies(item.path.replaceAll("\\", "/"), visited);
    }
    return visited;
  }
  const wallet = dependencies("src/ui/wallet-app.js");
  for (const name of modules) {
    const file = `src/ui/${name}`;
    assert.ok(wallet.has(file), `${name} is reachable from the application`);
  }
});


test("the content script builds directly from sources without a recovered runtime", async () => {
  const { metafile } = await build({
    absWorkingDir: fileURLToPath(root), entryPoints: ["src/content/entry.js"], loader: { ".css": "text" },
    bundle: true, platform: "browser", format: "iife", write: false, metafile: true, logLevel: "silent",
  });
  const inputs = Object.keys(metafile.inputs).map(path => path.replaceAll("\\", "/"));
  assert.ok(inputs.includes("src/content/ticker/site-context.js"));
  assert.ok(inputs.includes("src/content/ticker/popover.js"));
  assert.deepEqual(inputs.filter(path => path.startsWith("recovered/") || path.endsWith("/compatibility-runtime.js")), []);
});
