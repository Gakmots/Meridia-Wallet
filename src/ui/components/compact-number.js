import { html } from "../vendor/lit-html.js";
import { renderAmount } from "./amount-display.js";
import { formatLargeNumbers } from "./amount-format.js";

function fractionalDigits(amount, maxDigits) {
  const text = amount.toLocaleString("en-US", { minimumSignificantDigits: 1, maximumSignificantDigits: maxDigits });
  let zeros = 0;
  for (let index = 2; text[index] === "0"; index++) zeros++;

  return html`0.0<sub class=${zeros <= 1 ? "hidden" : ""}>${zeros}</sub>${text.slice(2 + zeros)}`;
}

export function CompactNumber(props) {
  return renderAmount(props, value => {
    if (value === 0) return "0.00";
    const magnitude = Math.abs(value);
    if (magnitude < 0.01) return fractionalDigits(magnitude, props.type === "long" ? 5 : 3);
    if (props.type !== "long") return formatLargeNumbers(magnitude, "float");
    if (magnitude < 10) return magnitude.toLocaleString("en-US", { minimumSignificantDigits: 3, maximumSignificantDigits: 5 });
    return magnitude.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  });
}
