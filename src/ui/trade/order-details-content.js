import { t } from "../i18n/index.js";
import { html, nothing } from "../vendor/lit-html.js";
import { createComponent, createMemo, For, on } from "../runtime/solid-reactivity.js";
import { renderView, resolveView } from "../runtime/render-view.js";
import { canCancelOrder, createOrderAmount, formatOrderDuration, formatOrderTimestamp, isTrailingOrder, orderFill, orderStatus, trailingWatermark, triggerLabel } from "./order-presentation.js";
import { createPriceOrderEditor } from "./order-edit.js";
import { formatSlippage } from "./limit-order-controls.js";
import { orderActions } from "./order-list.js";

function row(label, value) {
  return html`<div class="flex items-start justify-between gap-3 text-sm"><div class="flex-none text-zinc-500">${label}</div>
    <div class="min-w-0 truncate text-right text-zinc-100">${resolveView(value)}</div></div>`;
}

function priceRows({ order, trigger, tp, sl, watermark }) {
  const bracket = [
    row(t("Take profit"), tp), row(t("TP slippage"), formatSlippage(order.tpSlippageBps)),
    row(t("Stop loss"), sl), row(t("SL slippage"), formatSlippage(order.slSlippageBps)),
  ];
  if (order.orderType === "oco") return bracket;
  if (order.orderType === "otoco") return [row(t`Entry (${triggerLabel(order.triggerCondition)})`, trigger), row(t("Entry slippage"), formatSlippage(order.slippageBps)), ...bracket];
  const entry = row(t`Trigger (${triggerLabel(order.triggerCondition)})`, trigger);
  if (!isTrailingOrder(order)) return [entry, row(t("Slippage"), formatSlippage(order.slippageBps))];
  return [row(t("Trail"), `${order.trailingBps / 100}%`), entry,
    trailingWatermark(order) != null ? row(order.triggerCondition === "below" ? t("Peak") : t("Trough"), watermark) : nothing,
    row(t("Slippage"), formatSlippage(order.slippageBps))];
}

function cancelButton(props, state, recurring) {
  const withdraw = state === "pending_withdraw";
  if (!withdraw && !canCancelOrder(state, recurring)) return nothing;
  const action = withdraw ? "withdraw" : "cancel";
  const style = withdraw ? "bg-amber-400 hover:bg-amber-300 text-zinc-950" : "bg-red-500/90 hover:bg-red-500 text-zinc-50";
  const title = props.isSubmitting ? orderActions[action].pending : withdraw ? t("Withdraw") : t("Cancel order");
  return html`<button
    class="${recurring ? "" : "flex-1"} cursor-pointer rounded-full font-semibold py-2.5 transition-100 disabled:opacity-50 disabled:cursor-not-allowed ${style}"
    ?disabled=${props.isSubmitting} @click=${() => props.onAction(action)}>${title}</button>`;
}

export function createOrderDetailsContent({ Amount, ShortAddress, NumberInput, useAmounts, useBlockExplorer, useTriggerSession, usePriceOrders, useToast, updateOrder }) {
  const editor = createPriceOrderEditor({ NumberInput, useTriggerSession, usePriceOrders, useToast, updateOrder });

  function content(props, recurring) {
    const { fromChainAmount } = useAmounts();
    const { selectedExplorer } = useBlockExplorer();
    const state = () => recurring ? props.order.displayState : props.order.orderState;
    const fieldAmount = field => createOrderAmount({ props, field, fromChainAmount });
    const deposit = fieldAmount(recurring ? "inputAmountInitial" : "initialInputAmount");
    const remaining = fieldAmount(recurring ? "inputAmountRemaining" : "remainingInputAmount");
    const symbol = () => props.symbolFor(props.order.inputMint);
    const amount = (read, type = "compact", prefix) => createComponent(Amount, { type, prefix, get value() { return read() ?? 0; } });
    const deposited = amount(deposit);
    const left = amount(remaining);
    const filled = amount(() => (deposit() ?? 0) - (remaining() ?? 0));
    const price = field => amount(() => props.order[field], "long", "$");
    const trigger = price("triggerPriceUsd");
    const tp = price("tpPriceUsd");
    const sl = price("slPriceUsd");
    const watermark = amount(() => trailingWatermark(props.order), "long", "$");
    const id = createComponent(ShortAddress, {
      get address() { return props.order.id; }, startLength: 6, copyOnTriggerClick: true,
      class: "cursor-pointer border-b border-dashed border-zinc-500 font-mono text-xs",
    });
    const editing = createMemo(on(
      [() => !recurring && !!props.isEditing, () => props.order.id],
      ([active]) => active ? editor(props) : null,
    ));

    const events = createComponent(For, {
      get each() { return recurring ? [] : props.order.events; },
      children: event => {
        const tx = event.txSignature ? createComponent(ShortAddress, {
          get address() { return event.txSignature; }, class: "border-b border-dashed group-hover:border-solid",
        }) : undefined;
        const item = document.createElement("li");
        item.className = "flex items-center justify-between gap-2 text-xs";
        return renderView(item, () => html`<div class="text-zinc-300 capitalize">${event.type}</div>
          ${event.txSignature ? html`<a target="_blank" rel="noopener noreferrer" class="text-primary-200 group flex items-center gap-1"
            href=${selectedExplorer().links({ type: "tx", value: event.txSignature })}>${resolveView(tx)}<div class="i-tabler:external-link size-3"></div></a>`
            : html`<span class="text-zinc-500">${event.timestamp ? formatOrderTimestamp(event.timestamp) : "—"}</span>`}`);
      },
    });
    const element = document.createElement("div");
    element.className = "mt-4 flex flex-1 flex-col gap-4 overflow-hidden";
    return renderView(element, () => {
      const order = props.order;
      const edit = editing();
      const label = recurring ? "DCA" : isTrailingOrder(order) ? t("Trailing Stop Loss")
        : order.orderType === "single" ? t("Limit") : order.orderType.toUpperCase();
      const tokenAmount = (value, display) => value === null ? "—" : html`${resolveView(display)} ${symbol()}`;
      const parsedNextFill = Date.parse(order.nextFillAt);
      const parsedCreated = Date.parse(order.createdAt);
      return html`<div class="flex-1 space-y-4 overflow-y-auto px-1">
        <div class="flex items-center justify-between gap-3"><div class="flex min-w-0 items-center gap-2 text-base font-semibold text-zinc-100">
          <span class="max-w-32 truncate">${symbol()}</span><span class="flex-none">→</span>
          <span class="max-w-32 truncate">${props.symbolFor(order.outputMint)}</span></div>${orderStatus(state())}</div>
        ${edit ? html`<div class="text-primary-200 bg-primary-200/10 ring-primary-200/30 rounded-lg px-3 py-2 text-xs ring-1">${t("You are in edit mode")}</div>` : nothing}
        <div class="space-y-2">${row(t("Order type"), label)}
          ${recurring ? [
            row(t("Interval"), formatOrderDuration(order.intervalSeconds)), row(t("Rounds"), `${order.roundsFilled} / ${order.numberOfRounds}`),
            row(t("Total deposit"), tokenAmount(deposit(), deposited)), row(t("Remaining"), tokenAmount(remaining(), left)),
            order.nextFillAt ? row(t("Next fill"), formatOrderTimestamp(parsedNextFill)) : nothing,
            row(t("Created"), formatOrderTimestamp(parsedCreated)),
          ] : [
            edit ? edit.fields : priceRows({ order, trigger, tp, sl, watermark }),
            row(t("Filled"), html`<div class="text-right"><div>${Math.round(orderFill(order) * 100)}%</div>
              ${remaining() !== null && deposit() !== null ? html`<div class="truncate text-xs text-zinc-500">${resolveView(filled)} / ${resolveView(deposited)} ${symbol()}</div>` : nothing}</div>`),
            row(t("Created"), formatOrderTimestamp(order.createdAt)), row(t("Expires"), formatOrderTimestamp(order.expiresAt)),
          ]}
          ${row(t("Order ID"), id)}
        </div>
        ${!recurring && order.events.length ? html`<div class="border-t border-zinc-800 pt-2">
          <div class="mb-2 text-xs font-semibold tracking-wide text-zinc-500 uppercase">${t("Transactions (")}${order.events.length})</div>
          <ul class="space-y-2">${resolveView(events())}</ul></div>` : nothing}
      </div>
      ${edit ? edit.actions : recurring ? cancelButton(props, state(), true) : html`<div class="flex gap-2">
        ${canCancelOrder(state(), false) ? html`<wa-button
          appearance="filled" class="flex-1"
          @click=${props.onEnterEdit}><div class="i-tabler:pencil size-4"></div>${t("Edit")}</wa-button>` : nothing}
        ${cancelButton(props, state(), false)}</div>`}`;
    });
  }

  return { PriceOrder: props => content(props, false), RecurringOrder: props => content(props, true) };
}
