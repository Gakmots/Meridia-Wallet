import assert from "node:assert/strict";
import test from "node:test";
import { calendarDays, offsetMonth, realisedPnlSeries } from "../src/ui/portfolio/calendar-days.js";
import { createMarketSwapSubmit } from "../src/ui/trade/market-swap.js";
import { evaluateLimitOrder, limitOrderPayload, pendingLimitOrder } from "../src/ui/trade/limit-order-intent.js";
import { createCancelOrder } from "../src/ui/trade/order-history.js";
import { firstMnemonicAccount, verifyMnemonicAccount } from "../src/ui/onboarding/wallet-keys.js";

test("calendar weeks honour the locale and future dates have no PnL point", () => {
  const leapDay = { day: "2024-02-29", pnlRealised: 9 };
  const days = calendarDays("2024-02", [leapDay], 1, "2024-02-28");
  assert.deepEqual(days.slice(0, 3), [null, null, null]);
  assert.equal(days.length, 35);
  assert.deepEqual(days.find(item => item?.day === leapDay.day), {
    day: "2024-02-29", entry: leapDay, isToday: false, isFuture: true,
  });
  assert.equal(realisedPnlSeries(days).length, 28);
  assert.equal(offsetMonth("2024-01", -1), "2023-12");
});

test("creation and sync verification derive the supported Solana account from a fixture mnemonic", async () => {
  const mnemonic = "abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about";
  const account = await firstMnemonicAccount(mnemonic);
  assert.equal(account.path, "m/44'/501'/0'/0'");
  assert.equal(account.address, "HAgk14JpMQLgt6rVgv7cBQFJWFto5Dqxi472uT3DKpqk");
  assert.ok(verifyMnemonicAccount(mnemonic, account.path, account.privateKey));
});

test("a severe market quote requires confirmation before signing and restores polling on cancel", async () => {
  const actions = [];
  let allow = false;
  let submitting = false;
  const quote = { transaction: "unsigned", requestId: "request", priceImpact: -50, inUsdValue: 3, outUsdValue: 1.5 };
  const submit = createMarketSwapSubmit({
    getQuote: () => quote, getAccount: () => ({ address: "fixture-wallet" }),
    isSubmitting: () => submitting, setSubmitting: value => { submitting = value; },
    setPolling: value => actions.push(["poll", value]),
    getSellAsset: () => ({ id: "sell", price: 3 }), getBuyAsset: () => ({ id: "buy" }),
    getAmount: () => "1", getSource: () => "ticker_widget", getHeaders: () => ({ fixture: "header" }),
    confirmPriceImpact: async warning => { assert.match(warning, /50\.00%/); return allow; },
    sign: async (_, transaction) => { assert.equal(transaction, "unsigned"); return "signed"; },
    execute: async (payload, headers) => {
      actions.push(["execute", payload, headers]);
      return { code: 42, signature: "fixture-signature" };
    },
    report: event => actions.push(["metric", event]),
    showFailure: () => actions.push(["error"]),
    handleError: () => false, invalidate: (...args) => actions.push(["invalidate", ...args]),
    solMint: "sol",
  });
  await submit();
  assert.deepEqual(actions.splice(0), [["poll", false], ["poll", true]]);
  assert.equal(submitting, false);
  allow = true;
  await submit();
  assert.deepEqual(actions, [
    ["poll", false], ["execute", { requestId: "request", signedTransaction: "signed" }, { fixture: "header" }],
    ["metric", { outcome: "execute_failed", signature: "fixture-signature", error_code: 42, input_mint: "sell", output_mint: "buy", amount_usd: 3, source: "ticker_widget" }],
    ["error"], ["invalidate", "fixture-wallet", { mints: ["sol"] }], ["poll", true],
  ]);
});

test("recurring order cancellation signs once and confirms before refreshing", async () => {
  const calls = [];
  const cancel = createCancelOrder({
    api: {
      initiateDcaCancel: async (...args) => { calls.push(["initiate", ...args]); return { transaction: "unsigned", requestId: "cancel" }; },
      confirmDcaCancel: async (...args) => { calls.push(["confirm", ...args]); },
    },
    getAccount: () => ({ address: "fixture-wallet", type: "mnemonic" }),
    requestWithAuthorization: operation => operation("token"),
    sign: async (account, transaction) => { calls.push(["sign", account.address, transaction]); return "signed"; },
    markClosed: id => calls.push(["closed", id]),
    refetchRecurring: () => calls.push(["refetch"]),
    refreshPortfolio: (...args) => calls.push(["refresh", ...args]),
  });
  await cancel({ id: "order", inputMint: "mint", inputAmountRemaining: "1" });
  assert.deepEqual(calls, [
    ["initiate", "order", "token"], ["sign", "fixture-wallet", "unsigned"],
    ["confirm", "order", { signedTransaction: "signed", cancelRequestId: "cancel" }, "token"],
    ["closed", "order"], ["refetch"], ["refresh", "fixture-wallet", { affectsPositions: true, mints: ["mint"] }],
  ]);
});

test("trailing stop preserves the slippage field in the request and optimistic cache", () => {
  const result = evaluateLimitOrder({
    orderType: "tsl", trailingBps: 125, slSlippageBps: null, hasQuote: true, hasOutAmount: true,
  });
  assert.equal(result.kind, "ready");
  assert.deepEqual(limitOrderPayload(result.intent, { id: "fixture" }), {
    id: "fixture", orderType: "single", triggerCondition: "below", trailingBps: 125, slippageBps: null,
  });
  const cached = pendingLimitOrder(result.intent, { trailingStopPriceUsd: 2, trailingHighWatermark: 4 });
  assert.equal(cached.slippageBps, null);
  assert.equal(cached.triggerPriceUsd, 2);
  assert.equal(cached.highWatermark, 4);
  assert.equal(cached.fillPercent, 0);
});
