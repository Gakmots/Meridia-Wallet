import assert from "node:assert/strict";
import test from "node:test";
import { createTrezorWallet } from "../src/background/services/trezor-wallet.js";
import { ed25519 } from "../src/background/vendor/key-derivation.js";
import { compileOffchainMessageV1Envelope } from "../src/shared/solana-kit.js";
import { Encoding } from "../src/shared/solana-encoding.js";
import { TrezorOcmsUnsupportedError } from "../src/shared/trezor-error.js";
import { UnsupportedTransactionVersionError } from "../src/shared/hardware-transaction-version.js";
import { deriveKeystoneAddresses } from "../src/ui/hardware/keystone-derivation.js";
import { Actions, CryptoHDKey, CryptoMultiAccounts, KeystoneBuffer, QRHardwareCall, URDecoder } from "../src/ui/vendor/keystone.js";
import { createKeystoneWallet } from "../src/ui/hardware/keystone-wallet.js";
import {
  createLedgerWallet, LedgerCanonicalOffchainMessageUnsupportedError,
} from "../src/ui/hardware/ledger-wallet.js";

function observable(...states) {
  return {
    subscribe({ next }) {
      const subscription = {
        closed: false,
        unsubscribe() { this.closed = true; },
      };
      queueMicrotask(() => {
        for (const state of states) {
          if (subscription.closed) break;
          void next(state);
        }
      });
      return subscription;
    },
  };
}

test("Trezor retries initialization and requests the original derivation paths in order", async () => {
  const address = Encoding.marshalBase58(new Uint8Array(32).fill(5));
  const paths = ["m/44'/501'/2'/0'", "m/44'/501'/5'/0'", "m/44'/501'/2'", "m/44'/501'/5'", "m/44'/501'"];
  let attempts = 0;
  const wallet = createTrezorWallet({
    async init(options) {
      assert.equal(options.env, "webextension");
      assert.equal(options.coreMode, "auto");
      if (++attempts === 1) throw new Error("Device is unavailable");
    },
    async solanaGetAddress({ bundle }) {
      const requested = bundle.map(entry => entry.path);
      assert.deepEqual(bundle, requested.map(path => ({ path, showOnTrezor: false })));
      return { success: true, payload: requested.map(serializedPath => ({ address, serializedPath })) };
    }
  });
  await assert.rejects(wallet.getAddresses({ indices: [2, 5] }), /Device is unavailable/);
  assert.deepEqual(await wallet.getAddresses({ indices: [2, 5] }), paths.map(path => ({ address, path })));
  assert.deepEqual(await wallet.getAddresses({ path: paths[0] }), [{ address, path: paths[0] }]);
  assert.equal(attempts, 2);
});

test("Trezor verifies its off-chain response and retains the old-firmware error", async () => {
  const secret = new Uint8Array(32).fill(7);
  const signerAddress = Encoding.marshalBase58(ed25519.getPublicKey(secret));
  const cosigner = ed25519.getPublicKey(new Uint8Array(32).fill(8));
  const signers = [signerAddress, Encoding.marshalBase58(cosigner)];
  const message = "Approve this message";
  const path = "m/44'/501'/1'/0'";
  const content = new Uint8Array(compileOffchainMessageV1Envelope({
    version: 1, content: message, requiredSignatories: signers.map(address => ({ address }))
  }).content);
  const signature = ed25519.sign(content, secret);
  let response = { success: true, payload: {
    signature: Encoding.marshalHex(signature), signedData: Encoding.marshalHex(content)
  } };
  const wallet = createTrezorWallet({
    async init() {},
    async solanaSignMessage(request) {
      assert.deepEqual(request, { path, message, signers });
      return response;
    }
  });
  const request = { signerAddress, path, message, additionalRequiredSigners: [Encoding.marshalBase64(cosigner)] };
  assert.deepEqual(await wallet.signOffchainMessage(request), { signature: Encoding.marshalBase64(signature) });
  response.payload.signedData = "00";
  await assert.rejects(wallet.signOffchainMessage(request), /unexpected off-chain message/);
  response = { success: false, error: { code: "Device_FwException", message: "ui-event_firmware_old" } };
  await assert.rejects(wallet.signOffchainMessage(request), TrezorOcmsUnsupportedError);
});

test("Ledger passes through off-chain progress and checks the device's signed message", async () => {
  const interactions = { UnlockDevice: "unlock", ConfirmOpenApp: "open", SignPersonalMessage: "sign" };
  const progress = [];
  const message = "Approve this message";
  function response(body) {
    const bytes = new Uint8Array([
      1, ...new Uint8Array(64).fill(7),
      255, ...new TextEncoder().encode("solana offchain"), 1, 1,
      ...new Uint8Array(32).fill(5), ...new TextEncoder().encode(body),
    ]);
    return { bytes, signature: Encoding.marshalBase58(bytes) };
  }
  let signed = response(message);
  const wallet = createLedgerWallet({
    manager: { listConnectedDevices: () => [{ sessionId: "ledger-session" }] },
    createSigner(sessionId) {
      assert.equal(sessionId, "ledger-session");
      return {
        getAppConfiguration: () => ({ observable: observable(
          { status: "pending", intermediateValue: { requiredUserInteraction: "unlock" } },
          { status: "completed", output: { blindSigningEnabled: false, version: "1.16.0" } },
        ) }),
        signMessage(path, requestedMessage, options) {
          assert.deepEqual([path, requestedMessage, options], ["44'/501'", message, { version: 1, signers: ["signer"] }]);
          return { observable: observable({ status: "completed", output: { signature: signed.signature } }) };
        },
      };
    },
    action: interactions,
    messageVersion: 1,
  });
  assert.deepEqual(await wallet.signOffchainMessage("44'/501'", message, ["signer"], state => progress.push(state)), signed.bytes);
  assert.deepEqual(progress, ["unlock", "sign"]);
  signed = response("Different message");
  await assert.rejects(wallet.signOffchainMessage("44'/501'", message, ["signer"]), LedgerCanonicalOffchainMessageUnsupportedError);
});

test("Keystone signs the refreshed transaction, preserves other signatures and returns its expiry", async () => {
  const calls = [];
  const otherSignature = Uint8Array.of(1, 6);
  const deviceSignature = Uint8Array.of(8, 3);
  class SolanaApp {
    constructor(connection, fingerprint) {
      assert.equal(connection, "usb");
      assert.equal(fingerprint, "fingerprint");
    }
    async signTransaction(path, bytes) {
      calls.push(["sign", path, [...bytes]]);
      return { signature: deviceSignature };
    }
  }
  const wallet = createKeystoneWallet({
    SolanaApp,
    transport: { async connect(options) { calls.push(["connect", options.timeout]); return "usb"; } },
    toBuffer: value => new Uint8Array(value),
    validator: { validate(value, address) {
      calls.push(["validate", value, address]);
      return { version: 0, messageBytes: Uint8Array.of(value), signatures: { other: otherSignature, account: null } };
    } },
    checkVersions: ([transaction], accountType) => calls.push(["version", transaction.version, accountType]),
    transactions: { marshalTransaction(messageBytes, signatures) {
      assert.deepEqual(messageBytes, Uint8Array.of(9));
      assert.deepEqual(signatures, { other: otherSignature, account: deviceSignature });
      return Uint8Array.of(12);
    } },
  });
  const path = wallet.getDerivationPath({ type: "current", index: 1 });
  const result = await wallet.signTransaction("fingerprint", path, "account", 4, async () => {
    calls.push(["refresh"]);
    return { transaction: 9, lastValidBlockHeight: 100 };
  });
  assert.deepEqual(result, { signature: Uint8Array.of(12), lastValidBlockHeight: 100 });
  assert.deepEqual(calls, [
    ["validate", 4, "account"], ["version", 0, "keystone"], ["connect", 120000], ["refresh"],
    ["validate", 9, "account"], ["version", 0, "keystone"], ["sign", "m/44'/501'/1'/0'", [9]],
  ]);
});

test("Keystone batches three paths, verifies returned origin paths and keeps order across chunks", async () => {
  const paths = Array.from({ length: 5 }, (_, index) => "m/44'/501'/" + index + "'");
  const fingerprint = KeystoneBuffer.from("01234567", "hex");
  const calls = [];
  let closed = false;
  const transport = {
    async connect() {
      return {
        async send(action, request) {
          assert.equal(action, Actions.CMD_RESOLVE_UR);
          const ur = URDecoder.decode(request);
          const schemas = QRHardwareCall.fromCBOR(ur.cbor).getParams().getSchemas();
          calls.push(schemas.length);
          const keys = schemas.map(schema => {
            const origin = schema.getKeypath();
            const index = origin.getComponents().at(-1).getIndex();
            return new CryptoHDKey({ isMaster: false, origin, key: KeystoneBuffer.alloc(32, index + 1) });
          }).reverse();
          const accounts = new CryptoMultiAccounts(fingerprint, keys);
          return { payload: accounts.toUREncoder(Infinity).nextPart().toUpperCase() };
        },
        async close() { closed = true; },
      };
    },
  };
  const progress = [];
  const accounts = await deriveKeystoneAddresses({ transport, SolanaApp: class {} }, paths, value => progress.push(value));
  assert.deepEqual(calls, [3, 2]);
  assert.deepEqual(progress, [60, 100]);
  assert.ok(closed);
  assert.deepEqual(accounts, paths.map((path, index) => ({
    path, mfp: "01234567", address: Encoding.marshalBase58(new Uint8Array(32).fill(index + 1)),
  })));
});

test("Ledger delegates transaction mode to the SDK and maps v1 format rejection without mapping v0 failures", async () => {
  const interaction = "approve";
  const signingModes = [];
  let version = 1;
  let result = { status: "completed", output: new Uint8Array(64).fill(4) };
  const progress = [];
  const wallet = createLedgerWallet({
    manager: { listConnectedDevices: () => [{ sessionId: "ledger" }] },
    createSigner: (_sessionId, clearSigning) => ({
      signTransaction(_path, message) {
        signingModes.push(clearSigning);
        assert.deepEqual(message, Uint8Array.of(1, 2, 3));
        return { observable: observable(
          { status: "pending", intermediateValue: { requiredUserInteraction: interaction } }, result,
        ) };
      },
    }),
    isDeviceError: error => error.errorCode !== undefined,
    validator: { validate: () => ({ version, messageBytes: Uint8Array.of(1, 2, 3), signatures: {} }) },
    checkVersions() {},
    verifySignature: (signature, _message, signerAddress) => {
      assert.equal(signature.length, 64);
      assert.equal(signerAddress, "wallet");
    },
    transactions: { marshalTransaction: (_message, signatures) => signatures.wallet },
  });
  const sign = () => wallet.signTransaction("44'/501'", "wallet", "wire", value => progress.push(value));
  assert.deepEqual(await sign(), result.output);
  assert.deepEqual(progress, [interaction]);
  await wallet.signTransaction("44'/501'", "wallet", "wire", undefined, false);
  await sign();
  assert.deepEqual(signingModes, [true, false, true]);
  result = { status: "error", error: { errorCode: "6a80" } };
  await assert.rejects(sign(), UnsupportedTransactionVersionError);
  version = 0;
  await assert.rejects(sign(), error => error.errorCode === "6a80");
});
