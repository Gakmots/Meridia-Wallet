import { html, nothing } from "../vendor/lit-html.js";
import { createComponent, createSignal } from "../runtime/solid-reactivity.js";
import { legacyView } from "../runtime/legacy-view.js";
import { renderView } from "../runtime/render-view.js";
import { limitExpiry, limitExpiryLabels, limitOrderDetails } from "./limit-order-options.js";

const panelClass = "z-100 origin-top animate-[fadeInUp_120ms_ease-out] rounded-xl bg-zinc-900 py-1 shadow-xl ring-1 ring-zinc-700";
const itemClass = "transition-100 flex w-full cursor-pointer items-center justify-between gap-3 px-3 py-2.5 text-left hover:bg-zinc-800";
const controlClass = "group transition-100 flex w-full cursor-pointer items-center gap-2.5 rounded-xl bg-zinc-900 px-3 py-3 ring-1 ring-transparent hover:bg-zinc-800/70 hover:ring-zinc-800";
const presetClass = "transition-100 cursor-pointer rounded bg-zinc-800 px-2 py-1 text-xs text-zinc-400 hover:text-zinc-100";

function fragment(view) {
  const node = document.createElement("div");
  node.className = "contents";
  return renderView(node, view);
}

function optionIcon(name) {
  return html`<div class="transition-100 flex size-9 flex-none items-center justify-center rounded-lg bg-zinc-800 group-hover:bg-zinc-700/75">
    <div class="${name} size-4.5 text-zinc-300"></div></div>`;
}

export function formatSlippage(value) {
  return value == null ? "Auto" : `${value / 100}%`;
}

export function formatPercentInput(value) {
  return value === null || !Number.isFinite(value) ? "" : value.toFixed(2).replace(/\.?0+$/, "");
}

export function relativePriceControls(props) {
  const [editing, setEditing] = createSignal(null);
  function update(text) {
    if (text.trim() && Number.isFinite(Number(text))) props.apply(Number(text));
  }
  function commit() {
    const text = editing();
    setEditing(null);
    if (text !== null) update(text);
  }
  return fragment(() => html`${props.presets.map(percent => html`<button class=${presetClass} ?disabled=${props.disabled} @click=${() => props.apply(percent)}>
      ${percent > 0 ? "+" : ""}${percent}%</button>`)}
    <div class="flex items-center rounded bg-zinc-800"><input type="text" inputmode="decimal" autocomplete="off" spellcheck="false"
      class="w-10 bg-transparent px-1.5 py-1 text-right text-xs text-zinc-400 outline-none placeholder:text-zinc-600 focus:text-zinc-100"
      placeholder="±" .value=${editing() ?? formatPercentInput(props.value)} ?disabled=${props.disabled}
      @input=${event => { const text = event.currentTarget.value; setEditing(text); update(text); }} @blur=${commit}
      @keydown=${event => { if (event.key === "Enter") { event.preventDefault(); commit(); event.currentTarget.blur(); } }}>
      <span class="pr-1.5 text-xs text-zinc-500">%</span></div>`);
}

export function createLimitOrderControls({ Menu, NumberInput, Amount, useMetrics, orderTypeEvent }) {
  function menu({ style, openContent, choices, onSelect, panel, choiceContent, disabled = () => false }) {
    return createComponent(Menu.Root, {
      get children() {
        return [
          createComponent(Menu.Trigger, { class: style, get disabled() { return disabled(); }, get children() { return fragment(openContent); } }),
          createComponent(Menu.Portal, {
            get children() {
              return createComponent(Menu.Content, {
                class: `${panelClass} ${panel}`,
                get children() {
                  return choices.map(value => createComponent(Menu.Item, {
                    as: "button", class: itemClass, onSelect: () => onSelect(value),
                    get children() { return fragment(() => choiceContent(value)); },
                  }));
                },
              });
            },
          }),
        ];
      },
    });
  }

  function OrderTypeMenu({ order }) {
    const { sendEvent } = useMetrics();
    return menu({
      style: controlClass, panel: "w-[calc(100vw-2rem)] max-w-sm", choices: Object.keys(limitOrderDetails),
      onSelect(value) {
        if (value !== order.orderType()) sendEvent(orderTypeEvent, { order_type: value });
        order.setOrderType(value);
      },
      openContent() {
        const value = limitOrderDetails[order.orderType()];
        return html`${optionIcon(value.icon)}<div class="min-w-0 flex-1 text-left">
          <div class="text-[9px] font-medium tracking-wide text-zinc-500 uppercase">Order type</div>
          <div class="truncate font-semibold text-zinc-100">${value.name}</div></div>
          <div class="i-tabler:chevron-down size-5 flex-none text-zinc-400"></div>`;
      },
      choiceContent(value) {
        const choice = limitOrderDetails[value];
        return html`${optionIcon(choice.icon)}<div class="flex min-w-0 flex-1 flex-col items-start">
          <span class="font-semibold ${value === order.orderType() ? "text-primary-200" : "text-zinc-100"}">${choice.menuLabel}</span>
          <span class="text-xs leading-tight text-zinc-500">${choice.description}</span></div>`;
      },
    });
  }

  function ExpiryMenu({ order }) {
    return menu({
      style: `${controlClass} disabled:cursor-not-allowed disabled:opacity-50`, panel: "w-[var(--kb-popper-anchor-width)]",
      disabled: order.isSubmitting, choices: Object.values(limitExpiry), onSelect: order.setExpiry,
      openContent: () => html`${optionIcon("i-tabler:clock")}<div class="min-w-0 flex-1 text-left">
        <div class="text-[9px] font-medium tracking-wide text-zinc-500 uppercase">Expiry</div>
        <div class="truncate font-semibold text-zinc-100">${order.expiry() === limitExpiry.TEN_MINUTES ? "10 Min" : limitExpiryLabels[order.expiry()]}</div></div>
        <div class="i-tabler:chevron-down size-5 flex-none text-zinc-400"></div>`,
      choiceContent: value => html`<span class="font-semibold ${value === order.expiry() ? "text-primary-200" : "text-zinc-100"}">${limitExpiryLabels[value]}</span>`,
    });
  }

  function SlippageMenu(props) {
    const dropdown = menu({
      style: "transition-100 focus:ring-primary-200 flex h-7 w-16 flex-none cursor-pointer items-center justify-between gap-1 rounded-lg bg-zinc-800 pr-1.5 pl-2.5 font-medium text-zinc-100 outline-none hover:bg-zinc-700 focus:ring-1 disabled:cursor-not-allowed disabled:opacity-50",
      panel: "w-[var(--kb-popper-anchor-width)]", choices: [50, 100, 500, 2_000], onSelect: value => props.setValue(value),
      disabled: () => props.disabled,
      openContent: () => html`<span>${formatSlippage(props.value)}</span><div class="i-tabler:chevron-down size-4 flex-none text-zinc-400"></div>`,
      choiceContent: value => html`<span class=${value === props.value ? "text-primary-200" : "text-zinc-100"}>${formatSlippage(value)}</span>`,
    });
    const root = document.createElement("div");
    root.className = "flex w-[7.75rem] flex-none items-center justify-end gap-1 text-xs text-zinc-500";
    return renderView(root, () => html`<span>Slippage:</span>${legacyView(dropdown)}`);
  }

  function BracketPrice(props) {
    const field = createComponent(NumberInput, {
      class: "w-full bg-transparent text-right text-2xl font-semibold outline-none", placeholder: "0.00",
      get input() { return props.input; }, get setInput() { return props.setInput; }, onValue: value => props.setInput(value ?? ""),
      max: 1e17, maxDecimals: 10, onFocus() { if (!props.input) props.onFocusSeed(); }, get disabled() { return props.disabled; },
    });
    const reference = createComponent(Amount, {
      type: "long", prefix: "$", showZero: true, get value() { return props.referenceValue ?? 0; },
    });
    const relative = relativePriceControls({
      get value() {
        const base = props.referenceValue;
        const value = Number(props.input);
        return base && Number.isFinite(value) && value > 0 ? (value - base) / base * 100 : null;
      },
      apply: props.applyPercent, get presets() { return props.presets; }, get disabled() { return props.disabled; },
    });
    const root = document.createElement("div");
    root.className = "space-y-3 rounded-xl bg-zinc-900 p-4";
    return renderView(root, () => html`
      <div class="flex min-h-7 items-center justify-between gap-2">
        <div class="flex min-w-0 items-center gap-1.5 text-sm text-zinc-300">
          <div class="size-4 flex-none ${props.direction === "up" ? "i-tabler:arrow-up text-primary-200" : "i-tabler:arrow-down text-red-400"}"></div>
          <span class="flex-none whitespace-nowrap">${props.title}</span><span class="truncate text-zinc-500">${props.assetSymbol}</span>
          ${props.onFlip ? html`<button class="transition-100 flex flex-none cursor-pointer items-center text-zinc-400 hover:text-zinc-100"
            title="Trigger on the other token" ?disabled=${props.disabled} @click=${props.onFlip}><div class="i-tabler:arrows-left-right size-4"></div></button>` : nothing}
        </div>
        ${props.slippageControl ? legacyView(props.slippageControl) : html`<div class="flex w-[7.75rem] flex-none items-center justify-end gap-1 text-xs text-zinc-500">
          <span>Slippage:</span><span class="font-medium text-zinc-300">${props.slippageLabel}</span></div>`}
      </div>
      ${legacyView(field)}
      <div class="flex items-center justify-between gap-2 text-xs text-zinc-500">
        <div class="flex flex-none items-baseline gap-2"><span>${props.referenceLabel}:</span><span class="text-sm text-zinc-300">${legacyView(reference)}</span></div>
        <div class="flex items-center gap-1">${relative}</div>
      </div>`);
  }

  return { OrderTypeMenu, ExpiryMenu, SlippageMenu, BracketPrice };
}
