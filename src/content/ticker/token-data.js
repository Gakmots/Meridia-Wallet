import { hasStockIssuer, stockIssuerId, stockRedemptionTerms, stockReference } from "../../shared/stock-market.js";
import { eligibleToken, selectToken } from "../candidate-resolver.js";

const stableMints = [
  "JuprjznTrTSp2UFa3ZBUFgwdAmtZCq4MQCwysN55USD",
  "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
  "Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB",
  "2u1tszSeqZ3qBWF3uNGPFc8TzMk2tdiwknnRMWGWjGWH",
];
const emptyIssuers = { enabled: [], info: {} };

function httpsUrl(value) {
  if (!value) return null;
  try {
    return new URL(value).protocol === "https:" ? value : null;
  } catch {
    return null;
  }
}

function tokenView(token, issuers, redemptions) {
  const issuerId = stockIssuerId(token.stockData?.id);
  const terms = redemptions?.get(token.id);
  const stock = issuers && hasStockIssuer(issuerId, issuers.enabled) ? {
    issuer: issuers.info?.[issuerId]?.label || issuerId,
    liquidity: token.liquidity,
    isRfq: terms?.isRfq,
    redemption: terms?.redemption,
  } : {};
  return {
    id: token.id, symbol: token.symbol, icon: httpsUrl(token.icon), price: token.usdPrice ?? 0,
    priceChange: token.stats24h?.priceChange ?? 0, mcap: token.mcap ?? 0,
    volume: (token.stats24h?.buyVolume ?? 0) + (token.stats24h?.sellVolume ?? 0),
    isVerified: token.isVerified ?? false,
    ...stock,
  };
}

async function optionalRequest(description, request, fallback) {
  try {
    return { value: await request(), failed: false };
  } catch (error) {
    console.error(`Failed to fetch ${description}`, error);
    return { value: fallback, failed: true };
  }
}

async function loadRedemptions(bridge, primary, similar) {
  if (!primary.stockData?.underlyingSymbol) return { value: new Map(), failed: false };
  const symbols = new Set([primary, ...similar].flatMap(token => token.stockData?.underlyingSymbol || []));
  const results = await Promise.all([...symbols].map(symbol => optionalRequest(`redemption terms for ${symbol}`, async () => {
    const { variants } = await bridge.datapiGetRwa({ symbol });
    return [...stockRedemptionTerms(variants)];
  }, [])));
  return { value: new Map(results.flatMap(result => result.value)), failed: results.some(result => result.failed) };
}

export async function loadTickerDetails(bridge, badge, visibility, sortBy) {
  const verified = visibility === "verified";
  const { tokens } = await bridge.datapiSearch({
    query: badge.query, detail: "full",
    ...(verified && { filters: "verified" }), ...(sortBy && { sortBy }),
  });
  let primary = selectToken(tokens, badge, sortBy, verified);
  if (!primary && badge.mint && !tokens.some(token => token.id === badge.mint)) {
    const exact = await bridge.datapiSearch({
      query: badge.mint, detail: "full", ...(verified && { filters: "verified" }),
    });
    primary = selectToken(exact.tokens, badge, sortBy, verified);
  }
  if (!primary) return null;

  const similar = tokens.filter(token => eligibleToken(token, verified) && token.id !== primary.id).slice(0, 3);
  const comparisons = primary.tags?.includes("stable") ? stableMints.filter(mint => mint !== primary.id).slice(0, 3) : null;
  const [chart, related, issuers, redemptions] = await Promise.all([
    optionalRequest("chart data", async () => {
      const { candles } = await bridge.datapiGetChart({ mint: primary.id, interval: "5_MINUTE", candles: 288, type: "price", to: Date.now() });
      return (candles ?? []).map(({ time, open, close }) => ({ time, value: (open + close) / 2 }));
    }, []),
    comparisons && optionalRequest("related tokens", async () => {
      const { tokens } = await bridge.datapiSearch({ query: comparisons.join(","), detail: "full" });
      const byMint = new Map(tokens.filter(token => eligibleToken(token, verified)).map(token => [token.id, token]));
      return comparisons.flatMap(mint => byMint.has(mint) ? [tokenView(byMint.get(mint))] : []);
    }, []),
    primary.stockData?.id
      ? optionalRequest("stock issuers", () => bridge.jupiterGetStockIssuers(), emptyIssuers)
      : { value: emptyIssuers, failed: false },
    loadRedemptions(bridge, primary, similar),
  ]);
  return {
    main: {
      ...tokenView(primary, issuers.value, redemptions.value), chartData: chart.value,
      stockReference: stockReference(primary, issuers.value.enabled),
    },
    similar: related?.value ?? similar.map(token => tokenView(token, issuers.value, redemptions.value)),
    degraded: chart.failed || issuers.failed || related?.failed || redemptions.failed,
  };
}
