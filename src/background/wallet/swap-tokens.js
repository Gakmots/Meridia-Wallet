export const wellKnownTokens = {
  SOL: {
    id: "So11111111111111111111111111111111111111112",
    symbol: "SOL",
    icon: "https://raw.githubusercontent.com/solana-labs/token-list/main/assets/mainnet/So11111111111111111111111111111111111111112/logo.png",
    decimals: 9,
    amount: 0,
    rawAmount: "0",
    value: 0,
    price: 0,
    priceChange: 0
  },
  USDC: {
    id: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
    symbol: "USDC",
    icon: "https://raw.githubusercontent.com/solana-labs/token-list/main/assets/mainnet/EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v/logo.png",
    decimals: 6,
    amount: 0,
    rawAmount: "0",
    value: 0,
    price: 0,
    priceChange: 0
  },
  USDT: {
    id: "Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB",
    symbol: "USDT",
    icon: "https://raw.githubusercontent.com/solana-labs/token-list/main/assets/mainnet/Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB/logo.png",
    decimals: 6,
    amount: 0,
    rawAmount: "0",
    value: 0,
    price: 0,
    priceChange: 0
  },
  JUP: {
    id: "JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN",
    symbol: "JUP",
    icon: "https://static.jup.ag/jup/icon.png",
    decimals: 6,
    amount: 0,
    rawAmount: "0",
    value: 0,
    price: 0,
    priceChange: 0
  }
};

export const MIN_AUTO_EARN_SOL_RESERVE = 2n * 10000000n;

export function tickerSwapSellMint(mint, tokenType) {
  return mint.endsWith("ondo") || tokenType === "ondo" || mint === wellKnownTokens.SOL.id
    ? wellKnownTokens.USDC.id : wellKnownTokens.SOL.id;
}

export function hasPortfolioBalance(balances) {
  return balances.some(balance => (balance.aggregateBalance ?? balance).amount !== 0);
}
