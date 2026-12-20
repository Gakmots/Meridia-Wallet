import { mergeClasses } from "../vendor/classes.js";
import { className, spread } from "../runtime/dom-properties.js";
import { insert } from "../runtime/dom-slots.js";
import { createComponent, createMemo, createRenderEffect, For, Match, mergeProps, Show, Switch } from "../runtime/solid-reactivity.js";

export const displaySymbols = { MINUS: "−", DASH: "−", STAR: "∗" };
export const balanceMask = displaySymbols.STAR.repeat(4);
const twoDecimals = { minimumFractionDigits: 2, maximumFractionDigits: 2 };
const fiveSignificantDigits = { minimumSignificantDigits: 5, maximumSignificantDigits: 5 };
const digits = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

function textSpan(content) {
  const span = document.createElement("span");
  insert(span, content);
  return span;
}

function RollingDigits(props) {
  const offsets = createMemo(() => Array.from({ length: props.text.length }, (_, index) => props.text.length - index));
  const container = document.createElement("span");
  container.className = "relative inline-block whitespace-nowrap [font-variant-numeric:tabular-nums]";
  const placeholder = textSpan(() => props.text);
  placeholder.className = "text-transparent";
  const overlay = document.createElement("span");
  overlay.className = "pointer-events-none absolute inset-0 select-none";
  container.append(placeholder, overlay);

  insert(overlay, createComponent(For, {
    get each() { return offsets(); },
    children: position => {
      const character = () => props.text.at(-position) ?? "";
      return createComponent(Show, {
        get when() { return /\d/.test(character()); },
        get fallback() { return textSpan(character); },
        get children() {
          const digit = document.createElement("span");
          digit.className = "relative inline-block overflow-hidden align-bottom";
          const reference = textSpan(character);
          reference.className = "invisible";
          const column = document.createElement("span");
          digit.append(reference, column);
          insert(column, createComponent(For, {
            each: digits,
            children: value => {
              const entry = textSpan(value);
              entry.className = "inline-block w-full";
              return entry;
            },
          }));
          createRenderEffect(() => {
            className(column, mergeClasses("absolute inset-x-0 top-0 whitespace-normal", {
              "transition-transform duration-500 ease-out motion-reduce:transition-none": props.animate,
            }));
            column.style.setProperty("transform", `translateY(-${Number(character()) * 10}%)`);
          });
          return digit;
        },
      });
    },
  }));
  return container;
}

export function BalanceAmount(props) {
  const formatted = createMemo(() => props.value.toLocaleString(
    "en-US", props.override || (props.value < 10 ? fiveSignificantDigits : twoDecimals),
  ));
  const parts = createMemo(() => formatted().split("."));
  function renderDigits(text) {
    return createComponent(Show, {
      get when() { return props.rolling; },
      get fallback() { return text(); },
      get children() {
        return createComponent(RollingDigits, {
          get text() { return text(); },
          get animate() { return props.rolling === "animate"; },
        });
      },
    });
  }

  return createComponent(Switch, {
    get children() {
      return [
        createComponent(Match, {
          get when() { return props.value === 0 && props.showZero && !props.rolling; },
          get children() {
            const span = document.createElement("span");
            const zero = document.createTextNode("0");
            const fraction = textSpan(".00");
            span.append(zero, fraction);
            spread(span, props, false, true);
            insert(span, () => props.prefix, zero);
            insert(span, () => props.suffix, null);
            createRenderEffect(() => className(fraction, props.fractionClass));
            return span;
          },
        }),
        createComponent(Match, {
          get when() { return props.value === 0 && !props.showZero; },
          get children() {
            const span = document.createElement("span");
            spread(span, props, false, true);
            insert(span, displaySymbols.DASH);
            return span;
          },
        }),
        createComponent(Match, {
          get when() { return props.value !== 0 || props.rolling; },
          get children() {
            const span = document.createElement("span");
            spread(span, props, false, true);
            insert(span, () => props.prefix, null);
            insert(span, createComponent(Show, {
              get when() { return Boolean(props.fractionClass) && parts()[1]; },
              get fallback() { return renderDigits(formatted); },
              get children() {
                const fraction = document.createElement("span");
                fraction.textContent = ".";
                insert(fraction, renderDigits(() => parts()[1]), null);
                createRenderEffect(() => className(fraction, props.fractionClass));
                return [renderDigits(() => parts()[0]), fraction];
              },
            }), null);
            insert(span, () => props.suffix, null);
            return span;
          },
        }),
      ];
    },
  });
}

function amountSign(value) {
  return value >= 0 ? "+" : displaySymbols.MINUS;
}

export function ChangeAmount(props) {
  const span = document.createElement("span");
  spread(span, mergeProps(props, {
    get class() {
      return mergeClasses({ "text-green-400": props.value > 0, "text-red-400": props.value < 0 }, props.class);
    },
  }), false, true);
  insert(span, () => {
    const amount = Math.abs(props.value).toLocaleString("en-US", props.override ?? twoDecimals);
    return `${amountSign(props.value)}${props.prefix ?? ""}${amount}${props.suffix ?? ""}`;
  });
  return span;
}

export function Percentage(props) {
  const span = document.createElement("span");
  spread(span, mergeProps(props, {
    get class() {
      return mergeClasses("px-1 rounded", {
        hidden: props.value === 0,
        "text-green-400 bg-green-400/5": props.value > 0,
        "text-red-400 bg-red-400/5": props.value < 0,
        "bg-transparent px-0": props.hideBackground,
      }, props.class);
    },
  }), false, true);
  insert(span, () => {
    const magnitude = Math.abs(props.value);
    const formatted = magnitude < 1000 ? `${magnitude.toFixed(2)}%` : `${Math.round(magnitude / 100)}x`;
    return `${props.prefix ?? ""}${amountSign(props.value)}${formatted}${props.suffix ?? ""}`;
  });
  return span;
}
