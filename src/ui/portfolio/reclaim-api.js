import { t } from "../i18n/index.js";
import { http } from "../../shared/http.js";

const apiBase = "https://ultra-api.jup.ag/reclaim";
const clientHeaders = { "x-client-platform": "jupiter.extension" };
const invalidResponse = t("Invalid reclaim craft response");
const missingActions = t("Unable to confirm account actions. Please try again.");

function isLamportString(value) {
  return typeof value === "string" && /^(0|[1-9]\d*)$/.test(value);
}

function isNonemptyString(value) {
  return typeof value === "string" && value.length > 0;
}

function isAccountAction(action) {
  return action && isNonemptyString(action.mint) && isNonemptyString(action.account)
    && (action.action === "close" || action.action === "excess");
}

function hasTransactionFields(entry) {
  return entry && isNonemptyString(entry.requestId) && isNonemptyString(entry.transaction);
}

function validateQuote(quote) {
  if (!quote || quote.error !== undefined && typeof quote.error !== "string" || !quote.error && !Number.isInteger(quote.code)) {
    throw new Error(invalidResponse);
  }
  if (quote.code !== 0 || quote.error) return;
  if (!Array.isArray(quote.accounts)) throw new Error(missingActions);

  const validUsd = [quote.netReclaimedUsdAmount, quote.gasCostUsdAmount].every(value => value === undefined || Number.isFinite(value));
  if (!Array.isArray(quote.transactions) || !isLamportString(quote.netLamportsReclaimed) || !isLamportString(quote.gasCostLamports)
    || !validUsd || typeof quote.expireAt !== "string" || !Number.isFinite(Date.parse(quote.expireAt))
    || quote.skippedMints !== undefined && !Array.isArray(quote.skippedMints)
    || !quote.accounts.every(isAccountAction) || !quote.transactions.every(hasTransactionFields)) {
    throw new Error(invalidResponse);
  }
}

export async function requestReclaimQuote(request) {
  const response = await http.post(`${apiBase}/craft`, { json: request, throwHttpErrors: false, headers: clientHeaders });
  if (!response.ok) {
    const body = await response.json().catch(() => undefined);
    throw new Error(body?.error || t`Failed to craft reclaim transaction (HTTP ${response.status})`);
  }
  const quote = await response.json();
  validateQuote(quote);
  return quote;
}

export async function executeReclaim(request) {
  return http.post(`${apiBase}/execute`, { json: request, throwHttpErrors: false, headers: clientHeaders }).json();
}
