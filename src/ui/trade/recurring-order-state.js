import { t } from "../i18n/index.js";
import { createOrderCache, unknownOrderStatus } from "./order-cache.js";
import { createFeatureContext } from "../runtime/feature-context.js";
import { createMemo, createSignal } from "../runtime/solid-reactivity.js";
import { isUnknownOrderOutcome, tradeErrorMessage } from "./trade-errors.js";
import { swapModes } from "./swap-state.js";

export const recurringOrderLimits = { minOrders: 2, maxOrders: 100, minOrderUsd: 10, maxIntervalSeconds: 31_536_000 };
export const periodSeconds = { minute: 60, hour: 3_600, day: 86_400, week: 604_800, month: 2_592_000 };

function positiveNumber(text) {
  const value = Number(text.trim());
  return Number.isFinite(value) && value > 0 ? value : null;
}

function errorIcon() {
  const icon = document.createElement("div");
  icon.className = "i-tabler:alert-circle size-5 flex-none text-red-400";
  return icon;
}

export function pendingRecurringOrder({ id, userPubkey, inputMint, outputMint, inputAmount, orderCount, intervalSeconds }, now) {
  return {
    id, userPubkey, inputMint, outputMint, inputAmountInitial: inputAmount, inputAmountRemaining: inputAmount,
    amountPerRound: (BigInt(inputAmount) / BigInt(orderCount)).toString(),
    outputAmountTotal: "0", inputAmountUsed: "0", orderType: "time_based",
    minPriceUsd: null, maxPriceUsd: null, triggerMint: null,
    numberOfRounds: orderCount, intervalSeconds, beginFillAt: now, nextFillAt: now, lastFillAt: null,
    roundsFilled: 0, fillPercent: 0, state: "depositing", displayState: "pending", createdAt: now, updatedAt: now,
  };
}

export function createRecurringOrderState({
  useSwap, useWallet, useToast, useAmounts, useTriggerSession, useMetrics, useRecurringOrders,
  useTokenPortfolio, useInvalidatePortfolio, useQueryClient, api, sign, isClosed, submittedEvent,
}) {
  return createFeatureContext("DCA", () => {
    const { mode, source, sellAsset, buyAsset, amount } = useSwap();
    const { selectedAccount } = useWallet();
    const { toChainAmount, bigIntAbs } = useAmounts();
    const { callWithAuthRetry, ensureVaultRegistered } = useTriggerSession();
    const { sendEvent } = useMetrics();
    const { query: orders } = useRecurringOrders({ enabled: () => mode() === swapModes.DCA });
    const portfolio = useTokenPortfolio();
    const invalidate = useInvalidatePortfolio();
    const queryClient = useQueryClient();
    const toast = useToast();
    const cache = createOrderCache({ key: "dca-orders", queryClient, orders, invalidate, portfolio, isClosed });

    const [intervalInput, setIntervalInput] = createSignal("1");
    const [period, setPeriod] = createSignal("minute");
    const [orderCountInput, setOrderCountInput] = createSignal("2");
    const [isSubmitting, setSubmitting] = createSignal(false);
    const [submitError, setError] = createSignal(null);
    const [submitResult, setResult] = createSignal(0);
    const intervalNumber = createMemo(() => positiveNumber(intervalInput()));
    const orderCountNumber = createMemo(() => {
      const orderCount = positiveNumber(orderCountInput());
      return orderCount === null ? null : Math.floor(orderCount);
    });
    const intervalSeconds = createMemo(() => intervalNumber() === null ? null : intervalNumber() * periodSeconds[period()]);
    const amountPerOrder = createMemo(() => {
      const total = positiveNumber(amount());
      const count = orderCountNumber();
      return total === null || !count ? null : total / count;
    });
    const totalDuration = createMemo(() => intervalSeconds() === null || !orderCountNumber() ? null : intervalSeconds() * (orderCountNumber() - 1));
    const isIntervalValid = createMemo(() => intervalSeconds() > 0 && intervalSeconds() <= recurringOrderLimits.maxIntervalSeconds);
    const isOrderCountValid = createMemo(() => orderCountNumber() >= recurringOrderLimits.minOrders && orderCountNumber() <= recurringOrderLimits.maxOrders);
    const isOrderTooLow = createMemo(() => {
      const perOrder = amountPerOrder();
      const price = sellAsset()?.price;
      return perOrder !== null && !!price && Math.round(perOrder * price * 100) / 100 < recurringOrderLimits.minOrderUsd;
    });

    function inputUnits(text, token) {
      const raw = toChainAmount(text, token.decimals, token.scaledUiMultiplier);
      if (!token.scaledUiMultiplier) return raw;
      const holding = portfolio.data?.tokens.find(item => item.id === token.id)?.rawAmount ?? "0";
      return bigIntAbs(BigInt(raw) - BigInt(holding)) <= 1n ? holding : raw;
    }

    async function submit() {
      const account = selectedAccount();
      const sell = sellAsset();
      const buy = buyAsset();
      const count = orderCountNumber();
      const interval = intervalSeconds();
      const input = amount().trim();
      const entry = source();
      if (!account || account.type === "readonly" || !sell || !buy || !interval || !count || !input) {
        setError(t("Missing required fields"));
        return;
      }
      if (!isIntervalValid()) {
        setError(t`Interval must be between 1 second and 1 year (got ${interval}s)`);
        return;
      }
      if (!isOrderCountValid()) {
        setError(t`Order count must be between ${recurringOrderLimits.minOrders} and ${recurringOrderLimits.maxOrders}`);
        return;
      }
      if (isOrderTooLow()) {
        setError(t`Each DCA order must be at least $${recurringOrderLimits.minOrderUsd}.`);
        return;
      }

      setSubmitting(true);
      setError(null);
      try {
        await ensureVaultRegistered();
        const inputAmount = inputUnits(input, sell);
        const { address } = account;
        const deposit = await callWithAuthRetry(token => api.craftDeposit({
          inputMint: sell.id, outputMint: buy.id, userAddress: address, amount: inputAmount, orderType: "dca",
        }, token));
        const depositSignedTx = await sign(account, deposit.transaction);
        const params = {
          userPubkey: address, inputMint: sell.id, outputMint: buy.id,
          inputAmount, orderCount: count, intervalSeconds: interval,
        };
        let order;
        try {
          order = await callWithAuthRetry(token => api.createDcaOrder({
            depositRequestId: deposit.requestId, depositSignedTx, ...params, orderType: "time_based",
          }, token));
        } catch (error) {
          if (!isUnknownOrderOutcome(error)) throw error;
          cache.refreshUnknown(address, sell.id);
          setError(unknownOrderStatus);
          toast.show({ tone: "error", icon: errorIcon(), message: unknownOrderStatus });
          return;
        }

        sendEvent(submittedEvent, {
          input_token: sell.symbol || sell.id, output_token: buy.symbol || buy.id,
          amount_usd: Number(input) * (sell.price ?? 0), order_type: "dca", interval_seconds: interval,
          order_count: count, ...(entry && { source: entry }),
        });
        cache.trackPending(pendingRecurringOrder({ id: order.id, ...params }, new Date().toISOString()), address);
        invalidate(address, { affectsPositions: true, mints: [sell.id] });
        setResult(result => result + 1);
      } catch (error) {
        console.error("DCA order submission failed", error);
        toast.show({ tone: "error", icon: errorIcon(), message: [t("Order submission failed: "), await tradeErrorMessage(error)] });
      } finally {
        setSubmitting(false);
      }
    }

    return {
      intervalInput, setIntervalInput, period, setPeriod, orderCountInput, setOrderCountInput, intervalNumber, orderCountNumber,
      amountPerOrder, totalDuration, isIntervalValid, isOrderCountValid, isOrderTooLow, submit, isSubmitting, submitError, submitResult,
    };
  });
}
