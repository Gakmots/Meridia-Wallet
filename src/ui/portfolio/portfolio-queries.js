import { createEffect, createMemo, createResource, createStore, on, reconcile, unwrap } from "../runtime/solid-reactivity.js";

const interactiveRefresh = { staleTime: 30_000, refetchInterval: 30_000 };
const defaultRange = "7d";
const emptyDeFiPortfolio = { totalValue: 0, platforms: [], airdrops: [] };

export function hasNonzeroTokens(tokens) {
  return tokens.some(token => (token.aggregateBalance ?? token).amount !== 0);
}

function firstPopupCacheRead(client) {
  const seenKeys = new Set();
  return async function readOnce(key) {
    if (seenKeys.has(key)) return;
    seenKeys.add(key);
    return (await client.getPopupCache({ key })).value;
  };
}

function refreshAfterPaint(query) {
  requestAnimationFrame(() => query.refetch());
}

export function createTokenPortfolioQuery({ useWallet, useQuery, client, fetchHoldings }) {
  const readOnce = firstPopupCacheRead(client);
  return function useTokenPortfolio() {
    const { selectedAccount } = useWallet();
    const address = createMemo(() => selectedAccount()?.address);
    const query = useQuery(() => ({
      queryKey: ["portfolio-holdings", address()],
      enabled: !!address(),
      ...interactiveRefresh,
      async queryFn() {
        const walletAddress = address();
        const key = `portfolio-holdings:${walletAddress}`;
        const cached = await readOnce(key);
        if (cached && !cached.reclaimError && Array.isArray(cached.tokens)) {
          refreshAfterPaint(query);
          return cached.tokens.every(token => Array.isArray(token.reclaimAccounts))
            ? cached
            : { ...cached, reclaimableCount: 0 };
        }

        const holdings = await fetchHoldings(walletAddress);
        client.setCachedAccountBalance({
          address: walletAddress, tokens: holdings.totalValue, hasTokens: hasNonzeroTokens(holdings.tokens),
        }).catch(error => console.error("Failed to cache account token balance", error));
        if (!holdings.reclaimError) await client.setPopupCache({ key, value: holdings });
        return holdings;
      },
    }));
    return query;
  };
}

export function createPortfolioQueries({ useWallet, useQuery, useInfiniteQuery, client, api, rangeStorage }) {
  const readDeFiCache = firstPopupCacheRead(client);
  const readPnlCache = firstPopupCacheRead(client);

  function usePortfolioActivity(enabled) {
    const { selectedAccount } = useWallet();
    return useInfiniteQuery(() => ({
      queryKey: ["portfolio-activity", selectedAccount()?.address],
      initialPageParam: undefined,
      getNextPageParam: page => page.next,
      enabled: enabled() && !!selectedAccount()?.address,
      retry: false,
      async queryFn({ pageParam }) {
        const { address, type } = selectedAccount();
        if (pageParam) return api.getTransactions(address, { type: "older", before: pageParam });
        if (type === "readonly") return api.getTransactions(address, { type: "latest" });

        let cursor;
        try {
          ({ cursor } = await client.getRecentRecipientsCursor({ wallet: address }));
        } catch (error) {
          console.error("Failed to read recent recipients cursor", error);
          return api.getTransactions(address, { type: "latest" });
        }
        const page = await api.getTransactions(address, { type: "latestWithRecipients", after: cursor });
        if (page.recipients && (page.recipients.length > 0 || page.recipientsCursor !== cursor)) {
          try {
            await client.recordRecentRecipients({ wallet: address, recipients: page.recipients, cursor: page.recipientsCursor });
          } catch (error) {
            console.error("Failed to record recent recipients", error);
          }
        }
        return page;
      },
    }));
  }

  function useDeFiPortfolio() {
    const { selectedAccount } = useWallet();
    const address = createMemo(() => selectedAccount()?.address);
    const query = useQuery(() => ({
      queryKey: ["portfolio-positions", address()],
      enabled: !!address(),
      ...interactiveRefresh,
      async queryFn() {
        const walletAddress = address();
        const key = `portfolio-positions:${walletAddress}`;
        const cached = await readDeFiCache(key);
        if (cached && Array.isArray(cached.platforms)) {
          refreshAfterPaint(query);
          return cached;
        }
        const positions = await api.getPositions(walletAddress);
        if (positions.allFetchersSucceeded) {
          client.setCachedAccountBalance({ address: walletAddress, defi: positions.totalValue })
            .catch(error => console.error("Failed to cache account defi balance", error));
        }
        await client.setPopupCache({ key, value: positions });
        return positions;
      },
    }));
    const [data, setData] = createStore(structuredClone(emptyDeFiPortfolio));
    createEffect(on(() => query.data, positions => {
      // Reconcile a private snapshot so updates cannot mutate the shared query result.
      const snapshot = positions ? {
        totalValue: positions.totalValue ?? 0,
        platforms: Array.isArray(positions.platforms) ? unwrap(positions.platforms) : [],
        airdrops: Array.isArray(positions.airdrops) ? unwrap(positions.airdrops) : [],
      } : emptyDeFiPortfolio;
      setData(reconcile(structuredClone(snapshot)));
    }));
    return { query, data };
  }

  function useNetWorthHistory(range) {
    const { selectedAccount } = useWallet();
    const address = createMemo(() => selectedAccount()?.address);
    return {
      query: useQuery(() => ({
        queryKey: ["portfolio-histories", address(), range()],
        queryFn: () => api.getNetWorthHistory(address(), range()),
        enabled: !!address() && !!range(),
        staleTime: 900_000, refetchInterval: 900_000, retry: false,
      })),
    };
  }

  function useNetWorthRange() {
    const [range, { mutate }] = createResource(() => rangeStorage.getValue().catch(error => {
      console.error("Failed to load net worth chart range", error);
      return defaultRange;
    }));
    return [range, next => {
      mutate(next);
      rangeStorage.setValue(next).catch(error => console.error("Failed to save net worth chart range", error));
    }];
  }

  function usePortfolioPnL() {
    const { selectedAccount } = useWallet();
    const address = createMemo(() => selectedAccount()?.address);
    const query = useQuery(() => ({
      queryKey: ["portfolio-pnl", address()],
      enabled: !!address(),
      ...interactiveRefresh,
      async queryFn() {
        const key = `portfolio-pnl:${address()}`;
        const cached = await readPnlCache(key);
        if (cached) {
          refreshAfterPaint(query);
          return cached;
        }
        const pnl = await api.getOverallPnl(address());
        await client.setPopupCache({ key, value: pnl });
        return pnl;
      },
    }));
    return query;
  }

  return { usePortfolioActivity, useDeFiPortfolio, useNetWorthHistory, useNetWorthRange, usePortfolioPnL };
}
