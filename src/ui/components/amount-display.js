import { mergeClasses } from "../vendor/classes.js";
import { spread } from "../runtime/dom-properties.js";
import { insert } from "../runtime/dom-slots.js";
import { renderView, resolveView } from "../runtime/render-view.js";
import { html, repeat } from "../vendor/lit-html.js";
import { mergeProps, splitProps } from "../runtime/solid-reactivity.js";

export const displaySymbols = { MINUS: "−", DASH: "−", STAR: "∗" };
export const balanceMask = displaySymbols.STAR.repeat(4);
const twoDecimals = { minimumFractionDigits: 2, maximumFractionDigits: 2 };
const fiveSignificantDigits = { minimumSignificantDigits: 5, maximumSignificantDigits: 5 };
const digits = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

function rollingDigits(text, animate) {
  const column = mergeClasses("absolute inset-x-0 top-0 whitespace-normal", {
    "transition-transform duration-500 ease-out motion-reduce:transition-none": animate,
  });
  // Anchor columns at the least significant digit so a new leading digit
  // doesn't reset the transforms of all the existing columns.
  const positions = Array.from({ length: text.length }, (_, index) => text.length - index);
  return html`<span class="relative inline-block whitespace-nowrap [font-variant-numeric:tabular-nums]"><span
    class="text-transparent">${text}</span><span class="pointer-events-none absolute inset-0 select-none" aria-hidden="true">${
      repeat(positions, offset => offset, offset => {
        const character = text.at(-offset);
        if (!/\d/.test(character)) return html`<span>${character}</span>`;
        return html`<span class="relative inline-block overflow-hidden align-bottom"><span
          class="invisible">${character}</span><span class=${column} style=${`transform:translateY(-${Number(character) * 10}%)`}>${
            digits.map(value => html`<span class="inline-block w-full">${value}</span>`)
          }</span></span>`;
      })
    }</span></span>`;
}

function amountSpan(props) {
  const span = document.createElement("span");
  const [, attributes] = splitProps(props, [
    "value", "showZero", "rolling", "override", "fractionClass", "type", "prefix", "suffix", "hideBackground",
  ]);
  spread(span, attributes, false, true);
  return span;
}

export function renderAmount(props, format) {
  return renderView(amountSpan(props), () => {
    if (props.value === 0 && !props.showZero) return displaySymbols.DASH;
    return html`${resolveView(props.prefix)}${format(props.value)}${resolveView(props.suffix)}`;
  });
}

export function BalanceAmount(props) {
  return renderAmount(props, value => {
    const options = props.override || (value < 10 ? fiveSignificantDigits : twoDecimals);
    const plainZero = value === 0 && !props.rolling;
    const text = plainZero ? "0.00" : value.toLocaleString("en-US", options);
    const display = part => props.rolling ? rollingDigits(part, props.rolling === "animate") : part;
    const [whole, fraction] = text.split(".");
    if (!fraction || (!props.fractionClass && !plainZero)) return display(text);
    return html`${display(whole)}<span class=${props.fractionClass ?? ""}>.${display(fraction)}</span>`;
  });
}

function amountSign(value) {
  return value >= 0 ? "+" : displaySymbols.MINUS;
}

export function ChangeAmount(props) {
  const span = amountSpan(mergeProps(props, {
    get class() {
      return mergeClasses({ "text-green-400": props.value > 0, "text-red-400": props.value < 0 }, props.class);
    },
  }));
  insert(span, () => {
    const amount = Math.abs(props.value).toLocaleString("en-US", props.override ?? twoDecimals);
    return `${amountSign(props.value)}${props.prefix ?? ""}${amount}${props.suffix ?? ""}`;
  });
  return span;
}

export function Percentage(props) {
  const span = amountSpan(mergeProps(props, {
    get class() {
      return mergeClasses("px-1 rounded", {
        hidden: props.value === 0,
        "text-green-400 bg-green-400/5": props.value > 0,
        "text-red-400 bg-red-400/5": props.value < 0,
        "bg-transparent px-0": props.hideBackground,
      }, props.class);
    },
  }));
  insert(span, () => {
    const magnitude = Math.abs(props.value);
    const formatted = magnitude < 1000 ? `${magnitude.toFixed(2)}%` : `${Math.round(magnitude / 100)}x`;
    return `${props.prefix ?? ""}${amountSign(props.value)}${formatted}${props.suffix ?? ""}`;
  });
  return span;
}
