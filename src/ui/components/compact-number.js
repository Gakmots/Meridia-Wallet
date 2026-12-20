import { spread } from "../runtime/dom-properties.js";
import { insert } from "../runtime/dom-slots.js";
import { createComponent, createMemo, Match, Switch } from "../runtime/solid-reactivity.js";
import { displaySymbols } from "./amount-display.js";
import { formatLargeNumbers } from "./amount-format.js";

function fractionalDigits(amount, maxDigits) {
  const text = amount.toLocaleString("en-US", { minimumSignificantDigits: 1, maximumSignificantDigits: maxDigits });
  let zeros = 0;
  for (let index = 2; text[index] === "0"; index++) zeros++;

  const subscript = document.createElement("sub");
  subscript.classList.toggle("hidden", zeros <= 1);
  insert(subscript, zeros);
  return ["0.0", subscript, () => text.slice(2 + zeros)];
}

export function CompactNumber(props) {
  const amount = createMemo(() => {
    const magnitude = Math.abs(props.value);
    if (magnitude < 0.01) return fractionalDigits(magnitude, props.type === "long" ? 5 : 3);
    if (props.type !== "long") return formatLargeNumbers(magnitude, "float");
    if (magnitude < 10) return magnitude.toLocaleString("en-US", { minimumSignificantDigits: 3, maximumSignificantDigits: 5 });
    return magnitude.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  });

  return createComponent(Switch, {
    get children() {
      return [
        createComponent(Match, {
          get when() { return props.value === 0 && props.showZero; },
          get children() {
            const span = document.createElement("span");
            const zero = document.createTextNode("0.00");
            span.append(zero);
            spread(span, props, false, true);
            insert(span, () => props.prefix, zero);
            insert(span, () => props.suffix, null);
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
          get when() { return props.value !== 0; },
          get children() {
            const span = document.createElement("span");
            spread(span, props, false, true);
            insert(span, () => props.prefix, null);
            insert(span, amount, null);
            insert(span, () => props.suffix, null);
            return span;
          },
        }),
      ];
    },
  });
}
