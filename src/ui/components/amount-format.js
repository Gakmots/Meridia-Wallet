import { validDecimal } from "./decimal-input.js";
import { displaySymbols } from "./amount-display.js";

const units = [
  [1e15, "Q"], [1e12, "T"], [1e9, "B"], [1e6, "M"], [1e3, "K"],
];
const threeSignificantDigits = { minimumSignificantDigits: 3, maximumSignificantDigits: 3 };
const integersOnly = { maximumFractionDigits: 0 };

function removeInsignificantZeros(text) {
  if (text === "") return "";
  if (Number(text) === 0) return "0";

  let start = 0;
  while (start < text.length && text[start] === "0" && text[start + 1] !== ".") start++;

  let end = text.length - 1;
  if (text.includes(".")) {
    while (end >= 0 && (text[end] === "0" || text[end] === ".")) {
      end--;
      if (text[end] === ".") {
        end--;
        break;
      }
    }
  }
  return text.substring(start, end + 1);
}

function fromChainAmount(raw, decimals, multiplier) {
  const digits = raw.toString();
  const decimalPosition = digits.length - decimals;
  const decimal = decimalPosition <= 0
    ? `0.${"0".repeat(-decimalPosition)}${digits}`
    : `${digits.slice(0, decimalPosition)}.${digits.slice(decimalPosition)}`;
  const value = removeInsignificantZeros(decimal);
  return !multiplier || multiplier === 1
    ? value
    : removeInsignificantZeros((Number(value) * multiplier).toFixed(decimals));
}

function toChainAmount(input, decimals, multiplier) {
  if (!validDecimal(input)) throw new Error("Invalid decimal amount");
  const [integer, fraction] = input.split(".");
  const digits = (integer ?? "") + (fraction ?? "").padEnd(decimals, "0").slice(0, decimals);
  const raw = removeInsignificantZeros(digits);
  return !multiplier || multiplier === 1
    ? raw
    : removeInsignificantZeros(Math.round(Number(raw) / multiplier).toFixed(0));
}

export function formatLargeNumbers(value, mode, includeSign) {
  const magnitude = Math.abs(value);
  if (magnitude < 0.01) return displaySymbols.DASH;

  const [scale, suffix] = magnitude < 1000 ? [1, ""] : units.find(([threshold]) => magnitude >= threshold) ?? units[0];
  const currency = mode === "currency" ? "$" : "";
  const sign = includeSign ? (value < 0 ? displaySymbols.DASH : "+") : "";
  const options = mode === "currency" || mode === "float" || magnitude >= 1000 ? threeSignificantDigits : integersOnly;
  const rounded = (magnitude / scale).toLocaleString("en-US", options);
  return `${sign}${currency}${rounded}${suffix}`;
}

function bigIntAbs(value) {
  return value < 0n ? -value : value;
}

export function useAmounts() {
  return { removeInsignificantZeros, fromChainAmount, toChainAmount, formatLargeNumbers, bigIntAbs };
}
