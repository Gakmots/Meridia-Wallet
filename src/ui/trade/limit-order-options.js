import { t } from "../i18n/index.js";
export const limitOrderTypes = { LIMIT: "limit", OCO: "oco", OTOCO: "otoco", TSL: "tsl" };
export const priceMetrics = { PRICE: "price", MCAP: "mcap" };
export const tradeSide = { BUY: "buy", SELL: "sell" };
export const limitExpiry = { TEN_MINUTES: 600, ONE_HOUR: 3_600, ONE_DAY: 86_400, THREE_DAYS: 259_200, SEVEN_DAYS: 604_800, THIRTY_DAYS: 2_592_000 };
export const limitExpiryLabels = {
  600: t("10 Minutes"), 3600: t("1 Hour"), 86400: t("1 Day"), 259200: t("3 Days"), 604800: t("7 Days"), 2592000: t("30 Days"),
};
export const limitOrderDetails = {
  limit: { name: t("Limit"), menuLabel: t("Limit"), description: t("Buy or sell at a fixed target price"), icon: "i-tabler:chart-line" },
  oco: { name: "OCO", menuLabel: t("One Cancels Other (OCO)"), description: t("Sell at two prices - first one to hit cancels the other"), icon: "i-tabler:arrows-split-2" },
  otoco: { name: "OTOCO", menuLabel: t("Limit Buy + OCO (OTOCO)"), description: t("Buy in, then auto-arm take profit and stop loss"), icon: "i-tabler:arrows-split" },
  tsl: { name: "TSL", menuLabel: t("Trailing Stop Loss"), description: t("Sells when price drops a set % below the peak"), icon: "i-tabler:trending-down" },
};
export const minimumOrderUsd = 10;
export const minimumTrailingPct = 0.5;
export const maximumTrailingPct = 90;
export const triggerPresets = { sell: [50, 100], buy: [-10, -20] };

export function parsePositivePrice(text) {
  const value = Number(text.trim());
  return Number.isFinite(value) && value > 0 ? value : null;
}

export function parseTrailingPct(text) {
  const value = parsePositivePrice(text);
  return value !== null && value >= minimumTrailingPct && value <= maximumTrailingPct ? value : null;
}

export function formatPriceInput(value) {
  return Number.isFinite(value) ? value.toFixed(Math.abs(value) > 1 ? 5 : 12).replace(/\.?0+$/, "") : "";
}

export function marketSide(input, output, nativeMint, quoteMints, extraQuotes) {
  const sellQuote = quoteMints.includes(input) || extraQuotes?.has(input);
  const buyQuote = quoteMints.includes(output) || extraQuotes?.has(output);
  if (sellQuote && buyQuote) return input === nativeMint ? tradeSide.SELL : tradeSide.BUY;
  return !sellQuote && buyQuote ? tradeSide.SELL : tradeSide.BUY;
}

export function bracketIssue({ kind, tp, sl, market, entry }) {
  if (kind === "oco") {
    if (tp <= sl) return t("Take-profit must be higher than stop-loss");
    if (market && tp <= market) return t("Take-profit must be above the current market price");
    if (market && sl >= market) return t("Stop-loss must be below the current market price");
    return null;
  }
  if (tp <= entry) return t("Take-profit must be above the entry price");
  return sl >= entry ? t("Stop-loss must be below the entry price") : null;
}
