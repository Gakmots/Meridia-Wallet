import MERIDIA_WALLET_ICON from "./wallet-icon.js";
import { ProviderMessenger } from "./provider-messenger.js";
import { Encoding } from "./encoding.js";
import {
  SOLANA_CHAINS, SOLANA_SIGN_AND_SEND_TRANSACTION, SOLANA_SIGN_IN, SOLANA_SIGN_MESSAGE,
  SOLANA_SIGN_TRANSACTION, SOLANA_SIGN_OFFCHAIN_MESSAGE, STANDARD_CONNECT, STANDARD_DISCONNECT, STANDARD_EVENTS,
} from "./wallet-features.js";

  class SolanaWalletAccount {
    #address;
    #publicKey;
    #label;
    #supportsSignMessage;
    #supportsSignOffchainMessage;
    get address() {
      return this.#address;
    }
    get publicKey() {
      return this.#publicKey.slice();
    }
    get label() {
      return this.#label;
    }
    get chains() {
      return SOLANA_CHAINS.slice();
    }
    get features() {
      const features = [SOLANA_SIGN_AND_SEND_TRANSACTION, SOLANA_SIGN_TRANSACTION];
      if (this.#supportsSignMessage) features.push(SOLANA_SIGN_MESSAGE);
      if (this.#supportsSignOffchainMessage) features.push(SOLANA_SIGN_OFFCHAIN_MESSAGE);
      return features;
    }

    constructor(address, label, supportsSignMessage = true, supportsSignOffchainMessage = false) {
      if (new.target === SolanaWalletAccount) Object.freeze(this);
      this.#address = address;
      this.#publicKey = Encoding.unmarshalBase58(address);
      this.#label = label;
      this.#supportsSignMessage = supportsSignMessage;
      this.#supportsSignOffchainMessage = supportsSignOffchainMessage;
    }
  }
  const SUPPORTED_TRANSACTION_VERSIONS = Object.freeze(["legacy", 0, 1]);
export class SolanaWallet {
    #accounts = [];
    #changeListeners = new Set();
    get version() {
      return "1.0.0";
    }
    get name() {
      return "Meridia";
    }
    get icon() {
      return MERIDIA_WALLET_ICON;
    }
    get chains() {
      return SOLANA_CHAINS.slice();
    }
    get accounts() {
      return this.#accounts.slice();
    }
    #replaceAccounts(accounts) {
      this.#accounts = accounts.map(({ address, label, supportsSignMessage, supportsSignOffchainMessage }) =>
        new SolanaWalletAccount(address, label, supportsSignMessage, supportsSignOffchainMessage));
      this.#changeListeners.forEach(listener => listener({ accounts: this.accounts }));
    }

    get features() {
      return {
        [STANDARD_CONNECT]: {
          version: "1.0.0",
          connect: async options => {
            const {
              accounts
            } = await ProviderMessenger.connect({
              origin: window.location.origin,
              silent: options?.silent
            });
            this.#replaceAccounts(accounts);
            ProviderMessenger.registerAccountChangedListener(({ accounts }) => this.#replaceAccounts(accounts));
            return { accounts: this.accounts };
          }
        },
        [STANDARD_DISCONNECT]: {
          version: "1.0.0",
          disconnect: async () => {
            await ProviderMessenger.disconnect({
              origin: window.location.origin
            });
            this.#accounts = [];
            this.#changeListeners.forEach(listener => listener({ accounts: this.accounts }));
          }
        },
        [STANDARD_EVENTS]: {
          version: "1.0.0",
          on: (event, listener) => event !== "change" ? (console.warn("[Jupiter Wallet] on called with unsupported event:", event), () => {}) : (this.#changeListeners.add(listener), () => this.#changeListeners.delete(listener))
        },
        [SOLANA_SIGN_AND_SEND_TRANSACTION]: {
          version: "1.0.0",
          supportedTransactionVersions: SUPPORTED_TRANSACTION_VERSIONS,
          signAndSendTransaction: async (...requests) => {
            if (new Set(requests.map(({
              account
            }) => account.address)).size !== 1) throw new Error("Signers must be the same for all transactions");
            const {
              signatures
            } = await ProviderMessenger.signAndSendTransactions({
              origin: window.location.origin,
              signerAddress: requests[0].account.address,
              transactions: requests.map(({
                transaction,
                chain
              }) => {
                if (chain !== "solana:mainnet" && chain !== "solana:devnet") throw new Error(`Unsupported chain: ${chain}`);
                return {
                  transaction: Encoding.marshalBase64(transaction),
                  chain
                };
              })
            });
            return signatures.map(signature => ({ signature: Encoding.unmarshalBase58(signature) }));
          }
        },
        [SOLANA_SIGN_TRANSACTION]: {
          version: "1.0.0",
          supportedTransactionVersions: SUPPORTED_TRANSACTION_VERSIONS,
          signTransaction: async (...requests) => {
            if (new Set(requests.map(({
              account
            }) => account.address)).size !== 1) throw new Error("Signers must be the same for all transactions");
            const {
              signedTransactions
            } = await ProviderMessenger.signTransactions({
              origin: window.location.origin,
              signerAddress: requests[0].account.address,
              transactions: requests.map(({
                transaction
              }) => Encoding.marshalBase64(transaction))
            });
            return signedTransactions.map(transaction => ({ signedTransaction: Encoding.unmarshalBase64(transaction) }));
          }
        },
        [SOLANA_SIGN_MESSAGE]: {
          version: "1.0.0",
          signMessage: async (...requests) => {
            if (new Set(requests.map(({
              account
            }) => account.address)).size !== 1) throw new Error("Signers must be the same for all messages");
            const {
              signatures
            } = await ProviderMessenger.signMessages({
              origin: window.location.origin,
              signerAddress: requests[0].account.address,
              messages: requests.map(({
                message
              }) => Encoding.marshalBase64(message))
            });
            return signatures.map((signature, index) => ({
              signature: Encoding.unmarshalBase64(signature),
              signedMessage: requests[index].message
            }));
          }
        },
        [SOLANA_SIGN_OFFCHAIN_MESSAGE]: {
          version: "1.0.0",
          supportedMessageVersions: [1],
          signOffchainMessage: async (...requests) => {
            const results = [];
            for (const request of requests) {
              const {
                signature,
                signedOffchainMessage
              } = await ProviderMessenger.signOffchainMessage({
                origin: window.location.origin,
                signerAddress: request.account.address,
                messageVersion: request.messageVersion,
                message: Encoding.marshalBase64(new TextEncoder().encode(request.message)),
                requiredSigners: request.requiredSigners.map(key => Encoding.marshalBase64(new Uint8Array(key)))
              });
              results.push({
                signature: Encoding.unmarshalBase64(signature),
                signedOffchainMessage: Encoding.unmarshalBase64(signedOffchainMessage)
              });
            }
            return results;
          }
        },
        [SOLANA_SIGN_IN]: {
          version: "1.0.0",
          signIn: async (...requests) => {
            const results = [];
            for (const request of requests) {
              const {
                  signature,
                  signedMessage
                } = await ProviderMessenger.signIn({
                  origin: window.location.origin,
                  ...request
                }),
                {
                  accounts
                } = await this.features[STANDARD_CONNECT].connect();
              results.push({
                signature: Encoding.unmarshalBase64(signature),
                signedMessage: Encoding.unmarshalBase64(signedMessage),
                account: accounts[0]
              });
            }
            return results;
          }
        }
      };
    }
  }
