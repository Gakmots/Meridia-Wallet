export const limitOrderTypes = { LIMIT: "limit", OCO: "oco", OTOCO: "otoco", TSL: "tsl" };
export const priceMetrics = { PRICE: "price", MCAP: "mcap" };
export const tradeSide = { BUY: "buy", SELL: "sell" };
export const limitExpiry = { TEN_MINUTES: 600, ONE_HOUR: 3_600, ONE_DAY: 86_400, THREE_DAYS: 259_200, SEVEN_DAYS: 604_800, THIRTY_DAYS: 2_592_000 };
export const limitExpiryLabels = {
  600: "10 Minutes", 3600: "1 Hour", 86400: "1 Day", 259200: "3 Days", 604800: "7 Days", 2592000: "30 Days",
};
export const limitOrderDetails = {
  limit: { name: "Limit", menuLabel: "Limit", description: "Buy or sell at a fixed target price", icon: "i-tabler:chart-line" },
  oco: { name: "OCO", menuLabel: "One Cancels Other (OCO)", description: "Sell at two prices - first one to hit cancels the other", icon: "i-tabler:arrows-split-2" },
  otoco: { name: "OTOCO", menuLabel: "Limit Buy + OCO (OTOCO)", description: "Buy in, then auto-arm take profit and stop loss", icon: "i-tabler:arrows-split" },
  tsl: { name: "TSL", menuLabel: "Trailing Stop Loss", description: "Sells when price drops a set % below the peak", icon: "i-tabler:trending-down" },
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
    if (tp <= sl) return "Take-profit must be higher than stop-loss";
    if (market && tp <= market) return "Take-profit must be above the current market price";
    if (market && sl >= market) return "Stop-loss must be below the current market price";
    return null;
  }
  if (tp <= entry) return "Take-profit must be above the entry price";
  return sl >= entry ? "Stop-loss must be below the entry price" : null;
}
