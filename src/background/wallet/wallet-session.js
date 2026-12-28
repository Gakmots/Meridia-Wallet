import { formatPrivateKey64Bytes } from "./private-key-format.js";
import { AutoEarnAlarm } from "../auto-earn-alarm.js";
import { Encoding, WalletState } from "../runtime/extension-and-solana.js";
import { getUtf8Decoder } from "../../shared/solana-kit.js";
import { AutoLockAlarm, WalletSettings } from "./setup.js";
import { walletEvents } from "../../shared/wallet-metrics.js";
import { WALLET_RESET_CONFIRMATION } from "../../shared/wallet-reset.js";
import { WalletMetrics } from "../services/transaction-risk-and-telemetry.js";
import {
  AccountBalanceCache, ApprovalWindowManager, EncryptedAccountStore, TriggerAuthTokenStore,
  TriggerVaultRegistrationStore, WalletEncryption,
} from "./account-and-request-state.js";
import {
  AutoApproveSessions, AutoApproveSettings, AutoEarnSettings, ConnectedSites, SearchHistory,
  RecentContacts, SavedContacts,
} from "./settings-and-request-policy.js";
import { runAutoEarnDeposits } from "./auto-earn.js";
import { passphrases, walletMutationMutex } from "./operation-state.js";
import { withSoftwareSigner } from "./signing-policy.js";
import { assertIsInitialised, assertIsUnlocked, getWalletState } from "./wallet-access.js";

async function exportWallet(request) {
  await assertIsUnlocked();
  const account = (await EncryptedAccountStore.list()).find(candidate => candidate.address === request.address);
  if (!account) throw new Error("Failed to find key with address " + request.address);
  if (account.type !== "mnemonic" && account.type !== "standalone") throw new Error("Hardware wallets cannot be exported");
  await WalletEncryption.verifyPassword(request.password);
  const privateKey = await withSoftwareSigner(account, (_, privateKey) => formatPrivateKey64Bytes(privateKey, request.address), { purpose: "export" });
  if (account.type === "standalone") return {
    type: "standalone",
    privateKey
  };
  const mnemonic = getUtf8Decoder().decode(await WalletEncryption.decrypt(Encoding.unmarshalBase64(account.mnemonic)));
  return {
    type: "mnemonic",
    privateKey,
    mnemonic,
    path: account.path
  };
}

export async function unlock({ password }) {
  if (password) {
    await assertIsInitialised();
    await WalletEncryption.unlock(password);
  } else {
    await assertIsUnlocked();
  }
  await onUnlocked();
  return {};
}

async function onUnlocked() {
  await ApprovalWindowManager.updateIcon(false);
  ApprovalWindowManager.notifyWalletLockStateChanged();
  runAutoEarnDeposits();
}

export async function verifyPassword({ password }) {
  await assertIsInitialised();
  await WalletEncryption.verifyPassword(password);
  return {};
}

export async function registerPasskey(request) {
  await assertIsUnlocked();
  await WalletEncryption.verifyPassword(request.password);
  const prfOutput = Encoding.unmarshalBase64(request.prfOutput);
  try {
    await WalletEncryption.enablePasskey({
      credentialId: request.credentialId,
      kdfSalt: request.kdfSalt,
      secret: prfOutput
    });
  } finally {
    prfOutput.fill(0);
  }
  WalletMetrics.sendEvent(walletEvents.BIOMETRIC_CHANGED, {
    enabled: true,
    source: request.source
  });
  return {};
}

export async function registerPasskeyViaPopup(request) {
  await assertIsUnlocked();
  await WalletEncryption.verifyPassword(request.password);
  const result = await ApprovalWindowManager.runPasskeyPopup();
  if (!result.success) return result;
  await WalletEncryption.verifyPassword(request.password);
  const prfOutput = Encoding.unmarshalBase64(result.prfOutput);
  try {
    await WalletEncryption.enablePasskey({
      credentialId: result.credentialId,
      kdfSalt: result.kdfSalt,
      secret: prfOutput
    });
  } finally {
    prfOutput.fill(0);
  }
  WalletMetrics.sendEvent(walletEvents.BIOMETRIC_CHANGED, {
    enabled: true,
    source: request.source
  });
  return {
    success: true,
    credentialId: result.credentialId
  };
}

export async function unlockWithPasskey({
  prfOutput: encodedPrfOutput
}) {
  await assertIsInitialised();
  const prfOutput = Encoding.unmarshalBase64(encodedPrfOutput);
  try {
    await WalletEncryption.unwrapFromPasskey(prfOutput);
  } finally {
    prfOutput.fill(0);
  }
  await onUnlocked();
  return {};
}

export async function removePasskey(request) {
  await assertIsUnlocked();
  await WalletEncryption.verifyPassword(request.password);
  const { wasEnabled } = await WalletEncryption.disablePasskey();
  if (wasEnabled) {
    WalletMetrics.sendEvent(walletEvents.BIOMETRIC_CHANGED, {
      enabled: false,
      source: request.source
    });
  }
  return {};
}

export async function lock(_request) {
  ApprovalWindowManager.cancelPendingPasskeyPopup();
  passphrases.clear();
  await Promise.all([
    WalletEncryption.lock(),
    TriggerAuthTokenStore.clearAll(),
    TriggerVaultRegistrationStore.clearAll(),
    AutoApproveSessions.clear(),
  ]);
  await ApprovalWindowManager.updateIcon(true);
  ApprovalWindowManager.notifyWalletLockStateChanged();
  return {};
}

export function resetLockAlarm(_request) {
  return AutoLockAlarm.reset();
}

export async function updatePassword({ oldPassword, newPassword }) {
  return walletMutationMutex.runExclusive(async () => {
    const { wasEnabled } = await WalletEncryption.rotatePassword(oldPassword, newPassword);
    passphrases.clear();
    await AutoApproveSessions.clear();
    WalletMetrics.sendEvent(walletEvents.PASSWORD_CHANGED, {});
    if (wasEnabled) WalletMetrics.sendEvent(walletEvents.BIOMETRIC_CHANGED, { enabled: false, source: "password_change" });
    return {};
  });
}

export async function factoryReset({ password, confirmation } = {}) {
  return walletMutationMutex.runExclusive(async () => {
    const { state } = await getWalletState({});
    if (state === WalletState.UNLOCKED || password !== undefined || confirmation !== undefined) {
      if (confirmation !== WALLET_RESET_CONFIRMATION || typeof password !== "string") {
        throw new Error("Type the confirmation phrase and enter your password.");
      }
      await WalletEncryption.verifyPassword(password);
    } else if (state !== WalletState.LOCKED) {
      throw new Error("No wallet to reset");
    }
    passphrases.clear();
    await lock({});
    await EncryptedAccountStore.reset();
    await Promise.all([
      WalletEncryption.resetHash(), WalletEncryption.clearWrappedKey(),
      ConnectedSites.reset(), WalletSettings.reset(),
      SavedContacts.reset(), RecentContacts.reset(), SearchHistory.reset(),
      AutoEarnSettings.reset(), AutoApproveSettings.reset(), AutoApproveSessions.clear({ resetSpending: true }),
      AccountBalanceCache.reset(), AutoEarnAlarm.reset(), ApprovalWindowManager.updateIcon(false),
    ]);
    void ApprovalWindowManager.notifyAccountListChanged();
    return {};
  });
}

export { exportWallet as export };
