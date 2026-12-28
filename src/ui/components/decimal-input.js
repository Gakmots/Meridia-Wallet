export function validDecimal(text, { maxDecimals, max } = {}) {
  if (typeof text !== "string" || !/^\d*\.?\d*$/.test(text)) return false;
  const point = text.indexOf(".");
  if (point >= 0 && maxDecimals != null && (maxDecimals === 0 || text.length - point - 1 > maxDecimals)) return false;
  return !text || text === "." || (Number.isFinite(Number(text)) && (max == null || Number(text) <= max));
}

export function decimalFromQuery(value) {
  const text = typeof value === "string" ? value.trim() : "";
  return validDecimal(text) && text !== "." ? text : "";
}
