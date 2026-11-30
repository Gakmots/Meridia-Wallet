import assert from "node:assert/strict";
import test from "node:test";
import { deriveMnemonicSeed } from "../src/shared/bip39.js";
import { WebAuthnPrf } from "../src/ui/webauthn-prf.js";

const phrase = `${"abandon ".repeat(11)}about`;

test("BIP-39 matches the published TREZOR seed and uses NFKD without trimming passphrases", async () => {
  const seed = await deriveMnemonicSeed(phrase, "TREZOR");
  assert.equal(Buffer.from(seed).toString("hex"),
    "c55257c360c07c72029aebc1b53c05ed0362ada38ead3e3e9efa3708e53495531f09a6987599d18264c1e1c92f2cf141630c7a3c4ab7c81b2f001698e7463b04");
  assert.deepEqual(await deriveMnemonicSeed(phrase, "é"), await deriveMnemonicSeed(phrase, "e\u0301"));
  assert.notDeepEqual(await deriveMnemonicSeed(phrase, " é "), await deriveMnemonicSeed(phrase, "é"));
});

test("WebAuthn registration and assertion require PRF, a matching credential and user verification", async t => {
  const id = Buffer.from("passkey-fixture").toString("base64url");
  const handle = new Uint8Array(32).fill(4);
  let registeredInput;
  let createResult = { prf: { enabled: true } };
  let assertResult = { prf: { results: { first: new Uint8Array(32).fill(7).buffer } } };
  let returnedId = id;
  const navigatorDescriptor = Object.getOwnPropertyDescriptor(globalThis, "navigator");
  Object.defineProperty(globalThis, "navigator", {
    configurable: true,
    value: { credentials: {
      async create({ publicKey }) {
        registeredInput = publicKey.extensions.prf.eval.first;
        assert.equal(publicKey.authenticatorSelection.userVerification, "required");
        return { id, getClientExtensionResults: () => createResult };
      },
      async get({ publicKey }) {
        assert.deepEqual(publicKey.extensions.prf.eval.first, registeredInput);
        assert.equal(Buffer.from(publicKey.allowCredentials[0].id).toString("base64url"), id);
        assert.equal(publicKey.userVerification, "required");
        return { id: returnedId, response: { userHandle: handle }, getClientExtensionResults: () => assertResult };
      },
    } },
  });
  t.after(() => Object.defineProperty(globalThis, "navigator", navigatorDescriptor));

  const result = await WebAuthnPrf.register();
  assert.deepEqual(result.secret, new Uint8Array(32).fill(7));
  const signal = new AbortController().signal;
  assert.deepEqual(await WebAuthnPrf.evaluate(id, result.kdfSalt, signal), result.secret);

  assertResult = {};
  await assert.rejects(WebAuthnPrf.evaluate(id, result.kdfSalt), /did not return PRF output/);
  returnedId = "wrong";
  await assert.rejects(WebAuthnPrf.evaluate(id, result.kdfSalt), /Select the passkey/);
  returnedId = id;
  await assert.rejects(WebAuthnPrf.register(), /did not return PRF output/);
  createResult = {};
  await assert.rejects(WebAuthnPrf.register(), /does not support WebAuthn PRF/);
});
