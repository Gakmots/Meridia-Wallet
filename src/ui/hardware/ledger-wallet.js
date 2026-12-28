import { t } from "../i18n/index.js";
import { Encoding } from "../../shared/solana-encoding.js";
import { LEDGER_OFFCHAIN_UNSUPPORTED, decodeLedgerSignature, ledgerMessageMatches } from "../../shared/ledger-message.js";
import { UnsupportedTransactionVersionError } from "../../shared/hardware-transaction-version.js";
import { hardwareSolanaPath } from "./solana-path.js";

const ADDRESS_MISMATCH_STATUS = "6a81";

export class LedgerDeviceNotConnectedError extends Error {
  name = "LedgerDeviceNotConnectedError";
  constructor() {
    super(t("Ledger device not connected"));
  }
}

export class LedgerCanonicalOffchainMessageUnsupportedError extends Error {
  name = "LedgerCanonicalOffchainMessageUnsupportedError";
  constructor() {
    super(LEDGER_OFFCHAIN_UNSUPPORTED);
  }
}

export class LedgerBlindSigningRequiredError extends Error {
  name = "LedgerBlindSigningRequiredError";
  constructor() {
    super(t("This message requires blind signing. Enable blind signing in the Solana app on your Ledger, then try again."));
  }
}

class LedgerSignerMismatchError extends Error {
  name = "LedgerSignerMismatchError";
  constructor(cause) {
    super(t("This Ledger doesn't hold the selected account. Connect the Ledger you imported it from, unlocked with the same PIN or passphrase, then try again."), { cause });
  }
}

export function createLedgerWallet({ manager, createSigner, action, messageVersion, isDeviceError, validator, transactions, checkVersions, verifySignature }) {
  return class LedgerWallet {
    static getDerivationPath(options) {
      return hardwareSolanaPath(options);
    }

    static unsubscribe(subscription) {
      if (subscription && !subscription.closed) subscription.unsubscribe();
    }

    static async pairDevice() {
      return new Promise((resolve, reject) => {
        const discovery = manager.startDiscovering({}).subscribe({
          next: device => {
            this.unsubscribe(discovery);
            resolve(device);
          },
          error: reject,
        });
      });
    }

    static async getConnectedDevice() {
      if (globalThis.navigator?.hid) {
        const devices = await navigator.hid.getDevices();
        if (!devices.some(device => device.vendorId === 0x2c97)) throw new LedgerDeviceNotConnectedError();
      }
      const existing = manager.listConnectedDevices().at(0);
      if (existing) return existing;

      let skipInitialValue = true;
      return new Promise((resolve, reject) => {
        const devices = manager.listenToAvailableDevices({}).subscribe({
          next: async available => {
            if (skipInitialValue) {
              skipInitialValue = false;
              return;
            }
            const device = available.at(0);
            if (!device) {
              this.unsubscribe(devices);
              reject(new LedgerDeviceNotConnectedError());
              return;
            }
            try {
              const sessionId = await manager.connect({ device, sessionRefresherOptions: { isRefresherDisabled: true } });
              this.unsubscribe(devices);
              resolve(manager.getConnectedDevice({ sessionId }));
            } catch (error) {
              this.unsubscribe(devices);
              reject(error);
            }
          },
        });
      });
    }

    static async getConnectedSignerSolana(clearSigning = true) {
      const { sessionId } = await this.getConnectedDevice();
      return createSigner(sessionId, clearSigning);
    }

    static async getAddress(options) {
      const signer = await this.getConnectedSignerSolana();
      const path = this.getDerivationPath(options);
      const { observable } = signer.getAddress(path, { checkOnDevice: false });
      return new Promise((resolve, reject) => {
        const request = observable.subscribe({
          next: state => {
            if (state.status === "error") {
              this.unsubscribe(request);
              reject(state.error);
            } else if (state.status === "completed") {
              this.unsubscribe(request);
              resolve({ address: state.output, path });
            }
          },
        });
      });
    }

    static async signTransaction(path, signerAddress, transaction, onProgress, clearSigning = true) {
      const validated = validator.validate(transaction, signerAddress);
      checkVersions([validated], "ledger");
      const { messageBytes, signatures } = validated;
      const signer = await this.getConnectedSignerSolana(clearSigning);
      const { observable } = signer.signTransaction(path, new Uint8Array(messageBytes));
      return new Promise((resolve, reject) => {
        const request = observable.subscribe({
          next: state => {
            if (state.status === "pending") {
              onProgress?.(state.intermediateValue.requiredUserInteraction);
              return;
            }
            this.unsubscribe(request);
            if (state.status === "error") {
              const error = state.error;
              const status = isDeviceError(error) ? error.errorCode : this.describeError(error).code;
              if (status === ADDRESS_MISMATCH_STATUS) reject(new LedgerSignerMismatchError(error));
              else if (status === "6a80" && validated.version === 1) reject(new UnsupportedTransactionVersionError({ cause: error }));
              else reject(error);
            } else if (state.status === "completed") {
              try {
                verifySignature?.(state.output, messageBytes, signerAddress);
                resolve(transactions.marshalTransaction(messageBytes, { ...signatures, [signerAddress]: state.output }));
              } catch (error) {
                reject(error);
              }
            } else {
              reject(new Error("Ledger signing cancelled"));
            }
          },
          error: reject,
        });
      });
    }

    static async signOffchainMessage(path, message, signers, onProgress) {
      const bytes = new TextEncoder().encode(message);
      await this.assertAppConfig(onProgress, { offchainMessage: bytes });
      onProgress?.(action.SignPersonalMessage);
      const signer = await this.getConnectedSignerSolana();
      const { observable } = signer.signMessage(path, message, { version: messageVersion, signers });
      return new Promise((resolve, reject) => {
        const request = observable.subscribe({
          next: state => {
            if (state.status === "error") {
              this.unsubscribe(request);
              reject(state.error);
            } else if (state.status === "completed") {
              this.unsubscribe(request);
              const signature = Encoding.unmarshalBase58(state.output.signature);
              if (!ledgerMessageMatches(decodeLedgerSignature(signature).signedMessage, bytes)) {
                reject(new LedgerCanonicalOffchainMessageUnsupportedError());
                return;
              }
              resolve(signature);
            }
          },
        });
      });
    }

    static supportsCanonicalOffchainMessage(version) {
      const [major, minor] = version.split(".").map(Number);
      return major > 1 || (major === 1 && minor >= 16);
    }

    static async canSignOffchainMessage(onProgress) {
      const { version } = await this.getAppConfiguration(onProgress);
      return this.supportsCanonicalOffchainMessage(version);
    }

    static async assertAppConfig(onProgress, { offchainMessage }) {
      const { blindSigningEnabled, version } = await this.getAppConfiguration(onProgress);
      if (!this.supportsCanonicalOffchainMessage(version)) throw new LedgerCanonicalOffchainMessageUnsupportedError();
      const readable = offchainMessage.every(byte => byte === 10 || (byte >= 32 && byte <= 126));
      if (!readable && !blindSigningEnabled) throw new LedgerBlindSigningRequiredError();
    }

    static async getAppConfiguration(onProgress) {
      const signer = await this.getConnectedSignerSolana();
      const { observable } = signer.getAppConfiguration();
      return new Promise((resolve, reject) => {
        const request = observable.subscribe({
          next: state => {
            switch (state.status) {
              case "pending": {
                const { requiredUserInteraction } = state.intermediateValue;
                if (requiredUserInteraction === action.UnlockDevice || requiredUserInteraction === action.ConfirmOpenApp) {
                  onProgress?.(requiredUserInteraction);
                }
                break;
              }
              case "error":
                this.unsubscribe(request);
                reject(state.error);
                break;
              case "stopped":
                this.unsubscribe(request);
                reject(new Error("Ledger configuration check cancelled"));
                break;
              case "completed":
                this.unsubscribe(request);
                resolve(state.output);
                break;
            }
          },
          error: reject,
        });
      });
    }

    static extractErrorMessage(error) {
      if (typeof error === "string") return error;
      if (error && typeof error === "object" && typeof error.message === "string") return error.message;
      return this.describeError(error).detail ?? t("An unknown error has occured, please try again.");
    }

    static describeError(error) {
      if (error instanceof LedgerSignerMismatchError) return this.describeError(error.cause);
      const { _tag, errorCode, originalError } = error ?? {};
      const code = errorCode ?? originalError?.errorCode;
      return {
        tag: typeof _tag === "string" ? _tag : undefined,
        code: typeof code === "string" ? code : undefined,
        detail: typeof originalError?.message === "string" ? originalError.message : undefined,
      };
    }
  };
}
