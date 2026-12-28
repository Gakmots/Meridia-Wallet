import { t } from "../i18n/index.js";
import { getCompiledTransactionMessageDecoder, getTransactionDecoder } from "../../shared/solana-kit.js";
import { Encoding } from "../runtime/codecs.js";
import { wellKnownTokens } from "./token-constants.js";

function matchReviewedAccounts(quote) {
  const reviewedTransactions = quote.transactions.map(transaction => {
    const decoder = getCompiledTransactionMessageDecoder();
    const bytes = Encoding.unmarshalBase64(transaction.transaction);
    const message = decoder.decode(getTransactionDecoder().decode(bytes).messageBytes);
    const staticAccounts = new Set(message.staticAccounts);
    const accounts = quote.accounts.filter(action => staticAccounts.has(action.account));
    if (!accounts.length) throw new Error("Reclaim transaction does not match the reviewed accounts.");
    return { transaction, accounts };
  });
  const coveredAccounts = reviewedTransactions.flatMap(({ accounts }) => accounts);
  const requestIds = new Set(quote.transactions.map(transaction => transaction.requestId));
  if (requestIds.size !== quote.transactions.length || coveredAccounts.length !== quote.accounts.length
    || new Set(coveredAccounts).size !== coveredAccounts.length) {
    throw new Error("Reclaim transactions do not match the reviewed quote.");
  }
  return reviewedTransactions;
}

export async function signHardwareReclaims({ quote, cacheDeadline, sign, execute, onSignature, onProgress }) {
  const reviewedTransactions = matchReviewedAccounts(quote);
  let completedAccounts = 0;
  function checkCacheDeadline() {
    if (performance.now() >= cacheDeadline) throw new Error("Reclaim quote expired. Go back and review the remaining accounts again.");
  }

  for (const [index, { transaction, accounts }] of reviewedTransactions.entries()) {
    checkCacheDeadline();
    const signed = await sign(transaction, index > 0);
    checkCacheDeadline();
    const result = await execute({ requestId: transaction.requestId, ...signed });
    if (result.signature) onSignature(result.signature);
    if (result.code !== 0) throw new Error(result.error ?? t("Transaction failed"));
    completedAccounts += accounts.length;
    onProgress(completedAccounts);
  }
}

export function reclaimChangedMints(actions, selectedTokens) {
  const nonzeroMints = new Set(selectedTokens.filter(token => (token.aggregateBalance?.rawAmount ?? token.rawAmount) !== "0")
    .map(token => token.id));
  return [wellKnownTokens.SOL.id, ...actions.filter(action => action.action === "close" && !nonzeroMints.has(action.mint))
    .map(action => action.mint)];
}
