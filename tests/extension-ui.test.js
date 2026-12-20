import assert from "node:assert/strict";
import { webcrypto } from "node:crypto";
import { readFile } from "node:fs/promises";
import { setTimeout as delay } from "node:timers/promises";
import vm from "node:vm";
import test from "node:test";
import { JSDOM } from "jsdom";
import { PASSPHRASE_MISMATCH, PASSPHRASE_REQUIRED, SigningPassphraseError } from "../src/shared/signing-passphrase.js";

const extensionBase = "chrome-extension://aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/";
const root = new URL("../", import.meta.url);
const manifest = JSON.parse(await readFile(new URL("manifest.json", root), "utf8"));
const noOperation = () => {};
const quietEvent = { addListener: noOperation, removeListener: noOperation };

function assignGlobals(dom, runtime) {
  const window = dom.window;
  window.scrollTo = noOperation;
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
    Request, Response, Headers, AbortController, AbortSignal, structuredClone,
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
  assert.equal(table.querySelectorAll("button").length, 1);
  assert.equal(table.querySelector("tbody tr").children[2].textContent, "∗∗∗∗");
  assert.equal(table.querySelector("tbody tr").children[3].textContent, "∗∗∗∗");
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
  assert.equal(wallet.name, "Meridia");
  const iconPrefix = "data:image/svg+xml,";
  const logo = await readFile(new URL("icon/meridia.svg", root), "utf8");
  assert.ok(wallet.icon.startsWith(iconPrefix));
  assert.equal(decodeURIComponent(wallet.icon.slice(iconPrefix.length)), logo.trim().replace(/>\s+</g, "><"));
  for (const feature of ["standard:connect", "standard:disconnect", "solana:signIn",
    "solana:signTransaction", "solana:signAndSendTransaction", "solana:signMessage"]) {
    assert.ok(wallet.features[feature], feature);
  }
  const reply = await wallet.features["standard:connect"].connect({ silent: true });
  assert.equal(reply.accounts.length, 0);
  assert.ok(requests.some(({ type, data }) => type === "connect" && data.origin === origin && data.silent));
  assert.equal(window.phantom, undefined);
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
  const context = assignGlobals(dom, transport({
    getWalletState: { state: "CLEAN" },
    getUserSettings: { uiMode: "popup" },
    getAccounts: { accounts: [] },
    previewMnemonicImport: { accounts: [candidate] },
  }, captured));
  dom.window.fetch = async () => Response.json({ data: [] });
  await loadModule("src/ui/wallet-app.js", context);
  const doc = dom.window.document;
  const visibleButton = label => [...doc.querySelectorAll("button")].find(button => button.textContent.trim().includes(label));
  (await waitFor(() => visibleButton("Import an existing"))).click();
  (await waitFor(() => visibleButton("Seed Phrase"))).click();

  const input = await waitFor(() => doc.querySelector('input[name="bip39-passphrase"]'));
  assert.match(doc.getElementById("root").textContent, /12, 15, 18, 21, or 24 words/);
  assert.equal(input.type, "password");
  assert.equal(input.autocomplete, "off");
  const mnemonic = "abandon ".repeat(14) + "address";
  doc.querySelector("textarea").value = mnemonic;
  input.value = "  démo fixture  ";
  input.form.requestSubmit();
  const preview = await waitFor(() => captured.find(({ type }) => type === "previewMnemonicImport"));
  assert.equal(preview.data.mnemonic, mnemonic);
  assert.equal(preview.data.passphrase, "  démo fixture  ");
  assert.equal(input.value, "");

  const selected = await waitFor(() => [...doc.querySelectorAll("button")]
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

  (await waitFor(() => visibleButton("Get Started"))).click();
  const completion = await waitFor(() => doc.querySelector('section[aria-labelledby="meridia-onboard-complete-title"]'));
  const cards = completion.querySelectorAll('ul[aria-label="Wallet features"] > li');
  assert.equal(cards.length, 6);
  assert.equal(cards[0].querySelector("h2").textContent, "DeFi Portfolio");
  assert.equal(cards[5].querySelector("h2").textContent, "10x Lower Fees");
  const continueLink = completion.querySelector("a");
  assert.equal(new URL(continueLink.href).hostname, "jup.ag");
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
    return [...(preferences?.querySelectorAll("button") ?? [])]
      .find(button => button.textContent === title + status);
  });
  const waitForChoice = (label, selected) => waitFor(() => [...doc.querySelectorAll('button[aria-pressed]')]
    .find(button => button.textContent === label && button.getAttribute("aria-pressed") === String(selected) && !button.disabled));

  (await waitForRow("Disabled")).click();
  const enable = await waitForChoice("Enable", false);
  await waitForChoice("Disable", true);
  assert.equal(dom.window.location.hash, "#/settings/jupiter-analytics");
  assert.deepEqual(preferenceUpdates(), []);

  enable.click();
  await waitForChoice("Enable", true);
  assert.equal(preference, true);

  const back = [...doc.querySelectorAll("button")].find(button => button.textContent === title);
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
  const findButton = (label, parent = doc) => [...parent.querySelectorAll("button")]
    .find(button => button.textContent.trim() === label);
  const findSheet = () => doc.querySelector("dialog[open]");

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
