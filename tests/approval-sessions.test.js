import assert from "node:assert/strict";
import test from "node:test";
import { createAutoApproveSessions } from "../src/background/storage/auto-approve-sessions.js";
import { Mutex } from "../src/background/vendor/concurrency.js";
import { executeSignedTransaction, UncertainTransactionError } from "../src/ui/trade/execute-signed-transaction.js";
import { createMarketSwapSubmit } from "../src/ui/trade/market-swap.js";
import { UnsupportedTransactionVersionError } from "../src/shared/hardware-transaction-version.js";

function storage(local = new Map()) {
  const session = new Map();
  return {
    defineItem(key, { fallback }) {
      const area = key.startsWith("local:") ? local : session;
      return {
        async getValue() { return structuredClone(area.get(key) ?? fallback); },
        async setValue(value) { area.set(key, structuredClone(value)); },
      };
    },
  };
}

test("Auto Approve grants are isolated by origin and address, with daily spending shared across sites and browser restarts", async () => {
  const time = new Date(2026, 11, 10, 12).getTime();
  let now = time;
  const local = new Map();
  const config = {
    origin: "https://orbmarkets.io", address: "wallet-a", minutes: 30, revision: 0,
    amount: 45, perTxUsd: 100, dailyUsd: 100,
  };
  const sessions = createAutoApproveSessions(storage(local), Mutex, () => now);
  assert.equal((await sessions.assess(config)).mode, "offer");
  assert.equal((await sessions.assess({ ...config, start: true })).mode, "session");
  assert.equal((await sessions.status(config.origin, "wallet-b", 30)).active, false);
  assert.equal((await sessions.status("https://jup.ag", config.address, 30)).active, false);
  const results = await Promise.all([sessions.assess(config), sessions.assess(config)]);
  assert.deepEqual(results.map(result => result.mode), ["session", "manual"]);
  await sessions.release(results[0].reservation);
  assert.equal((await sessions.assess(config)).mode, "session");
  now += 30 * 60_000;
  assert.equal((await sessions.status(config.origin, config.address, 30)).active, false);

  const restarted = createAutoApproveSessions(storage(local), Mutex, () => now);
  const anotherSite = { ...config, origin: "https://jup.ag" };
  assert.equal((await restarted.status(config.origin, config.address, 30)).active, false);
  assert.equal((await restarted.assess(anotherSite)).mode, "manual");
  assert.equal((await restarted.assess({ ...anotherSite, address: "wallet-b" })).mode, "offer");
  now = time + 24 * 60 * 60_000;
  assert.equal((await restarted.assess(anotherSite)).mode, "offer");
});

test("ambiguous execution checks only the original signed bytes and retains the transaction signature", async () => {
  const request = { requestId: "order-a", signedTransaction: "signed-fixture" };
  const calls = [];
  const recover = await executeSignedTransaction(body => {
    calls.push(body);
    if (calls.length === 1) throw new TypeError("Network interrupted");
    return { code: 0, signature: "confirmed" };
  }, request);
  assert.equal(recover.signature, "confirmed");
  assert.equal(calls.length, 2);
  assert.equal(calls[0], calls[1]);
  assert.deepEqual(calls[0], request);

  let checks = 0;
  await assert.rejects(executeSignedTransaction(() => {
    checks++;
    return checks === 1 ? { code: -1000, signature: "first-signature" } : { code: -1 };
  }, request, { uncertainCodes: [-1000] }), error => error instanceof UncertainTransactionError &&
    error.signature === "first-signature" && /before trying again/.test(error.message));
  assert.equal(checks, 2);
});

test("hardware Swap retries with exactly one v0 quote only when its minimum output is protected", async () => {
  const account = { type: "trezor", address: "wallet" };
  const input = { id: "input", symbol: "IN", decimals: 6 };
  const output = { id: "output", symbol: "OUT", decimals: 6 };
  const quote = {
    transaction: "v1-tx", requestId: "v1-id", inputMint: input.id, outputMint: output.id,
    inAmount: "10000000000000001", outAmount: "10200000000000000", otherAmountThreshold: "10000000000000001",
  };
  const noOperation = () => {};
  for (const minimum of ["10000000000000001", "10000000000000000"]) {
    const signed = [];
    const executed = [];
    let failure;
    const submit = createMarketSwapSubmit({
      getQuote: () => quote, getAccount: () => account, isSubmitting: () => false,
      getSellAsset: () => input, getBuyAsset: () => output, getAmount: () => "1", getSource: noOperation,
      setSubmitting: noOperation, setPolling: noOperation, getHeaders: noOperation,
      getFallbackQuote: () => ({
        ...quote, requestId: "v0-id", transaction: "v0-tx", otherAmountThreshold: minimum,
      }),
      async sign(_account, transaction) {
        signed.push(transaction);
        if (transaction === "v1-tx") throw new UnsupportedTransactionVersionError();
        return "signed-v0";
      },
      execute: body => { executed.push(body); return { code: 0, signature: "swap-signature" }; },
      showFailure: () => assert.fail("Unexpected swap failure"),
      handleError: error => { failure = error; return true; },
      formatAmount: value => value, setReceipt: noOperation, report: noOperation, invalidate: noOperation, clearAmount: noOperation,
    });
    await submit();
    if (minimum === quote.otherAmountThreshold) {
      assert.deepEqual(signed, ["v1-tx", "v0-tx"]);
      assert.deepEqual(executed, [{ requestId: "v0-id", signedTransaction: "signed-v0" }]);
    } else {
      assert.deepEqual(signed, ["v1-tx"]);
      assert.deepEqual(executed, []);
      assert.match(failure.message, /original minimum output/);
    }
  }
});
