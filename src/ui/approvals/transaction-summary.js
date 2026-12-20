function isSimulationSuccess(result) {
  return result && "status" in result && result.status === "success";
}

function netChange(changes) {
  if (changes.some(({ amount, value }) => amount !== 0 && value === 0)) return;
  return changes.reduce((sum, { amount, value }) => sum + (amount < 0 ? -value : value), 0);
}

export function summarizeTransactionChanges(result, signer) {
  if (!isSimulationSuccess(result) || !result.transactionBalanceChanges) return;
  const entries = result.transactionBalanceChanges
    .map((changes, index) => ({ index, changes: changes[signer] ?? [] }))
    .filter(entry => entry.changes.length)
    .map(entry => ({ ...entry, net: netChange(entry.changes) }));
  return entries.length ? entries : undefined;
}

export function summarizeSimulation(result, signer) {
  if (!isSimulationSuccess(result)) return;
  const changes = result.balanceChanges[signer];
  const payers = result.networkFee.payers?.length ? result.networkFee.payers : [result.networkFee.payer];
  return {
    balanceChanges: changes?.length ? changes : undefined,
    networkFee: result.networkFee,
    isGasless: payers.every(payer => payer !== signer),
  };
}
