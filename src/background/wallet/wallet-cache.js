import { WalletApi } from "../services/wallet-api.js";
import { hasPortfolioBalance } from "./swap-tokens.js";
import { AccountBalanceCache, PopupCache } from "./account-and-request-state.js";
import {
  AUTO_EARN_CONCURRENT_DEPOSITS, AUTO_EARN_MAX_RETRIES, AUTO_EARN_RETRY_DELAY_MS,
} from "./settings-and-request-policy.js";
import { assertIsUnlocked, listAccounts } from "./wallet-access.js";

export async function getPopupCache(request) {
  return {
    value: await PopupCache.get(request.key)
  };
}

export async function setPopupCache(request) {
  await PopupCache.set(request.key, request.value);
  return {};
}

export async function getCachedAccountBalances() {
  return { balances: await AccountBalanceCache.list() };
}

export async function refreshAccountBalances() {
  await assertIsUnlocked();
  const { accounts } = await listAccounts();
  const addresses = accounts.slice(0, AUTO_EARN_MAX_RETRIES).map(({ address }) => address);
  if (addresses.length === 0 || !(await AccountBalanceCache.claimDailyRefresh())) return {};

  async function refreshAddress(address) {
    try {
      const [holdings, positions] = await Promise.allSettled([
        WalletApi.getHoldings(address, { retry: 0 }),
        WalletApi.getPositions(address, { retry: 0 }),
      ]);
      const balance = {};
      if (holdings.status === "fulfilled") {
        balance.tokens = holdings.value.totalValue;
        balance.hasTokens = hasPortfolioBalance(holdings.value.tokens);
      } else {
        console.error("Failed to refresh cached account token balance", address, holdings.reason);
      }
      if (positions.status === "fulfilled" && positions.value.allFetchersSucceeded) {
        balance.defi = positions.value.totalValue;
      } else if (positions.status === "rejected") {
        console.error("Failed to refresh cached account defi balance", address, positions.reason);
      }
      if (balance.tokens !== undefined || balance.defi !== undefined) await AccountBalanceCache.upsert(address, balance);
    } catch (error) {
      console.error("Failed to refresh cached account balance", address, error);
    }
  }

  for (let offset = 0; offset < addresses.length; offset += AUTO_EARN_CONCURRENT_DEPOSITS) {
    const nextOffset = offset + AUTO_EARN_CONCURRENT_DEPOSITS;
    await Promise.all(addresses.slice(offset, nextOffset).map(refreshAddress));
    if (nextOffset < addresses.length) await new Promise(resolve => setTimeout(resolve, AUTO_EARN_RETRY_DELAY_MS));
  }
  return {};
}

export async function setCachedAccountBalance(request) {
  await assertIsUnlocked();
  const { address, ...balance } = request;
  await AccountBalanceCache.upsert(address, balance);
  return {};
}
