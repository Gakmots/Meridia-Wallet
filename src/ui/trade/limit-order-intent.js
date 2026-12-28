import { t } from "../i18n/index.js";
function slippage({ slSlippageBps }) {
  return slSlippageBps === undefined ? {} : { slSlippageBps };
}

function trigger({ triggerCondition, triggerPriceUsd }) {
  return { triggerCondition, triggerPriceUsd };
}

function bracket({ tpPriceUsd, slPriceUsd }) {
  return { tpPriceUsd, slPriceUsd };
}

function blocked(message, dedupeKey) {
  return { kind: "blocked", reason: dedupeKey === undefined ? { message } : { message, dedupeKey } };
}

export function evaluateLimitOrder(draft) {
  if (draft.triggerMintViolation) {
    return blocked(draft.triggerMintViolation, `trigger-mint:${draft.triggerMint ?? ""}:${draft.triggerMintViolation}`);
  }
  if (draft.isOrderTooLow) return blocked(t`Order too low — minimum $${draft.minimumOrderUsd}.`);

  const hasTrigger = draft.triggerPriceUsd !== null && draft.triggerCondition;
  const hasBracket = draft.tpPriceUsd !== null && draft.slPriceUsd !== null;
  let intent;
  switch (draft.orderType) {
    case "limit":
      if (!hasTrigger) return blocked(t("Enter a limit price"));
      intent = { mode: "limit", orderSubType: "single", ...trigger(draft) };
      break;
    case "tsl":
      if (draft.trailingBps === null) {
        return blocked(t`Trailing % must be between ${draft.minTrailingPct}% and ${draft.maxTrailingPct}%`);
      }
      intent = { mode: "tsl", orderSubType: "single", triggerCondition: "below", trailingBps: draft.trailingBps, ...slippage(draft) };
      break;
    case "oco":
      if (!hasBracket) return blocked(t("Enter both take-profit and stop-loss prices"));
      intent = { mode: "oco", orderSubType: "oco", ...bracket(draft), ...slippage(draft) };
      break;
    default:
      if (!hasTrigger) return blocked(t("Enter an entry price"));
      if (!hasBracket) return blocked(t("Enter both take-profit and stop-loss prices"));
      intent = { mode: "otoco", orderSubType: "otoco", ...trigger(draft), ...bracket(draft), ...slippage(draft) };
  }

  if (draft.orderType !== "oco" && draft.priceVarianceBad) return blocked(t("Trigger price is too close to market (within 1%)."));
  if (draft.bracketViolation) return blocked(draft.bracketViolation);
  if (draft.isQuoteLoading) return blocked(t("Quote is still loading"));
  if (!draft.hasQuote) return blocked(t("Waiting for a quote"));
  if (draft.quoteError) return blocked(draft.quoteError);
  if (!draft.hasOutAmount) return blocked(t("Unable to quote this order"));
  return { kind: "ready", intent };
}

export function limitOrderPayload(intent, sharedFields) {
  switch (intent.mode) {
    case "oco":
      return { ...sharedFields, orderType: "oco", ...bracket(intent), ...slippage(intent) };
    case "otoco":
      return { ...sharedFields, orderType: "otoco", ...trigger(intent), ...bracket(intent), ...slippage(intent) };
    case "tsl":
      return {
        ...sharedFields, orderType: "single", triggerCondition: intent.triggerCondition, trailingBps: intent.trailingBps,
        ...(intent.slSlippageBps !== undefined && { slippageBps: intent.slSlippageBps }),
      };
    default:
      return { ...sharedFields, orderType: "single", ...trigger(intent) };
  }
}

export function limitOrderMetric(intent, details) {
  const { mode } = intent;
  return {
    input_token: details.inputToken,
    output_token: details.outputToken,
    amount_usd: details.amountUsd,
    expiry_seconds: details.expirySeconds,
    order_type: ["oco", "otoco", "tsl"].includes(mode) ? mode : "limit",
    ...(mode === "tsl" && { trailing_bps: intent.trailingBps }),
    ...(["oco", "otoco", "tsl"].includes(mode) && { slippage_bps: intent.slSlippageBps ?? null }),
    ...(details.source && { source: details.source }),
  };
}

export function pendingLimitOrder(intent, details) {
  const shared = {
    id: details.id, orderState: "pending", userPubkey: details.userPubkey,
    inputMint: details.inputMint, remainingInputAmount: details.inputAmount, initialInputAmount: details.inputAmount,
    outputMint: details.outputMint, triggerMint: details.triggerMint, expiresAt: details.expiresAt,
    createdAt: details.now, updatedAt: details.now, events: [],
  };
  if (intent.mode === "oco") return limitOrderPayload(intent, shared);
  if (intent.mode === "tsl") {
    return {
      ...shared, orderType: "single", triggerCondition: intent.triggerCondition,
      triggerPriceUsd: details.trailingStopPriceUsd ?? 0, trailingBps: intent.trailingBps,
      ...(details.trailingHighWatermark && { highWatermark: details.trailingHighWatermark }),
      ...(intent.slSlippageBps !== undefined && { slippageBps: intent.slSlippageBps }), fillPercent: 0,
    };
  }
  return { ...limitOrderPayload(intent, shared), fillPercent: 0 };
}
