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
    priceChange: 0,
  },
  USDC: { id: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v" },
  USDT: { id: "Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB" },
};

export const nativeReserve = 10000000n;
export const minimumSol = Number(nativeReserve) / 10 ** wellKnownTokens.SOL.decimals;
export const defaultReserveAmount = 2n * nativeReserve;
export const minimumEarnReserve = Number(defaultReserveAmount) / 10 ** wellKnownTokens.SOL.decimals;
