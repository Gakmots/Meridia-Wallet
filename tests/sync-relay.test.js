import assert from "node:assert/strict";
import { randomFillSync } from "node:crypto";
import test from "node:test";
import { Encoding } from "../src/shared/solana-encoding.js";
import { encryptSyncPayload } from "../src/ui/onboarding/sync-payload.js";
import { createRelaySession } from "../src/ui/onboarding/sync-relay.js";
import { syncCrypto } from "../src/ui/vendor/sync-crypto.js";

syncCrypto.setPRNG((buffer, length) => randomFillSync(buffer, 0, length));

async function pairWithSession(session) {
  const { pairingSecret, publicKey, sessionId } = JSON.parse(session.qrPayload);
  const peer = syncCrypto.box.keyPair.fromSecretKey(new Uint8Array(32).fill(7));
  const peerPublicKey = Encoding.marshalBase64(peer.publicKey);
  const signingKey = await crypto.subtle.importKey(
    "raw", Encoding.unmarshalBase64(pairingSecret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"],
  );
  const transcript = new TextEncoder().encode(["jupiter-sync:v1", sessionId, publicKey, peerPublicKey].join("\n"));
  const mac = new Uint8Array(await crypto.subtle.sign("HMAC", signingKey, transcript));
  const publicKeyMessage = { type: "public_key", value: peerPublicKey };
  const authenticated = { ...publicKeyMessage, mac: Encoding.marshalBase64(mac) };
  const sharedKey = syncCrypto.box.before(Encoding.unmarshalBase64(publicKey), peer.secretKey);
  return { publicKeyMessage, authenticated, sharedKey };
}

test("Jupiter Sync authenticates the peer and acknowledges a retried import once it has been reviewed", async t => {
  t.mock.method(console, "warn", () => {});
  const sent = [];
  const reviews = [];
  const completed = [];
  let unverifiedPairings = 0;
  const session = createRelaySession({
    createSessionId: () => "import-test",
    send: message => sent.push(message.type),
    callbacks: {
      type: "import",
      onUnverifiedPairing() { unverifiedPairings++; },
      async onDecryptedMessage(payload) { reviews.push(payload); },
      onDone(result) { completed.push(result); },
    },
  });
  const sendToWallet = message => session.handleMessage(JSON.stringify(message));
  const peer = await pairWithSession(session);
  const payload = { type: "accounts", accounts: [] };
  const encrypted = { type: "encrypted_message", value: encryptSyncPayload(JSON.stringify(payload), peer.sharedKey) };

  await sendToWallet(peer.publicKeyMessage);
  await sendToWallet(peer.publicKeyMessage);
  await sendToWallet(encrypted);
  assert.equal(unverifiedPairings, 1);
  assert.deepEqual(sent, []);
  assert.deepEqual(reviews, []);

  await sendToWallet(peer.authenticated);
  await Promise.all([sendToWallet(encrypted), sendToWallet(encrypted)]);
  assert.deepEqual(reviews, [payload]);
  assert.deepEqual(completed, [{ acknowledged: true }]);
  assert.deepEqual(sent, ["public_key_ack", "encrypted_message_ack", "encrypted_message_ack"]);
});

test("closing Jupiter Sync during review skips the relay acknowledgement", async () => {
  const sent = [];
  const session = createRelaySession({
    createSessionId: () => "closed-test",
    send: message => sent.push(message.type),
    callbacks: {
      type: "import",
      onUnverifiedPairing() { assert.fail("Expected an authenticated peer"); },
      async onDecryptedMessage() { session.cancel(); },
      onDone() { assert.fail("The cancelled import must stop before completion"); },
    },
  });
  const peer = await pairWithSession(session);
  await session.handleMessage(JSON.stringify(peer.authenticated));
  const value = encryptSyncPayload('{"type":"accounts","accounts":[]}', peer.sharedKey);
  await session.handleMessage(JSON.stringify({ type: "encrypted_message", value }));
  assert.deepEqual(sent, ["public_key_ack"]);
});
