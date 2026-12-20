import { html, nothing } from "../vendor/lit-html.js";
import { createComponent, createMemo, createSignal, For } from "../runtime/solid-reactivity.js";
import { legacyView } from "../runtime/legacy-view.js";
import { renderView } from "../runtime/render-view.js";
import { bracketIssue, formatPriceInput, maximumTrailingPct, minimumTrailingPct, parsePositivePrice, parseTrailingPct } from "./limit-order-options.js";
import { isTrailingOrder } from "./order-presentation.js";
import { tradeErrorMessage } from "./trade-errors.js";

export function orderEditFields(order) {
  const entry = {
    price: "triggerPriceUsd", slippage: "slippageBps",
    label: order.orderType === "single" ? "Trigger price" : "Entry trigger",
    slippageLabel: order.orderType === "single" ? "Slippage" : "Entry slippage",
  };
  const bracket = [
    { price: "tpPriceUsd", slippage: "tpSlippageBps", label: "Take profit", slippageLabel: "TP slippage" },
    { price: "slPriceUsd", slippage: "slSlippageBps", label: "Stop loss", slippageLabel: "SL slippage" },
  ];
  if (isTrailingOrder(order)) return [{ ...entry, price: "trailingBps", label: "Trailing stop", trailing: true }];
  if (order.orderType === "single") return [entry];
  return order.orderType === "oco" ? bracket : [entry, ...bracket];
}

function priceFromDraft(field, value) {
  if (!field.trailing) return parsePositivePrice(value);
  const percent = parseTrailingPct(value);
  return percent === null ? null : Math.round(percent * 100);
}

export function orderEditPayload(order, draft) {
  const fields = orderEditFields(order);
  const payload = { orderType: order.orderType };
  let changed = false;
  for (const field of fields) {
    const price = priceFromDraft(field, draft[field.price]);
    const slippage = draft[field.slippage];
    if (price === null || (order[field.slippage] !== undefined && slippage === null)) return null;
    payload[field.price] = price;
    if (slippage !== null) payload[field.slippage] = slippage;
    if (price !== order[field.price] || slippage !== (order[field.slippage] ?? null)) changed = true;
  }
  if (!changed) return null;
  if (order.orderType !== "single" && bracketIssue({
    kind: order.orderType, tp: payload.tpPriceUsd, sl: payload.slPriceUsd, entry: payload.triggerPriceUsd,
  }) !== null) return null;
  return payload;
}

export function createPriceOrderEditor({ NumberInput, useTriggerSession, usePriceOrders, useToast, updateOrder }) {
  return function PriceOrderEditor(props) {
    const { callWithAuthRetry } = useTriggerSession();
    const { query } = usePriceOrders();
    const toast = useToast();
    const order = props.order;
    const fields = orderEditFields(order);
    const [draft, setDraft] = createSignal(Object.fromEntries(fields.flatMap(field => [
      [field.price, formatPriceInput(field.trailing ? order[field.price] / 100 : order[field.price])],
      [field.slippage, order[field.slippage] ?? null],
    ])));
    const [saving, setSaving] = createSignal(false);
    const payload = createMemo(() => orderEditPayload(props.order, draft()));
    const patch = (key, value) => setDraft(previous => ({ ...previous, [key]: value }));
    const notice = (success, message) => {
      const icon = document.createElement("div");
      icon.className = success ? "i-tabler:check size-5 flex-none text-green-400" : "i-tabler:alert-circle size-5 flex-none text-red-400";
      toast.show({ ...(success ? {} : { tone: "error" }), icon, message });
    };

    async function save() {
      const body = payload();
      if (!body || saving()) return;
      setSaving(true);
      try {
        await callWithAuthRetry(token => updateOrder(order.id, body, token));
        await query.refetch();
        notice(true, "Order updated");
        props.onExitEdit();
      } catch (error) {
        notice(false, ["Failed to update order: ", await tradeErrorMessage(error)]);
      } finally {
        setSaving(false);
      }
    }
    const editors = createComponent(For, {
      each: fields,
      children: field => {
        const fieldNode = document.createElement("div");
        fieldNode.className = "space-y-1";
        const setInput = value => patch(field.price, value ?? "");
        const input = createComponent(NumberInput, {
          class: field.trailing ? "w-full bg-transparent text-base font-semibold outline-none"
            : "w-full rounded-lg bg-zinc-800 px-3 py-2 text-base font-semibold outline-none",
          placeholder: field.trailing ? String(minimumTrailingPct) : "0.00",
          get input() { return draft()[field.price]; }, setInput, onValue: setInput,
          max: field.trailing ? maximumTrailingPct : undefined, maxDecimals: field.trailing ? 2 : undefined,
          get disabled() { return saving(); },
        });
        return renderView(fieldNode, () => html`
          <div class="flex items-center justify-between text-xs"><span class="text-zinc-500">${field.label}</span>
            <span class="text-zinc-500">Current: ${field.trailing ? `${formatPriceInput(order.trailingBps / 100)}%` : `$${formatPriceInput(order[field.price])}`}</span></div>
          ${field.trailing ? html`<div class="flex items-center rounded bg-zinc-800 px-3 py-2"><span class="text-sm text-zinc-500">%</span>${legacyView(input)}</div>` : legacyView(input)}
          ${field.trailing && draft()[field.price].trim() && parseTrailingPct(draft()[field.price]) === null
            ? html`<div class="text-xs text-yellow-400">Must be between ${minimumTrailingPct}% and ${maximumTrailingPct}%.</div>` : nothing}
          <div class="flex items-center justify-between gap-2"><span class="text-xs text-zinc-500">${field.slippageLabel}</span>
            <div class="flex gap-1">${[50, 100, 500, 2_000].map(bps => html`<button type="button"
              class="transition-100 cursor-pointer rounded px-2 py-0.5 text-xs font-semibold ${draft()[field.slippage] === bps ? "bg-primary-200 text-zinc-950" : "bg-zinc-800 text-zinc-400 hover:text-zinc-100"}"
              ?disabled=${saving()} @click=${() => patch(field.slippage, bps)}>${bps / 100}%</button>`)}</div></div>`);
      },
    });
    const fieldsView = document.createElement("div");
    fieldsView.className = "space-y-3 py-1";
    renderView(fieldsView, () => legacyView(editors()));
    const actions = document.createElement("div");
    actions.className = "contents";
    renderView(actions, () => html`
      <div class="flex gap-2"><button class="transition-100 flex-1 cursor-pointer rounded-full bg-zinc-800 py-2.5 font-semibold text-zinc-100 hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-50"
        ?disabled=${saving()} @click=${props.onExitEdit}>Cancel Edit</button>
        <button class="bg-primary-200 hover:bg-primary-200/90 transition-100 flex-1 cursor-pointer rounded-full py-2.5 font-semibold text-zinc-950 disabled:cursor-not-allowed disabled:opacity-50"
          ?disabled=${saving() || !payload()} @click=${save}>${saving() ? "Saving…" : "Save Edit"}</button></div>`);
    return { fields: fieldsView, actions };
  };
}
