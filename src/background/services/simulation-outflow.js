import { paysNetworkFee, validSimulation } from "../../shared/simulation-data.js";

const WRAPPED_SOL = "So11111111111111111111111111111111111111112";
const METEORA_ORIGINS = new Set(["https://www.meteora.ag", "https://app.meteora.ag"]);
// Meteora DAMM v2 IDL, close_position (github.com/MeteoraAg/damm-v2-sdk/blob/main/src/idl/cp_amm.json).
const DAMM_V2 = "cpamdpZCGKUy5JxQXB4dcpGPiikHawvSWAd6mEn1sGG";
const CLOSE_POSITION = [123, 134, 81, 0, 49, 68, 98, 98];
const malformed = { reason: "simulation_malformed" };
const unpriced = { reason: "unpriced_outflow" };

function isPositionClose(change, { signer, origin, instructions }) {
  if (!METEORA_ORIGINS.has(origin) || change.amount !== -1 || change.isBurnedNft !== true) return false;
  return instructions.some(({ programId, data, accountAddresses }) =>
    programId === DAMM_V2 && data?.length === CLOSE_POSITION.length &&
    CLOSE_POSITION.every((byte, index) => byte === data[index]) &&
    accountAddresses[0] === change.id && accountAddresses[5] === signer && accountAddresses[6] === signer);
}

function revertDetails(simulation) {
  const { failedInstructionProgram, customErrorCode } = simulation;
  return {
    reason: "simulation_revert",
    ...(typeof failedInstructionProgram === "string" && /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(failedInstructionProgram)
      && { failedInstructionProgram }),
    ...(Number.isSafeInteger(customErrorCode) && customErrorCode >= 0 && { customErrorCode }),
  };
}

export function simulationOutflow(simulation, context) {
  if (simulation?.status === "revert") return revertDetails(simulation);
  const { signer } = context;
  if (!validSimulation(simulation) || !Object.hasOwn(simulation.balanceChanges, signer)) return malformed;
  const { networkFee, balanceChanges } = simulation;
  let total = 0;
  let includesSol = false;
  const closed = new Set();
  for (const change of balanceChanges[signer]) {
    if (change.amount >= 0) continue;
    if (!Number.isFinite(change.value) || change.value < 0) return unpriced;
    if (change.value === 0) {
      if (closed.has(change.id) || !isPositionClose(change, context)) return unpriced;
      closed.add(change.id);
    }
    total += change.value;
    if (change.id === WRAPPED_SOL) includesSol = true;
  }
  if (paysNetworkFee(networkFee, signer) && !includesSol) {
    const { amount, value } = networkFee;
    if (!Number.isFinite(amount) || amount < 0 || !Number.isFinite(value) || value < 0) return malformed;
    if (amount > 0 && value === 0) return unpriced;
    total += value;
  }
  return Number.isFinite(total) ? { amount: total } : malformed;
}
