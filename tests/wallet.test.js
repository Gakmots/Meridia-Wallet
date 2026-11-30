import assert from "node:assert/strict";
import { createPrivateKey, createPublicKey, verify, webcrypto } from "node:crypto";
import { readFile } from "node:fs/promises";
import { setTimeout as nextTick } from "node:timers/promises";
import vm from "node:vm";
import test from "node:test";

const extensionId = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa";
const extensionOrigin = "chrome-extension://" + extensionId;
const dappOrigin = "https://dapp.example";
const uiSender = { id: extensionId, url: extensionOrigin + "/popup.html" };
const dappSender = { id: extensionId, url: dappOrigin + "/app", tab: { id: 1 }, frameId: 0 };

class ExtensionURL extends URL {
  get origin() {
    return this.protocol === "chrome-extension:" ? "chrome-extension://" + this.host : super.origin;
  }
}

function event() {
  const listeners = new Set();
  return {
    addListener: fn => listeners.add(fn),
    removeListener: fn => listeners.delete(fn),
    hasListener: fn => listeners.has(fn),
    dispatch: (...args) => [...listeners].map(fn => fn(...args)),
  };
}

function storageArea() {
  const data = new Map();
  return {
    data,
    onChanged: event(),
    async get(keys) {
      if (keys == null) return Object.fromEntries(data);
      const names = typeof keys === "string" ? [keys] : Array.isArray(keys) ? keys : Object.keys(keys);
      return Object.fromEntries(names.filter(key => data.has(key)).map(key => [key, structuredClone(data.get(key))]));
    },
    async set(values) {
      for (const [key, value] of Object.entries(values)) data.set(key, structuredClone(value));
    },
    async remove(keys) {
      for (const key of Array.isArray(keys) ? keys : [keys]) data.delete(key);
    },
    async clear() { data.clear(); },
  };
}

async function loadWallet() {
  const noOperation = async () => {};
  const approvals = [];
  const requests = [];
  const quietConsole = { ...console, warn() {}, error() {} };
  let nextMessageId = 1;
  let nextWindowId = 101;
  const timers = new Set();
  const browser = {
    runtime: {
      id: extensionId,
      getManifest: () => ({ version: "1.20.3", manifest_version: 3 }),
      getURL: path => extensionOrigin + "/" + (path || "").replace(/^\//, ""),
      getContexts: async () => [],
      onInstalled: event(),
      onMessage: event(),
      onConnect: event(),
      onMessageExternal: event(),
      sendMessage: noOperation,
    },
    storage: { local: storageArea(), session: storageArea(), onChanged: event() },
    alarms: { onAlarm: event(), create: noOperation, clear: noOperation },
    windows: {
      onRemoved: event(),
      getCurrent: async () => ({ id: 9, left: 0, width: 800 }),
      getAll: async () => [],
      create: async options => {
        const id = nextWindowId++;
        approvals.push(new URL(options.url, extensionOrigin + "/"));
        return { id };
      },
      remove: noOperation,
    },
    tabs: {
      onUpdated: event(),
      onRemoved: event(),
      query: async () => [],
      sendMessage: noOperation,
      create: noOperation,
    },
    notifications: { create: noOperation },
    action: {
      onClicked: event(),
      setIcon: noOperation,
      setPopup: noOperation,
      getPopup: async () => "popup.html",
    },
    sidePanel: { onOpened: event(), onClosed: event(), setPanelBehavior: noOperation, setOptions: noOperation, open: noOperation },
  };

  const timersForContext = {
    setTimeout(fn, ms, ...args) {
      const handle = setTimeout(() => {
        timers.delete(handle);
        fn(...args);
      }, ms);
      timers.add(handle);
      return handle.unref();
    },
    clearTimeout(handle) { timers.delete(handle); clearTimeout(handle); },
  };

  const context = vm.createContext({
    chrome: browser,
    structuredClone,
    console: quietConsole,
    URL: ExtensionURL,
    URLSearchParams,
    crypto: webcrypto,
    isSecureContext: true,
    fetch: async (request, init) => {
      const url = new URL(typeof request === "string" ? request : request.url);
      const body = init?.body ?? (request.body === null || typeof request === "string" ? undefined : await request.clone().text());
      requests.push({ url, body: typeof body === "string" && body ? JSON.parse(body) : body });
      if (url.pathname.includes("/chainalysis/")) return Response.json({ risk: "Low" });
      if (url.pathname === "/v1/broadcast") return Response.json({ signature: "stub-signature" });
      if (url.pathname === "/v1/collect") return Response.json({ ok: true });
      throw new Error("Unexpected request in offline test: " + url);
    },
    Request, Response, Headers, AbortController, AbortSignal,
    TextEncoder, TextDecoder, DOMException, atob, btoa, performance,
    navigator: { userAgent: "Chromium", language: "en-US" },
    ...timersForContext,
  });
  vm.runInContext("globalThis.browser = {...chrome}; globalThis.self = globalThis;", context);

  const workerUrl = new URL("../src/background/service-worker.js", import.meta.url);
  const createModule = async url => new vm.SourceTextModule(await readFile(url, "utf8"), {
    context, identifier: url.pathname,
  });
  const worker = await createModule(workerUrl);
  await worker.link((specifier, referringModule) => createModule(new URL(specifier, "file://" + referringModule.identifier)));
  await worker.evaluate();

  async function dispatch(type, data = {}, sender = uiSender) {
    const request = { type, data, timestamp: Date.now(), id: nextMessageId++ };
    const reply = await browser.runtime.onMessage.dispatch(request, sender)[0];
    if (reply?.err != null) throw new Error(reply.err.message);
    return reply?.res === undefined ? undefined : structuredClone(reply.res);
  }
  async function approve(path, isApproved = true) {
    for (let i = 0; i < 100 && approvals.length === 0; i++) await nextTick(5);
    const request = approvals.shift();
    assert.ok(request, "the wallet should open an approval window");
    assert.ok(request.hash.startsWith(path + "?"), request.hash);
    const id = new URLSearchParams(request.hash.split("?")[1]).get("id");
    assert.ok(id);
    await dispatch("approve", { id, isApproved });
  }

  return {
    browser, requests, dispatch, approve,
    close() { for (const handle of timers) clearTimeout(handle); },
  };
}

const alphabet = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
function encodeBase58(bytes) {
  let number = BigInt("0x" + Buffer.from(bytes).toString("hex"));
  let result = "";
  while (number > 0n) {
    result = alphabet[Number(number % 58n)] + result;
    number /= 58n;
  }
  for (const value of bytes) {
    if (value !== 0) break;
    result = "1" + result;
  }
  return result;
}

function fixture(seedByte) {
  const seed = Buffer.alloc(32, seedByte);
  const der = Buffer.from("302e020100300506032b657004220420", "hex");
  const privateKey = createPrivateKey({ key: Buffer.concat([der, seed]), format: "der", type: "pkcs8" });
  const publicKey = createPublicKey(privateKey);
  const publicBytes = publicKey.export({ format: "der", type: "spki" }).subarray(-32);
  return {
    seed: seed.toString("base64"),
    publicKey,
    address: encodeBase58(publicBytes),
    publicBytes,
  };
}

test("wallet import, connection approval, Ed25519 signing, broadcast and lock", async t => {
  const wallet = await loadWallet();
  t.after(wallet.close);
  const { dispatch, approve, browser, requests } = wallet;
  const account = fixture(17);
  const password = "test only - not a real wallet";
  assert.deepEqual(await dispatch("getWalletState"), { state: "CLEAN" });

  await assert.rejects(dispatch("import", { type: "privy", address: account.address, password }), /Unsupported wallet account type/);
  await dispatch("import", { type: "standalone", privateKey: account.seed, label: "Test wallet", password });
  assert.deepEqual(await dispatch("getWalletState"), { state: "UNLOCKED" });
  assert.equal((await dispatch("getAccounts")).accounts[0].address, account.address);
  const atRest = browser.storage.local.data.get("encrypted_keys")[0];
  assert.notEqual(atRest.privateKey, account.seed);
  assert.equal(Buffer.from(atRest.privateKey, "base64").length, 60);

  await assert.rejects(
    dispatch("connect", { origin: "https://wrong.example" }, dappSender), /unauthorized/
  );
  assert.deepEqual(await dispatch("connect", { origin: dappOrigin, silent: true }, dappSender), { accounts: [] });
  const connect = dispatch("connect", { origin: dappOrigin }, dappSender);
  await approve("#/approve/connect");
  assert.equal((await connect).accounts[0].address, account.address);

  const plain = Buffer.from("Offline Meridian wallet regression test");
  const message = {
    origin: dappOrigin, signerAddress: account.address, messages: [plain.toString("base64")],
  };
  await assert.rejects(dispatch("signMessages", { ...message, skipApproval: true }, dappSender), /unauthorized/);
  const sign = dispatch("signMessages", message, dappSender);
  await approve("#/approve/message");
  const signed = await sign;
  assert.equal(verify(null, plain, account.publicKey, Buffer.from(signed.signatures[0], "base64")), true);

  const signIn = dispatch("signIn", { origin: dappOrigin, statement: "Offline sign-in fixture" }, dappSender);
  await approve("#/approve/message");
  const signInResult = await signIn;
  const signInMessage = Buffer.from(signInResult.signedMessage, "base64");
  assert.match(signInMessage.toString(), /dapp\.example/);
  assert.ok(verify(null, signInMessage, account.publicKey, Buffer.from(signInResult.signature, "base64")));

  const refused = dispatch("signMessages", message, dappSender);
  const refusedCheck = assert.rejects(refused, /rejected/);
  await approve("#/approve/message", false);
  await refusedCheck;
  const offchain = dispatch("signOffchainMessage", {
    origin: dappOrigin,
    signerAddress: account.address,
    messageVersion: 1,
    message: plain.toString("base64"),
    requiredSigners: [account.publicBytes.toString("base64")],
  }, dappSender);
  await approve("#/approve/message");
  const offchainResult = await offchain;
  assert.ok(verify(null, Buffer.from(offchainResult.signedOffchainMessage, "base64"),
    account.publicKey, Buffer.from(offchainResult.signature, "base64")));

  // The legacy message has a single signer, a dummy blockhash, and no instructions.
  const transactionMessage = Buffer.concat([Buffer.from([1, 0, 0, 1]), account.publicBytes,
    Buffer.alloc(32, 3), Buffer.from([0])]);
  const transaction = Buffer.concat([Buffer.from([1]), Buffer.alloc(64), transactionMessage]).toString("base64");
  const broadcast = dispatch("signAndSendTransactions", {
    origin: dappOrigin,
    signerAddress: account.address,
    transactions: [{ transaction, chain: "solana:devnet" }],
  }, dappSender);
  await approve("#/approve/transaction");
  assert.deepEqual(await broadcast, { signatures: ["stub-signature"] });
  const broadcasts = requests.filter(({ url }) => url.pathname === "/v1/broadcast");
  assert.equal(broadcasts.length, 1);
  const wire = Buffer.from(broadcasts[0].body.tx, "base64");
  assert.equal(broadcasts[0].body.network, "devnet");
  assert.ok(verify(null, wire.subarray(65), account.publicKey, wire.subarray(1, 65)));

  await dispatch("lock");
  assert.deepEqual(await dispatch("getWalletState"), { state: "LOCKED" });
  assert.equal(browser.storage.session.data.get("encryption_key") ?? null, null);
  await assert.rejects(dispatch("unlock", { password: "incorrect password" }), /unauthorized/);
  await dispatch("unlock", { password });
  assert.deepEqual(await dispatch("getWalletState"), { state: "UNLOCKED" });
  const passkeySecret = Buffer.alloc(32, 7).toString("base64");
  await dispatch("registerPasskey", {
    password, credentialId: "offline-test-credential",
    kdfSalt: Buffer.alloc(32, 8).toString("base64"), secret: passkeySecret,
    source: "test",
  });
  await dispatch("lock");
  await dispatch("unlockWithPasskey", { secret: passkeySecret });
  assert.deepEqual(await dispatch("getWalletState"), { state: "UNLOCKED" });
  const exported = await dispatch("export", { address: account.address, password });
  assert.equal(exported.type, "standalone");
});
