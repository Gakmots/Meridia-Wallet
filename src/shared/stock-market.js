const redemptionLabels = new Map([
  ["cash", "Cash redeemable"], ["in-kind", "In-kind redeemable"], ["none", "Not redeemable"],
]);

export function stockIssuerId(value) {
  return typeof value === "string" && value ? value.toLowerCase() : undefined;
}

export function hasStockIssuer(value, issuers) {
  const id = stockIssuerId(value);
  return !!id && (issuers ?? []).includes(id);
}

export function stockReference(asset, enabledIssuers) {
  const stock = asset.stockData;
  const positive = value => Number.isFinite(value) && value > 0;
  if (!stock || !positive(stock.price) || !positive(asset.usdPrice) || !hasStockIssuer(stock.id, enabledIssuers)) return;
  return {
    markPrice: stock.price, discountPct: (stock.price - asset.usdPrice) / stock.price * 100,
    marketCap: positive(stock.mcap) ? stock.mcap : undefined, underlyingSymbol: stock.underlyingSymbol,
  };
}

export function stockRedemptionTerms(variants) {
  return new Map((variants ?? []).map(variant => [variant.mint, {
    redemption: variant.tradingStatus && variant.tradingStatus !== "active"
      ? "Trading is unavailable right now"
      : redemptionLabels.get(variant.redemption?.method ?? ""),
    isRfq: variant.executionKind === "rfq",
  }]));
}
