import { t } from "../i18n/index.js";
import { Encoding } from "../../shared/solana-encoding.js";
import { walletNameError } from "../../shared/wallet-labels.js";
import { decodeMnemonic, isBip32Path, normalizePrivateKey, verifyMnemonicAccount } from "./wallet-keys.js";

const MAX_ACCOUNTS = 500;
const MAX_PRIVATE_KEY_LENGTH = 128;
const MAX_SEED_PHRASE_LENGTH = 512;
const MAX_PATH_LENGTH = 128;
const MAX_PATH_COMPONENTS = 6;

function isObject(value) {
  return typeof value === "object" && value !== null;
}

function isBoundedString(value, maximumLength) {
  return typeof value === "string" && value.length > 0 && value.length <= maximumLength;
}

function invalidAccount(reason) {
  return { type: "invalid", reason };
}

function parseAccount(account) {
  if (!isObject(account)) return invalidAccount(t("Unreadable wallet data."));
  const nameError = walletNameError(account.label);
  if (nameError) return invalidAccount(nameError);
  if (!isBoundedString(account.private_key, MAX_PRIVATE_KEY_LENGTH)) return invalidAccount(t("Invalid private key."));

  const fields = { label: account.label.trim(), private_key: account.private_key };
  if (account.type === "private_key") return { type: "private_key", ...fields };
  if (account.type !== "seed_phrase") return invalidAccount(t("Unsupported wallet type."));

  const path = account.derivation_path;
  if (!isBoundedString(account.seed_phrase, MAX_SEED_PHRASE_LENGTH)
    || !isBoundedString(path, MAX_PATH_LENGTH) || path.split("/").length > MAX_PATH_COMPONENTS || !isBip32Path(path)) {
    return invalidAccount(t("Invalid seed phrase or derivation path."));
  }
  return { type: "seed_phrase", ...fields, seed_phrase: account.seed_phrase, derivation_path: path };
}

export function parseSyncAccounts(message) {
  let payload;
  try {
    payload = JSON.parse(message);
  } catch {
    return null;
  }
  if (!isObject(payload) || payload.type !== "accounts") return null;
  const { accounts } = payload;
  if (!Array.isArray(accounts) || accounts.length > MAX_ACCOUNTS) return null;
  return { type: "accounts", accounts: accounts.map(parseAccount) };
}

export async function reviewSyncAccounts(payload, existingAddresses, createSigner) {
  const seen = new Set(existingAddresses);
  const accounts = [];
  const rejectedAccounts = [];
  for (const [index, candidate] of payload.accounts.entries()) {
    if (candidate.type === "invalid") {
      rejectedAccounts.push({ index, reason: candidate.reason });
      continue;
    }

    try {
      const privateKey = normalizePrivateKey(candidate.private_key);
      if (!privateKey) throw new Error("invalid private key");
      const { address } = await createSigner(Encoding.unmarshalBase64(privateKey));
      if (seen.has(address)) continue;

      const account = { type: candidate.type, address, label: candidate.label, privateKey };
      if (candidate.type === "seed_phrase") {
        const mnemonic = decodeMnemonic(candidate.seed_phrase);
        const path = candidate.derivation_path;
        if (!verifyMnemonicAccount(mnemonic, path, privateKey)) throw new Error("invalid seed phrase");
        Object.assign(account, { mnemonic, path });
      }
      accounts.push(account);
      seen.add(address);
    } catch {
      rejectedAccounts.push({ index, reason: t("Invalid private key, seed phrase, or derivation path.") });
    }
  }
  return { accounts, rejectedAccounts };
}
