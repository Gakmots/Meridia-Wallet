import { getAddressCodec } from "../../shared/solana-kit.js";
import { hardwareSolanaPath } from "./solana-path.js";

class KeystoneSignerMismatchError extends Error {
  name = "KeystoneSignerMismatchError";
  constructor() {
    super("This Keystone doesn't hold the selected account. Connect the Keystone you imported it from, with the same passphrase if you use one, then try again.");
  }
}

export function createKeystoneWallet({ transport, SolanaApp, toBuffer, validator, transactions, checkVersions }) {
  return class KeystoneWallet {
    static getDerivationPath(options) {
      return hardwareSolanaPath(options, "m/");
    }

    static async pairDevice() {
      return transport.requestPermission();
    }

    static async getSolanaApp(fingerprint) {
      const connection = await transport.connect({ timeout: 120000 });
      return new SolanaApp(connection, fingerprint);
    }

    static async getAddress(options) {
      const path = this.getDerivationPath(options);
      const app = await this.getSolanaApp();
      const { address, mfp } = await app.getAddress(path);
      return { address: getAddressCodec().decode(address), mfp, path };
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
        throw error;
      }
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
