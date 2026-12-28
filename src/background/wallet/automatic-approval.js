import { WalletState } from "../runtime/extension-and-solana.js";
import { walletEvents } from "../../shared/wallet-metrics.js";
import { isDurableNonce } from "../approval/transaction-policy.js";
import { isAutoApproveOrigin, parseHostname } from "../services/site-policy.js";
import { AutomaticApprovalRisk, WalletMetrics } from "../services/transaction-risk-and-telemetry.js";
import { TransactionSpendingLimit } from "../services/transaction-spending-limit.js";
import { WalletEncryption } from "./account-and-request-state.js";
import { AutoApproveSessions, AutoApproveSettings } from "./settings-and-request-policy.js";
import { getWalletState, isSelectedSigner } from "./wallet-access.js";

export function getAutoApproveConfigKey(origin) {
  return {
    "jup.ag": "jupiterAutoApprove",
    "vote.jup.ag": "jupiterAutoApprove",
    "lock.jup.ag": "jupiterAutoApprove",
    "verified.jup.ag": "jupiterAutoApprove",
    "www.meteora.ag": "meteoraAutoApprove",
    "app.meteora.ag": "meteoraAutoApprove",
    "orbmarkets.io": "orbAutoApprove"
  }[parseHostname(origin)];
}

export async function getAutoApproveContext(origin, sender, address) {
  if (sender.frameId !== 0 || !origin.startsWith("https://")) return;
  const key = getAutoApproveConfigKey(origin);
  if (!key) return;
  const [settings, passkey, { state }] = await Promise.all([
    AutoApproveSettings.get(), WalletEncryption.getPasskeySettings(), getWalletState({}),
  ]);
  if (!settings[key] || passkey.biometricSigning || state !== WalletState.UNLOCKED ||
      !await isSelectedSigner(address)) return;
  const minutes = settings.sessionMinutes;
  const { revision, active } = await AutoApproveSessions.status(origin, address, minutes);
  return {
    origin, address, minutes, revision, active, perTxUsd: settings.perTxUsd, dailyUsd: settings.dailyUsd,
    shouldNotify: settings.autoApproveNotifications,
  };
}

export async function isAutoApproveSessionCurrent(approval, requireActive = true) {
  const current = await getAutoApproveContext(approval.origin, { frameId: 0 }, approval.address);
  return !!current && (!requireActive || current.active) && current.revision === approval.revision &&
    current.minutes === approval.minutes && current.perTxUsd === approval.perTxUsd && current.dailyUsd === approval.dailyUsd;
}

export async function getAutoApproveSettingsForTransactions(origin, sender, transactions, address, validated) {
  if (!validated.length || validated.length !== transactions.length || validated.some(isDurableNonce)) return { mode: "manual" };
  const context = await getAutoApproveContext(origin, sender, address);
  if (!context) return { mode: "manual" };
  const [estimate, verdict] = await Promise.all([
    TransactionSpendingLimit.estimateOutflow(transactions, address, origin, validated),
    AutomaticApprovalRisk.verdict(origin, transactions, address),
  ]);
  if (estimate.reason) {
    console.warn("Auto Approve requires manual review", estimate);
    return { mode: "manual" };
  }
  const { amount } = estimate;
  if (!Number.isFinite(amount) || verdict !== "clear" || !await isAutoApproveSessionCurrent(context, false)) {
    return { mode: "manual" };
  }
  const assessment = await AutoApproveSessions.assess({ ...context, amount });
  return { ...context, ...assessment, amount };
}

export function shouldAutoConnect(origin, sender) {
  return isAutoApproveOrigin(origin) && sender.frameId === 0;
}

export async function getAutoApproveConfig(_request) {
  return AutoApproveSettings.get();
}

export async function setAutoApproveConfig(request) {
  const { sourceViewMode, ...changes } = request;
  const { previous, current } = await AutoApproveSettings.update(changes);
  if (!Object.keys(changes).some(key => previous[key] !== current[key])) return {};
  await AutoApproveSessions.clear();
  const metrics = settings => ({
    jupiter_auto_approve: settings.jupiterAutoApprove,
    meteora_auto_approve: settings.meteoraAutoApprove,
    orb_auto_approve: settings.orbAutoApprove,
    auto_approve_notifications: settings.autoApproveNotifications,
    per_tx_usd: settings.perTxUsd,
  });
  WalletMetrics.sendEvent(walletEvents.AUTO_APPROVE_CHANGED, {
    previous: metrics(previous), current: metrics(current), view_mode: sourceViewMode,
  });
  return {};
}
