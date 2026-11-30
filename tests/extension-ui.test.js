import assert from "node:assert/strict";
import { webcrypto } from "node:crypto";
import { readFile } from "node:fs/promises";
import { setTimeout as delay } from "node:timers/promises";
import vm from "node:vm";
import test from "node:test";
import { JSDOM } from "jsdom";

const extensionBase = "chrome-extension://aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/";
const root = new URL("../", import.meta.url);
const noOperation = () => {};
const quietEvent = { addListener: noOperation, removeListener: noOperation };

function assignGlobals(dom, runtime) {
  const window = dom.window;
  const store = { get: async () => ({}), set: async () => {}, remove: async () => {}, onChanged: quietEvent };
  window.chrome = {
    extension: { getViews: ({ type }) => type === "popup" && window.location.pathname === "/popup.html" ? [window] : [] },
    runtime: {
      id: new URL(extensionBase).host,
      getURL: name => new URL(name, extensionBase).href,
      getManifest: () => ({ version: "1.20.3", manifest_version: 3 }),
      onMessage: quietEvent,
      connect: () => ({ onDisconnect: quietEvent, disconnect: noOperation }),
      sendMessage: runtime,
    },
    storage: { local: store, session: store, onChanged: quietEvent },
    tabs: { getCurrent: async () => ({ id: 1, windowId: 1 }), create: async () => ({ id: 2 }) },
  };
  const crypto = {
    subtle: Object.fromEntries(["digest", "generateKey", "importKey", "exportKey", "deriveKey",
      "deriveBits", "sign", "verify", "encrypt", "decrypt"].map(name => [name, webcrypto.subtle[name].bind(webcrypto.subtle)])),
    getRandomValues: webcrypto.getRandomValues.bind(webcrypto),
    randomUUID: webcrypto.randomUUID.bind(webcrypto),
  };
  Object.defineProperty(window, "crypto", { value: crypto });
  for (const name of ["sessionStorage", "localStorage"]) {
    const items = new Map();
    Object.defineProperty(window, name, { value: {
      getItem: key => items.get(key) ?? null,
      setItem: (key, value) => items.set(key, String(value)),
      removeItem: key => items.delete(key),
    } });
  }
  Object.assign(window, {
    ResizeObserver: class { observe() {} disconnect() {} unobserve() {} },
    TextEncoder, TextDecoder, isSecureContext: true, fetch: async () => Response.json({}),
    Request, Response, Headers, structuredClone,
    matchMedia: () => ({ matches: false, addEventListener: noOperation, removeEventListener: noOperation }),
  });
  const context = dom.getInternalVMContext();
  vm.runInContext("globalThis.browser = {...chrome};", context);
  return context;
}

async function waitFor(get) {
  for (let attempt = 0; attempt < 100; attempt++) {
    const result = get();
    if (result) return result;
    await delay(10);
  }
  assert.fail("Expected DOM or message state was not reached");
}

async function loadModule(entry, context) {
  const modules = new Map();
  async function load(url) {
    if (!modules.has(url.href)) {
      const source = await readFile(url, "utf8");
      modules.set(url.href, new vm.SourceTextModule(source, {
        context, identifier: url.href, initializeImportMeta(meta) { meta.url = url.href; },
      }));
    }
    return modules.get(url.href);
  }
  const main = await load(new URL(entry, root));
  await main.link((specifier, parent) => load(new URL(specifier, parent.identifier)));
  await main.evaluate();
}

function transport(replies, captured = []) {
  return async request => {
    captured.push(request);
    return { res: replies[request.type] ?? {} };
  };
}

test("popup initializes the reconstructed onboarding and retained import options", async t => {
  const page = "popup.html";
  const dom = new JSDOM(await readFile(new URL(page, root), "utf8"), {
    url: extensionBase + page + "#/onboard", runScripts: "outside-only", pretendToBeVisual: true,
  });
  t.after(() => dom.window.close());
  const context = assignGlobals(dom, transport({
    getWalletState: { state: "CLEAN" },
    getUserSettings: { uiMode: "popup" },
    getAccounts: { accounts: [] },
    getMetricsIdentity: { id: "offline-fixture" },
  }));
  await loadModule("src/ui/wallet-app.js", context);

  const doc = dom.window.document;
  await waitFor(() => doc.querySelector("#meridian-welcome-title"));
  const welcome = doc.querySelector(".meridian-welcome");
  assert.match(welcome.textContent, /Create a new wallet/);
  assert.match(welcome.textContent, /Transfer from Jupiter Mobile/);
  const restore = [...welcome.querySelectorAll("button")].find(button => button.textContent.includes("Import an existing"));
  restore.click();

  const content = doc.querySelector("#root").textContent;
  for (const label of ["Seed Phrase", "Private Key", "Hardware Wallet", "Watch Address"]) {
    assert.ok(content.includes(label), label);
  }
  assert.doesNotMatch(content, /Jupiter ID|Social Sign-In/);
  await delay(10);
});

test("the content script injects the provider and relays Wallet Standard connection requests", async t => {
  const html = "<!doctype html><html><head></head><body></body></html>";
  const origin = "https://integration.example";
  const dom = new JSDOM(html, { url: origin, runScripts: "outside-only" });
  t.after(() => dom.window.close());
  const requests = [];
  const context = assignGlobals(dom, transport({
    getContentSettings: { tickerWidget: "disable", tickerDisabledSites: [], phantomCompat: false },
    connect: { accounts: [] },
  }, requests));
  const { window } = dom;
  const { document } = window;
  // Include the sender as Chromium does for messages posted to the same page.
  window.postMessage = (payload, target) => {
    assert.ok(target === "*" || target === origin);
    window.queueMicrotask(() => window.dispatchEvent(new window.MessageEvent("message", {
      data: structuredClone(payload), origin, source: window,
    })));
  };
  const providerSource = await readFile(new URL("src/provider/solana.js", root), "utf8");
  const providerPath = extensionBase + "src/provider/solana.js";
  const originalAppend = document.head.append.bind(document.head);
  document.head.append = script => {
    originalAppend(script);
    if (script.src === providerPath) vm.runInContext(providerSource, context);
  };

  const registered = [];
  window.addEventListener("wallet-standard:register-wallet", event => {
    event.detail({ register: wallet => registered.push(wallet) });
  });
  const contentSource = await readFile(new URL("src/content/bridge.js", root), "utf8");
  vm.runInContext(contentSource, context);
  const wallet = await waitFor(() => registered[0]);
  assert.equal(wallet.name, "Meridian");
  for (const feature of ["standard:connect", "standard:disconnect", "solana:signIn",
    "solana:signTransaction", "solana:signAndSendTransaction", "solana:signMessage"]) {
    assert.ok(wallet.features[feature], feature);
  }
  const reply = await wallet.features["standard:connect"].connect({ silent: true });
  assert.equal(reply.accounts.length, 0);
  assert.ok(requests.some(({ type, data }) => type === "connect" && data.origin === origin && data.silent));
  assert.equal(window.phantom, undefined);
});
