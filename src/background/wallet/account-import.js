import { AccountDerivation } from "./account-derivation.js";
import { SoftwareSigner } from "../approval/software-signer.js";
import { englishWordlist, validateMnemonic } from "../vendor/bip39.js";
import { Encoding } from "../runtime/extension-and-solana.js";
import { getUtf8Decoder, getUtf8Encoder, isAddress } from "../../shared/solana-kit.js";
import { indexedWalletLabel, walletNameError, walletNameKey } from "../../shared/wallet-labels.js";
import { WalletMetrics } from "../services/transaction-risk-and-telemetry.js";
import { ApprovalWindowManager, EncryptedAccountStore, WalletEncryption } from "./account-and-request-state.js";
import { deriveMnemonicSeed, normalizeMnemonic, normalizePassphrase } from "../../shared/bip39.js";
import { assertImportableAccount } from "../wallet-policy.js";
import { walletMutationMutex } from "./operation-state.js";
import { assertIsUnlocked, assertNotFlagged } from "./wallet-access.js";

export async function previewMnemonicImport({ mnemonic, passphrase, path, limit = 20 }) {
  const phrase = validateMnemonicImport(mnemonic);
  if (!Number.isInteger(limit) || limit < 1 || limit > 20) throw new Error("Invalid account preview limit.");
  const seed = await deriveMnemonicSeed(phrase, passphrase);
  const candidates = [];
  try {
    if (path) {
      candidates.push({ path, derivationType: "slip10" });
    } else {
      for (const type of ["current", "legacy", "ledger-live", "backpack-legacy", "bip32"]) {
        for (let index = type === "backpack-legacy" ? 1 : 0; index < limit; index++) {
          candidates.push({
            path: AccountDerivation.getDerivationPath({ type, index }),
            derivationType: type === "bip32" ? "bip32" : "slip10",
          });
        }
      }
      candidates.push({ path: AccountDerivation.getDerivationPath({ type: "root" }), derivationType: "slip10" });
    }
    const accounts = [];
    const seen = new Set();
    for (const candidate of candidates) {
      const privateKey = AccountDerivation.deriveFromSeed(seed, candidate.path, candidate.derivationType);
      try {
        const { address } = await SoftwareSigner.fromPrivateKey(privateKey);
        if (!seen.has(address)) {
          seen.add(address);
          accounts.push({ address, ...candidate });
        }
      } finally {
        privateKey.fill(0);
      }
    }
    return { accounts };
  } finally {
    seed.fill(0);
  }
}

export function validateMnemonicImport(mnemonic) {
  const phrase = normalizeMnemonic(mnemonic);
  if (!validateMnemonic(phrase, englishWordlist)) throw new Error("Invalid BIP-39 words or checksum.");
  return phrase;
}

export async function deriveMnemonicPrivateKey(mnemonic, passphrase, { path, derivationType }) {
  const seed = await deriveMnemonicSeed(mnemonic, passphrase);
  try {
    return AccountDerivation.deriveFromSeed(seed, path, derivationType);
  } finally {
    seed.fill(0);
  }
}

export async function importDerivedMnemonic(request) {
  const mnemonic = validateMnemonicImport(request.mnemonic);
  const passphrase = normalizePassphrase(request.passphrase);
  const privateKey = await deriveMnemonicPrivateKey(mnemonic, passphrase, request);
  try {
    const { address } = await SoftwareSigner.fromPrivateKey(privateKey);
    if (address !== request.address) throw new Error("The seed phrase or passphrase does not match the selected account.");
    await assertNotFlagged([address]);
    if (request.password) await WalletEncryption.unlock(request.password);
    else await assertIsUnlocked();
    const mnemonicBytes = new TextEncoder().encode(mnemonic);
    try {
      const record = {
        type: "mnemonic", label: request.label, address,
        path: request.path, derivationType: request.derivationType,
        mnemonic: Encoding.marshalBase64(await WalletEncryption.encrypt(mnemonicBytes)),
      };
      if (passphrase.length) record.requiresPassphrase = true;
      else {
        record.privateKey = Encoding.marshalBase64(await WalletEncryption.encrypt(privateKey));
        record.mfp = AccountDerivation.getFingerprint(mnemonic);
      }
      await EncryptedAccountStore.append(record);
    } finally {
      mnemonicBytes.fill(0);
    }
    await ApprovalWindowManager.updateIcon(false);
    WalletMetrics.recordWalletAdded({ type: "mnemonic", address });
    return { address };
  } finally {
    privateKey.fill(0);
  }
}

async function importWallet(request) {
  return walletMutationMutex.runExclusive(() => importAccount(request));
}

export async function importAccount(request) {
  assertImportableAccount(request?.type);
  if ("address" in request && !isAddress(request.address)) throw new Error("Invalid account address");
  if (request.type === "mnemonic" && (request.derivationType !== undefined || request.passphrase !== undefined)) {
    return importDerivedMnemonic(request);
  }
  if ("privateKey" in request) {
    const { length } = Encoding.unmarshalBase64(request.privateKey);
    if (length !== 32) throw new Error(`Private key of length 32 expected (received ${length})`);
  }

  const fingerprint = request.type === "mnemonic" ? AccountDerivation.getFingerprint(request.mnemonic) : undefined;
  if (request.type !== "mnemonic_existing" && request.type !== "readonly") {
    const address = "address" in request
      ? request.address
      : (await SoftwareSigner.fromPrivateKey(Encoding.unmarshalBase64(request.privateKey))).address;
    const seedFingerprint = request.type === "keystone" ? request.mfp : fingerprint;
    const related = seedFingerprint ? seedAddresses(await EncryptedAccountStore.list(), seedFingerprint) : [];
    await assertNotFlagged([address, ...related]);
  }

  if (request.password) await WalletEncryption.unlock(request.password);
  else await assertIsUnlocked();
  await ApprovalWindowManager.updateIcon(false);

  const { type, source } = request;
  const label = source === "jupiter_sync" ? await uniqueSyncLabel(request.label) : request.label;
  let record;
  switch (type) {
    case "ledger":
    case "trezor":
      record = { type, label, address: request.address, path: request.path };
      break;
    case "keystone":
      record = { type, label, address: request.address, path: request.path, mfp: request.mfp };
      break;
    case "readonly":
      record = { type, label, address: request.address };
      break;
    case "standalone":
    case "mnemonic": {
      const bytes = Encoding.unmarshalBase64(request.privateKey);
      const { address } = await SoftwareSigner.fromPrivateKey(bytes);
      const encryptedKey = await WalletEncryption.encrypt(bytes);
      if (type === "standalone") {
        record = { type, label, address, privateKey: Encoding.marshalBase64(encryptedKey) };
      } else {
        const encryptedMnemonic = await WalletEncryption.encrypt(getUtf8Encoder().encode(request.mnemonic));
        record = {
          type, label, address, privateKey: Encoding.marshalBase64(encryptedKey), path: request.path,
          mnemonic: Encoding.marshalBase64(encryptedMnemonic), mfp: fingerprint,
        };
      }
      break;
    }
    case "mnemonic_existing":
      record = await deriveExistingMnemonicAccount(request);
      break;
    default:
      return;
  }
  await EncryptedAccountStore.append(record);
  WalletMetrics.recordWalletAdded({ type, address: record.address, source });
  return { address: record.address };
}

async function uniqueSyncLabel(label) {
  const proposed = walletNameError(label) ? "Synced Wallet" : label.trim();
  const names = new Set((await EncryptedAccountStore.list()).map(account => walletNameKey(account.label)));
  let index = 0;
  let candidate = proposed;
  while (names.has(walletNameKey(candidate))) candidate = indexedWalletLabel(proposed, ++index);
  return candidate;
}

async function deriveExistingMnemonicAccount({ mfp, label, customDerivationPath }) {
  const accounts = await EncryptedAccountStore.list();
  const mnemonicRecord = accounts.find(account =>
    account.type === "mnemonic" && !account.requiresPassphrase && account.mfp && account.mfp === mfp);
  const encryptedMnemonic = mnemonicRecord?.mnemonic;
  if (!encryptedMnemonic) throw new Error(`Mnemonic with fingerprint ${mfp} not found`);

  const seedBytes = await WalletEncryption.decrypt(Encoding.unmarshalBase64(encryptedMnemonic));
  const mnemonic = getUtf8Decoder().decode(seedBytes);
  const derivation = customDerivationPath
    ? { type: "custom", path: customDerivationPath }
    : {
      type: "current",
      index: 1 + Math.max(...accounts.map(account => account.type === "mnemonic" && account.mfp === mfp
        ? AccountDerivation.parseIndex(account.path) : -1)),
    };
  const { privateKey, path } = AccountDerivation.derive(mnemonic, derivation);
  const { address } = await SoftwareSigner.fromPrivateKey(privateKey);
  await assertNotFlagged([address, ...seedAddresses(accounts, mfp)]);
  const encryptedKey = await WalletEncryption.encrypt(privateKey);
  return { type: "mnemonic", label, address, privateKey: Encoding.marshalBase64(encryptedKey), path, mnemonic: encryptedMnemonic, mfp };
}

export function seedAddresses(accounts, fingerprint) {
  return accounts.flatMap(account => "mfp" in account && account.mfp === fingerprint ? [account.address] : []);
}

export { importWallet as import };
