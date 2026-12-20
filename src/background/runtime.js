import { AUTO_EARN_ALARM, AutoEarnAlarm } from "./auto-earn-alarm.js";
import { ExtensionStorage, StoredChangelogVersion } from "./runtime/storage.js";
import { WalletState, installEd25519Fallback } from "./runtime/extension-and-solana.js";
import { extensionBrowser } from "./runtime/browser.js";
import { AutoLockAlarm } from "./wallet/setup.js";
import "./services/wallet-api-and-hardware.js";
import "./services/address-screening.js";
import { WalletMetrics } from "./services/transaction-risk-and-telemetry.js";
import "./messaging/runtime-messenger.js";
import { ApprovalWindowManager, WalletEncryption } from "./wallet/account-and-request-state.js";
import "./messaging/account-changes.js";
import { BackgroundMessenger } from "./messaging/background-message-handlers.js";
import "./wallet/settings-and-request-policy.js";
import { WalletService } from "./wallet/wallet-service.js";
import { AUTO_LOCK_ALARM } from "./auto-lock-alarm.js";

export const backgroundRuntime = {
  browser: extensionBrowser,
  storage: ExtensionStorage,
  autoLockAlarm: AutoLockAlarm,
  autoEarnAlarm: AutoEarnAlarm,
  autoLockAlarmName: AUTO_LOCK_ALARM,
  autoEarnAlarmName: AUTO_EARN_ALARM,
  changelogVersion: StoredChangelogVersion,
  initializeCrypto: installEd25519Fallback,
  encryption: WalletEncryption,
  approvalWindows: ApprovalWindowManager,
  messenger: BackgroundMessenger,
  metrics: WalletMetrics,
  wallet: WalletService,
  lockedState: WalletState.LOCKED,
};
