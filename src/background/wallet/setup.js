import { Encoding } from "../runtime/extension-and-solana.js";
import { ExtensionStorage } from "../runtime/storage.js";
import { extensionBrowser } from "../runtime/browser.js";
import { createUuidV7 } from "../../shared/uuid-v7.js";
import { createWalletSettings } from "../storage/wallet-settings.js";
import { Mutex } from "../vendor/concurrency.js";
import { createAutoLockAlarm } from "../auto-lock-alarm.js";
import { PasswordCipher } from "../vault-cipher.js";

const WalletSettings = createWalletSettings({
  storage: ExtensionStorage,
  Mutex,
  createId: createUuidV7,
  createPasswordSalt: () => Encoding.marshalBase64(PasswordCipher.generateSalt()),
});
const AutoLockAlarm = createAutoLockAlarm({ alarms: extensionBrowser.alarms, Mutex, walletSettings: WalletSettings });

export { AutoLockAlarm, WalletSettings };
