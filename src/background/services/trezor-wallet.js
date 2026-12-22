import { address, compileOffchainMessageV1Envelope, getTransactionEncoder } from "../../shared/solana-kit.js";
import { Encoding } from "../../shared/solana-encoding.js";
import { UnsupportedTransactionVersionError } from "../../shared/hardware-transaction-version.js";
import { TrezorOcmsUnsupportedError } from "../../shared/trezor-error.js";
import { SolanaTransaction } from "../approval/solana-transaction.js";
import { assertSupportedTransactionVersions } from "../approval/transaction-policy.js";
import { equalBytes } from "../runtime/byte-comparison.js";
import { ed25519 } from "../vendor/key-derivation.js";

function trezorError(result) {
  return typeof result?.error?.message === "string" ? result.error.message : "Trezor returned an invalid response";
}

function verifySignature(hex, message, signerAddress) {
  if (typeof hex !== "string" || !/^[a-f0-9]{128}$/i.test(hex)) {
    throw new Error("Trezor returned an invalid signature");
  }
  const signature = Encoding.unmarshalHex(hex);
  if (signature.length !== 64 || !ed25519.verify(signature, message, Encoding.unmarshalBase58(signerAddress))) {
    throw new Error("The connected Trezor does not match the requested account");
  }
  return signature;
}

export function createTrezorWallet(connect) {
  return class TrezorWallet {
    static #initialized;

    static init() {
      return this.#initialized ??= connect.init({
        debug: false, env: "webextension", coreMode: "auto",
        manifest: { email: "contact@jup.ag", appName: "Meridia Wallet", appUrl: "https://jup.ag" },
      }).catch(error => {
        this.#initialized = undefined;
        throw error;
      });
    }

    static getDerivationPath({ type, index, path }) {
      switch (type) {
        case "root": return "m/44'/501'";
        case "current": return `m/44'/501'/${index}'/0'`;
        case "legacy": return `m/44'/501'/${index}'`;
        case "bip32":
        case "ledger-live": return `m/44'/501'/${index}'/0/0`;
        case "backpack-legacy": return `m/44'/501'/0'/0/${index}`;
        case "custom": return path;
      }
    }

    static async getAddresses(request) {
      await this.init();
      const paths = "indices" in request ? [
        ...request.indices.map(index => this.getDerivationPath({ type: "current", index })),
        ...request.indices.map(index => this.getDerivationPath({ type: "legacy", index })),
        this.getDerivationPath({ type: "root" }),
      ] : [request.path];
      const result = await connect.solanaGetAddress({ bundle: paths.map(path => ({ path, showOnTrezor: false })) });
      if (!result?.success || !Array.isArray(result.payload)) throw new Error(trezorError(result));
      return result.payload.map(account => {
        if (typeof account?.serializedPath !== "string" || typeof account.address !== "string") {
          throw new Error("Trezor returned an invalid account");
        }
        return { address: address(account.address), path: account.serializedPath };
      });
    }

    static async signTransaction({ signerAddress, path, transaction }) {
      const validated = SolanaTransaction.validate(transaction, signerAddress);
      assertSupportedTransactionVersions([validated], "trezor");
      const { messageBytes, signatures } = validated;
      await this.init();
      const result = await connect.solanaSignTransaction({ path, serializedTx: Encoding.marshalHex(messageBytes.slice()) });
      if (!result?.success) {
        const message = trezorError(result);
        if (validated.version === 1 && (message === "ui-event_firmware_old" ||
            /(?:unsupported|unknown) transaction version|transaction version (?:1 )?not supported|invalid transaction version/i.test(message))) {
          throw new UnsupportedTransactionVersionError({ cause: new Error(message) });
        }
        if (message === "ui-event_firmware_old") {
          throw new Error("Update your device in Trezor Suite to sign this transaction.");
        }
        throw new Error(message);
      }
      const signature = verifySignature(result.payload?.signature, new Uint8Array(messageBytes), signerAddress);
      const signed = getTransactionEncoder().encode({ messageBytes, signatures: { ...signatures, [signerAddress]: signature } });
      return { signature: Encoding.marshalBase64(signed) };
    }

    static async signOffchainMessage({ signerAddress, path, message, additionalRequiredSigners }) {
      const signers = [signerAddress, ...additionalRequiredSigners.map(key => address(Encoding.marshalBase58(Encoding.unmarshalBase64(key))))];
      const envelope = compileOffchainMessageV1Envelope({
        version: 1, content: message, requiredSignatories: signers.map(address => ({ address })),
      });
      const content = new Uint8Array(envelope.content);
      await this.init();
      const result = await connect.solanaSignMessage({ path, message, signers });
      if (!result?.success) {
        if (result?.error?.code === "Device_FwException" && result.error.message === "ui-event_firmware_old") {
          throw new TrezorOcmsUnsupportedError();
        }
        throw new Error(trezorError(result));
      }
      const { signature, signedData } = result.payload ?? {};
      if (signedData !== undefined && !equalBytes(Encoding.unmarshalHex(signedData), content)) {
        throw new Error("Trezor returned an unexpected off-chain message");
      }
      return { signature: Encoding.marshalBase64(verifySignature(signature, content, signerAddress)) };
    }
  };
}
