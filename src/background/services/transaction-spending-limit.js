import { WalletApi } from "./wallet-api.js";

const WRAPPED_SOL_MINT = "So11111111111111111111111111111111111111112";

export class TransactionSpendingLimit {
  static async isWithinLimit(transactions, signer, limitUsd) {
    let total = 0;
    for (const transaction of transactions) {
      let simulation;
      try {
        simulation = await WalletApi.simulateTransaction({ tx: transaction, accounts: signer });
      } catch (error) {
        console.error("Auto-approve limit guard: simulate failed", error);
        return false;
      }
      if (!("status" in simulation) || simulation.status !== "success") return false;
      const outflows = (simulation.balanceChanges[signer] ?? []).filter(change => change.amount < 0);
      if (outflows.some(change => change.value === 0)) return false;
      const outflowValue = outflows.reduce((sum, change) => sum + change.value, 0);
      const includesSolOutflow = outflows.some(change => change.id === WRAPPED_SOL_MINT);
      const fee = simulation.networkFee.payer === signer && !includesSolOutflow ? simulation.networkFee.value : 0;
      total += outflowValue + fee;
    }
    return total <= limitUsd;
  }
}
