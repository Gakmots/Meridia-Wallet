import assert from "node:assert/strict";
import { test } from "node:test";
import { simulationOutflow } from "../src/background/services/simulation-outflow.js";
import { createWalletApi } from "../src/shared/wallet-api.js";
import { decimalFromQuery, validDecimal } from "../src/ui/components/decimal-input.js";
import { transactionAction } from "../src/ui/trade/transaction-action.js";

const signer = "signer";
const context = { signer, origin: "https://app.meteora.ag", instructions: [] };
const outflow = { id: "token", amount: -1, value: 2 };
const success = {
  status: "success", networkFee: { payer: "sponsor" }, balanceChanges: { signer: [outflow] },
};

test("simulation parsing rejects malformed and unpriced outflows before applying limits", () => {
  for (const response of [
    null, [], {}, { ...success, networkFee: {} }, { ...success, networkFee: { payer: signer, payers: true } },
    ...[null, [], {}, { signer: null }, { signer: [null] }, { other: [1] }, { signer: [{ amount: -1, value: 10 }] },
      { signer: [{ ...outflow, amount: Infinity }] }].map(balanceChanges => ({ ...success, balanceChanges })),
  ]) assert.equal(simulationOutflow(response, context).reason, "simulation_malformed");
  for (const value of [undefined, Infinity, NaN, -1, "0", 0]) {
    const balanceChanges = { signer: [{ ...outflow, value }] };
    assert.deepEqual(simulationOutflow({ ...success, balanceChanges }, context), { reason: "unpriced_outflow" });
  }
  assert.deepEqual(simulationOutflow({
    status: "revert", failedInstructionProgram: "bad data", customErrorCode: 12, logs: ["private"],
  }, context), { reason: "simulation_revert", customErrorCode: 12 });
});

test("multi-payer network fees count once, including when the primary payer is missing from the list", () => {
  const fee = { payer: "sponsor", payers: [signer], amount: 1, value: 3 };
  assert.equal(simulationOutflow({ ...success, networkFee: fee }, context).amount, 5);
  assert.equal(simulationOutflow({ ...success, networkFee: { ...fee, payer: signer, payers: ["other"] } }, context).amount, 5);
  const sol = { ...outflow, id: "So11111111111111111111111111111111111111112" };
  assert.equal(simulationOutflow({ ...success, networkFee: fee, balanceChanges: { signer: [sol] } }, context).amount, 2);
  assert.equal(simulationOutflow({ ...success, networkFee: { ...fee, value: 0 } }, context).reason, "unpriced_outflow");
});

test("only an exact Meteora DAMM position close can exempt its own marked zero-value NFT burn", () => {
  const burn = { id: "position", amount: -1, value: 0, isBurnedNft: true };
  const close = {
    programId: "cpamdpZCGKUy5JxQXB4dcpGPiikHawvSWAd6mEn1sGG",
    data: Uint8Array.of(123, 134, 81, 0, 49, 68, 98, 98),
    accountAddresses: ["position", "account", "pool", "positionAccount", "authority", signer, signer],
  };
  const evaluate = (changes, instruction = close, origin = context.origin) => simulationOutflow(
    { ...success, balanceChanges: { signer: changes } }, { ...context, origin, instructions: [instruction] },
  );
  assert.deepEqual(evaluate([outflow, burn]), { amount: 2 });
  for (const changes of [[burn, burn], [burn, { ...outflow, value: 0 }], [{ ...burn, id: "other" }],
    [{ ...burn, amount: -2 }], [{ ...burn, isBurnedNft: false }]]) {
    assert.equal(evaluate(changes).reason, "unpriced_outflow");
  }
  for (const patch of [{ programId: "other" }, { data: Uint8Array.of(123) }, { accountAddresses: ["position"] }]) {
    assert.equal(evaluate([burn], { ...close, ...patch }).reason, "unpriced_outflow");
  }
  assert.equal(evaluate([burn], close, "https://orbmarkets.io").reason, "unpriced_outflow");
});

test("feedback uses the fixed endpoint, minimal payload and no automatic retries", async () => {
  const calls = [];
  const api = createWalletApi({ http: { post: (...args) => calls.push(args) } });
  for (const invalid of ["", null, "a".repeat(129), "abc def", {}, "x/y"]) {
    await assert.rejects(api.reportFalsePositive(invalid));
  }
  await api.reportFalsePositive("scan_1");
  assert.deepEqual(calls, [["https://wallet-api.jup.ag/v2/scan/report", {
    json: { kind: "FALSE_POSITIVE", reportId: "scan_1" }, retry: 0, credentials: "omit", redirect: "error",
  }]]);
});

test("decimal editing respects partial values, precision and caps without joining groups", () => {
  for (const text of ["", ".", ".1", "0.", "1.5", "100"]) assert.ok(validDecimal(text, { maxDecimals: 1, max: 100 }));
  for (const text of ["1,5", "1..5", "1.01", "1 000", "1e3", "100.1", "-3"]) {
    assert.ok(!validDecimal(text, { maxDecimals: 1, max: 100 }));
  }
  assert.ok(!validDecimal("1.", { maxDecimals: 0 }));
  for (const value of ["1,5", ".", "1,234.5", ["15"], undefined]) assert.equal(decimalFromQuery(value), "");
  assert.equal(decimalFromQuery(" .5 "), ".5");
});

test("transaction actions only open the configured explorer for a valid signature", () => {
  const targets = [];
  const open = target => targets.push(target);
  for (const invalid of [undefined, "", "0".repeat(80), "1".repeat(64), "short"]) assert.equal(transactionAction(invalid, open), undefined);
  const value = "1".repeat(63) + "2";
  transactionAction(value, open).run();
  assert.deepEqual(targets, [{ type: "tx", value }]);
});
