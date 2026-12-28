import { t } from "../i18n/index.js";
import { http } from "../../shared/http.js";
import { createFeatureContext } from "../runtime/feature-context.js";
import { batch, createEffect, createMemo, createSignal, on } from "../runtime/solid-reactivity.js";
import { evaluateLimitOrder, limitOrderMetric, limitOrderPayload, pendingLimitOrder } from "./limit-order-intent.js";
import {
  bracketIssue, formatPriceInput, limitExpiry, limitOrderTypes, marketSide, maximumTrailingPct,
  minimumOrderUsd, minimumTrailingPct, parsePositivePrice, parseTrailingPct, priceMetrics, tradeSide,
} from "./limit-order-options.js";
import { createOrderCache, unknownOrderStatus } from "./order-cache.js";
import { swapModes } from "./swap-state.js";
import { isUnknownOrderOutcome, tradeErrorMessage } from "./trade-errors.js";

const { LIMIT, OCO, OTOCO, TSL } = limitOrderTypes;
const requiredSides = { [LIMIT]: null, [OCO]: tradeSide.SELL, [OTOCO]: tradeSide.BUY, [TSL]: tradeSide.SELL };
const defaultSlippage = 2_000;
const defaultTrailing = "10.0";

export function createLimitOrderState({
  useSwap, useWallet, useToast, useAmounts, useTriggerSession, useMetrics, usePriceOrders, useTokenPortfolio,
  useInvalidatePortfolio, useQueryClient, useQuery, skipQuery, api, sign, isClosed, lookupTokens, submittedEvent, nativeMint, stableMints,
}) {
  const quoteMints = [...stableMints, nativeMint];
  const defaultTrigger = (side, market) => formatPriceInput(market * (side === tradeSide.SELL ? 1.1 : 0.9));

  return createFeatureContext("Limit order", () => {
    const { mode, source, sellAsset, buyAsset, amount, quote, isQuoteLoading, arrangeAssetPair } = useSwap();
    const { selectedAccount } = useWallet();
    const { toChainAmount, fromChainAmount, bigIntAbs } = useAmounts();
    const { callWithAuthRetry, ensureVaultRegistered } = useTriggerSession();
    const { sendEvent } = useMetrics();
    const toast = useToast();
    const enabled = () => mode() === swapModes.LIMIT;
    const { query: orders } = usePriceOrders({ enabled });
    const portfolio = useTokenPortfolio();
    const invalidate = useInvalidatePortfolio();
    const cache = createOrderCache({ key: "trigger-orders", queryClient: useQueryClient(), orders, invalidate, portfolio, isClosed });

    const [triggerPriceInput, setEntry] = createSignal("");
    const [tpPriceInput, setTp] = createSignal("");
    const [slPriceInput, setSl] = createSignal("");
    const [originalTriggerInputs, saveOriginalInputs] = createSignal(null);
    const [slSlippageBpsInput, setSlSlippageBpsInput] = createSignal(defaultSlippage);
    const [trailingPctInput, setTrailingPctInput] = createSignal(defaultTrailing);
    const [orderType, setType] = createSignal(LIMIT);
    const [expiry, setExpiry] = createSignal(limitExpiry.SEVEN_DAYS);
    const [metric, setMetric] = createSignal(priceMetrics.PRICE);
    const [isSubmitting, setSubmitting] = createSignal(false);
    const [persistentSubmitError, setError] = createSignal(null);
    const [submitResult, setResult] = createSignal(0);
    const [triggerFlipped, setFlipped] = createSignal(false);
    const [supplies, setSupplies] = createSignal({});
    let needsAlignment = false;
    let lastNotice;

    function setTriggerPriceInput(text) { saveOriginalInputs(null); setEntry(text); }
    function setTpPriceInput(text) { saveOriginalInputs(null); setTp(text); }
    function setSlPriceInput(text) { saveOriginalInputs(null); setSl(text); }

    const inputMint = () => enabled() ? sellAsset()?.id : undefined;
    const outputMint = () => enabled() ? buyAsset()?.id : undefined;
    const pairs = useQuery(() => {
      const input = inputMint();
      const output = outputMint();
      return {
        queryKey: ["ultra-pair-categories", input, output],
        queryFn: input && output ? ({ signal }) => http.get("https://ultra-api.jup.ag/fees", {
          searchParams: { inputMint: input, outputMint: output, type: "limit" },
          headers: { "x-client-platform": "jupiter.extension" }, signal,
        }).json() : skipQuery,
        staleTime: Infinity,
      };
    });
    const extraStable = createMemo(() => {
      if (!pairs.data) return;
      return new Set([pairs.data.input, pairs.data.output]
        .filter(asset => asset?.category === "stable" && asset.mint !== nativeMint).map(asset => asset.mint));
    });
    const isStable = mint => stableMints.includes(mint) || extraStable()?.has(mint);
    const isQuote = mint => mint === nativeMint || isStable(mint);
    const sideFor = (sell, buy) => marketSide(sell.id, buy.id, nativeMint, quoteMints, extraStable());
    const effectiveTradeSide = createMemo(() => requiredSides[orderType()]
      ?? (sellAsset() && buyAsset() ? sideFor(sellAsset(), buyAsset()) : null));

    function alignPair(type) {
      const sell = sellAsset();
      const buy = buyAsset();
      if (!sell || !buy) return false;
      const ambiguous = (!isQuote(sell.id) && !isQuote(buy.id))
        || (isQuote(sell.id) && isQuote(buy.id) && sell.id !== nativeMint && buy.id !== nativeMint);
      const expected = type === OTOCO ? tradeSide.BUY : tradeSide.SELL;
      if (!ambiguous && sideFor(sell, buy) !== expected) arrangeAssetPair();
      return pairs.isFetched;
    }

    function setOrderType(type) {
      batch(() => {
        setType(type);
        needsAlignment = enabled() && type !== LIMIT && !alignPair(type);
      });
    }

    createEffect(on([enabled, orderType, () => pairs.isFetched, () => sellAsset()?.id, () => buyAsset()?.id], ([active, type], previous) => {
      if (!active) {
        needsAlignment = false;
        return;
      }
      if (!previous || !previous[0] || previous[1] !== type) needsAlignment = type !== LIMIT;
      if (needsAlignment && pairs.isFetched && alignPair(type)) needsAlignment = false;
    }));

    const normalTrigger = createMemo(() => {
      const side = effectiveTradeSide();
      return side && sellAsset() && buyAsset() ? side === tradeSide.SELL ? sellAsset() : buyAsset() : null;
    });
    const alternateTrigger = createMemo(() => {
      const normal = normalTrigger();
      return normal && sellAsset() && buyAsset() ? normal.id === sellAsset().id ? buyAsset() : sellAsset() : null;
    });
    const canFlipTrigger = createMemo(() => {
      const alternate = alternateTrigger();
      return orderType() !== TSL && !!alternate && alternate.price > 0 && !isStable(alternate.id);
    });
    const triggerAsset = createMemo(() => triggerFlipped() && canFlipTrigger() ? alternateTrigger() : normalTrigger());
    const triggerSide = createMemo(() => triggerAsset() ? triggerAsset().id === buyAsset()?.id ? tradeSide.BUY : tradeSide.SELL : null);
    const stableTriggerIssue = () => enabled() && triggerAsset() && isStable(triggerAsset().id)
      ? t("Limit orders do not support stablecoin trigger mints") : null;
    const trailingTriggerIssue = () => enabled() && orderType() === TSL && sellAsset() && isStable(sellAsset().id)
      ? t("Trailing stop loss orders do not support stablecoin trigger mints") : null;
    const support = useQuery(() => {
      const input = sellAsset()?.id;
      const output = buyAsset()?.id;
      const trigger = triggerAsset()?.id;
      return {
        queryKey: ["trigger-order-check-mints", enabled(), orderType(), input, output, trigger],
        queryFn: enabled() && orderType() !== TSL && input && output && trigger && !stableTriggerIssue()
          ? ({ signal }) => api.checkMints({ orderType: "price", inputMint: input, outputMint: output, triggerMint: trigger }, signal)
          : skipQuery,
        staleTime: 60_000,
      };
    });
    const triggerMintViolation = createMemo(() => {
      if (!enabled()) return null;
      if (orderType() === TSL) return trailingTriggerIssue();
      const result = support.data?.price;
      return stableTriggerIssue() ?? (result && !result.supported ? result.reason ?? result.error ?? t("Limit orders do not support this trigger mint") : null);
    });

    const marketPrice = () => triggerAsset()?.price ?? 0;
    createEffect(on(() => enabled() ? triggerAsset() : null, async asset => {
      if (!asset || asset.id in supplies()) return;
      try {
        const token = (await lookupTokens({ query: asset.id })).find(token => token.id === asset.id);
        setSupplies(previous => ({ ...previous, [asset.id]: token?.circSupply ?? 0 }));
      } catch (error) {
        console.error("Failed to fetch circSupply for", asset.id, error);
      }
    }));
    const supply = () => supplies()[triggerAsset()?.id] || null;
    const marketValue = createMemo(() => metric() === priceMetrics.MCAP && supply() ? marketPrice() * supply() : marketPrice());
    const enteredValue = () => parsePositivePrice(triggerPriceInput());
    const triggerPriceUsd = createMemo(() => {
      const value = enteredValue();
      return value === null || metric() === priceMetrics.PRICE ? value : supply() ? value / supply() : null;
    });
    const triggerCondition = () => triggerPriceUsd() === null || !marketPrice() ? null : triggerPriceUsd() > marketPrice() ? "above" : "below";
    const priceVarianceBad = () => orderType() !== TSL && triggerPriceUsd() !== null && !!marketPrice()
      && Math.abs((triggerPriceUsd() - marketPrice()) / marketPrice()) < 0.01;
    const tpPriceUsdValue = () => parsePositivePrice(tpPriceInput());
    const slPriceUsdValue = () => parsePositivePrice(slPriceInput());
    const trailingPctValue = () => parseTrailingPct(trailingPctInput());
    const trailingBpsValue = () => trailingPctValue() === null ? null : Math.round(trailingPctValue() * 100);
    const trailingStopPriceUsd = () => trailingPctValue() === null || !marketPrice() ? null : marketPrice() * (1 - trailingPctValue() / 100);
    const bracketReferenceUsd = () => effectiveTradeSide() === tradeSide.SELL ? marketPrice() > 0 ? marketPrice() : null : triggerPriceUsd();
    const bracketViolation = createMemo(() => {
      const type = orderType();
      const side = effectiveTradeSide();
      if (![OCO, OTOCO].includes(type) || !side) return null;
      if (side === tradeSide.BUY && sellAsset() && !quoteMints.includes(sellAsset().id)) return t("TP/SL buys require USDC, USDT, or SOL as the input asset");
      const tp = tpPriceUsdValue();
      const sl = slPriceUsdValue();
      if (tp === null || sl === null) return null;
      if (side === tradeSide.SELL) return bracketIssue({ kind: OCO, tp, sl, market: marketPrice() });
      const entry = triggerPriceUsd();
      return entry === null ? null : bracketIssue({ kind: OTOCO, entry, tp, sl });
    });

    function setByPercentage(setter, reference, percent = 0) {
      const value = reference();
      if (value) setter(formatPriceInput(value * (1 + percent / 100)));
    }
    function flipTriggerAsset() {
      const flipped = triggerFlipped();
      const next = flipped ? normalTrigger() : alternateTrigger();
      const market = marketPrice();
      if (!canFlipTrigger() || !next?.price || !market) return;
      const convert = value => value === null ? "" : formatPriceInput(next.price * (value / market));
      const previous = originalTriggerInputs();
      const current = { entry: triggerPriceInput(), tp: tpPriceInput(), sl: slPriceInput() };
      const fields = {
        entry: metric() === priceMetrics.PRICE ? previous?.entry ?? convert(triggerPriceUsd()) : "",
        tp: previous?.tp ?? convert(tpPriceUsdValue()), sl: previous?.sl ?? convert(slPriceUsdValue()),
      };
      batch(() => {
        setFlipped(!flipped); setEntry(fields.entry); setTp(fields.tp); setSl(fields.sl); saveOriginalInputs(current);
      });
    }

    createEffect(on(() => enabled() ? { id: triggerAsset()?.id, flipped: triggerFlipped() } : null, (next, previous) => {
      if (!next || !previous?.id || next.id === previous.id || next.flipped !== previous.flipped) return;
      const reference = marketValue();
      const side = triggerSide();
      batch(() => {
        setFlipped(false);
        setTpPriceInput("");
        setSlPriceInput("");
        setTriggerPriceInput(reference && side ? defaultTrigger(side, reference) : "");
      });
    }));
    createEffect(on([enabled, marketValue, triggerSide], ([active, reference, side]) => {
      if (active && reference && side && !triggerPriceInput().trim()) setTriggerPriceInput(defaultTrigger(side, reference));
    }));

    const quoteAmount = createMemo(() => {
      const raw = quote()?.outAmount;
      const buy = buyAsset();
      if (!raw || !buy) return null;
      const value = Number(fromChainAmount(raw, buy.decimals, buy.scaledUiMultiplier));
      return Number.isFinite(value) && value > 0 ? value : null;
    });
    const displayOutputAmount = createMemo(() => {
      const side = triggerSide();
      const target = orderType() === TSL ? trailingStopPriceUsd() : triggerPriceUsd();
      const market = marketPrice();
      const value = quoteAmount();
      if (!side || target === null || !market || !value) return value;
      const ratio = target / market;
      return side === tradeSide.BUY ? value / ratio : value * ratio;
    });
    const isOrderTooLow = () => {
      const value = parsePositivePrice(amount());
      const price = sellAsset()?.price;
      return value !== null && !!price && Math.round(value * price * 100) / 100 < minimumOrderUsd;
    };
    const quoteError = () => quote()?.errorMessage ?? quote()?.error ?? null;
    const selectedTrigger = () => orderType() === TSL ? sellAsset() : triggerAsset();
    const decision = () => evaluateLimitOrder({
      orderType: orderType(), triggerMint: selectedTrigger()?.id, triggerMintViolation: triggerMintViolation(),
      isOrderTooLow: isOrderTooLow(), minimumOrderUsd, triggerPriceUsd: triggerPriceUsd(), triggerCondition: triggerCondition(),
      trailingBps: trailingBpsValue(), minTrailingPct: minimumTrailingPct, maxTrailingPct: maximumTrailingPct,
      tpPriceUsd: tpPriceUsdValue(), slPriceUsd: slPriceUsdValue(), slSlippageBps: slSlippageBpsInput() ?? undefined,
      priceVarianceBad: priceVarianceBad(), bracketViolation: bracketViolation(),
      isQuoteLoading: isQuoteLoading(), hasQuote: quote() !== null, quoteError: quoteError(), hasOutAmount: !!quote()?.outAmount,
    });

    function reportFailure(message, { dedupeKey = message, clearPersistent = true } = {}) {
      const now = Date.now();
      if (lastNotice?.key === dedupeKey && lastNotice.expires > now) return;
      lastNotice = { key: dedupeKey, expires: now + 2_000 };
      if (clearPersistent) setError(null);
      const icon = document.createElement("div");
      icon.className = "i-tabler:alert-circle size-5 flex-none text-red-400";
      toast.show({ tone: "error", icon, message });
    }
    createEffect(on(
      () => trailingTriggerIssue() && sellAsset() ? `trigger-mint:${sellAsset().id}:${trailingTriggerIssue()}` : null,
      key => { if (enabled() && key) reportFailure(trailingTriggerIssue(), { dedupeKey: key }); },
      { defer: true },
    ));

    async function submit() {
      const account = selectedAccount();
      const sell = sellAsset();
      const buy = buyAsset();
      const trigger = selectedTrigger();
      const input = amount().trim();
      const routeSource = source();
      if (!account || account.type === "readonly" || !sell || !buy || !effectiveTradeSide() || !trigger || !input) {
        reportFailure(t("Missing required fields"));
        return;
      }
      const result = decision();
      if (result.kind === "blocked") {
        reportFailure(result.reason.message, { dedupeKey: result.reason.dedupeKey });
        return;
      }
      const { intent } = result;

      setSubmitting(true);
      setError(null);
      try {
        await ensureVaultRegistered();
        const converted = toChainAmount(input, sell.decimals, sell.scaledUiMultiplier);
        const held = portfolio.data?.tokens.find(item => item.id === sell.id)?.rawAmount ?? "0";
        const inputAmount = sell.scaledUiMultiplier && bigIntAbs(BigInt(converted) - BigInt(held)) <= 1n ? held : converted;
        const address = account.address;
        const deposit = await callWithAuthRetry(token => api.craftDeposit({
          inputMint: sell.id, outputMint: buy.id, userAddress: address, amount: inputAmount, orderType: "price", orderSubType: intent.orderSubType,
        }, token));
        const depositSignedTx = await sign(account, deposit.transaction);
        const params = {
          userPubkey: address, inputMint: sell.id, inputAmount, outputMint: buy.id, triggerMint: trigger.id, expiresAt: Date.now() + expiry() * 1_000,
        };
        const payload = limitOrderPayload(intent, { depositRequestId: deposit.requestId, depositSignedTx, ...params });
        let id;
        try {
          ({ id } = await callWithAuthRetry(token => api.createOrder(payload, token)));
        } catch (error) {
          if (!isUnknownOrderOutcome(error)) throw error;
          cache.refreshUnknown(address, sell.id);
          setError(unknownOrderStatus);
          reportFailure(unknownOrderStatus, { clearPersistent: false, dedupeKey: "trigger-create-indeterminate" });
          return;
        }
        sendEvent(submittedEvent, limitOrderMetric(intent, {
          inputToken: sell.symbol || sell.id, outputToken: buy.symbol || buy.id,
          amountUsd: Number(input) * (sell.price ?? 0), expirySeconds: expiry(), source: routeSource,
        }));
        cache.trackPending(pendingLimitOrder(intent, {
          id, ...params, now: Date.now(), trailingStopPriceUsd: trailingStopPriceUsd(), trailingHighWatermark: marketPrice(),
        }), address);
        invalidate(address, { affectsPositions: true, mints: [sell.id] });
        setResult(count => count + 1);
        const value = marketValue();
        const side = triggerSide();
        setTriggerPriceInput(value && side ? defaultTrigger(side, value) : "");
        setTpPriceInput("");
        setSlPriceInput("");
        setSlSlippageBpsInput(defaultSlippage);
        setTrailingPctInput(defaultTrailing);
      } catch (error) {
        console.error("Trigger order submission failed", error);
        reportFailure(t`Order submission failed: ${await tradeErrorMessage(error)}`);
      } finally {
        setSubmitting(false);
      }
    }

    return {
      orderType, setOrderType, triggerPriceInput, setTriggerPriceInput, tpPriceInput, setTpPriceInput, slPriceInput, setSlPriceInput,
      slSlippageBpsInput, setSlSlippageBpsInput, trailingPctInput, setTrailingPctInput, expiry, setExpiry, metric, setMetric,
      effectiveTradeSide, triggerAsset, triggerSide, marketValue, triggerPriceUsd, bracketReferenceUsd, triggerCondition,
      triggerMintViolation, tpPriceUsdValue, slPriceUsdValue, trailingPctValue, trailingBpsValue, trailingStopPriceUsd,
      priceVarianceBad, bracketViolation, quoteError, displayOutputAmount, isOrderTooLow, canFlipTrigger, flipTriggerAsset,
      currentVariancePercent: () => orderType() === TSL ? trailingPctValue() === null ? null : -trailingPctValue()
        : enteredValue() === null || !marketValue() ? null : (enteredValue() - marketValue()) / marketValue() * 100,
      isMcapModeReady: () => supply() !== null,
      applyPercentPreset: percent => setByPercentage(setTriggerPriceInput, marketValue, percent),
      applyTpPercentPreset: percent => setByPercentage(setTpPriceInput, bracketReferenceUsd, percent),
      applySlPercentPreset: percent => setByPercentage(setSlPriceInput, bracketReferenceUsd, percent),
      setTriggerPriceToMarket: () => setByPercentage(setTriggerPriceInput, marketValue),
      submit, isSubmitting, persistentSubmitError, submitResult,
    };
  });
}
