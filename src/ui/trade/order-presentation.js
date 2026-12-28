import { dateLocale, t } from "../i18n/index.js";
import { html, nothing } from "../vendor/lit-html.js";
import { createComponent } from "../runtime/solid-reactivity.js";
import { renderView, resolveView } from "../runtime/render-view.js";
import { marketSide, tradeSide } from "./limit-order-options.js";
import { orderActions } from "./order-list.js";

export function isTrailingOrder(order) {
  return order.orderType === "single" && order.trailingBps != null;
}

export function trailingWatermark(order) {
  return order.triggerCondition === "below" ? order.highWatermark : order.lowWatermark;
}

export function orderFill(order) {
  return order.orderType === "oco" ? Math.max(order.tpFillPercent ?? 0, order.slFillPercent ?? 0) : order.fillPercent ?? 0;
}

export function canCancelOrder(state, recurring) {
  return recurring ? ["active", "pending", "executing"].includes(state) : ["pending", "open"].includes(state);
}

export function formatOrderDuration(seconds, width = "short") {
  const short = width === "short";
  if (seconds < 60) return short ? t`${seconds}s` : t`${seconds} seconds`;
  if (seconds < 3_600) {
    const minutes = Math.round(seconds / 60);
    return short ? t`${minutes}m` : t`${minutes} minutes`;
  }
  if (seconds < 86_400) {
    const hours = Math.round(seconds / 3_600);
    return short ? t`${hours}h` : t`${hours} hours`;
  }
  const days = Math.round(seconds / 86_400);
  return short ? t`${days}d` : t`${days} days`;
}

export function triggerLabel(condition) {
  return condition === "above" || condition === "below" ? t(condition) : condition;
}

export function formatOrderTimestamp(value) {
  if (!Number.isFinite(value) || value <= 0) return "—";
  return new Date(value).toLocaleString(dateLocale, {
    month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit",
  });
}

const orderStates = new Set(["active", "pending", "executing", "open", "filled", "completed", "cancelled", "expired", "failed", "pending_withdraw"]);

export function orderStatus(state) {
  const label = state.replaceAll("_", " ");
  const color = ["filled", "completed"].includes(state) ? "bg-green-900/40 text-green-300"
    : ["cancelled", "expired", "failed"].includes(state) ? "bg-zinc-800 text-zinc-400" : "bg-primary-200/15 text-primary-200";
  return html`<span class="inline-flex items-center gap-1.5 text-xs font-medium px-2 py-0.5 rounded-full capitalize ${color}">
    <span class="size-1.5 rounded-full bg-current"></span>${orderStates.has(state) ? t(label) : label}</span>`;
}

export function createOrderAmount({ fromChainAmount, props, field }) {
  return () => {
    const token = props.lookupFor(props.order.inputMint);
    return token ? Number(fromChainAmount(props.order[field], token.decimals, token.scaledUiMultiplier)) : null;
  };
}

function timeRemaining(expiry) {
  if (!Number.isFinite(expiry) || expiry <= 0) return t("no expiry");
  const remaining = Math.max(0, Math.floor((expiry - Date.now()) / 1_000));
  return remaining ? t`expires in ${formatOrderDuration(remaining)}` : t("expired");
}

export function createOrderCards({ Image, Amount, useAmounts, nativeMint, quoteMints }) {
  function card(props, recurring) {
    const { fromChainAmount } = useAmounts();
    const inputMint = () => props.order.inputMint;
    const outputMint = () => props.order.outputMint;
    const state = () => recurring ? props.order.displayState : props.order.orderState;
    const amount = createOrderAmount({ fromChainAmount, props, field: recurring ? "inputAmountRemaining" : "initialInputAmount" });
    const value = createComponent(Amount, { type: "compact", get value() { return amount() ?? 0; } });
    const from = createComponent(Image, { class: "size-7 ring-2 ring-zinc-900", get src() { return props.lookupFor(inputMint())?.icon; } });
    const to = createComponent(Image, { class: "-ml-2 size-7 ring-2 ring-zinc-900", get src() { return props.lookupFor(outputMint())?.icon; } });
    const price = (field, type) => createComponent(Amount, { prefix: "$", type, get value() { return props.order[field] ?? 0; } });
    const triggerPrice = price("triggerPriceUsd", "long");
    const entryPrice = price("triggerPriceUsd", "compact");
    const takeProfit = price("tpPriceUsd", "compact");
    const stopLoss = price("slPriceUsd", "compact");
    const watermark = createComponent(Amount, { prefix: "$", type: "compact", get value() { return trailingWatermark(props.order) ?? 0; } });

    function subtitle() {
      const order = props.order;
      if (recurring) return html`${order.roundsFilled} / ${order.numberOfRounds} ${t("filled")}`;
      if (isTrailingOrder(order)) return html`${t("Trailing SL · Trail")} ${order.trailingBps / 100}%
        ${trailingWatermark(order) != null ? html` · ${order.triggerCondition === "below" ? t("Peak") : t("Trough")} ${resolveView(watermark)}` : nothing}`;
      if (order.orderType === "oco") return html`TP ${resolveView(takeProfit)} ${t("· SL")} ${resolveView(stopLoss)}`;
      if (order.orderType === "otoco") return html`${t("Entry")} ${triggerLabel(order.triggerCondition)} ${resolveView(entryPrice)}`;
      return html`${props.symbolFor(order.triggerMint)} ${triggerLabel(order.triggerCondition)} ${resolveView(triggerPrice)}`;
    }

    const root = document.createElement("div");
    root.className = "overflow-hidden rounded-xl bg-zinc-900 ring-1 ring-zinc-800";
    return renderView(root, () => {
      const fill = Math.max(0, Math.min(1, orderFill(props.order))) * 100;
      const sell = marketSide(inputMint(), outputMint(), nativeMint, quoteMints) === tradeSide.SELL;
      const input = props.symbolFor(inputMint());
      const output = props.symbolFor(outputMint());
      const canCancel = canCancelOrder(state(), recurring);
      const withdraw = state() === "pending_withdraw";
      const action = withdraw ? "withdraw" : "cancel";
      return html`<button type="button" class="transition-100 w-full cursor-pointer space-y-2 p-3 text-left hover:bg-zinc-800/40" @click=${props.onClick}>
        <div class="flex items-center justify-between gap-3">${orderStatus(state())}<div class="flex flex-none items-center gap-2">
          <div class="h-1 w-16 overflow-hidden rounded-full bg-zinc-800"><div class="bg-primary-200 transition-100 h-full" style=${`width:${fill}%`}></div></div>
          <span class="w-8 text-right text-xs text-zinc-400 tabular-nums">${Math.round(fill)}%</span></div></div>
        <div class="flex items-center gap-3"><div class="flex flex-none items-center">${resolveView(from)}${resolveView(to)}</div>
          <div class="min-w-0 flex-1"><div class="truncate text-sm font-medium">
            <span class=${sell ? "text-red-400" : "text-emerald-400"}>${sell ? t("Sell") : t("Buy")} ${sell ? input : output}</span>
            <span class="text-zinc-400">${sell ? "for" : "with"} ${sell ? output : input}</span></div>
            <div class="truncate text-xs text-zinc-500">${subtitle()}</div></div>
          <div class="flex-none text-right">${amount() !== null ? html`<div class="flex justify-end gap-1 text-sm font-medium text-zinc-100">${resolveView(value)}<span class="max-w-24 truncate">${input}</span></div>
            ${recurring ? html`<div class="text-xs text-zinc-500">${t("remaining")}</div>` : nothing}` : nothing}</div></div>
        </button>
        <div class="flex items-center justify-between gap-3 border-t border-zinc-800 bg-zinc-950/40 px-3 py-2">
          <div class="flex items-center gap-1.5 text-xs text-zinc-500"><div class="i-tabler:clock size-3.5"></div>
            ${recurring ? t`every ${formatOrderDuration(props.order.intervalSeconds)}` : timeRemaining(props.order.expiresAt)}</div>
          <div class="flex items-center gap-3">
            ${canCancel || withdraw ? html`<button type="button" class="transition-100 cursor-pointer text-xs font-medium text-zinc-400 ${withdraw ? "hover:text-amber-300" : "hover:text-red-400"} disabled:cursor-not-allowed disabled:opacity-50"
              ?disabled=${props.isSubmitting} @click=${event => { event.stopPropagation(); props.onAction(action); }}>
              ${props.isSubmitting ? orderActions[action].pending : orderActions[action].button}</button>` : nothing}
            ${!recurring && canCancel && props.onEdit ? html`<button type="button" class="hover:text-primary-200 transition-100 flex cursor-pointer items-center gap-1 text-xs font-medium text-zinc-400"
              @click=${event => { event.stopPropagation(); props.onEdit(); }}><div class="i-tabler:pencil size-3.5"></div>${t("Edit")}</button>` : nothing}
          </div></div>`;
    });
  }

  return {
    PriceOrderCard: props => card(props, false),
    RecurringOrderCard: props => card(props, true),
  };
}
