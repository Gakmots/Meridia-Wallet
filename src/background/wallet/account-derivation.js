import { Bip32Key, Slip10Key } from "../vendor/key-derivation.js";
import { mnemonicToSeedSync } from "../vendor/bip39.js";

const ROOT_PATH = "m/44'/501'";
const SOLANA_DERIVATION_PATH = /^m(?:\/(?:0|[1-9]\d{0,9})'?){1,10}$/;

export class AccountDerivation {
  static getDerivationPath({ type, index, path }) {
    switch (type) {
      case "root":
        return ROOT_PATH;
      case "current":
        return `${ROOT_PATH}/${index}'/0'`;
      case "legacy":
        return `${ROOT_PATH}/${index}'`;
      case "bip32":
        return `${ROOT_PATH}/${index}'/0/0`;
      case "ledger-live":
        return `${ROOT_PATH}/${index}'/0'/0'`;
      case "backpack-legacy":
        return `${ROOT_PATH}/0'/0'/${index}'`;
      case "custom":
        return path;
    }
  }

  static derive(mnemonic, options) {
    const seed = mnemonicToSeedSync(mnemonic);
    const path = this.getDerivationPath(options);
    const Key = options.type === "bip32" ? Bip32Key : Slip10Key;
    const node = Key.fromMasterSeed(seed).derive(path);
    if (!node.privateKey) throw new Error("Failed to derive private key");
    return { privateKey: node.privateKey, path };
  }

  static deriveFromSeed(seed, path, derivationType) {
    if (typeof path !== "string" || !SOLANA_DERIVATION_PATH.test(path)) {
      throw new Error("Invalid Solana derivation path.");
    }
    if (derivationType !== "slip10" && derivationType !== "bip32") {
      throw new Error("Invalid Solana derivation type.");
    }
    const Key = derivationType === "bip32" ? Bip32Key : Slip10Key;
    const node = Key.fromMasterSeed(seed).derive(path);
    if (!node.privateKey) throw new Error("Failed to derive private key.");
    return node.privateKey;
  }

  static getFingerprint(mnemonic) {
    return Slip10Key.fromMasterSeed(mnemonicToSeedSync(mnemonic)).fingerprintHex;
  }

  static parseIndex(path) {
    if (path === ROOT_PATH) return -1;
    const index = Number(path.split("/").at(3)?.replace("'", ""));
    if (isNaN(index)) throw new Error("Invalid derivation path");
    return index;
  }
}
