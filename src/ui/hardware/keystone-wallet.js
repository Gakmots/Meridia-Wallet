import { t } from "../i18n/index.js";
import { getAddressCodec } from "../../shared/solana-kit.js";
import { UnsupportedTransactionVersionError } from "../../shared/hardware-transaction-version.js";
import { hardwareSolanaPath } from "./solana-path.js";

class KeystoneSignerMismatchError extends Error {
  name = "KeystoneSignerMismatchError";
  constructor() {
    super(t("This Keystone doesn't hold the selected account. Connect the Keystone you imported it from, with the same passphrase if you use one, then try again."));
  }
}

export function createKeystoneWallet({ transport, getDevices, SolanaApp, toBuffer, validator, transactions, checkVersions, verifySignature, deriveAddresses }) {
  return class KeystoneWallet {
    static getDerivationPath(options) {
      return hardwareSolanaPath(options, "m/");
    }

    static async pairDevice() {
      return transport.requestPermission();
    }

    static async getSolanaApp(fingerprint) {
      if (getDevices && !(await getDevices()).length) {
        const error = new Error("Keystone device not connected");
        error.code = "KEYSTONE_NOT_CONNECTED";
        throw error;
      }
      const connection = await transport.connect({ timeout: 120000 });
      return new SolanaApp(connection, fingerprint);
    }

    static async getAddress(options) {
      const path = this.getDerivationPath(options);
      const app = await this.getSolanaApp();
      const { address, mfp } = await app.getAddress(path);
      return { address: getAddressCodec().decode(address), mfp, path };
    }

    static async getAddresses(options, onProgress) {
      return deriveAddresses(options.map(option => this.getDerivationPath(option)), onProgress);
    }

    static async signTransaction(fingerprint, path, signerAddress, transaction, refreshBlockhash) {
      const original = validator.validate(transaction, signerAddress);
      checkVersions([original], "keystone");
      const app = await this.getSolanaApp(fingerprint);
      const refreshed = await refreshBlockhash?.();
      const resolved = refreshed ? validator.validate(refreshed.transaction, signerAddress) : original;
      checkVersions([resolved], "keystone");

      const { messageBytes, signatures } = resolved;
      let signature;
      try {
        ({ signature } = await app.signTransaction(path, toBuffer(messageBytes)));
      } catch (error) {
        if (error instanceof Error && error.message.includes("derived key is not a required transaction signer")) {
          throw new KeystoneSignerMismatchError();
        }
        if (resolved.version === 1 && /unsupported transaction version|transaction version (?:1 )?not supported/i.test(error?.message ?? "")) {
          throw new UnsupportedTransactionVersionError({ cause: error });
        }
        throw error;
      }
      verifySignature?.(signature, messageBytes, signerAddress);
      return {
        signature: transactions.marshalTransaction(messageBytes, { ...signatures, [signerAddress]: signature }),
        lastValidBlockHeight: refreshed?.lastValidBlockHeight,
      };
    }

    static async signMessage(fingerprint, path, message) {
      const app = await this.getSolanaApp(fingerprint);
      const { signature } = await app.signOffchainMessage(path, toBuffer(message, "utf-8"));
      return signature;
    }
  };
}
