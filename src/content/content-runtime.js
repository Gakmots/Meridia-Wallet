import { browserApi } from "../shared/browser-api-source.js";
import { createExtensionMessenger } from "../shared/extension-messaging.js";
import { WALLET_MESSAGE_NAMESPACE, checkWalletWindowMessage, createWindowMessenger } from "../shared/window-messaging.js";
import { createCandidateResolver, MAX_PROBES_PER_WINDOW } from "./candidate-resolver.js";
import { createContentScriptContext } from "./content-script-context.js";
import { createContentScript } from "./site-entry.js";
import { runContentScript } from "./startup.js";
import { mountTickerBadge } from "./ticker/badge.js";
import { createSiteContextManager } from "./ticker/site-context.js";
import { sitePatterns } from "./ticker/site-patterns.js";
import { createTickerSites } from "./ticker/sites.js";
import { createWalletBridge } from "./wallet-bridge.js";

const ignoredOrigins = ["https://auth.privy.io", "https://wallet.privy.io", "https://api.privy.io", "https://privy.jup.ag"];
const extensionOnlyFields = ["skipApproval", "forcePopup", "refreshBlockhash", "devicePrepared"];

export function startContentRuntime() {
  const browser = globalThis.browser?.runtime?.id ? globalThis.browser : globalThis.chrome;
  const namespace = WALLET_MESSAGE_NAMESPACE;
  const runtimeMessenger = createExtensionMessenger(browserApi);
  const bridge = createWalletBridge({
    browser, runtimeMessenger, namespace, extensionOnlyFields,
    windowMessenger: createWindowMessenger({ namespace }),
    checkWindowMessage: checkWalletWindowMessage,
    assertBackgroundSender(sender) {
      if (sender?.id !== browser.runtime.id) throw new Error("unauthorized");
    },
  });

  async function injectProvider(path) {
    const url = browser.runtime.getURL(path);
    const script = document.createElement("script");
    if (browser.runtime.getManifest().manifest_version === 2) {
      script.textContent = await fetch(url).then(response => response.text());
    } else {
      script.src = url;
    }
    (document.head ?? document.documentElement).append(script);
  }

  let fontAdded = false;
  function addFont() {
    if (fontAdded) return;
    const font = document.createElement("style");
    font.textContent = `@font-face {
      font-family: "Inter Variable"; font-style: normal; font-display: swap; font-weight: 100 900;
      src: url("${browser.runtime.getURL("/inter.woff2")}") format("woff2");
    }`;
    document.head.append(font);
    fontAdded = true;
  }

  const SiteContextManager = createSiteContextManager({
    addFont, mountBadge: options => mountTickerBadge({ ...options, bridge }),
  });
  const CandidateResolver = createCandidateResolver(request => bridge.datapiSearch(request));
  const script = createContentScript({
    browser, bridge, ignoredOrigins, injectProvider, sitePatterns,
    loadSites: async () => ({ SITES: createTickerSites(bridge) }),
    loadSiteContext: async () => ({ SiteContextManager }),
    loadCandidateResolver: async () => ({ CandidateResolver, MAX_PROBES_PER_WINDOW }),
  });
  const Context = createContentScriptContext(browser, { debug() {} });
  return runContentScript(script, Context);
}
