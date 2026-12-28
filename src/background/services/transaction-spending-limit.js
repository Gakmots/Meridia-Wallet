import { simulationOutflow } from "./simulation-outflow.js";
import { WalletApi } from "./wallet-api.js";

export class TransactionSpendingLimit {
  static async estimateOutflow(transactions, signer, origin, validated) {
    let total = 0;
    for (const [index, transaction] of transactions.entries()) {
      const { version, instructions } = validated[index];
      let simulation;
      try {
        simulation = await WalletApi.simulateTransaction({ tx: transaction, accounts: signer });
      } catch {
        return { reason: "simulation_request_failed", transactionVersion: version };
      }
      const result = simulationOutflow(simulation, { signer, origin, instructions });
      if (result.reason) return { ...result, transactionVersion: version };
      total += result.amount;
      if (!Number.isFinite(total)) return { reason: "simulation_malformed", transactionVersion: version };
    }
    return { amount: total };
  }
}
