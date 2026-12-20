import assert from "node:assert/strict";
import { createPublicKey, verify } from "node:crypto";
import test from "node:test";
import { createSyncSigningKeyFactory } from "../src/ui/onboarding/sync-signing-key.js";

test("a sync signer matches the Ed25519 test vector and preserves other transaction signatures", async t => {
  globalThis.isSecureContext = true;
  t.after(() => { delete globalThis.isSecureContext; });
  const cosigner = "cosigner";
  const otherSignature = Buffer.alloc(64, 9);
  const message = Buffer.from("fixture transaction message");
  const transactionValidator = {
    validate(input, address) {
      assert.equal(input, "serialized transaction");
      return { messageBytes: message, signatures: { [address]: null, [cosigner]: otherSignature } };
    },
  };
  const transactionTools = {
    marshalTransaction(messageBytes, signatures) {
      assert.equal(messageBytes, message);
      assert.deepEqual(signatures[cosigner], otherSignature);
      return signatures[Object.keys(signatures)[0]];
    },
  };
  const createSigner = createSyncSigningKeyFactory({ transactionValidator, transactionTools });
  const seed = Buffer.from("9d61b19deffd5a60ba844af492ec2cc44449c5697b326919703bac031cae7f60", "hex");
  const publicBytes = Buffer.from("d75a980182b10ab7d54bfed3c964073a0ee172f3daa62325af021a68f707511a", "hex");
  const signer = await createSigner(seed);
  assert.equal(Buffer.from(await signer.signMessage(""), "base64").toString("hex"),
    "e5564300c360ac729086e2cc806e828a84877f1eb8e5d974d873e065224901555fb8821590a33bacc61e39701cf9b46bd25bf5f0595bbe24655141438e7a100b");

  const signature = Buffer.from(await signer.signTransaction("serialized transaction"), "base64");
  const key = createPublicKey({
    key: Buffer.concat([Buffer.from("302a300506032b6570032100", "hex"), publicBytes]),
    type: "spki", format: "der",
  });
  assert.ok(verify(null, message, key, signature));
});
