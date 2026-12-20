import { Encoding } from "./encoding.js";
import { ProviderMessenger } from "./provider-messenger.js";
import { LegacyTransaction, PublicKey, VersionedTransaction } from "./solana-runtime.js";

const PHANTOM_RETRY_DELAY_MS = 500;
const PHANTOM_RETRY_COUNT = 5;
const SUPPORTED_TRANSACTION_VERSIONS = new Set(["legacy", 0]);
const unsignedSerialization = { requireAllSignatures: false, verifySignatures: false };
const eventListeners = new Map([["accountChanged", new Set()], ["disconnect", new Set()]]);

function emitPhantomEvent(event, ...args) {
  eventListeners.get(event)?.forEach(listener => {
    try {
      listener(...args);
    } catch (error) {
      console.error(`[Jupiter Wallet] Phantom ${event} listener failed`, error);
    }
  });
}

function hasTransactionVersion(transaction) {
  return "version" in transaction;
}

function assertSupportedTransactions(transactions) {
  const unsupported = transactions.find(transaction =>
    hasTransactionVersion(transaction) && !SUPPORTED_TRANSACTION_VERSIONS.has(transaction.version),
  );
  if (unsupported) {
    throw new Error(`Solana transaction version ${String(unsupported.version)} is not supported by the Phantom-compatible API`);
  }
}

function updatePhantomProvider(target, adapter) {
  if (target.jupiterWallet === adapter.jupiterWallet) return;
  target.jupiterWallet = adapter.jupiterWallet;
  for (const method of [
    "connect", "disconnect", "signTransaction", "signAllTransactions", "signAndSendTransaction", "signMessage", "on", "off",
  ]) {
    target[method] = adapter[method];
  }
  Object.defineProperties(target, {
    publicKey: { get: () => adapter.publicKey, configurable: true, enumerable: true },
    isConnected: { get: () => adapter.isConnected, configurable: true, enumerable: true },
  });
}

export async function installPhantomAdapter(wallet) {
  const { enabled } = await ProviderMessenger.getPhantomCompatSetting();
  if (!enabled) return;

  const adapter = new PhantomAdapter(wallet);
  try {
    Object.defineProperty(window, "phantom", {
      value: { solana: adapter },
      writable: false,
      configurable: true,
      enumerable: true,
    });
  } catch {
    // An existing provider may define a non-configurable window property.
  }

  for (let attempt = 0; attempt < PHANTOM_RETRY_COUNT; attempt++) {
    if ("phantom" in window) {
      updatePhantomProvider(window.phantom.solana, adapter);
      window.isPhantomInstalled ??= true;
    }
    await new Promise(resolve => setTimeout(resolve, PHANTOM_RETRY_DELAY_MS));
  }
}

class PhantomAdapter {
  jupiterWallet;

  constructor(wallet) {
    this.jupiterWallet = wallet;
    let previousPublicKey = this.publicKey;
    wallet.features["standard:events"].on("change", ({ accounts }) => {
      if (!accounts) return;
      const publicKey = accounts[0] ? new PublicKey(accounts[0].publicKey) : null;
      if (previousPublicKey && !publicKey) emitPhantomEvent("disconnect");
      if (previousPublicKey && publicKey && !previousPublicKey.equals(publicKey)) {
        emitPhantomEvent("accountChanged", publicKey);
      }
      previousPublicKey = publicKey;
    });
  }

  get isPhantom() {
    return true;
  }

  get publicKey() {
    const publicKey = this.jupiterWallet.accounts.at(0)?.publicKey;
    return publicKey ? new PublicKey(publicKey) : null;
  }

  get isConnected() {
    return this.jupiterWallet.accounts.length > 0;
  }

  async connect() {
    await this.jupiterWallet.features["standard:connect"].connect();
    return { publicKey: this.publicKey };
  }

  async disconnect() {
    await this.jupiterWallet.features["standard:disconnect"].disconnect();
  }

  async signMessage(message) {
    if (!this.isConnected) await this.connect();
    const [{ signature }] = await this.jupiterWallet.features["solana:signMessage"].signMessage({
      account: this.jupiterWallet.accounts[0],
      message,
    });
    return { signature, publicKey: this.publicKey };
  }

  async signTransaction(transaction) {
    const [signed] = await this.signAllTransactions([transaction]);
    return signed;
  }

  async signAllTransactions(transactions) {
    assertSupportedTransactions(transactions);
    if (!this.isConnected) await this.connect();

    const account = this.jupiterWallet.accounts[0];
    const requests = transactions.map(transaction => ({
      account,
      transaction: transaction.serialize({ ...unsignedSerialization }),
    }));
    const results = await this.jupiterWallet.features["solana:signTransaction"].signTransaction(...requests);
    return results.map(({ signedTransaction }, index) => hasTransactionVersion(transactions[index])
      ? VersionedTransaction.deserialize(signedTransaction)
      : LegacyTransaction.from(signedTransaction),
    );
  }

  async signAndSendTransaction(transaction) {
    assertSupportedTransactions([transaction]);
    if (!this.isConnected) await this.connect();

    const [{ signature }] = await this.jupiterWallet.features["solana:signAndSendTransaction"].signAndSendTransaction({
      account: this.jupiterWallet.accounts[0],
      transaction: transaction.serialize({ ...unsignedSerialization }),
      chain: "solana:mainnet",
    });
    return { signature: Encoding.marshalBase58(signature) };
  }

  on(event, listener) {
    eventListeners.get(event)?.add(listener);
  }

  off(event, listener) {
    eventListeners.get(event)?.delete(listener);
  }
}
