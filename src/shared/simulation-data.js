const record = value => value !== null && typeof value === "object" && !Array.isArray(value);
const identifier = value => typeof value === "string" && !!value && value.trim() === value;

export function validBalanceChanges(groups) {
  return record(groups) && Object.entries(groups).every(([owner, changes]) =>
    identifier(owner) && Array.isArray(changes) && changes.every(change =>
      record(change) && identifier(change.id) && Number.isFinite(change.amount)));
}

export function validSimulation(result) {
  const fee = result?.networkFee;
  return result?.status === "success" && validBalanceChanges(result.balanceChanges) &&
    record(fee) && identifier(fee.payer) &&
    (fee.payers === undefined || (Array.isArray(fee.payers) && fee.payers.every(identifier)));
}

export function paysNetworkFee(fee, signer) {
  return fee.payer === signer || fee.payers?.includes(signer) === true;
}
