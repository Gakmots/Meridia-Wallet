import assert from "node:assert/strict";
import { createHmac, createPrivateKey, createPublicKey, pbkdf2Sync, verify, webcrypto } from "node:crypto";
import { readFile } from "node:fs/promises";
import { setTimeout as nextTick } from "node:timers/promises";
import vm from "node:vm";
import test from "node:test";
import { PASSPHRASE_MISMATCH, PASSPHRASE_REQUIRED } from "../src/shared/signing-passphrase.js";

const manifest = JSON.parse(await readFile(new URL("../manifest.json", import.meta.url), "utf8"));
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

function storageArea(initial, onChanged) {
  const data = new Map(Object.entries(initial ?? {}));
  return {
    data,
    onChanged: event(),
    async get(keys) {
      if (keys == null) return Object.fromEntries(data);
      const names = typeof keys === "string" ? [keys] : Array.isArray(keys) ? keys : Object.keys(keys);
      return Object.fromEntries(names.filter(key => data.has(key)).map(key => [key, structuredClone(data.get(key))]));
    },
    async set(values) {
      const changes = {};
      for (const [key, value] of Object.entries(values)) {
        changes[key] = { oldValue: data.get(key), newValue: structuredClone(value) };
        data.set(key, changes[key].newValue);
      }
      onChanged?.(changes);
    },
    async remove(keys) {
      const changes = {};
      for (const key of Array.isArray(keys) ? keys : [keys]) {
        changes[key] = { oldValue: data.get(key) };
        data.delete(key);
      }
      onChanged?.(changes);
    },
    async clear() { data.clear(); },
  };
}

async function loadWallet({ local, session, routeReplies = {} } = {}) {
  const noOperation = async () => {};
  const approvals = [];
  const requests = [];
  const quietConsole = { ...console, warn() {}, error() {} };
  let nextMessageId = 1;
  let nextWindowId = 101;
  const timers = new Set();
  const storageChanged = event();
  const browser = {
    runtime: {
      id: extensionId,
      getManifest: () => manifest,
      getURL: path => extensionOrigin + "/" + (path || "").replace(/^\//, ""),
      getContexts: async () => [],
      onInstalled: event(),
      onMessage: event(),
      onConnect: event(),
      onMessageExternal: event(),
      sendMessage: noOperation,
    },
    storage: {
      local: storageArea(local, changes => storageChanged.dispatch(changes, "local")),
      session: storageArea(session, changes => storageChanged.dispatch(changes, "session")),
      onChanged: storageChanged,
    },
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
      if (url.pathname in routeReplies) {
        const reply = routeReplies[url.pathname];
        return Response.json(typeof reply === "function" ? reply() : reply);
      }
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
  const modules = new Map();
  function loadModule(url) {
    if (!modules.has(url.href)) {
      const module = readFile(url, "utf8").then(source => new vm.SourceTextModule(source, {
        context, identifier: url.href,
      }));
      modules.set(url.href, module);
    }
    return modules.get(url.href);
  }
  const worker = await loadModule(workerUrl);
  await worker.link((specifier, referringModule) => loadModule(new URL(specifier, referringModule.identifier)));
  await worker.evaluate();

  async function dispatch(type, data = {}, sender = uiSender) {
    const request = { type, data, timestamp: Date.now(), id: nextMessageId++ };
    const reply = await browser.runtime.onMessage.dispatch(request, sender)[0];
    if (reply?.err != null) throw Object.assign(new Error(reply.err.message), { code: reply.err.code });
    return reply?.res === undefined ? undefined : structuredClone(reply.res);
  }
  async function nextPopup() {
    for (let i = 0; i < 250 && approvals.length === 0; i++) await nextTick(5);
    const popup = approvals.shift();
    assert.ok(popup, "the wallet should open a prompt");
    return popup;
  }
  async function approve(path, isApproved = true) {
    const request = await nextPopup();
    assert.ok(request.hash.startsWith(path + "?"), request.hash);
    const params = new URLSearchParams(request.hash.split("?")[1]);
    const id = params.get("id");
    assert.ok(id);
    const address = params.get("account");
    await dispatch("approve", { id, isApproved, ...(address && { address }) });
  }

  return {
    browser, requests, dispatch, approve, nextPopup, approvals,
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
  const seed = typeof seedByte === "number" ? Buffer.alloc(32, seedByte) : seedByte;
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

test("auto-approve starts disabled with a $100 limit and preserves saved preferences", async t => {
  const wallet = await loadWallet();
  t.after(() => wallet.close());

  const defaults = {
    jupiterAutoApprove: false,
    meteoraAutoApprove: false,
    orbAutoApprove: false,
    autoApproveNotifications: true,
    perTxUsd: 100,
    dailyUsd: 100,
    sessionMinutes: 30,
  };
  assert.deepEqual(await wallet.dispatch("getAutoApproveConfig"), defaults);
  await wallet.dispatch("setAutoApproveConfig", { orbAutoApprove: true, perTxUsd: 275 });

  const restarted = await loadWallet({ local: Object.fromEntries(wallet.browser.storage.local.data) });
  t.after(() => restarted.close());
  assert.deepEqual(await restarted.dispatch("getAutoApproveConfig"), {
    ...defaults, orbAutoApprove: true, perTxUsd: 275,
  });
});

test("wallet import, connection approval, Ed25519 signing, broadcast and lock", async t => {
  const wallet = await loadWallet();
  t.after(wallet.close);
  const { dispatch, approve, browser, requests } = wallet;
  const iconPaths = [];
  browser.action.setIcon = async ({ path }) => { iconPaths.push(structuredClone(path)); };
  const account = fixture(17);
  const password = "test only - not a real wallet";
  assert.deepEqual(await dispatch("getWalletState"), { state: "CLEAN" });

  await assert.rejects(dispatch("import", { type: "privy", address: account.address, password }), /Unsupported wallet account type/);
  await dispatch("import", { type: "standalone", privateKey: account.seed, label: "Test wallet", password });
  assert.deepEqual(await dispatch("getWalletState"), { state: "UNLOCKED" });
  assert.equal((await dispatch("getAccounts")).accounts[0].address, account.address);
  assert.deepEqual(Object.values(iconPaths.at(-1)), [16, 32, 48, 128].map(size => "/icon/" + size + ".png"));
  const atRest = browser.storage.local.data.get("encrypted_keys")[0];
  assert.notEqual(atRest.privateKey, account.seed);
  assert.equal(Buffer.from(atRest.privateKey, "base64").length, 60);

  await assert.rejects(
    dispatch("connect", { origin: "https://wrong.example" }, dappSender), /unauthorized/
  );
  assert.deepEqual(await dispatch("connect", { origin: dappOrigin, silent: true }, dappSender), { accounts: [] });
  const connect = dispatch("connect", { origin: dappOrigin }, dappSender);
  const popup = await wallet.nextPopup();
  const params = new URLSearchParams(popup.hash.split("?")[1]);
  const id = params.get("id");
  assert.equal(params.get("account"), account.address);
  await assert.rejects(dispatch("approve", { id, isApproved: true, address: fixture(18).address }), /selected wallet changed/);
  await dispatch("approve", { id, isApproved: true, address: account.address });
  assert.equal((await connect).accounts[0].address, account.address);

  const plain = Buffer.from("Offline Meridia wallet regression test");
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
  assert.deepEqual(Object.values(iconPaths.at(-1)), [16, 32, 48, 128].map(size => "/icon/" + size + "-locked.png"));
  assert.equal(browser.storage.session.data.get("encryption_key") ?? null, null);
  await assert.rejects(dispatch("unlock", { password: "incorrect password" }), /unauthorized/);
  await dispatch("unlock", { password });
  assert.deepEqual(await dispatch("getWalletState"), { state: "UNLOCKED" });
  const passkeySecret = Buffer.alloc(32, 7).toString("base64");
  await dispatch("registerPasskey", {
    password, credentialId: "b2ZmbGluZS10ZXN0LWNyZWRlbnRpYWw",
    kdfSalt: Buffer.alloc(32, 8).toString("base64"), prfOutput: passkeySecret,
    source: "test",
  });
  await dispatch("lock");
  await dispatch("unlockWithPasskey", { prfOutput: passkeySecret });
  assert.deepEqual(await dispatch("getWalletState"), { state: "UNLOCKED" });
  const exported = await dispatch("export", { address: account.address, password });
  assert.equal(exported.type, "standalone");
});

const mnemonic = `${"abandon ".repeat(11)}about`;
const derivationPath = "m/44'/501'/0'/0'";
const testPassword = "offline password fixture";

function expectedMnemonicAccount(phrase, passphrase) {
  const seed = pbkdf2Sync(phrase.normalize("NFKD"), "mnemonic" + passphrase.normalize("NFKD"), 2048, 64, "sha512");
  let key = createHmac("sha512", "ed25519 seed").update(seed).digest();
  for (const index of [44, 501, 0, 0]) {
    const child = Buffer.alloc(37);
    key.copy(child, 1, 0, 32);
    child.writeUInt32BE(0x80000000 + index, 33);
    key = createHmac("sha512", key.subarray(32)).update(child).digest();
  }
  return fixture(key.subarray(0, 32));
}

test("manual BIP-39 import previews and saves all standard mnemonic lengths", async t => {
  const wallet = await loadWallet();
  t.after(wallet.close);
  const vectors = [[12, "about"], [15, "address"], [18, "agent"], [21, "admit"], [24, "art"]];
  for (const [words, lastWord] of vectors) {
    const phrase = "abandon ".repeat(words - 1) + lastWord;
    const expected = expectedMnemonicAccount(phrase, "");
    const { accounts } = await wallet.dispatch("previewMnemonicImport", { mnemonic: phrase, path: derivationPath });
    assert.deepEqual(accounts, [{ address: expected.address, path: derivationPath, derivationType: "slip10" }]);
    await wallet.dispatch("import", {
      type: "mnemonic", label: `${words} words`, mnemonic: phrase, ...accounts[0],
      password: words === 12 ? testPassword : undefined,
    });
  }
  const alternatives = await wallet.dispatch("previewMnemonicImport", { mnemonic, limit: 2 });
  assert.ok(alternatives.accounts.some(account => account.derivationType === "bip32"));
  assert.equal(new Set(alternatives.accounts.map(account => account.address)).size, alternatives.accounts.length);
  assert.equal((await wallet.dispatch("getAccounts")).accounts.length, 5);
  await assert.rejects(wallet.dispatch("previewMnemonicImport", { mnemonic: "abandon ".repeat(12) }), /checksum/);
  await assert.rejects(wallet.dispatch("previewMnemonicImport", { mnemonic, path: "m/44/501" }));
});

test("protected accounts accept passphrases in the active signing flow and clear them on lock", async t => {
  const wallet = await loadWallet();
  t.after(wallet.close);
  const passphrase = "  Tést 🔑  ";
  const expected = expectedMnemonicAccount(mnemonic, passphrase);
  const { accounts } = await wallet.dispatch("previewMnemonicImport", { mnemonic, passphrase, path: derivationPath });
  assert.deepEqual(accounts.map(account => account.address), [expected.address]);
  const request = { type: "mnemonic", label: "Protected", mnemonic, ...accounts[0], password: testPassword };
  await assert.rejects(wallet.dispatch("import", { ...request, passphrase: passphrase.trim() }), /does not match/);
  await wallet.dispatch("import", { ...request, passphrase: passphrase.normalize("NFD") });
  const stored = wallet.browser.storage.local.data.get("encrypted_keys")[0];
  assert.equal(stored.requiresPassphrase, true);
  assert.equal(stored.privateKey, undefined);
  assert.notEqual(stored.mnemonic, mnemonic);
  assert.equal((await wallet.dispatch("getAccounts")).accounts[0].requiresPassphrase, true);

  const plain = Buffer.from("Offline signing request");
  const message = {
    origin: extensionOrigin, signerAddress: expected.address,
    messages: [plain.toString("base64")], skipApproval: true,
  };
  const sign = data => wallet.dispatch("signMessages", { ...message, ...data });
  await assert.rejects(sign(), { code: PASSPHRASE_REQUIRED });
  await assert.rejects(sign({ signingPassphrase: passphrase.trim() }), { code: PASSPHRASE_MISMATCH });
  await assert.rejects(wallet.dispatch("signMessages", { ...message, signingPassphrase: passphrase },
    { ...uiSender, url: extensionOrigin + "/passphrase.html" }), /unauthorized/);
  const first = await wallet.dispatch("signMessages", { ...message, signingPassphrase: passphrase },
    { ...uiSender, url: extensionOrigin + "/wallet.html" });
  assert.ok(verify(null, plain, expected.publicKey, Buffer.from(first.signatures[0], "base64")));
  assert.deepEqual(await sign(), first);
  assert.equal(wallet.approvals.length, 0);

  const payload = Buffer.concat([Buffer.from([1, 0, 0, 1]), expected.publicBytes, Buffer.alloc(32, 3), Buffer.from([0])]);
  const wire = Buffer.concat([Buffer.from([1]), Buffer.alloc(64), payload]).toString("base64");
  const signed = await wallet.dispatch("signTransactions", {
    origin: extensionOrigin, signerAddress: expected.address, transactions: [wire], skipApproval: true,
  });
  const wireResult = Buffer.from(signed.signedTransactions[0], "base64");
  assert.ok(verify(null, payload, expected.publicKey, wireResult.subarray(1, 65)));

  // Solana v1 has a message-first envelope and resource limits before the signatures.
  const v1Header = Buffer.from([0x81, 1, 0, 0, 0x0c, 0, 0, 0]);
  const v1Resources = Buffer.alloc(8);
  v1Resources.writeUInt32LE(200_000, 0);
  v1Resources.writeUInt32LE(4096, 4);
  const v1Message = Buffer.concat([
    v1Header, Buffer.alloc(32, 3), Buffer.from([0, 1]), expected.publicBytes, v1Resources,
  ]);
  const v1Request = {
    origin: extensionOrigin, signerAddress: expected.address, skipApproval: true,
    transactions: [Buffer.concat([v1Message, Buffer.alloc(64)]).toString("base64")],
  };
  const v1Signed = await wallet.dispatch("signTransactions", v1Request);
  const v1Wire = Buffer.from(v1Signed.signedTransactions[0], "base64");
  assert.deepEqual(v1Wire.subarray(0, v1Message.length), v1Message);
  assert.ok(verify(null, v1Message, expected.publicKey, v1Wire.subarray(v1Message.length)));

  const unsignedV1 = Buffer.concat([v1Message, Buffer.alloc(64)]);
  const reservedFlag = Buffer.from(unsignedV1);
  reservedFlag[7] |= 0x80;
  const wrongCount = Buffer.from(unsignedV1);
  wrongCount[1] = 2;
  for (const invalid of [unsignedV1.subarray(0, -1), Buffer.concat([unsignedV1, Buffer.of(0)]), reservedFlag, wrongCount]) {
    await assert.rejects(
      wallet.dispatch("signTransactions", { ...v1Request, transactions: [invalid.toString("base64")] }),
      /Invalid Solana transaction/,
    );
  }

  const invalidV1 = Buffer.concat([v1Message, Buffer.alloc(64)]);
  invalidV1.writeUInt32LE(0, v1Message.length - v1Resources.length);
  await assert.rejects(
    wallet.dispatch("signTransactions", { ...v1Request, transactions: [invalidV1.toString("base64")] }),
    /zero-compute-unit-limit/,
  );

  const exported = wallet.dispatch("export", { address: expected.address, password: testPassword });
  const url = await wallet.nextPopup();
  assert.equal(url.pathname, "/passphrase.html");
  assert.ok(!url.href.includes(encodeURIComponent(passphrase)));
  assert.equal((await wallet.dispatch("passphrasePopupResult", {
    requestId: url.searchParams.get("requestId"), passphrase,
  }, { id: extensionId, url: url.href })).accepted, true);
  assert.equal((await exported).mnemonic, mnemonic);

  const values = JSON.stringify([
    [...wallet.browser.storage.local.data], [...wallet.browser.storage.session.data],
  ]);
  assert.ok(!values.includes(passphrase));
  assert.ok(!values.includes(expected.seed));

  await wallet.dispatch("lock");
  await wallet.dispatch("unlock", { password: testPassword });
  await assert.rejects(sign(), { code: PASSPHRASE_REQUIRED });
  const connected = wallet.dispatch("connect", { origin: dappOrigin }, dappSender);
  await wallet.approve("#/approve/connect");
  assert.equal((await connected).accounts[0].address, expected.address);
  const dappMessage = { origin: dappOrigin, signerAddress: expected.address, messages: message.messages };
  await assert.rejects(wallet.dispatch("signMessages", {
    ...dappMessage, signingPassphrase: passphrase
  }, dappSender), /unauthorized/);

  const beginApproval = async (type, request, page) => {
    const result = wallet.dispatch(type, request, dappSender);
    const popup = await wallet.nextPopup();
    assert.ok(popup.hash.startsWith(page + "?"), popup.hash);
    assert.ok(!popup.href.includes(encodeURIComponent(passphrase)));
    const id = new URLSearchParams(popup.hash.split("?")[1]).get("id");
    const approve = data => wallet.dispatch("approve", { id, isApproved: true, ...data });
    return { id, approve, result };
  };

  const messageApproval = await beginApproval("signMessages", dappMessage, "#/approve/message");
  await assert.rejects(messageApproval.approve(), { code: PASSPHRASE_REQUIRED });
  await assert.rejects(messageApproval.approve({ signingPassphrase: passphrase.trim() }), { code: PASSPHRASE_MISMATCH });
  await wallet.dispatch("approve", { id: messageApproval.id, isApproved: true, signingPassphrase: passphrase }, dappSender);
  await assert.rejects(messageApproval.approve(), { code: PASSPHRASE_REQUIRED });
  await messageApproval.approve({ signingPassphrase: passphrase });
  assert.deepEqual(await messageApproval.result, first);

  await wallet.dispatch("lock");
  await wallet.dispatch("unlock", { password: testPassword });
  const transfer = await beginApproval("signAndSendTransactions", {
    origin: dappOrigin, signerAddress: expected.address,
    transactions: [{ transaction: wire, chain: "solana:devnet" }],
  }, "#/approve/transaction");
  await assert.rejects(transfer.approve(), { code: PASSPHRASE_REQUIRED });
  assert.equal(wallet.requests.filter(({ url }) => url.pathname === "/v1/broadcast").length, 0);
  await transfer.approve({ signingPassphrase: passphrase });
  assert.deepEqual(await transfer.result, { signatures: ["stub-signature"] });
  assert.equal(wallet.requests.filter(({ url }) => url.pathname === "/v1/broadcast").length, 1);
  assert.equal(wallet.approvals.length, 0);
});

test("legacy passkey material is retired and only a PRF wrapper can unlock", async t => {
  const wallet = await loadWallet({
    local: {
      "wrapped_encryption_key": "retired test wrapper",
      "user_settings": {
        id: "test-id",
        passkeyCredentialId: "legacy-credential",
        passkeyKdfSalt: "legacy-salt",
      },
      "user_settings$": { v: 4 },
    },
  });
  t.after(wallet.close);
  const account = fixture(71);
  await wallet.dispatch("import", { type: "standalone", privateKey: account.seed, password: testPassword });
  assert.equal((await wallet.dispatch("getUserSettings")).passkeyCredentialId, null);
  assert.equal(wallet.browser.storage.local.data.has("wrapped_encryption_key"), false);
  await wallet.dispatch("lock");
  const prfOutput = Buffer.alloc(32, 11).toString("base64");
  await assert.rejects(wallet.dispatch("unlockWithPasskey", { prfOutput }), /No PRF passkey/);
  await wallet.dispatch("unlock", { password: testPassword });
  const credentialId = Buffer.from("test-prf-credential").toString("base64url");
  const kdfSalt = Buffer.alloc(32, 12).toString("base64");
  await wallet.dispatch("registerPasskey", { password: testPassword, prfOutput, credentialId, kdfSalt });
  assert.equal((await wallet.dispatch("getUserSettings")).passkeyCredentialId, credentialId);
  await wallet.dispatch("lock");
  await assert.rejects(wallet.dispatch("unlockWithPasskey", { prfOutput: Buffer.alloc(32, 13).toString("base64") }));
  assert.deepEqual(await wallet.dispatch("getWalletState"), { state: "LOCKED" });
  await wallet.dispatch("unlockWithPasskey", { prfOutput });
  assert.deepEqual(await wallet.dispatch("getWalletState"), { state: "UNLOCKED" });
});

test("optional telemetry is off by default and follows the setting without disabling address checks", async t => {
  const wallet = await loadWallet();
  t.after(wallet.close);
  const { dispatch, requests } = wallet;
  const collected = () => requests.filter(({ url }) => url.pathname === "/v1/collect");
  const add = seed => dispatch("import", { type: "standalone", privateKey: fixture(seed).seed, password: testPassword });
  assert.equal((await dispatch("getUserSettings")).jupiterTelemetry, false);
  assert.equal((await dispatch("getUserSettings")).ledgerClearSignEnabled, true);
  await assert.rejects(dispatch("updateUserSettings", { type: "setLedgerClearSign", value: "false" }), /Invalid Ledger/);
  await dispatch("updateUserSettings", { type: "setLedgerClearSign", value: false });
  assert.equal((await dispatch("getUserSettings")).ledgerClearSignEnabled, false);
  await add(41);
  await nextTick(20);
  assert.equal(collected().length, 0);
  assert.ok(requests.some(({ url }) => url.pathname.includes("/chainalysis/")));

  await dispatch("updateUserSettings", { type: "setJupiterTelemetry", value: true });
  await add(42);
  for (let i = 0; i < 100 && !collected().length; i++) await nextTick(5);
  const beforeOptOut = collected().length;
  assert.ok(beforeOptOut > 0);
  await dispatch("updateUserSettings", { type: "setJupiterTelemetry", value: false });
  await add(43);
  await nextTick(20);
  assert.equal(collected().length, beforeOptOut);
  assert.equal((await dispatch("getAccounts")).accounts.length, 3);
});

test("Orb starts a reviewed session and keeps malicious or over-budget transactions manual", async t => {
  const account = fixture(69);
  let verdict = "NOT_MALICIOUS";
  let simulationOverride;
  const wallet = await loadWallet({ routeReplies: {
    "/v1/simulate": () => simulationOverride ?? ({ status: "success", networkFee: { payer: "sponsored" }, balanceChanges: {
      [account.address]: [{ id: "fixture-mint", amount: -1, value: 40 }],
    } }),
    "/v2/scan": () => ({ result: verdict }),
  } });
  t.after(wallet.close);
  const { dispatch, nextPopup, approve } = wallet;
  await dispatch("import", { type: "standalone", privateKey: account.seed, password: testPassword, label: "Orb wallet" });
  await dispatch("setAutoApproveConfig", { orbAutoApprove: true });
  const origin = "https://orbmarkets.io";
  const sender = { id: extensionId, url: origin + "/trade", tab: { id: 2 }, frameId: 0 };
  await dispatch("connect", { origin }, sender);
  const message = Buffer.concat([Buffer.from([1, 0, 0, 1]), account.publicBytes, Buffer.alloc(32, 3), Buffer.from([0])]);
  const transaction = Buffer.concat([Buffer.from([1]), Buffer.alloc(64), message]).toString("base64");
  const request = { origin, signerAddress: account.address, transactions: [transaction] };

  const first = dispatch("signTransactions", request, sender);
  const popup = await nextPopup();
  const id = new URLSearchParams(popup.hash.split("?")[1]).get("id");
  assert.equal((await dispatch("getPendingTransaction", { id })).autoApproveSessionMinutes, 30);
  await dispatch("approve", { id, isApproved: true });
  await first;
  verdict = "MALICIOUS";
  const malicious = assert.rejects(dispatch("signTransactions", request, sender), /reject/i);
  await approve("#/approve/transaction", false);
  await malicious;
  assert.equal((await dispatch("getAutoApproveConfig")).orbAutoApprove, true);
  verdict = "NOT_MALICIOUS";
  for (const balanceChanges of [[], {}, { [account.address]: [{ amount: -1, value: 2 }] },
    { [account.address]: [{ id: "gift", amount: -1, value: 0, isBurnedNft: true }] }]) {
    simulationOverride = { status: "success", networkFee: { payer: "sponsored" }, balanceChanges };
    const denied = assert.rejects(dispatch("signTransactions", request, sender), /reject/i);
    await approve("#/approve/transaction", false);
    await denied;
  }
  simulationOverride = undefined;
  const second = await dispatch("signTransactions", request, sender);
  assert.equal(second.signedTransactions.length, 1);
  assert.equal(wallet.approvals.length, 0);

  const overLimit = assert.rejects(dispatch("signTransactions", request, sender), /reject/i);
  await approve("#/approve/transaction", false);
  await overLimit;

});

test("Verify Every Signature checks the PRF before software signing and requires the password to disable", async t => {
  const wallet = await loadWallet();
  t.after(wallet.close);
  const { dispatch, nextPopup } = wallet;
  const account = fixture(74);
  await dispatch("import", { type: "standalone", privateKey: account.seed, password: testPassword, label: "PRF wallet" });
  const prfOutput = Buffer.alloc(32, 8).toString("base64");
  await dispatch("registerPasskey", {
    password: testPassword, prfOutput,
    credentialId: Buffer.from("fixture-prf").toString("base64url"),
    kdfSalt: Buffer.alloc(32, 9).toString("base64"),
  });

  async function answerBiometrics(reply) {
    const popup = await nextPopup();
    assert.equal(popup.pathname, "/passkey.html");
    assert.equal(popup.searchParams.get("mode"), "verify");
    const requestId = popup.searchParams.get("requestId");
    await dispatch("passkeyPopupResult", { requestId, ...reply }, { id: extensionId, url: popup.href });
  }

  const enable = dispatch("setBiometricSigning", { enabled: true });
  await answerBiometrics({ success: true, prfOutput });
  await enable;
  assert.equal((await dispatch("getUserSettings")).biometricSigning, true);
  const message = Buffer.from("Check each signing request");
  const request = {
    origin: extensionOrigin, signerAddress: account.address, skipApproval: true,
    messages: [message.toString("base64")],
  };

  const cancelled = assert.rejects(dispatch("signMessages", request), /cancelled/i);
  await answerBiometrics({ success: false });
  await cancelled;
  const signed = dispatch("signMessages", request);
  await answerBiometrics({ success: true, prfOutput });
  assert.ok(verify(null, message, account.publicKey, Buffer.from((await signed).signatures[0], "base64")));
  await assert.rejects(dispatch("setBiometricSigning", { enabled: false, password: "wrong" }), /unauthorized/);
  await dispatch("setBiometricSigning", { enabled: false, password: testPassword });
  assert.equal((await dispatch("getUserSettings")).biometricSigning, false);
});

test("Settings reset only clears an unlocked wallet after the exact phrase and password", async t => {
  const wallet = await loadWallet();
  t.after(wallet.close);
  const { dispatch } = wallet;
  await dispatch("import", { type: "standalone", privateKey: fixture(78).seed, password: testPassword, label: "Original name" });
  await assert.rejects(dispatch("import", {
    type: "standalone", privateKey: fixture(79).seed, label: " original NAME ",
  }), /name already in use/i);
  await assert.rejects(dispatch("factoryReset", { password: testPassword, confirmation: "delete" }), /confirmation phrase/);
  await assert.rejects(dispatch("factoryReset", { password: "wrong", confirmation: "delete all my wallets" }), /unauthorized/);
  assert.equal((await dispatch("getAccounts")).accounts.length, 1);
  await dispatch("import", {
    type: "standalone", source: "jupiter_sync", privateKey: fixture(79).seed, label: "Original name",
  });
  assert.deepEqual((await dispatch("getAccounts")).accounts.map(account => account.label), ["Original name", "Original name (1)"]);
  await dispatch("factoryReset", { password: testPassword, confirmation: "delete all my wallets" });
  assert.deepEqual(await dispatch("getWalletState"), { state: "CLEAN" });
});
