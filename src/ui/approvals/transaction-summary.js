import { paysNetworkFee, validBalanceChanges, validSimulation } from "../../shared/simulation-data.js";

function netChange(changes) {
  if (changes.some(({ amount, value }) => !Number.isFinite(value) || (amount !== 0 && value <= 0))) return;
  return changes.reduce((sum, { amount, value }) => sum + (amount < 0 ? -value : value), 0);
}

export function summarizeTransactionChanges(result, signer) {
  if (!validSimulation(result) || !Array.isArray(result.transactionBalanceChanges) ||
      !result.transactionBalanceChanges.every(validBalanceChanges)) return;
  const entries = result.transactionBalanceChanges
    .map((changes, index) => ({ index, changes: changes[signer] ?? [] }))
    .filter(entry => entry.changes.length)
    .map(entry => ({ ...entry, net: netChange(entry.changes) }));
  return entries.length ? entries : undefined;
}

export function summarizeSimulation(result, signer) {
  if (!validSimulation(result)) return;
  const changes = result.balanceChanges[signer];
  return {
    balanceChanges: changes?.length ? changes : undefined,
    networkFee: result.networkFee,
    isGasless: !paysNetworkFee(result.networkFee, signer),
  };
}
