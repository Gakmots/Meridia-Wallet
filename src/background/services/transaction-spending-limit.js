import { WalletApi } from "./wallet-api.js";

const WRAPPED_SOL_MINT = "So11111111111111111111111111111111111111112";

export class TransactionSpendingLimit {
  static async estimateOutflow(transactions, signer) {
    let total = 0;
    for (const transaction of transactions) {
      let simulation;
      try {
        simulation = await WalletApi.simulateTransaction({ tx: transaction, accounts: signer });
      } catch (error) {
        console.error("Auto-approve limit guard: simulate failed", error);
        return null;
      }
      if (simulation?.status !== "success" || !simulation.balanceChanges) return null;
      const changes = simulation.balanceChanges[signer] ?? [];
      if (!Array.isArray(changes) || changes.some(change => !Number.isFinite(change.amount))) return null;
      const outflows = changes.filter(change => change.amount < 0);
      if (outflows.some(change => !Number.isFinite(change.value) || change.value <= 0)) return null;
      const outflowValue = outflows.reduce((sum, change) => sum + change.value, 0);
      const includesSolOutflow = outflows.some(change => change.id === WRAPPED_SOL_MINT);
      const { networkFee } = simulation;
      if (!networkFee) return null;
      const payers = Array.isArray(networkFee.payers) && networkFee.payers.length ? networkFee.payers : [networkFee.payer];
      if (!payers.every(payer => typeof payer === "string" && payer !== "")) return null;
      const paysSeparateFee = payers.includes(signer) && !includesSolOutflow;
      const fee = paysSeparateFee ? networkFee.value : 0;
      if (paysSeparateFee && (!Number.isFinite(networkFee.amount) || networkFee.amount < 0 ||
          !Number.isFinite(fee) || fee < 0 || (networkFee.amount > 0 && fee === 0))) return null;
      total += outflowValue + fee;
    }
    return Number.isFinite(total) ? total : null;
  }
}
