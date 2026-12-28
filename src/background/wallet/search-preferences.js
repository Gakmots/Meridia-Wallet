import { walletEvents } from "../../shared/wallet-metrics.js";
import { WalletMetrics } from "../services/transaction-risk-and-telemetry.js";
import { SearchHistory } from "./settings-and-request-policy.js";
import { assertIsInitialised } from "./wallet-access.js";

export async function listGlobalSearchHistory() {
  await assertIsInitialised();
  const { history } = await SearchHistory.get();
  return { items: history };
}

export async function upsertGlobalSearchHistory(request) {
  await assertIsInitialised();
  await SearchHistory.upsertHistory(request);
  return {};
}

export async function resetGlobalSearchHistory() {
  await assertIsInitialised();
  await SearchHistory.update({ history: [] });
  return {};
}

export async function getSearchVerifiedOnly(_request) {
  await assertIsInitialised();
  const { verifiedOnly } = await SearchHistory.get();
  return { value: verifiedOnly };
}

export async function setSearchVerifiedOnly(request) {
  await assertIsInitialised();
  const { previous, current } = await SearchHistory.update({ verifiedOnly: request.value });
  if (previous.verifiedOnly !== current.verifiedOnly) {
    WalletMetrics.sendEvent(walletEvents.SETTING_CHANGED, {
      key: "setSearchVerifiedOnly", previous: previous.verifiedOnly, current: current.verifiedOnly,
      view_mode: request.sourceViewMode,
    });
  }
  return {};
}
