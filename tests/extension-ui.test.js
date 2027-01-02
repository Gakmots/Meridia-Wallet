import assert from "node:assert/strict";
import { webcrypto } from "node:crypto";
import { readFile } from "node:fs/promises";
import { setTimeout as delay } from "node:timers/promises";
import vm from "node:vm";
import test from "node:test";
import { JSDOM } from "jsdom";
import { DEFAULT_AUTO_APPROVE_SETTINGS } from "../src/shared/auto-approve-defaults.js";
import { PASSPHRASE_MISMATCH, PASSPHRASE_REQUIRED, SigningPassphraseError } from "../src/shared/signing-passphrase.js";

const extensionBase = "chrome-extension://aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/";
const root = new URL("../", import.meta.url);
const manifest = JSON.parse(await readFile(new URL("manifest.json", root), "utf8"));
const noOperation = () => {};
const quietEvent = { addListener: noOperation, removeListener: noOperation };

function assignGlobals(dom, runtime) {
  const window = dom.window;
  window.scrollTo = noOperation;
  // jsdom does not implement the browser's form-associated custom element or animation APIs.
  const internals = window.ElementInternals.prototype;
  for (const key of ["role", "ariaLabel"]) Object.defineProperty(internals, key, { writable: true });
  internals.setFormValue ??= noOperation;
  internals.setValidity ??= noOperation;
  internals.checkValidity ??= () => true;
  if (!("validity" in internals)) Object.defineProperty(internals, "validity", { get: () => ({ valid: true }) });
  if (!("states" in internals)) Object.defineProperty(internals, "states", {
    get() { return this.customStates ??= new Set(); },
  });
  window.Element.prototype.getAnimations ??= () => [];
  window.Element.prototype.animate ??= () => ({ finished: Promise.resolve(), cancel: noOperation });
  window.Element.prototype.scrollIntoView ??= noOperation;
  window.HTMLElement.prototype.showPopover ??= noOperation;
  window.HTMLElement.prototype.hidePopover ??= noOperation;
  window.HTMLDialogElement.prototype.showModal ??= function () { this.open = true; };
  window.HTMLDialogElement.prototype.close ??= function () { this.open = false; };
  const store = { get: async () => ({}), set: async () => {}, remove: async () => {}, onChanged: quietEvent };
  window.chrome = {
    extension: { getViews: ({ type }) => type === "popup" && window.location.pathname === "/popup.html" ? [window] : [] },
    runtime: {
      id: new URL(extensionBase).host,
      getURL: name => new URL(name, extensionBase).href,
      getManifest: () => manifest,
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
    // Fetch runs in Node while Web Awesome subscribes to DOM events in the jsdom realm.
    Request: class extends Request {
      constructor(input, init) {
        const signal = init?.signal;
        if (!(signal instanceof window.AbortSignal)) return super(input, init);
        const controller = new AbortController();
        if (signal.aborted) controller.abort(signal.reason);
        else signal.addEventListener("abort", () => controller.abort(signal.reason), { once: true });
        super(input, { ...init, signal: controller.signal });
      }
    },
    Response, Headers, structuredClone,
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
  function load(url) {
    if (!modules.has(url.href)) {
      const module = readFile(url, "utf8").then(source => new vm.SourceTextModule(source, {
        context, identifier: url.href, initializeImportMeta(meta) { meta.url = url.href; },
      }));
      modules.set(url.href, module);
    }
    return modules.get(url.href);
  }
  const main = Array.isArray(entry)
    ? new vm.SourceTextModule(entry.map(path => `export * from "${path}";`).join("\n"), { context, identifier: root.href })
    : await load(new URL(entry, root));
  await main.link((specifier, parent) => load(new URL(specifier, parent.identifier)));
  await main.evaluate();
  return main.namespace;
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
  assert.equal(doc.querySelector("[data-wallet-brand-mark]").getAttribute("src"), "/icon/meridia.svg");
  const welcome = doc.querySelector(".meridian-welcome");
  assert.match(welcome.textContent, /Create a new wallet/);
  assert.match(welcome.textContent, /Transfer from Jupiter Mobile/);
  const restore = [...welcome.querySelectorAll("button, wa-button")].find(button => button.textContent.includes("Import an existing"));
  restore.click();

  const content = await waitFor(() => {
    const text = doc.querySelector("#root").textContent;
    return text.includes("Seed Phrase") && text;
  });
  for (const label of ["Seed Phrase", "Private Key", "Hardware Wallet", "Watch Address"]) {
    assert.ok(content.includes(label), label);
  }
  assert.doesNotMatch(content, /Jupiter ID|Social Sign-In/);
  await delay(10);
});

test("popup creates a 24-word wallet and reaches the completion screen", async t => {
  const dom = new JSDOM(await readFile(new URL("popup.html", root), "utf8"), {
    url: extensionBase + "popup.html#/onboard", runScripts: "outside-only", pretendToBeVisual: true,
  });
  t.after(() => dom.window.close());
  const requests = [];
  const context = assignGlobals(dom, transport({
    getWalletState: { state: "CLEAN" },
    getUserSettings: { uiMode: "popup" },
    getAccounts: { accounts: [] },
    getAutoApproveConfig: DEFAULT_AUTO_APPROVE_SETTINGS,
    screenAddresses: { flagged: null },
  }, requests));
  await loadModule("src/ui/wallet-app.js", context);
  const { document } = dom.window;
  const button = label => [...document.querySelectorAll("button, wa-button")]
    .find(element => element.textContent.trim().includes(label));
  for (const label of ["Create a new wallet", "New Seed Phrase", "Reveal Seed Phrase"]) {
    (await waitFor(() => button(label))).click();
  }
  const grid = await waitFor(() => document.querySelector("button.grid-cols-3"));
  assert.equal(grid.children.length, 24);
  const phrase = Array.from(grid.children, tile => tile.lastElementChild.textContent.trim()).join(" ");
  (await waitFor(() => button("Continue"))).click();

  const label = await waitFor(() => document.querySelector('input[name="wallet-name-input"]'));
  label.value = "Creation fixture";
  document.querySelector('input[name="password-input"]').value = "fixture password";
  document.querySelector('input[name="confirm-password-input"]').value = "fixture password";
  label.form.requestSubmit();
  const { data } = await waitFor(() => requests.find(item => item.type === "import"));
  assert.equal(data.type, "mnemonic");
  assert.ok(data.mnemonic === phrase);
  assert.equal(data.path, "m/44'/501'/0'/0'");
  (await waitFor(() => button("Get Started"))).click();
  await waitFor(() => document.getElementById("meridia-onboard-complete-title"));
  assert.equal(document.querySelectorAll("button.grid-cols-3").length, 0);
});

test("a clean expanded wallet opens onboarding in the same tab", async t => {
  const dom = new JSDOM(await readFile(new URL("wallet.html", root), "utf8"), {
    url: extensionBase + "wallet.html#/home", runScripts: "outside-only", pretendToBeVisual: true,
  });
  t.after(() => dom.window.close());
  const context = assignGlobals(dom, transport({
    getWalletState: { state: "CLEAN" },
    getUserSettings: { uiMode: "popup" },
    getAccounts: { accounts: [] },
  }));
  let opened = false;
  dom.window.chrome.tabs.create = async () => { opened = true; };
  await loadModule("src/ui/wallet-app.js", context);
  await waitFor(() => dom.window.document.querySelector("#meridian-welcome-title"));
  assert.equal(dom.window.location.hash, "#/onboard");
  assert.equal(opened, false);
});

test("side panel opens an approval route in its memory router over extension messaging", async t => {
  const page = "sidepanel.html";
  const dom = new JSDOM(await readFile(new URL(page, root), "utf8"), {
    url: extensionBase + page, runScripts: "outside-only", pretendToBeVisual: true,
  });
  t.after(() => dom.window.close());
  const context = assignGlobals(dom, transport({
    getWalletState: { state: "UNLOCKED" }, getUserSettings: { uiMode: "sidepanel" },
    getAccounts: { accounts: [] }, screenAddresses: { flagged: null },
  }));
  let messageListener;
  const ports = [];
  const { window } = dom;
  window.browser.runtime.onMessage = {
    addListener(listener) { messageListener = listener; },
    removeListener() {},
  };
  window.fetch = async () => Response.json({ result: "UNKNOWN" });
  window.browser.runtime.connect = ({ name }) => {
    ports.push(name);
    return { onDisconnect: quietEvent, disconnect: noOperation };
  };
  await loadModule("src/ui/wallet-app.js", context);

  const document = window.document;
  await waitFor(() => messageListener);
  assert.deepEqual(ports, ["panel"]);
  await messageListener({
    id: 1,
    timestamp: Date.now(),
    type: "navigateToApproval",
    data: { path: "/approve/connect", requestId: "fixture", origin: "https://fixture.example" },
  }, { id: window.browser.runtime.id, url: extensionBase + "popup.html" });
  await waitFor(() => document.getElementById("root").textContent.includes("Approve Connection"));
  assert.equal(window.location.hash, "");
});

test("desktop token filtering uses name, symbol and mint and masks private amounts", async t => {
  const dom = new JSDOM("<body></body>", { url: extensionBase + "wallet.html", runScripts: "outside-only" });
  t.after(() => dom.window.close());
  const context = assignGlobals(dom, transport({}));
  const { DesktopTokenTable, matchPortfolioTokens } = await loadModule("src/ui/desktop-portfolio.js", context);
  const token = { name: "USD Coin", symbol: "USDC", id: "fixture-mint", amount: 1234 };
  for (const query of [" usd coin ", "usdc", "fixture-MINT"]) {
    assert.equal(matchPortfolioTokens([token], query)[0], token);
  }
  assert.equal(matchPortfolioTokens([token], "unmatched").length, 0);
  const table = DesktopTokenTable({
    tokens: [token],
    canTrade: false,
    showBalances: false,
    mask: "∗∗∗∗",
    icon: () => null,
    price: () => "$1",
    amount: () => assert.fail("masked amount must not render"),
    value: () => assert.fail("masked value must not render"),
  });
  assert.equal(table.querySelector("table").getAttribute("aria-label"), "Token holdings");
  assert.equal(table.querySelectorAll("button, wa-button").length, 1);
  assert.equal(table.querySelector("tbody tr").children[2].textContent, "∗∗∗∗");
  assert.equal(table.querySelector("tbody tr").children[3].textContent, "∗∗∗∗");
});

async function loadInjectedWallet(t, replies, {
  body = "", origin = "https://integration.example", prepare = () => {},
} = {}) {
  const html = `<!doctype html><html><head></head><body>${body}</body></html>`;
  const dom = new JSDOM(html, { url: origin, runScripts: "outside-only", pretendToBeVisual: true });
  t.after(() => dom.window.close());
  const requests = [];
  const { window } = dom;
  const { AbortController, AbortSignal, document } = window;
  const context = assignGlobals(dom, transport(replies, requests));
  Object.assign(window, { AbortController, AbortSignal });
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
  prepare(window);
  const contentSource = await readFile(new URL("src/content/bridge.js", root), "utf8");
  vm.runInContext(contentSource, context);
  const wallet = await waitFor(() => registered[0]);
  return { wallet, window, origin, requests };
}

test("the content script injects the provider and relays Wallet Standard connection and signing requests", async t => {
  const address = "11111111111111111111111111111111";
  const { wallet, window, origin, requests } = await loadInjectedWallet(t, {
    getContentSettings: { tickerWidget: "disable", tickerDisabledSites: [], phantomCompat: false },
    connect: { accounts: [{ address, label: "Fixture" }] },
    signMessages: { signatures: ["AQID"] },
    signTransactions: { signedTransactions: ["BAUG"] },
    signAndSendTransactions: { signatures: ["1"] },
  });
  assert.equal(wallet.name, "Meridia");
  const lateRegistered = [];
  window.dispatchEvent(new window.CustomEvent("wallet-standard:app-ready", {
    detail: { register: discoveredWallet => lateRegistered.push(discoveredWallet) },
  }));
  assert.deepEqual(lateRegistered, [wallet]);
  const iconPrefix = "data:image/svg+xml,";
  const logo = await readFile(new URL("icon/meridia.svg", root), "utf8");
  assert.ok(wallet.icon.startsWith(iconPrefix));
  assert.equal(decodeURIComponent(wallet.icon.slice(iconPrefix.length)), logo.trim().replace(/>\s+</g, "><"));
  for (const feature of ["standard:connect", "standard:disconnect", "solana:signIn",
    "solana:signTransaction", "solana:signAndSendTransaction", "solana:signMessage"]) {
    assert.ok(wallet.features[feature], feature);
  }
  const reply = await wallet.features["standard:connect"].connect({ silent: true });
  assert.equal(reply.accounts.length, 1);
  assert.ok(requests.some(({ type, data }) => type === "connect" && data.origin === origin && data.silent));
  assert.equal(window.phantom, undefined);

  const [account] = reply.accounts;
  const bytes = new window.Uint8Array([7, 8, 9]);
  const [message] = await wallet.features["solana:signMessage"].signMessage({ account, message: bytes });
  assert.equal(Buffer.from(message.signature).toString("base64"), "AQID");
  assert.equal(Buffer.from(message.signedMessage).toString("base64"), "BwgJ");
  const [transaction] = await wallet.features["solana:signTransaction"].signTransaction({ account, transaction: bytes });
  assert.equal(Buffer.from(transaction.signedTransaction).toString("base64"), "BAUG");
  const [sent] = await wallet.features["solana:signAndSendTransaction"].signAndSendTransaction({
    account, transaction: bytes, chain: "solana:devnet",
  });
  assert.deepEqual([...sent.signature], [0]);
  assert.deepEqual(requests.filter(({ type }) => type.startsWith("sign")).map(({ type, data }) => [type, data]), [
    ["signMessages", { origin, signerAddress: address, messages: ["BwgJ"] }],
    ["signTransactions", { origin, signerAddress: address, transactions: ["BwgJ"] }],
    ["signAndSendTransactions", { origin, signerAddress: address, transactions: [{ transaction: "BwgJ", chain: "solana:devnet" }] }],
  ]);
});

function trackTickerShadows(window) {
  const roots = new WeakMap();
  const attach = window.Element.prototype.attachShadow;
  window.Element.prototype.attachShadow = function (options) {
    const root = attach.call(this, options);
    roots.set(this, root);
    return root;
  };
  return roots;
}

test("ticker badges keep their search, shield, swap and visibility interactions on X", async t => {
  const mint = "So11111111111111111111111111111111111111112";
  const other = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";
  const ticker = { id: mint, symbol: "JUP", name: "Jupiter", isVerified: true, usdPrice: 2, stats24h: { priceChange: 10 } };
  let shadows;
  const { window, requests } = await loadInjectedWallet(t, {
    getContentSettings: { tickerWidget: "enable", tickerDisabledSites: [], phantomCompat: false },
    "datapi:search": { tokens: [ticker, { ...ticker, id: other, symbol: "OTHER" }] },
    "datapi:getChart": { candles: [] },
    "datapi:getShield": { warnings: { [mint]: [{ severity: "warning", type: "not_verified", message: "Fixture warning" }] } },
  }, {
    origin: "https://x.com",
    body: '<article data-testid="tweet"><div data-testid="User-Name">Fixture</div><div data-testid="tweetText">Hello $JUP</div></article>',
    prepare: browser => { shadows = trackTickerShadows(browser); },
  });
  const { document } = window;
  const badgeHost = await waitFor(() => document.querySelector(".jup-ticker-badge > div"));
  const badge = shadows.get(badgeHost).querySelector(".badge");
  assert.match(badge.textContent, /\$JUP/);
  assert.equal(shadows.get(badgeHost).mode, "closed");
  assert.ok(requests.some(({ type, data }) => type === "datapi:search" && data.query === "JUP" && data.detail === "exists"));

  badge.click();
  const overlay = document.querySelector(".jup-ticker-popover");
  const panel = shadows.get(overlay);
  const buy = await waitFor(() => panel.querySelector(".swap-btn"));
  assert.match(buy.textContent, /Buy \$JUP/);
  assert.ok(requests.some(({ type, data }) => type === "datapi:search" && data.query === "JUP" && data.detail === "full"));
  buy.click();
  await waitFor(() => requests.some(({ type, data }) => type === "openTickerWidget" && data.mintAddress === mint && data.source === "ticker_widget"));

  panel.querySelector(".similar-toggle").click();
  assert.match(panel.querySelector(".similar-table").textContent, /OTHER/);
  (await waitFor(() => panel.querySelector(".shield-toggle"))).click();
  assert.match(panel.querySelector(".shield-warnings").textContent, /Fixture warning/);

  panel.querySelector(".settings-gear").click();
  const switches = await waitFor(() => panel.querySelectorAll(".switch").length === 2 && panel.querySelectorAll(".switch"));
  switches[1].click();
  await waitFor(() => requests.some(({ type, data }) => type === "updateTickerSettings" && data.verifiedOnly === true));
  window.dispatchEvent(new window.Event("scroll"));
  await waitFor(() => !badgeHost.isConnected && document.querySelector(".jup-ticker-badge > div"));
  assert.ok(requests.some(({ type, data }) => type === "datapi:search" && data.detail === "exists" && data.filters === "verified"));
});

test("CoinMarketCap uses the cached contract and pins the verified ticker result", async t => {
  const mint = "So11111111111111111111111111111111111111112";
  const token = { id: mint, symbol: "SOL", isVerified: true, usdPrice: 20 };
  let shadows;
  const { window, requests } = await loadInjectedWallet(t, {
    getContentSettings: { tickerWidget: "enable", tickerDisabledSites: [], phantomCompat: false },
    "cmcIndex:get": { rows: [["solana", [mint]]] },
    "datapi:search": { tokens: [token] },
    "datapi:getChart": { candles: [] },
    "datapi:getShield": { warnings: {} },
  }, {
    origin: "https://coinmarketcap.com",
    body: '<table><tr><td><a href="/currencies/solana/">Solana</a><p class="coin-item-symbol">SOL</p></td></tr></table>',
    prepare: browser => {
      shadows = trackTickerShadows(browser);
      browser.IntersectionObserver = class {
        constructor(notify) { this.notify = notify; }
        observe(target) { browser.queueMicrotask(() => this.notify([{ target, isIntersecting: true }])); }
        unobserve() {}
        disconnect() {}
      };
    },
  });
  const { document } = window;
  const badgeHost = await waitFor(() => document.querySelector(".jup-ticker-badge > div"));
  const badge = shadows.get(badgeHost).querySelector(".badge");
  badge.click();
  await waitFor(() => requests.some(({ type, data }) => type === "datapi:search" && data.detail === "full" && data.query === mint));
  const probes = requests.filter(({ type }) => type === "datapi:search");
  assert.deepEqual(probes.map(({ data }) => [data.query, data.filters]), [[mint, "verified"], [mint, "verified"]]);
});

test("Phantom compatibility round-trips legacy and v0 transactions through browser message handlers", async t => {
  const address = "11111111111111111111111111111111";
  const signature = Buffer.alloc(64, 7);
  const messageHeaderAndAccounts = Buffer.from([1, 0, 0, 1, ...Buffer.alloc(32), ...Buffer.alloc(32, 2), 0]);
  const wirePrefix = Buffer.concat([Buffer.from([1]), signature]);
  const legacy = Buffer.concat([wirePrefix, messageHeaderAndAccounts]);
  const v0 = Buffer.concat([wirePrefix, Buffer.from([128]), messageHeaderAndAccounts, Buffer.from([0])]);

  const { window, requests, origin } = await loadInjectedWallet(t, {
    getContentSettings: { tickerWidget: "disable", tickerDisabledSites: [], phantomCompat: true },
    connect: { accounts: [{ address, label: "Fixture" }] },
    signTransactions: { signedTransactions: [legacy.toString("base64"), v0.toString("base64")] },
    signAndSendTransactions: { signatures: ["1"] },
  });
  const provider = await waitFor(() => window.phantom?.solana);
  const { publicKey } = await provider.connect();
  assert.equal(provider.isConnected, true);
  assert.equal(publicKey.toBase58(), address);
  assert.deepEqual([...publicKey.toBytes()], Array(32).fill(0));

  const testTransaction = bytes => ({
    serialize(options) {
      assert.equal(options.requireAllSignatures, false);
      assert.equal(options.verifySignatures, false);
      return new window.Uint8Array(bytes);
    },
  });
  const [signedLegacy, signedV0] = await provider.signAllTransactions([testTransaction(legacy), {
    ...testTransaction(v0), version: 0,
  }]);
  assert.deepEqual(Buffer.from(signedLegacy.serialize({ requireAllSignatures: false, verifySignatures: false })), legacy);
  assert.equal(signedV0.version, 0);
  assert.deepEqual(Buffer.from(signedV0.serialize()), v0);
  assert.equal((await provider.signAndSendTransaction(testTransaction(legacy))).signature, "1");
  await assert.rejects(provider.signTransaction({ version: 1 }), /version 1 is not supported/);

  const payloads = requests.filter(({ type }) => type.startsWith("sign")).map(({ type, data }) => [type, data]);
  assert.deepEqual(payloads, [
    ["signTransactions", { origin, signerAddress: address, transactions: [legacy.toString("base64"), v0.toString("base64")] }],
    ["signAndSendTransactions", { origin, signerAddress: address, transactions: [
      { transaction: legacy.toString("base64"), chain: "solana:mainnet" },
    ] }],
  ]);
});

test("seed phrase onboarding previews a protected account and requires passphrase confirmation", async t => {
  const dom = new JSDOM(await readFile(new URL("popup.html", root), "utf8"), {
    url: extensionBase + "popup.html#/onboard", runScripts: "outside-only", pretendToBeVisual: true,
  });
  t.after(() => dom.window.close());
  const captured = [];
  const candidate = {
    address: "11111111111111111111111111111111", path: "m/44'/501'/0'/0'", derivationType: "slip10",
  };
  let autoApprove = { ...DEFAULT_AUTO_APPROVE_SETTINGS };
  const onboarding = transport({
    getWalletState: { state: "CLEAN" },
    getUserSettings: { uiMode: "popup" },
    getAccounts: { accounts: [] },
    previewMnemonicImport: { accounts: [candidate] },
  });
  const context = assignGlobals(dom, request => {
    captured.push(request);
    if (request.type === "getAutoApproveConfig") return { res: autoApprove };
    if (request.type === "setAutoApproveConfig") {
      autoApprove = { ...autoApprove, ...request.data };
      return { res: {} };
    }
    return onboarding(request);
  });
  dom.window.fetch = async () => Response.json({ data: [] });
  await loadModule("src/ui/wallet-app.js", context);
  const doc = dom.window.document;
  const visibleButton = label => [...doc.querySelectorAll("button, wa-button")].find(button => button.textContent.trim().includes(label));
  (await waitFor(() => visibleButton("Import an existing"))).click();
  (await waitFor(() => visibleButton("Seed Phrase"))).click();

  const input = await waitFor(() => doc.querySelector('input[name="bip39-passphrase"]'));
  assert.match(doc.getElementById("root").textContent, /12, 15, 18, 21, or 24 words/);
  assert.equal(input.type, "password");
  assert.equal(input.autocomplete, "off");
  const customPath = "m/44'/501'/0'/0'";
  const togglePath = visibleButton("Use a custom derivation path");
  togglePath.click();
  const pathInput = input.form.querySelector('input[type="text"]');
  pathInput.value = ` ${customPath} `;
  pathInput.dispatchEvent(new dom.window.Event("input", { bubbles: true }));
  togglePath.click();
  assert.equal(input.form.querySelector('input[type="text"]'), null);
  togglePath.click();
  assert.equal(input.form.querySelector('input[type="text"]').value, ` ${customPath} `);
  const mnemonic = "abandon ".repeat(14) + "address";
  doc.querySelector("textarea").value = mnemonic;
  input.value = "  démo fixture  ";
  input.form.requestSubmit();
  const preview = await waitFor(() => captured.find(({ type }) => type === "previewMnemonicImport"));
  assert.equal(preview.data.mnemonic, mnemonic);
  assert.equal(preview.data.path, customPath);
  assert.equal(preview.data.passphrase, "  démo fixture  ");
  assert.equal(input.value, "");

  const selected = await waitFor(() => [...doc.querySelectorAll("button, wa-button")]
    .find(button => !button.disabled && button.textContent.trim() === "Confirm"));
  selected.click();
  const confirmation = await waitFor(() => [...doc.querySelectorAll('input[name="bip39-passphrase"]')]
    .find(field => field.closest("label").textContent.includes("Confirm BIP-39 passphrase")));
  assert.equal(confirmation.value, "");
  assert.equal(confirmation.required, true);
  doc.querySelector('input[name="wallet-name-input"]').value = "Protected fixture";
  doc.querySelector('input[name="password-input"]').value = "local test password";
  doc.querySelector('input[name="confirm-password-input"]').value = "local test password";
  confirmation.value = "  démo fixture  ";
  confirmation.form.requestSubmit();
  const saved = await waitFor(() => captured.find(({ type }) => type === "import"));
  assert.equal(saved.data.derivationType, candidate.derivationType);
  assert.equal(saved.data.address, candidate.address);
  assert.equal(saved.data.passphrase, "  démo fixture  ");
  assert.equal(saved.data.privateKey, undefined);
  assert.equal(confirmation.value, "");

  const getStarted = await waitFor(() => visibleButton("Get Started"));
  assert.match(doc.getElementById("root").textContent, /Recommended Settings/);
  for (const platform of ["Jupiter", "Meteora", "Orb"]) {
    const toggle = doc.querySelector(`wa-switch[aria-label="${platform} Auto Approve"]`);
    assert.ok(toggle, `${platform} Auto Approve is available during onboarding`);
    assert.equal(toggle.checked, false);
  }
  assert.match(visibleButton("Spending Limit").textContent, /\$100\.00/);
  const orb = doc.querySelector('wa-switch[aria-label="Orb Auto Approve"]');
  orb.click();
  await waitFor(() => autoApprove.orbAutoApprove && orb.checked);
  assert.ok(captured.some(({ type, data }) => type === "setAutoApproveConfig" && data.orbAutoApprove === true));
  orb.click();
  await waitFor(() => !autoApprove.orbAutoApprove && !orb.checked);
  getStarted.click();
  const completion = await waitFor(() => doc.querySelector('section[aria-labelledby="meridia-onboard-complete-title"]'));
  const cards = completion.querySelectorAll('ul[aria-label="Wallet features"] > li');
  assert.equal(cards.length, 6);
  assert.equal(cards[0].querySelector("h2").textContent, "DeFi Portfolio");
  assert.equal(cards[5].querySelector("h2").textContent, "10x Lower Fees");
  const continueLink = completion.querySelector("a");
  assert.equal(continueLink.textContent.trim(), "Star Meridia on GitHub");
  assert.equal(continueLink.href, "https://github.com/gakmots/meridia-wallet");
});

test("Jupiter analytics opens a Preferences page and saves only an explicit choice", async t => {
  const dom = new JSDOM(await readFile(new URL("popup.html", root), "utf8"), {
    url: extensionBase + "popup.html#/settings", runScripts: "outside-only", pretendToBeVisual: true,
  });
  t.after(() => dom.window.close());
  let preference = false;
  const captured = [];
  const context = assignGlobals(dom, async request => {
    captured.push(request);
    switch (request.type) {
      case "getWalletState":
        return { res: { state: "UNLOCKED" } };
      case "getAccounts":
        return { res: { accounts: [] } };
      case "getUserSettings":
        return { res: { uiMode: "popup", jupiterTelemetry: preference } };
      case "getConnectedApps":
        return { res: { domains: [] } };
      case "updateUserSettings":
        if (request.data.type === "setJupiterTelemetry") preference = request.data.value;
        return { res: {} };
      default:
        return { res: {} };
    }
  });
  await loadModule("src/ui/wallet-app.js", context);
  const doc = dom.window.document;
  const title = "Send analytics to Jupiter";
  const preferenceUpdates = () => captured
    .filter(({ type, data }) => type === "updateUserSettings" && data.type === "setJupiterTelemetry")
    .map(({ data }) => data.value);
  const waitForRow = status => waitFor(() => {
    const preferences = [...doc.querySelectorAll("h2")]
      .find(heading => heading.textContent === "Preferences")?.parentElement;
    return [...(preferences?.querySelectorAll("button, wa-button") ?? [])]
      .find(button => button.textContent.replace(/\s+/g, " ").trim() === `${title} ${status}`);
  });
  const waitForChoice = (label, selected) => waitFor(() => [...doc.querySelectorAll('wa-button[aria-pressed]')]
    .find(button => button.textContent.trim() === label && button.getAttribute("aria-pressed") === String(selected) && !button.disabled));

  (await waitForRow("Disabled")).click();
  const enable = await waitForChoice("Enable", false);
  await waitForChoice("Disable", true);
  assert.equal(dom.window.location.hash, "#/settings/jupiter-analytics");
  assert.deepEqual(preferenceUpdates(), []);

  enable.click();
  await waitForChoice("Enable", true);
  assert.equal(preference, true);

  const back = [...doc.querySelectorAll("button, wa-button")].find(button => button.textContent === title);
  assert.ok(back);
  back.click();
  (await waitForRow("Enabled")).click();
  (await waitForChoice("Disable", false)).click();
  await waitForChoice("Disable", true);
  assert.equal(preference, false);
  assert.deepEqual(preferenceUpdates(), [true, false]);
});

test("message approval opens a passphrase sheet, supports cancel and retries on the same request", async t => {
  const requestId = "message-approval";
  const signerAddress = "11111111111111111111111111111111";
  const dom = new JSDOM(await readFile(new URL("popup.html", root), "utf8"), {
    url: extensionBase + "popup.html#/approve/message?id=" + requestId,
    runScripts: "outside-only", pretendToBeVisual: true,
  });
  t.after(() => dom.window.close());
  const { window } = dom;
  window.HTMLDialogElement.prototype.showModal = function () { this.open = true; };
  window.HTMLDialogElement.prototype.close = function () { this.open = false; };
  const attempts = [];
  const context = assignGlobals(dom, async ({ type, data }) => {
    if (type === "approve") {
      attempts.push(data);
      const value = data.signingPassphrase;
      if (value !== "  test passphrase  ") {
        const error = new SigningPassphraseError(value ? PASSPHRASE_MISMATCH : PASSPHRASE_REQUIRED);
        return { err: { name: error.name, message: error.message, stack: error.stack, code: error.code } };
      }
    }
    return { res: {
      getWalletState: { state: "UNLOCKED" },
      getAccounts: { accounts: [] },
      getUserSettings: { uiMode: "popup" },
      screenAddresses: { flagged: null },
      getPendingMessage: { id: requestId, signerAddress, type: "mnemonic", messages: ["Synthetic message"] },
    }[type] ?? {} };
  });
  await loadModule("src/ui/wallet-app.js", context);
  const doc = window.document;
  const findButton = (label, parent = doc) => [...parent.querySelectorAll("button, wa-button")]
    .find(button => button.textContent.trim() === label);
  const findSheet = () => doc.querySelector("wa-dialog.meridia-signing-sheet");

  (await waitFor(() => findButton("Sign"))).click();
  const cancelled = await waitFor(findSheet);
  assert.ok(doc.getElementById("root").textContent.includes("Synthetic message"));
  findButton("Cancel", cancelled).click();
  assert.equal(findSheet(), null);
  assert.equal(attempts.length, 1);

  await delay(0);
  findButton("Sign").click();
  const sheet = await waitFor(findSheet);
  const input = sheet.querySelector('input[name="bip39-passphrase"]');
  assert.equal(input.type, "password");
  assert.equal(input.autocomplete, "off");
  input.value = "wrong";
  input.form.requestSubmit();
  await waitFor(() => sheet.querySelector('[role="alert"]').textContent.includes("does not match"));
  assert.equal(input.value, "");
  assert.equal(findSheet(), sheet);
  input.value = "  test passphrase  ";
  input.form.requestSubmit();
  await waitFor(() => !findSheet());
  assert.deepEqual(attempts.map(attempt => [attempt.id, attempt.signingPassphrase]), [
    [requestId, undefined], [requestId, undefined], [requestId, "wrong"], [requestId, "  test passphrase  "],
  ]);
  assert.ok(!window.location.href.includes("passphrase"));
});

test("the standalone Passkey window sends the matching PRF registration result", async t => {
  const page = "passkey.html";
  const dom = new JSDOM(await readFile(new URL(page, root), "utf8"), {
    url: extensionBase + page + "?requestId=fixture-prf", runScripts: "outside-only",
  });
  t.after(() => dom.window.close());
  const captured = [];
  const context = assignGlobals(dom, transport({ passkeyPopupResult: {} }, captured));
  const credentialId = Buffer.from("passkey-fixture").toString("base64url");
  const secret = new dom.window.Uint8Array(32).fill(7);
  let registrationInput;
  Object.defineProperty(dom.window.navigator, "credentials", { value: {
    async create({ publicKey }) {
      registrationInput = publicKey.extensions.prf.eval.first;
      const status = dom.window.document.getElementById("root").textContent;
      assert.ok(status.includes("Waiting for biometrics") || status.includes("Registering"));
      return { id: credentialId, getClientExtensionResults: () => ({ prf: { enabled: true } }) };
    },
    async get({ publicKey }) {
      assert.equal(publicKey.userVerification, "required");
      assert.deepEqual(publicKey.extensions.prf.eval.first, registrationInput);
      return { id: credentialId, getClientExtensionResults: () => ({ prf: { results: { first: secret.buffer } } }) };
    },
  } });
  await loadModule("src/ui/passkey.js", context);
  const result = await waitFor(() => captured.find(request => request.type === "passkeyPopupResult"));
  assert.deepEqual(JSON.parse(JSON.stringify(result.data)), {
    requestId: "fixture-prf", success: true, credentialId,
    kdfSalt: Buffer.from(registrationInput).toString("base64"),
    prfOutput: Buffer.alloc(32, 7).toString("base64"),
  });
  await waitFor(() => secret.every(value => value === 0));
});

test("the key export prompt sends only the result to its pending extension request", async t => {
  const page = "passphrase.html";
  const dom = new JSDOM(await readFile(new URL(page, root), "utf8"), {
    url: extensionBase + page + "?requestId=fixture&address=test-account",
    runScripts: "outside-only", pretendToBeVisual: true,
  });
  t.after(() => dom.window.close());
  const captured = [];
  const context = assignGlobals(dom, transport({ passphrasePopupResult: { accepted: true } }, captured));
  await loadModule("src/ui/passphrase.js", context);
  const doc = dom.window.document;
  const input = doc.querySelector('input[name="bip39-passphrase"]');
  assert.equal(doc.getElementById("request-context").textContent, "Export key for test-account");
  input.value = "manual fixture";
  input.form.requestSubmit();
  const transmitted = await waitFor(() => captured.find(message => message.type === "passphrasePopupResult"));
  assert.equal(transmitted.data.passphrase, "manual fixture");
  assert.equal(transmitted.data.requestId, "fixture");
  assert.equal(input.value, "");
});

test("the locked popup toggles password visibility and leaves the reset confirmation safely", async t => {
  const dom = new JSDOM(await readFile(new URL("popup.html", root), "utf8"), {
    url: extensionBase + "popup.html#/unlock", runScripts: "outside-only", pretendToBeVisual: true,
  });
  t.after(() => dom.window.close());
  const requests = [];
  const context = assignGlobals(dom, transport({
    getWalletState: { state: "LOCKED" },
    getUserSettings: { uiMode: "popup" },
    getAccounts: { accounts: [] },
  }, requests));
  await loadModule("src/ui/wallet-app.js", context);
  const { document } = dom.window;
  const getButton = label => [...document.querySelectorAll("button, wa-button")].find(el => el.textContent.trim() === label);
  const input = await waitFor(() => document.getElementById("password-input"));
  assert.equal(document.querySelector("[data-wallet-brand-mark]").getAttribute("src"), "/icon/meridia-locked.svg");
  assert.equal(document.querySelector(".meridia-unlock-screen .meridian-mark").getAttribute("src"), "/icon/meridia-locked.svg");
  assert.equal(input.type, "password");
  input.nextElementSibling.click();
  assert.equal(input.type, "text");
  input.nextElementSibling.click();
  assert.equal(input.type, "password");
  // The test DOM does not load the extension stylesheet or run CSS animations.
  const noAnimation = document.createElement("style");
  noAnimation.textContent = "* { animation-name: none; }";
  document.head.append(noAnimation);
  getButton("Forgot Password?").click();
  const resetButton = await waitFor(() => getButton("Wipe & Reset Wallet"));
  assert.equal(document.querySelector(".meridia-lock-screen .meridian-mark").getAttribute("src"), "/icon/meridia-locked.svg");
  resetButton.click();
  const resetDialog = await waitFor(() => document.querySelector("wa-dialog"));
  assert.match(resetDialog.textContent, /Confirm Reset Wallet/);
  [...resetDialog.querySelectorAll("wa-button")].find(button => button.textContent.trim() === "Cancel").click();
  await waitFor(() => !document.querySelector("wa-dialog"));
  getButton("Try More Passwords").click();
  const restored = await waitFor(() => document.getElementById("password-input"));
  assert.equal(restored.type, "password");
  assert.ok(!requests.some(({ type }) => type === "factoryReset"));
});

test("password approval stays in place on an incorrect password and retries the same request", async t => {
  const id = "locked-approval-fixture";
  const dom = new JSDOM(await readFile(new URL("popup.html", root), "utf8"), {
    url: extensionBase + "popup.html#/unlock?id=" + id, runScripts: "outside-only", pretendToBeVisual: true,
  });
  t.after(() => dom.window.close());
  const requests = [];
  let attempts = 0;
  let finishUnlock;
  const fallback = transport({
    getWalletState: { state: "LOCKED" }, getUserSettings: { uiMode: "popup" },
    getAccounts: { accounts: [] },
  });
  const context = assignGlobals(dom, async request => {
    requests.push(request);
    if (request.type === "unlock") {
      if (++attempts === 1) return { err: { name: "Error", message: "Incorrect password fixture" } };
      return new Promise(resolve => { finishUnlock = () => resolve({ res: {} }); });
    }
    return fallback(request);
  });
  dom.window.console.error = noOperation;
  await loadModule("src/ui/wallet-app.js", context);
  const { document, Event } = dom.window;
  const password = await waitFor(() => document.getElementById("password-input"));
  const submit = password.form.querySelector("button[type=submit]");
  password.value = "incorrect fixture";
  password.form.requestSubmit();
  await waitFor(() => submit.textContent.trim() === "Incorrect Password");
  assert.equal(submit.disabled, true);
  assert.equal(document.getElementById("password-input"), password);
  assert.equal(requests.some(request => request.type === "approve"), false);

  password.value = "new fixture password";
  password.dispatchEvent(new Event("input", { bubbles: true }));
  assert.equal(submit.disabled, false);
  password.form.requestSubmit();
  await waitFor(() => finishUnlock);
  assert.equal(submit.disabled, true);
  finishUnlock();
  const approval = await waitFor(() => requests.find(request => request.type === "approve"));
  assert.deepEqual(JSON.parse(JSON.stringify(approval.data)), { id, isApproved: true });
});

async function loadApproval(t, page, replies, httpReplies, locale = "en-US") {
  const origin = "https://fixture.example";
  const id = "approval-fixture";
  const url = extensionBase + "popup.html#/approve/" + page + "?" + new URLSearchParams({ id, origin });
  const dom = new JSDOM(await readFile(new URL("popup.html", root), "utf8"), {
    url, runScripts: "outside-only", pretendToBeVisual: true,
  });
  t.after(() => dom.window.close());
  Object.defineProperty(dom.window.navigator, "language", { value: locale });
  const requests = [];
  const httpRequests = [];
  const context = assignGlobals(dom, transport({
    getWalletState: { state: "UNLOCKED" }, getUserSettings: { uiMode: "popup" },
    getAccounts: { accounts: [] }, screenAddresses: { flagged: null }, ...replies,
  }, requests));
  dom.window.fetch = async input => {
    const { pathname } = new URL(input.url ?? input);
    if (httpReplies[pathname]) {
      httpRequests.push({ path: pathname, body: await input.clone().json() });
      return Response.json(httpReplies[pathname]);
    }
    return Response.json({});
  };
  await loadModule("src/ui/wallet-app.js", context);
  const { document } = dom.window;
  return {
    document, id, origin, requests, httpRequests,
    button: label => [...document.querySelectorAll("button, wa-button")].find(el => el.textContent.trim() === label),
  };
}

test("connection approval displays site capabilities and sends the decision for its request", async t => {
  const screen = await loadApproval(t, "connect", {}, {
    "/v2/scan": { result: "UNKNOWN" },
  });
  const connect = await waitFor(() => screen.button("Connect"));
  const text = screen.document.getElementById("root").textContent;
  assert.match(text, /fixture\.example/);
  assert.match(text, /View your on-chain activity/);
  assert.match(text, /Sign without your approval/);
  connect.click();
  const approval = await waitFor(() => screen.requests.find(item => item.type === "approve"));
  assert.deepEqual(JSON.parse(JSON.stringify(approval.data)), { id: screen.id, isApproved: true });
});

for (const [page, scan] of [
  ["connect", { result: "MALICIOUS" }],
  ["transaction", { verdict: "WARNING" }],
  ["transaction", { verdict: "MALICIOUS" }],
]) {
  test(`${page} ${scan.result ?? scan.verdict} feedback never approves or dismisses a warning`, async t => {
    const screen = await loadApproval(t, page, {
      getPendingTransaction: { id: "approval-fixture", type: "mnemonic", signerAddress: "11111111111111111111111111111111", transactions: ["AQID"] },
    }, {
      "/v2/scan": { ...scan, reportId: "scan-123", warnings: ["Check this site"] },
      "/v2/scan/report": {},
    });
    const feedback = await waitFor(() => screen.button("Report it"));
    const submitted = () => screen.httpRequests.filter(item => item.path === "/v2/scan/report");
    assert.equal(submitted().length, 0);
    feedback.click();
    feedback.click();
    await waitFor(() => screen.document.body.textContent.includes("Report sent"));
    assert.deepEqual(submitted().map(item => item.body), [{ reportId: "scan-123", kind: "FALSE_POSITIVE" }]);
    assert.ok(screen.document.querySelector("wa-callout"));
    assert.ok(!screen.requests.some(item => item.type === "approve"));
  });
}

test("Ledger approval ignores site preferences and keeps overrides local to one request", async t => {
  const screen = await loadApproval(t, "transaction", {
    getPendingTransaction: {
      id: "approval-fixture", type: "ledger", signerAddress: "11111111111111111111111111111111",
      transactions: ["AQID"], ledgerClearSignEnabled: false,
    },
  }, { "/v2/scan": { verdict: "WARNING" } });
  const control = await waitFor(() => screen.document.querySelector('wa-switch[aria-label="Ledger Clear Signing"]'));
  assert.equal(control.checked, true);
  assert.equal(screen.button("Report it"), undefined);
  control.checked = false;
  control.dispatchEvent(new screen.document.defaultView.Event("change"));
  assert.equal(control.checked, true);
  (await waitFor(() => screen.button("Turn off"))).click();
  await waitFor(() => control.checked === false);
  assert.ok(!screen.requests.some(item => ["approve", "updateUserSettings"].includes(item.type)));
});

test("malformed simulation results leave a working manual review screen", async t => {
  const screen = await loadApproval(t, "transaction", {
    getPendingTransaction: { id: "approval-fixture", type: "mnemonic", signerAddress: "signer", transactions: ["AQID"] },
  }, {
    "/v2/scan": { result: "NOT_MALICIOUS" },
    "/v1/simulate": { status: "success", balanceChanges: { signer: [null] }, transactionBalanceChanges: {} },
  });
  await waitFor(() => screen.document.body.textContent.includes("Unable to estimate balance changes"));
  screen.button("Cancel").click();
  const answer = await waitFor(() => screen.requests.find(item => item.type === "approve"));
  assert.equal(answer.data.isApproved, false);
});

test("transaction approval renders simulation results and can reject the pending request", async t => {
  const signer = "11111111111111111111111111111111";
  const screen = await loadApproval(t, "transaction", {
    getPendingTransaction: { id: "approval-fixture", type: "mnemonic", signerAddress: signer, transactions: ["AQID"] },
  }, {
    "/v2/scan": { result: "UNKNOWN" },
    "/v1/simulate": {
      status: "success", networkFee: { payer: "sponsored" },
      balanceChanges: { [signer]: [{ id: "fixture-mint", symbol: "FCT", amount: -1, value: 2 }] },
    },
  });
  const root = screen.document.getElementById("root");
  await waitFor(() => root.textContent.includes("Gasless") && root.textContent.includes("FCT"));
  assert.deepEqual(screen.httpRequests.find(item => item.path === "/v1/simulate").body, {
    tx: "AQID", accounts: signer,
  });
  screen.button("Cancel").click();
  const approval = await waitFor(() => screen.requests.find(item => item.type === "approve"));
  assert.deepEqual(JSON.parse(JSON.stringify(approval.data)), { id: screen.id, isApproved: false });
});

test("transaction approval hands a Trezor request to the device and returns its signature", async t => {
  const signer = "11111111111111111111111111111111";
  const path = "m/44'/501'/0'/0'";
  const screen = await loadApproval(t, "transaction", {
    getPendingTransaction: { id: "approval-fixture", type: "trezor", signerAddress: signer, path, transactions: ["AQID"] },
    "trezor:signTransaction": { signature: "BAUG" },
  }, { "/v2/scan": { result: "UNKNOWN" } });
  (await waitFor(() => screen.button("Confirm"))).click();
  const root = screen.document.getElementById("root");
  await waitFor(() => root.textContent.includes("Approve in Trezor Suite and on your device"));
  const sign = await waitFor(() => screen.requests.find(request => request.type === "trezor:signTransaction"));
  assert.deepEqual(JSON.parse(JSON.stringify(sign.data)), { signerAddress: signer, path, transaction: "AQID" });
  const approval = await waitFor(() => screen.requests.find(request => request.type === "approve"));
  assert.deepEqual(JSON.parse(JSON.stringify(approval.data)), { id: screen.id, isApproved: true, signatures: ["BAUG"] });
});

test("a settings list updates without replacing the remaining site row", async t => {
  const dom = new JSDOM(await readFile(new URL("popup.html", root), "utf8"), {
    url: extensionBase + "popup.html#/settings/connected-apps", runScripts: "outside-only", pretendToBeVisual: true,
  });
  t.after(() => dom.window.close());
  const requests = [];
  let domains = ["first.example", "second.example"];
  const fallback = transport({
    getWalletState: { state: "UNLOCKED" }, getUserSettings: { uiMode: "popup" }, getAccounts: { accounts: [] },
  }, requests);
  const context = assignGlobals(dom, async request => {
    if (request.type === "getConnectedApps") return { res: { domains } };
    if (request.type === "removeConnectedApps") {
      requests.push(request);
      domains = domains.filter(domain => !request.data.domains.includes(domain));
      return { res: {} };
    }
    return fallback(request);
  });
  await loadModule("src/ui/wallet-app.js", context);

  const document = dom.window.document;
  const row = domain => [...document.querySelectorAll("#root button")]
    .map(button => button.parentElement)
    .find(element => element.textContent.includes(domain) && !element.textContent.includes("Connected Apps"));
  const first = await waitFor(() => row("first.example"));
  const second = await waitFor(() => row("second.example"));
  first.querySelector("button").click();
  const request = await waitFor(() => requests.find(item => item.type === "removeConnectedApps"));
  assert.deepEqual([...request.data.domains], ["first.example"]);
  await waitFor(() => !first.isConnected);
  assert.equal(row("second.example"), second);
});

test("recovered insertions preserve ordered slots and keyed DOM nodes", async t => {
  const dom = new JSDOM("<main></main>", { runScripts: "outside-only", pretendToBeVisual: true });
  t.after(() => dom.window.close());
  const context = assignGlobals(dom, transport({}));
  const { createRoot, createSignal, insert } = await loadModule([
    "src/ui/runtime/solid-reactivity.js", "src/ui/runtime/dom-slots.js",
  ], context);
  const { document } = dom.window;
  const main = document.querySelector("main");
  const marker = document.createTextNode("after");
  const first = document.createElement("input");
  const second = document.createElement("input");
  first.value = "first";
  second.value = "second";
  main.append(marker);
  const [rows, setRows] = createSignal([first, second]);
  const dispose = createRoot(cleanup => {
    insert(main, "before", marker);
    insert(main, rows, marker);
    insert(main, "tail", null);
    return cleanup;
  });
  t.after(dispose);
  assert.equal(main.textContent, "beforeaftertail");
  assert.deepEqual([...main.children], [first, second]);
  setRows([second, first]);
  assert.deepEqual([...main.children], [second, first]);
  assert.equal(first.value, "first");
  assert.equal(second.value, "second");
  assert.equal(main.textContent, "beforeaftertail");
});

async function openWalletPage(t, path, sendMessage, prepare = () => {}, page = "popup.html") {
  const dom = new JSDOM(await readFile(new URL(page, root), "utf8"), {
    url: extensionBase + page + "#" + path, runScripts: "outside-only", pretendToBeVisual: true,
  });
  t.after(() => dom.window.close());
  const context = assignGlobals(dom, sendMessage);
  dom.window.chrome.storage.local.get = async () => ({ last_seen_changelog_version: manifest.version });
  await prepare(dom.window);
  await loadModule("src/ui/wallet-app.js", context);
  const { document } = dom.window;
  const main = document.getElementById("root");
  const button = label => [...main.querySelectorAll("button, wa-button")].find(el => el.textContent.trim() === label);
  return { main, button, window: dom.window };
}

const settingsFixture = {
  getWalletState: { state: "UNLOCKED" }, getAccounts: { accounts: [] }, screenAddresses: { flagged: null },
};

test("the auto-lock and Phantom settings send the same scoped updates", async t => {
  const requests = [];
  const settings = { uiMode: "popup", lockDelayMinutes: 10, phantomCompat: false };
  const fallback = transport({ ...settingsFixture, getUserSettings: settings, getConnectedApps: { domains: [] } }, requests);
  const { button, main, window } = await openWalletPage(t, "/settings/auto-lock", async request => {
    if (request.type === "updateUserSettings") {
      if (request.data.type === "setLockDelayMinutes") settings.lockDelayMinutes = request.data.delay;
      if (request.data.type === "setPhantomCompat") settings.phantomCompat = request.data.value;
    }
    return fallback(request);
  });
  await waitFor(() => button("10 minutes")?.getAttribute("aria-pressed") === "true");
  button("30 minutes").click();
  await waitFor(() => button("30 minutes")?.getAttribute("aria-pressed") === "true");
  assert.equal(button("10 minutes").getAttribute("aria-pressed"), "false");

  window.location.hash = "#/settings/phantom-compat";
  await waitFor(() => button("Disable")?.getAttribute("aria-pressed") === "true");
  button("Enable").click();
  await waitFor(() => button("Enable")?.getAttribute("aria-pressed") === "true");
  assert.match(main.textContent, /Please reload the dApps and reconnect/);
  assert.deepEqual(requests.filter(request => request.type === "updateUserSettings").map(({ data }) => ({ ...data })), [
    { type: "setLockDelayMinutes", delay: 30, sourceViewMode: "popup" },
    { type: "setPhantomCompat", value: true, sourceViewMode: "popup" },
  ]);
});

test("password settings validate confirmation before sending an update", async t => {
  const requests = [];
  const { main, button, window } = await openWalletPage(t, "/settings",
    transport({ ...settingsFixture, getUserSettings: { uiMode: "popup" }, getConnectedApps: { domains: [] } }, requests));
  const noAnimation = window.document.createElement("style");
  noAnimation.textContent = "* { animation-name: none; }";
  window.document.head.append(noAnimation);
  (await waitFor(() => button("Change Password"))).click();
  const form = await waitFor(() => main.querySelector("form"));
  form.elements["current-input"].value = "fixture old";
  form.elements["new-input"].value = "fixture new";
  form.elements["confirm-input"].value = "different fixture";
  button("Update").click();
  await waitFor(() => window.document.querySelector("wa-dialog")?.textContent.includes("New passwords do not match."));
  assert.equal(requests.some(request => request.type === "updatePassword"), false);
  [...window.document.querySelectorAll("wa-dialog wa-button")].find(el => el.textContent.trim() === "OK").click();
  await waitFor(() => !window.document.querySelector("wa-dialog"));
  form.elements["confirm-input"].value = "fixture new";
  button("Update").click();
  const update = await waitFor(() => requests.find(request => request.type === "updatePassword"));
  assert.deepEqual({ ...update.data }, { oldPassword: "fixture old", newPassword: "fixture new" });
  await waitFor(() => window.document.body.textContent.includes("Your password has been updated successfully."));
});

test("rename validates labels and preserves whole graphemes while editing", async t => {
  const address = "11111111111111111111111111111111";
  const requests = [];
  const account = { type: "mnemonic", label: "Original name", address };
  const { button, main, window } = await openWalletPage(t, "/settings", transport({
    ...settingsFixture, getUserSettings: { uiMode: "popup" }, getAccounts: { accounts: [account], selectedAddress: address },
    getConnectedApps: { domains: [] },
  }, requests), undefined, "wallet.html");
  await waitFor(() => button("Manage Settings"));
  window.location.hash = "#/accounts/" + address + "/rename";
  await waitFor(() => button("Rename Wallet") && main.textContent.includes(account.label));
  const input = main.querySelector("input");
  assert.equal(window.document.activeElement, input);
  const change = value => {
    input.value = value;
    input.dispatchEvent(new window.Event("input", { bubbles: true }));
  };
  change(" \u202ehello ");
  assert.match(main.textContent, /Wallet name has invalid characters/);
  button("Rename").click();
  assert.equal(requests.some(request => request.data?.type === "setAccountLabel"), false);
  const emoji = "👩‍💻";
  change(emoji.repeat(21));
  assert.equal(input.value, emoji.repeat(20));
  assert.match(main.textContent, /20\/20/);
  change("  Savings  ");
  button("Rename").click();
  const update = await waitFor(() => requests.find(request => request.data?.type === "setAccountLabel"));
  assert.deepEqual({ ...update.data }, { type: "setAccountLabel", address, label: "Savings", sourceViewMode: "window" });
  await waitFor(() => !button("Rename Wallet"));
});

test("retired Sui links cannot reveal or copy a stale deposit address", async t => {
  const { main, button } = await openWalletPage(t, "/receive?chain=sui", transport(settingsFixture), window => {
    window.fetch = async () => Response.json({ icons: {}, depositChains: [
      { key: "sui", label: "Sui", chainId: 999, depositAddress: "stale-deposit" },
    ] });
  });
  await waitFor(() => main.textContent.includes("no longer use Sui"));
  assert.equal(button("Copy Address").disabled, true);
  assert.ok(!main.textContent.includes("stale-deposit"));
  assert.ok(!button("Confirm Sui"));
});

test("receiving on another network requires confirmation before querying tokens or copying", async t => {
  const address = "11111111111111111111111111111111";
  const depositAddress = "0x1111111111111111111111111111111111111111";
  const copied = [];
  const tokenQueries = [];
  const { button, main } = await openWalletPage(t, "/receive?chain=base", transport({
    ...settingsFixture, getUserSettings: { uiMode: "popup" },
    getAccounts: { accounts: [{ type: "mnemonic", label: "Test account", address }], selectedAddress: address },
  }), window => {
    Object.defineProperty(window.navigator, "clipboard", { value: { writeText: async text => copied.push(text) } });
    window.fetch = async input => {
      const url = new URL(input.url ?? input);
      if (url.pathname.endsWith("/deposit-addresses")) {
        assert.equal(url.searchParams.get("destinationAddress"), address);
        return Response.json({ depositChains: [{ key: "base", chainId: 8453, label: "Base", depositAddress,
          minDeposit: "1.00", feeSchedule: { model: "maxBaseBps", baseUsd: 0.2, stableBps: 100, otherBps: 200 } }] });
      }
      if (url.pathname.endsWith("/deposit-chain-icons")) return Response.json({ icons: {} });
      if (url.pathname.endsWith("/deposit-tokens")) {
        tokenQueries.push(url.searchParams.get("chainId"));
        return Response.json({ allChecksSucceeded: true, tokens: [{
          address: depositAddress, symbol: "USDC", isQuoteToken: true, slippageBps: 100,
        }] });
      }
      return Response.json({});
    };
  }, "wallet.html");
  const confirm = await waitFor(() => button("Confirm Base")).catch(() => {
    assert.fail("Expected network confirmation. Page text: " + main.textContent.trim().replace(/\s+/g, " ").slice(0, 300));
  });
  assert.equal(button("Copy Address").disabled, true);
  button("Copy Address").click();
  assert.deepEqual(copied, []);
  assert.deepEqual(tokenQueries, []);
  confirm.click();
  await waitFor(() => main.textContent.includes("USDC") && !button("Copy Address")?.disabled);
  assert.deepEqual(tokenQueries, ["8453"]);
  assert.match(main.textContent, /Max Slippage\s*1%/);
  button("Copy Address").click();
  assert.deepEqual(copied, [depositAddress]);
  assert.ok(button("Copied"));
});

test("the spending limit editor displays the saved limit and saves a rounded replacement", async t => {
  let perTxUsd = 100;
  const requests = [];
  const fallback = transport({ ...settingsFixture, getUserSettings: { uiMode: "popup" }, getConnectedApps: { domains: [] } }, requests);
  const { button, main } = await openWalletPage(t, "/settings", async request => {
    if (request.type === "getAutoApproveConfig") return { res: { ...DEFAULT_AUTO_APPROVE_SETTINGS, perTxUsd } };
    if (request.type === "setAutoApproveConfig") perTxUsd = request.data.perTxUsd;
    return fallback(request);
  });
  await waitFor(() => main.textContent.includes("Auto Approve"));
  [...main.querySelectorAll("button, wa-button")].find(el => el.textContent.trim().startsWith("Auto Approve")).click();
  const limit = await waitFor(() => [...main.querySelectorAll("button, wa-button")].find(el => el.textContent.includes("$100.00")));
  limit.click();
  const input = await waitFor(() => main.querySelector('input[placeholder="No limit"]'));
  assert.equal(button("Save").disabled, true);
  const change = value => {
    input.value = value;
    input.dispatchEvent(new input.ownerDocument.defaultView.Event("input", { bubbles: true }));
  };
  change("0");
  assert.match(main.textContent, /Enter a positive amount/);
  assert.equal(button("Save").disabled, true);
  change("123.456");
  button("Save").click();
  const update = await waitFor(() => requests.find(request => request.type === "setAutoApproveConfig"));
  assert.deepEqual({ ...update.data }, { perTxUsd: 123.46, sourceViewMode: "popup" });
  await waitFor(() => main.textContent.includes("$123.46") && !main.querySelector('input[placeholder="No limit"]'));
});

test("Auto Earn records risk consent separately and sends the configured token threshold", async t => {
  const address = "11111111111111111111111111111111";
  const mint = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";
  const requests = [];
  let config = { riskAccepted: false };
  const fallback = transport({
    ...settingsFixture, getUserSettings: { uiMode: "popup" }, getConnectedApps: { domains: [] },
    getAccounts: { accounts: [{ type: "mnemonic", label: "Fixture account", address }], selectedAddress: address },
  }, requests);
  const { button, main } = await openWalletPage(t, "/settings", async request => {
    if (request.type === "getAutoEarnSettings") return { res: config };
    if (request.type === "upsertAutoEarnSettings") {
      const { riskAccepted, config: tokenConfig } = request.data;
      config = tokenConfig ? { riskAccepted, config: tokenConfig } : { ...config, riskAccepted };
    }
    return fallback(request);
  }, window => {
    window.fetch = async input => {
      const { pathname } = new URL(input.url ?? input);
      if (pathname.endsWith("/lend/markets")) return Response.json([{ mint, symbol: "USDC", totalApy: 0.05, decimals: 6 }]);
      if (pathname.includes("/portfolio/holdings/")) return Response.json({ totalValue: 0, tokens: [] });
      return Response.json({});
    };
  });
  const navigate = await waitFor(() => [...main.querySelectorAll("button, wa-button")].find(el => el.textContent.trim().startsWith("Auto Earn")));
  navigate.click();
  const risk = await waitFor(() => [...main.querySelectorAll("wa-checkbox")]
    .find(el => el.textContent.includes("I understand the risks")));
  assert.equal(button("Save").disabled, true);
  risk.click();
  await waitFor(() => config.riskAccepted);
  const token = await waitFor(() => [...main.querySelectorAll("wa-switch")]
    .find(el => !el.disabled && el !== risk));
  token.click();
  await waitFor(() => button("Save") && !button("Save").disabled);
  button("Save").click();
  await waitFor(() => config.config?.tokenConfigs[mint]);
  assert.deepEqual(requests.filter(({ type }) => type === "upsertAutoEarnSettings").map(({ data }) => {
    return JSON.parse(JSON.stringify(data));
  }), [
    { address, riskAccepted: true, sourceViewMode: "popup" },
    { address, riskAccepted: true, config: { tokenConfigs: { [mint]: { thresholdAmount: "10000000" } } }, sourceViewMode: "popup" },
  ]);
  await waitFor(() => button("Manage Settings"));
});

test("address book keeps tabs and rejects an invalid address before saving", async t => {
  const address = "11111111111111111111111111111111";
  const requests = [];
  const { button, main, window } = await openWalletPage(t, "/settings", transport({
    ...settingsFixture, getUserSettings: { uiMode: "popup" }, getConnectedApps: { domains: [] },
    listSavedContacts: { contacts: [] }, listRecentContacts: { contacts: [] },
  }, requests), undefined, "wallet.html");
  (await waitFor(() => button("Address Book"))).click();
  await waitFor(() => main.textContent.includes("Addresses you save will appear here"));
  const tab = label => [...main.querySelectorAll("div, button")].find(node =>
    node.children.length === 0 && node.textContent.trim() === label,
  );
  tab("Recent").click();
  await waitFor(() => main.textContent.includes("Addresses you recently sent to will appear here"));
  tab("Saved").click();
  (await waitFor(() => button("Save New Address"))).click();
  const input = await waitFor(() => main.querySelector("#address-input"));
  const name = main.querySelector('input[name="label-input"]');
  function type(field, value) {
    field.value = value;
    field.dispatchEvent(new window.Event("input", { bubbles: true }));
  }
  type(input, "invalid address");
  input.dispatchEvent(new window.Event("blur"));
  type(name, "  Fixture  ");
  await waitFor(() => main.textContent.includes("Recipient address is not a valid Solana address."));
  assert.equal(button("Save").disabled, true);
  assert.equal(requests.some(item => item.type === "upsertSavedContact"), false);
  type(input, address);
  (await waitFor(() => !button("Save").disabled && button("Save"))).click();
  const update = await waitFor(() => requests.find(item => item.type === "upsertSavedContact"));
  assert.deepEqual({ ...update.data }, { address, label: "Fixture" });
  await waitFor(() => !main.querySelector("#address-input"));
});

test("watch-only onboarding validates the address and advances to the label step", async t => {
  const address = "11111111111111111111111111111111";
  const { main, button, window } = await openWalletPage(t, "/onboard", transport({
    getWalletState: { state: "CLEAN" }, getUserSettings: { uiMode: "popup" }, getAccounts: { accounts: [] },
  }));
  const choice = title => [...main.querySelectorAll("button, wa-button")].find(option => option.textContent.trim().startsWith(title));
  (await waitFor(() => choice("Import an existing wallet"))).click();
  (await waitFor(() => choice("Watch Address"))).click();
  const input = await waitFor(() => main.querySelector("textarea"));
  input.value = address;
  input.dispatchEvent(new window.Event("input", { bubbles: true }));
  button("Next").click();
  await waitFor(() => main.textContent.includes("Label Your Wallet"));
});

test("the account export page reveals key fields only after the authorized export reply", async t => {
  const address = "11111111111111111111111111111111";
  const exported = "AQID";
  const requests = [];
  const fallback = transport({
    ...settingsFixture, getUserSettings: { uiMode: "popup" },
    getAccounts: { accounts: [{ address, label: "Fixture", type: "standalone" }], selectedAddress: address },
  }, requests);
  const { main, window } = await openWalletPage(t, "/accounts/" + address + "/key", async request => {
    if (request.type === "export") {
      requests.push(request);
      return { res: { type: "standalone", privateKey: exported } };
    }
    return fallback(request);
  }, undefined, "wallet.html");
  const noAnimation = window.document.createElement("style");
  noAnimation.textContent = "* { animation-name: none; }";
  window.document.head.append(noAnimation);
  const dialog = await waitFor(() => window.document.querySelector("wa-dialog"));
  assert.equal(main.textContent.includes(exported), false);
  assert.equal(requests.some(item => item.type === "export"), false);
  dialog.querySelector("input").value = "fixture password";
  dialog.querySelector('button[type="submit"]').click();
  const request = await waitFor(() => requests.find(item => item.type === "export"));
  assert.deepEqual({ ...request.data }, { address, password: "fixture password" });
  await waitFor(() => main.textContent.includes("Private Key (Base 64)") && main.textContent.includes(exported));
  await waitFor(() => !window.document.querySelector("wa-dialog"));
});

test("wallet search uses the requested query and opens a matching feature", async t => {
  let searched;
  const opened = [];
  const requests = [];
  const { button, main, window } = await openWalletPage(t, "/search", transport({
    ...settingsFixture, getUserSettings: { uiMode: "popup" }, listGlobalSearchHistory: { items: [] },
  }, requests), window => {
    window.open = url => opened.push(url);
    window.fetch = async input => {
      const url = new URL(input.url ?? input);
      if (url.pathname.endsWith("/v2/search")) {
        searched = url.searchParams.get("query");
        return Response.json([{
          type: "link", category: "Feature", title: "Feature fixture", description: "Search result fixture",
          url: "https://jup.ag/swap",
        }]);
      }
      return Response.json([]);
    };
  }, "wallet.html");
  const search = await waitFor(() => main.querySelector("#search-input"));
  search.value = " feature ";
  search.dispatchEvent(new window.Event("input", { bubbles: true }));
  const result = await waitFor(() => [...main.querySelectorAll("button, wa-button")].find(el => el.textContent.includes("Feature fixture")));
  assert.equal(searched, "feature");
  result.click();
  const saved = await waitFor(() => requests.find(item => item.type === "upsertGlobalSearchHistory"));
  assert.equal(saved.data.symbol, "Feature fixture");
  assert.equal(saved.data.type, "link");
  const target = new URL(opened[0]);
  assert.equal(target.pathname, "/swap");
  assert.equal(target.searchParams.get("utm_content"), "search_result");
  assert.equal(button("Search").textContent.trim(), "Search");
});

test("wallet search history restores link attribution and keeps the opener isolated", async t => {
  const item = { type: "link", id: "history-link", symbol: "Saved feature", category: "Feature", url: "/swap" };
  const requests = [];
  const opened = [];
  const { main } = await openWalletPage(t, "/search", transport({
    ...settingsFixture, listGlobalSearchHistory: { items: [{ ...item, lastClicked: 123 }] },
  }, requests), window => {
    window.open = (...args) => opened.push(args);
    window.fetch = async () => Response.json([]);
  }, "wallet.html");

  const recent = await waitFor(() => [...main.querySelectorAll("button, wa-button")]
    .find(button => button.textContent.includes(item.symbol)));
  recent.click();
  const [target, name, features] = await waitFor(() => opened[0]);
  const url = new URL(target);
  assert.equal(url.origin, "https://jup.ag");
  assert.equal(url.pathname, "/swap");
  assert.equal(url.searchParams.get("utm_content"), "search_history");
  assert.equal(name, "_blank");
  assert.equal(features, "noopener");
  assert.deepEqual({ ...requests.find(request => request.type === "upsertGlobalSearchHistory").data }, item);
});

test("the send form keeps draft amount and mint when opening contacts", async t => {
  const mint = "So11111111111111111111111111111111111111112";
  const { main, window } = await openWalletPage(t, "/send?amount=0.5&mint=" + mint, transport({
    ...settingsFixture, getUserSettings: { uiMode: "popup" },
    listSavedContacts: { contacts: [] }, listRecentContacts: { contacts: [] },
  }), window => { window.fetch = async () => Response.json([]); }, "wallet.html");
  const amount = await waitFor(() => main.querySelector('input[placeholder="0.00"]'));
  assert.equal(amount.value, "0.5");
  const buttons = [...main.querySelectorAll("button, wa-button")];
  const send = buttons.find(button => button.textContent.trim() === "Send");
  assert.equal(send.disabled, true);
  const recipient = main.querySelector("textarea");
  const contacts = recipient.parentElement.querySelector('[class~="i-tabler:address-book"]').closest("button");
  assert.ok(contacts);
  contacts.click();
  await waitFor(() => window.location.hash.startsWith("#/address-book?"));
  const query = new URLSearchParams(window.location.hash.split("?")[1]);
  assert.deepEqual(Object.fromEntries(query), { amount: "0.5", mint });
});

test("order tabs request the active history for the selected wallet", async t => {
  const address = "11111111111111111111111111111111";
  const calls = [];
  const { main, button } = await openWalletPage(t, "/orders", transport({
    ...settingsFixture,
    getUserSettings: { uiMode: "popup" },
    getAccounts: { accounts: [{ address, type: "mnemonic", label: "Fixture" }], selectedAddress: address },
    getTriggerAuthToken: { token: "fixture-order-token" },
  }), window => {
    window.fetch = async request => {
      const url = new URL(request.url ?? request);
      if (url.pathname.includes("/orders/history")) {
        calls.push({ url, authorization: request.headers.get("authorization") });
        return Response.json({ orders: [], pagination: { total: 0, limit: 10, offset: 0 } });
      }
      if (url.pathname.includes("/holdings")) return Response.json({ tokens: [], totalValue: 0 });
      return Response.json({});
    };
  }, "wallet.html");
  await waitFor(() => main.textContent.includes("Your limit orders will appear here"));
  (await waitFor(() => button("DCA"))).click();
  await waitFor(() => main.textContent.includes("Your DCA orders will appear here"));
  assert.deepEqual(calls.map(({ url }) => url.pathname), ["/trigger/v2/orders/history", "/trigger/v2/orders/history/dca"]);
  for (const { url, authorization } of calls) {
    assert.equal(authorization, "Bearer fixture-order-token");
    assert.deepEqual(Object.fromEntries(url.searchParams), {
      state: "active", limit: "10", offset: "0", sort: "updated_at", dir: "desc",
    });
  }
});

function mockWalletCanvas(window) {
  window.HTMLCanvasElement.prototype.getContext = function () {
    return new Proxy({ canvas: this, measureText: () => ({ width: 0 }) }, {
      get: (context, name) => name in context ? context[name] : noOperation,
    });
  };
}

test("the PnL calendar renders daily balances and updates the selected month", async t => {
  const address = "11111111111111111111111111111111";
  const months = [];
  const { main, button, window } = await openWalletPage(t, "/pnl", transport({
    ...settingsFixture,
    getUserSettings: { uiMode: "popup", showBalances: true },
    getAccounts: { accounts: [{ address, type: "mnemonic", label: "Fixture" }], selectedAddress: address },
  }), fixtureWindow => {
    mockWalletCanvas(fixtureWindow);
    fixtureWindow.fetch = async request => {
      const url = new URL(request.url ?? request);
      if (url.pathname.endsWith("/calendar")) {
        const month = url.searchParams.get("month");
        months.push(month);
        return Response.json({
          days: [{ day: month + "-01", pnlRealised: 42, volume: 100, trades: 2 }],
          currentStreak: 1, longestStreak: 3,
        });
      }
      if (url.pathname.endsWith("/positions")) return Response.json({ positions: [] });
      if (url.pathname.includes("/pnl/")) return Response.json({ total: { pnlTotal: 42, pnlUnrealised: 0, pnlRealised: 42 } });
      if (url.pathname.includes("/holdings")) return Response.json({ tokens: [], totalValue: 0 });
      return Response.json({});
    };
  });
  const winningDay = await waitFor(() => main.querySelector('[class~="bg-green-400/70"]'));
  winningDay.dispatchEvent(new window.MouseEvent("mouseenter"));
  await waitFor(() => window.document.body.textContent.includes("Daily PnL"));
  assert.match(main.textContent, /Win streak\s*1d\s*·\s*Best\s*3d/);
  const previous = main.querySelector('[class~="i-tabler:chevron-left"]').closest("button");
  previous.click();
  await waitFor(() => months.length === 2);
  assert.notEqual(months[0], months[1]);
  (await waitFor(() => button("Today"))).click();
  assert.equal(button("Today"), undefined);
});

test("the expanded portfolio keeps small tokens behind the minimum-value toggle", async t => {
  const address = "11111111111111111111111111111111";
  const normal = { id: "So11111111111111111111111111111111111111112", name: "Solana", symbol: "SOL", amount: 1, value: 25, price: 25 };
  const small = { id: "Es9vMFrzaCERsHeFXkxF1UZhUPppw6pk3bP8yTqRhapb", name: "Small fixture", symbol: "TINY", amount: 0.1, value: 0.1, price: 1 };
  const { main } = await openWalletPage(t, "/home", transport({
    ...settingsFixture,
    getCachedAccountBalances: { balances: {} },
    getUserSettings: { uiMode: "popup", showBalances: true, holdingsValueFilter: 1 },
    getAccounts: { accounts: [{ address, type: "mnemonic", label: "Fixture" }], selectedAddress: address },
  }), window => {
    mockWalletCanvas(window);
    window.fetch = async request => {
      const url = new URL(request.url ?? request);
      if (url.pathname.includes("/holdings")) return Response.json({ tokens: [normal, small], totalValue: 25.1 });
      if (url.pathname.includes("/positions")) return Response.json({ platforms: [], airdrops: [], totalValue: 0, allFetchersSucceeded: true });
      if (url.pathname.includes("/histories")) return Response.json({ points: [] });
      if (url.pathname.includes("/pnl")) return Response.json({ total: { pnlTotal: 0, pnlUnrealised: 0, pnlRealised: 0 } });
      return Response.json([]);
    };
  }, "wallet.html");
  const table = await waitFor(() => main.querySelector('table[aria-label="Token holdings"]'));
  assert.match(table.textContent, /SOL/);
  assert.doesNotMatch(table.textContent, /TINY/);
  const showSmall = [...main.querySelectorAll("button, wa-button")].find(button => button.textContent === "Show small balances");
  assert.ok(showSmall);
  showSmall.click();
  await waitFor(() => table.textContent.includes("TINY"));
});

const tradeWallet = "11111111111111111111111111111111";
const solMint = "So11111111111111111111111111111111111111112";
const usdcMint = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";
const tradeTokens = [
  { id: solMint, symbol: "SOL", name: "Solana", decimals: 9, amount: 2, rawAmount: "2000000000", usdPrice: 100, price: 100, value: 200 },
  { id: usdcMint, symbol: "USDC", name: "USD Coin", decimals: 6, amount: 5, rawAmount: "5000000", usdPrice: 1, price: 1, value: 5 },
];

function tradeWalletTransport(extra = {}, captured) {
  return transport({
    ...settingsFixture, getUserSettings: { uiMode: "popup", showBalances: true },
    getAccounts: { accounts: [{ address: tradeWallet, type: "mnemonic", label: "Fixture" }], selectedAddress: tradeWallet },
    getTriggerAuthToken: { token: "fixture-order-token" }, getCachedAccountBalances: { balances: {} },
    ...extra,
  }, captured);
}

function tradeFixtureResponse(url) {
  if (url.pathname.endsWith("/assets/search")) return Response.json(tradeTokens.filter(
    token => url.searchParams.get("query")?.includes(token.id),
  ));
  if (url.pathname.includes("/holdings/")) return Response.json({ tokens: tradeTokens, totalValue: 205 });
  if (url.pathname.endsWith("/shield")) return Response.json({ warnings: {} });
  if (url.pathname.includes("/orders/history")) return Response.json({ orders: [], pagination: { total: 0, limit: 10, offset: 0 } });
  return Response.json({});
}

function enterAmount(window, input, value) {
  input.value = value;
  input.dispatchEvent(new window.Event("input", { bubbles: true }));
}

test("Swap opens both token pickers and keeps tokens with missing or zero balances selectable", async t => {
  const unheld = { id: "Es9vMFrzaCERsHeFXkxF1UZhUPppw6pk3bP8yTqRhapb", symbol: "UNHELD", decimals: 6, usdPrice: 1 };
  const zero = { id: "DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263", symbol: "ZERO", decimals: 5, usdPrice: 1 };
  const tokens = [...tradeTokens, unheld, zero];
  const holdings = [
    { ...tradeTokens[0], aggregateBalance: { amount: 3 } }, tradeTokens[1], { ...zero, amount: 0 }
  ];
  const { main, button } = await openWalletPage(t, "/swap", tradeWalletTransport(), window => {
    window.fetch = async request => {
      const url = new URL(request.url ?? request);
      if (url.pathname.endsWith("/assets/search")) {
        const query = url.searchParams.get("query");
        return Response.json(query ? tokens.filter(token => query.includes(token.id)) : tokens);
      }
      if (url.pathname.includes("/holdings/")) return Response.json({ tokens: holdings, totalValue: 205 });
      return tradeFixtureResponse(url);
    };
  });
  const rowFor = symbol => [...main.querySelectorAll("button, wa-button")].find(row => row.textContent.trim().startsWith(symbol));

  async function checkPicker(title, solBalance) {
    const unheldRow = await waitFor(() => rowFor(unheld.symbol));
    assert.match(main.textContent, new RegExp(title));
    assert.equal(unheldRow.querySelector(".text-right"), null);
    assert.equal(rowFor(zero.symbol).querySelector(".text-right"), null);
    const balance = rowFor("SOL").querySelector(".text-right").lastElementChild;
    assert.equal(Number(balance.textContent), solBalance);
    return unheldRow;
  }

  (await waitFor(() => button("USDC"))).click();
  await checkPicker("Select Sell Asset", 2);
  rowFor("USDC").click();

  (await waitFor(() => button("SOL"))).click();
  const unheldRow = await checkPicker("Select Buy Asset", 3);
  unheldRow.click();
  await waitFor(() => button(unheld.symbol));
  assert.equal(main.querySelector("#asset-input"), null);
});

test("What's New shows the new logo and retains earlier release notes", async t => {
  const { main } = await openWalletPage(t, "/settings/changelog", transport(settingsFixture));
  const heading = await waitFor(() => main.querySelector("h2"));
  assert.equal(heading.textContent, `v${manifest.version}`);
  const latestChanges = heading.parentElement.nextElementSibling.textContent;
  assert.match(latestChanges, /Appearance and Language now have their own selection pages/);
  const brand = [...main.querySelectorAll("h2")].find(entry => entry.textContent === "v1.27.2");
  assert.match(brand.parentElement.nextElementSibling.textContent, /Meridia logo/);
  assert.match(brand.parentElement.nextElementSibling.textContent, /cyan blue/);
  const themes = [...main.querySelectorAll("h2")].find(entry => entry.textContent === "v1.27.1");
  assert.match(themes.parentElement.nextElementSibling.textContent, /Standard and dark themes/);
  assert.match(themes.parentElement.nextElementSibling.textContent, /Simplified Chinese and Spanish/);
  const previousLedger = [...main.querySelectorAll("h2")].find(entry => entry.textContent === "v1.27.0");
  assert.match(previousLedger.parentElement.nextElementSibling.textContent, /Ledger Clear Signing/);
  assert.match(previousLedger.parentElement.nextElementSibling.textContent, /decimal comma/);
  const webAwesome = [...main.querySelectorAll("h2")].find(entry => entry.textContent === "v1.26.2");
  assert.match(webAwesome.parentElement.nextElementSibling.textContent, /Web Awesome/);
  const logo = [...main.querySelectorAll("h2")].find(entry => entry.textContent === "v1.25.1");
  assert.match(logo.parentElement.nextElementSibling.textContent, /Updated the Meridia Wallet logo/);
  const securityRelease = [...main.querySelectorAll("h2")].find(entry => entry.textContent === "v1.25.0");
  assert.match(securityRelease.parentElement.nextElementSibling.textContent, /Verify Every Signature/);
  const cssRelease = [...main.querySelectorAll("h2")].find(entry => entry.textContent === "v1.24.0");
  assert.match(cssRelease.parentElement.nextElementSibling.textContent, /Both wallet stylesheets now build from maintained style modules/);
  const previous = [...main.querySelectorAll("h2")].find(entry => entry.textContent === "v1.23.0");
  assert.ok(previous);
  const previousChanges = previous.parentElement.nextElementSibling.textContent;
  assert.match(previousChanges, /Swap token picker/);
  assert.match(previousChanges, /built from source and pinned open-source dependencies/);
});

test("rent reclaim reviews selected accounts, signs and shows the execution result", async t => {
  const actions = [];
  const reclaimableLamports = "2039280";
  const token = {
    ...tradeTokens[1], reclaimableLamports, reclaimAccounts: [{ reclaimAction: "close", reclaimableLamports }]
  };
  const { main, button } = await openWalletPage(t, "/reclaim", tradeWalletTransport({
    signTransactions: { signedTransactions: ["approved-transaction"] }
  }), window => {
    window.fetch = async request => {
      const url = new URL(request.url ?? request);
      if (url.pathname.includes("/holdings/")) {
        return Response.json({ tokens: [tradeTokens[0], token], totalValue: 205 });
      }
      if (url.pathname.startsWith("/reclaim/")) {
        actions.push([url.pathname, await request.json()]);
        if (url.pathname.endsWith("/craft")) {
          return Response.json({
            code: 0, netLamportsReclaimed: reclaimableLamports, gasCostLamports: "0",
            accounts: [{ mint: usdcMint, account: tradeWallet, action: "close" }],
            transactions: [{ requestId: "rent-fixture", transaction: "unsigned-transaction" }],
            expireAt: new Date(Date.now() + 30_000).toISOString()
          });
        }
        return Response.json({ code: 0, signature: "reclaim-signature" });
      }
      return tradeFixtureResponse(url);
    };
  });
  const row = await waitFor(() => main.querySelector('.reclaim-row wa-checkbox[aria-label="USDC"]')?.closest(".reclaim-row"));
  assert.match(row.textContent, /USDC/);
  const review = button("Review");
  assert.ok(review);
  if (review.disabled) row.click();
  assert.equal(review.disabled, false);
  review.click();

  await waitFor(() => main.textContent.includes("Accounts to reclaim"));
  assert.match(main.textContent, /This action cannot be reversed/);
  const approve = await waitFor(() => {
    const element = button("Reclaim SOL");
    return element && !element.disabled && element;
  });
  approve.click();
  await waitFor(() => main.textContent.includes("SOL Reclaimed"));
  assert.deepEqual(actions, [
    ["/reclaim/craft", { owner: tradeWallet, mints: [usdcMint] }],
    ["/reclaim/execute", { requestId: "rent-fixture", signedTransaction: "approved-transaction" }]
  ]);
});

test("Web Awesome order menus only apply selections from their own enabled items", async t => {
  const { window, main, button } = await openWalletPage(t, "/swap", tradeWalletTransport(), fixture => {
    fixture.fetch = async request => tradeFixtureResponse(new URL(request.url ?? request));
  });
  (await waitFor(() => button("Limit"))).click();
  const menu = await waitFor(() => main.querySelector("wa-dropdown.wide-menu"));
  const trigger = menu.querySelector('[slot="trigger"]');
  const oco = [...menu.querySelectorAll("wa-dropdown-item")].find(item => item.textContent.includes("One Cancels Other"));
  const select = item => menu.dispatchEvent(new window.CustomEvent("wa-select", { detail: { item } }));
  assert.ok(oco);
  select(main.querySelector("wa-dropdown:not(.wide-menu) wa-dropdown-item"));
  oco.disabled = true;
  select(oco);
  assert.match(trigger.textContent, /Limit/);
  oco.disabled = false;
  select(oco);
  await waitFor(() => trigger.textContent.includes("OCO"));
  assert.match(main.textContent, /Place TP \+ SL Sell/);
});

test("trade modes use the quoted pair and preserve the draft when switching forms", async t => {
  const quotes = [];
  const executions = [];
  const messages = [];
  const signer = tradeWalletTransport({ signTransactions: { signedTransactions: ["fixture-signed"] } }, messages);
  const { main, button, window } = await openWalletPage(t, "/swap", signer, fixtureWindow => {
    fixtureWindow.fetch = async request => {
      const url = new URL(request.url ?? request);
      if (url.pathname.endsWith("/swap/v2/order")) {
        quotes.push(Object.fromEntries(url.searchParams));
        return Response.json({
          inAmount: "1000000", outAmount: "10000000", otherAmountThreshold: "9900000", inUsdValue: 1, outUsdValue: 1,
          transaction: "fixture-transaction", requestId: "fixture-request", taker: tradeWallet, gasless: true, priceImpact: 0,
        });
      }
      if (url.pathname.endsWith("/swap/v2/execute")) {
        executions.push(await request.json());
        return Response.json({ code: 0, signature: "fixture-signature", inputAmountResult: "1000000", outputAmountResult: "10000000" });
      }
      if (url.pathname.endsWith("/fees")) return Response.json({
        input: { category: "stable", mint: usdcMint }, output: { category: "native", mint: solMint },
      });
      if (url.pathname.endsWith("/orders/check-mints")) return Response.json({ price: { supported: true } });
      return tradeFixtureResponse(url);
    };
  }, "wallet.html");

  await waitFor(() => main.textContent.includes("USDC") && main.textContent.includes("SOL"));
  const amount = await waitFor(() => main.querySelector('input[placeholder="0.00"]'));
  enterAmount(window, amount, "1");
  await waitFor(() => main.textContent.includes("Gasless"));
  assert.ok(quotes.some(quote => quote.inputMint === usdcMint && quote.outputMint === solMint
    && quote.amount === "1000000" && quote.taker === tradeWallet));
  const expand = main.querySelector('[class~="i-tabler:chevron-down"][class~="ml-2"]');
  expand.click();
  assert.match(main.textContent, /Min Receive/);
  assert.match(main.textContent, /Platform Fee/);

  (await waitFor(() => button("DCA"))).click();
  await waitFor(() => main.textContent.includes("Schedule"));
  assert.equal(main.querySelector('input[placeholder="0.00"]').value, "1");

  (await waitFor(() => button("Limit"))).click();
  await waitFor(() => main.textContent.includes("Order type"));
  assert.equal(main.querySelector('input[placeholder="0.00"]').value, "1");

  (await waitFor(() => button("Market"))).click();
  const submit = await waitFor(() => button("Swap") && !button("Swap").disabled && button("Swap"));
  submit.click();
  await waitFor(() => messages.some(message => message.type === "signTransactions") && executions.length);
  const signing = messages.find(message => message.type === "signTransactions");
  assert.equal(signing.data.signerAddress, tradeWallet);
  assert.deepEqual([...signing.data.transactions], ["fixture-transaction"]);
  assert.deepEqual(executions, [{ requestId: "fixture-request", signedTransaction: "fixture-signed" }]);
  await waitFor(() => main.querySelector('input[placeholder="0.00"]').value === "");
});

test("the order details route saves the edited price with the wallet authorization", async t => {
  const timestamp = new Date("2026-04-01T12:00:00Z").valueOf();
  const order = {
    id: "test-limit-order", orderType: "single", orderState: "open", triggerCondition: "above", triggerMint: solMint,
    inputMint: usdcMint, outputMint: solMint, initialInputAmount: "1000000", remainingInputAmount: "900000",
    fillPercent: 0.1, triggerPriceUsd: 99.5, slippageBps: 100, createdAt: timestamp, expiresAt: timestamp + 604800000, events: [],
  };
  const updates = [];
  const { main, button, window } = await openWalletPage(t, "/orders/price/" + order.id, tradeWalletTransport(), fixtureWindow => {
    fixtureWindow.fetch = async request => {
      const url = new URL(request.url ?? request);
      if (url.pathname.endsWith("/orders/history")) {
        return Response.json({ orders: [order], pagination: { total: 1, limit: 10, offset: 0 } });
      }
      if (url.pathname.endsWith("/orders/price/" + order.id) && request.method === "PATCH") {
        const body = await request.json();
        updates.push({ body, authorization: request.headers.get("authorization") });
        Object.assign(order, body);
        return Response.json({});
      }
      return tradeFixtureResponse(url);
    };
  }, "wallet.html");

  (await waitFor(() => button("Edit"))).click();
  const input = await waitFor(() => main.querySelector('input[placeholder="0.00"]'));
  assert.equal(input.value, "99.5");
  assert.equal(button("Save Edit").disabled, true);
  enterAmount(window, input, "102.75");
  const save = await waitFor(() => !button("Save Edit")?.disabled && button("Save Edit"));
  save.click();
  await waitFor(() => button("Edit"));
  assert.deepEqual(updates, [{
    body: { orderType: "single", triggerPriceUsd: 102.75, slippageBps: 100 },
    authorization: "Bearer fixture-order-token",
  }]);
  assert.match(main.textContent, /102\.75/);
});

test("asset details show the position and request the selected chart interval", async t => {
  const intervals = [];
  const { main, button } = await openWalletPage(t, "/assets/" + solMint, tradeWalletTransport(), window => {
    mockWalletCanvas(window);
    window.fetch = async request => {
      const url = new URL(request.url ?? request);
      if (url.pathname.endsWith("/charts/" + solMint)) {
        intervals.push(Object.fromEntries(url.searchParams));
        return Response.json({ candles: [] });
      }
      if (url.pathname.endsWith("/positions/" + solMint)) {
        return Response.json({ averageEntry: 90, pnlTotal: 20, pnlUnrealised: 20, pnlRealised: 0 });
      }
      if (url.pathname.endsWith("/activity/" + solMint)) return Response.json({ activity: [] });
      if (url.pathname.endsWith("/description")) return Response.json({ description: "<strong>Solana fixture</strong><script>bad()</script>" });
      return tradeFixtureResponse(url);
    };
  }, "wallet.html");

  await waitFor(() => main.textContent.includes("Solana fixture") && intervals.length > 0);
  assert.match(main.textContent, /About SOL/);
  assert.match(main.textContent, /Your Trades/);
  assert.match(main.textContent, /Total PnL/);
  assert.match(main.textContent, /\$20/);
  assert.equal(main.querySelector("script"), null);
  assert.equal(intervals[0].interval, "30_SECOND");
  (await waitFor(() => button("24H"))).click();
  await waitFor(() => intervals.some(item => item.interval === "5_MINUTE" && item.candles === "288"));
});

test("portfolio tabs open a DeFi position, an activity receipt and a collectible", async t => {
  const nft = { id: usdcMint, name: "Fixture Collectible", description: "Metadata from the NFT" };
  const transaction = {
    signature: "fixture-signature", type: "Swap", status: "success", platform: "Fixture Exchange",
    timestamp: "2026-04-01T12:00:00Z", tags: [],
    balanceChanges: [{ id: solMint, symbol: "SOL", amount: 0.01 }, { id: usdcMint, symbol: "USDC", amount: -1 }],
  };
  const { main, button, window } = await openWalletPage(t, "/home", tradeWalletTransport(), fixtureWindow => {
    mockWalletCanvas(fixtureWindow);
    fixtureWindow.scrollTo = noOperation;
    fixtureWindow.fetch = async request => {
      const url = new URL(request.url ?? request);
      if (url.pathname.includes("/portfolio/positions/")) return Response.json({
        totalValue: 100, allFetchersSucceeded: true, airdrops: [],
        platforms: [{
          platform: { label: "Fixture Lend" }, value: 100, positions: [{
            category: "Lending", assets: [{ symbol: "FIX", amount: 2, value: 100, icons: [] }],
          }],
        }],
      });
      if (url.pathname.includes("/histories/")) return Response.json({ points: [] });
      if (url.pathname.includes("/transactions/")) return Response.json({ transactions: [transaction] });
      if (url.pathname.includes("/nft/asset/")) return Response.json(nft);
      if (url.pathname.includes("/nft/")) return Response.json({ items: [nft], page: 1 });
      return tradeFixtureResponse(url);
    };
  }, "wallet.html");

  (await waitFor(() => button("DeFi"))).click();
  const platform = await waitFor(() => main.querySelector("wa-details .meridia-defi-platform-content"));
  platform.click();
  await waitFor(() => main.textContent.includes("Lending") && main.textContent.includes("FIX"));

  (await waitFor(() => button("Activity"))).click();
  const item = await waitFor(() => [...main.querySelectorAll("div")].find(node => node.textContent === "Fixture Exchange"));
  item.closest('[class~="cursor-pointer"]').click();
  const receipt = await waitFor(() => window.document.querySelector('wa-dialog'));
  assert.match(receipt.textContent, /Balance Changes/);
  assert.match(receipt.textContent, /Swap Again/);
  const close = receipt.shadowRoot.querySelector('[part~="close-button"]');
  await close.updateComplete;
  close.click();

  (await waitFor(() => button("NFTs"))).click();
  (await waitFor(() => button("Fixture Collectible"))).click();
  await waitFor(() => main.textContent.includes("Metadata from the NFT"));
  assert.match(main.textContent, /Fixture Collectible/);
});

test("DeFi keeps an expanded position through refresh without crashing the wallet", async t => {
  let refreshed = false;
  const basePosition = {
    platform: { label: "Fixture Lend", url: "https://example.com/lend" }, value: 100,
    positions: [{ category: "Lending", assets: [{ symbol: "FIX", amount: 2, value: 100, icons: [] }] }],
  };
  const { main, button, window } = await openWalletPage(t, "/home", tradeWalletTransport(), window => {
    mockWalletCanvas(window);
    // Keep API payloads and the test clone in the same realm as the wallet's Solid Store.
    const parse = window.JSON.parse;
    window.structuredClone = value => parse(JSON.stringify(value));
    window.fetch = async request => {
      const url = new URL(request.url ?? request);
      if (url.pathname.includes("/portfolio/positions/")) {
        const position = structuredClone(basePosition);
        if (refreshed) {
          position.value = 150;
          position.positions[0].assets[0].value = 150;
          position.positions[0].assets.push({ symbol: "EXTRA", amount: 1, value: 5, icons: [] });
        }
        const payload = { totalValue: position.value, allFetchersSucceeded: true, airdrops: [], platforms: [position] };
        const response = Response.json(payload);
        response.json = async () => parse(JSON.stringify(payload));
        return response;
      }
      if (url.pathname.includes("/histories/")) return Response.json({ points: [] });
      if (url.pathname.includes("/pnl/")) return Response.json({ total: { pnlTotal: 0, pnlUnrealised: 0, pnlRealised: 0 } });
      return tradeFixtureResponse(url);
    };
  }, "wallet.html");

  (await waitFor(() => button("DeFi"))).click();
  const platform = await waitFor(() => main.querySelector("wa-details .meridia-defi-platform-content"));
  assert.ok(platform);
  const link = main.querySelector('button[aria-label="Open Fixture Lend"]');
  assert.equal(platform.closest("wa-details").parentElement, link?.parentElement);
  assert.equal(link.closest("wa-details"), null);
  assert.equal(platform.querySelector("button"), null);
  const opened = [];
  window.open = (...args) => opened.push(args);
  link.click();
  assert.equal(new URL(opened[0][0]).origin, "https://example.com");
  assert.equal(platform.closest("wa-details").open, false);
  platform.click();
  await waitFor(() => main.textContent.includes("Lending") && main.textContent.includes("FIX"));
  refreshed = true;
  const refresh = await waitFor(() => main.querySelector('button[aria-label="Refresh portfolio"]:enabled'));
  refresh.click();

  const outcome = await waitFor(() => {
    if (main.textContent.includes("Something went wrong!")) return main.textContent;
    if (main.textContent.includes("EXTRA")) return "refreshed";
  });
  assert.equal(outcome, "refreshed");
  const updated = await waitFor(() => [...main.querySelectorAll('wa-details[open] .meridia-defi-platform-content')]
    .find(node => node.textContent.includes("Fixture Lend") && node.textContent.includes("$150.00")));
  assert.equal(updated.closest("wa-details").parentElement.querySelectorAll(".meridia-defi-platform-link").length, 1);
});

function componentContext(t) {
  const dom = new JSDOM("<body></body>", { url: extensionBase + "wallet.html", runScripts: "outside-only" });
  t.after(() => dom.window.close());
  return assignGlobals(dom, transport({}));
}

test("amounts preserve zero, fractions and rolling digit columns as balances change", async t => {
  const { BalanceAmount, CompactNumber, createSignal, createRoot } = await loadModule([
    "src/ui/components/amount-display.js", "src/ui/components/compact-number.js", "src/ui/runtime/solid-reactivity.js",
  ], componentContext(t));
  const [value, setValue] = createSignal(0);
  const { amount, compact, rolling } = createRoot(dispose => {
    t.after(dispose);
    const props = { get value() { return value(); }, prefix: "$", suffix: " USD", fractionClass: "cents" };
    const amount = BalanceAmount(props);
    const compact = CompactNumber({ ...props, showZero: true, get value() { return value(); } });
    assert.equal(BalanceAmount({ ...props, showZero: true }).querySelector(".cents").textContent, ".00");
    const rolling = BalanceAmount({ get value() { return value(); }, rolling: "animate" });
    return { amount, compact, rolling };
  });
  assert.equal(amount.textContent, "−");
  assert.equal(compact.textContent, "$0.00 USD");
  setValue(1234.56);
  assert.equal(amount.textContent, "$1,234.56 USD");
  assert.equal(amount.querySelector(".cents").textContent, ".56");
  assert.equal(amount.hasAttribute("value"), false);
  setValue(0.00012345);
  assert.equal(compact.querySelector("sub").textContent, "3");
  assert.equal(compact.textContent, "$0.03123 USD");
  setValue(12.35);
  const lastColumn = () => [...rolling.querySelectorAll(".transition-transform")].at(-1);
  const column = lastColumn();
  assert.equal(column.style.transform, "translateY(-50%)");
  setValue(312.36);
  assert.equal(lastColumn(), column);
  assert.equal(column.style.transform, "translateY(-60%)");
});

test("recipient groups respect selection, recent limits, Unicode labels, addresses and domains", async t => {
  const { collectRecipientMatches } = await loadModule("src/ui/trade/recipient-matches.js", componentContext(t));
  const recent = [{ address: "me" }, { address: "a" }, { address: "b" }];
  const saved = [{ address: "a", label: "Alice" }, { address: "b", label: "İstanbul" }];
  const wallets = [{ address: "c", type: "readonly" }, { address: "d" }, ...saved];
  const groups = input => collectRecipientMatches({ input, recent, saved, wallets, selectedAddress: "me", recentLimit: 1 });
  assert.equal(groups("").map(group => group.rows.map(row => row.address).join(",")).join("/"), "a/b/d");
  const [contacts] = groups("STAN");
  const [{ label, labelMatch }] = contacts.rows;
  assert.equal(label.slice(labelMatch.start, labelMatch.end), "stan");
  assert.equal(groups("alice.sol").length, 0);
  assert.equal(groups("11111111111111111111111111111111").length, 0);
});

test("portfolio actions accept web links only", async () => {
  const { isWebLink } = await import("../src/ui/portfolio/web-link.js");
  for (const invalid of [null, undefined, "", "/finance", "data:text/plain,test", "javascript:void(0)", "file:///local"]) {
    assert.equal(isWebLink(invalid), false);
  }
  assert.ok(isWebLink("https://example.com/finance"));
  assert.ok(isWebLink("http://example.com"));
});

test("translated approvals preserve the site's warning text and reject the original request", async t => {
  const warning = "Send {0} <b>USDC</b>";
  const screen = await loadApproval(t, "connect", {}, {
    "/v2/scan": { result: "MALICIOUS", warnings: [warning] },
  }, "es-MX");
  const cancel = await waitFor(() => screen.button("Cancelar"));
  const root = screen.document.getElementById("root");
  await waitFor(() => root.textContent.includes(warning));
  assert.match(root.textContent, /fixture\.example/);
  assert.ok(screen.button("Conectar"));
  assert.equal(screen.requests.some(item => item.type === "approve"), false);
  cancel.click();
  const decision = await waitFor(() => screen.requests.find(item => item.type === "approve"));
  assert.deepEqual(JSON.parse(JSON.stringify(decision.data)), { id: screen.id, isApproved: false });
});
