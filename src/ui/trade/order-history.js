import { createMemo } from "../runtime/solid-reactivity.js";
import { HTTPError } from "../../shared/http.js";

const PAGE_SIZE = 10;

export function createOrderHistoryHooks({ api, client, useWallet, useInfiniteQuery, isLocallyClosed }) {
  function historyHook(queryKey, load) {
    return function useOrderHistory({ enabled, onAuthRejected } = {}) {
      const { selectedAccount } = useWallet();
      const address = createMemo(() => selectedAccount()?.address);
      const isEnabled = createMemo(() => enabled?.() ?? true);
      return {
        query: useInfiniteQuery(() => ({
          queryKey: [queryKey, address()],
          initialPageParam: 0,
          async queryFn({ pageParam: offset }) {
            const wallet = address();
            const empty = { orders: [], pagination: { total: 0, limit: PAGE_SIZE, offset } };
            if (!wallet) return empty;
            const { token } = await client.getTriggerAuthToken({ address: wallet });
            if (!token) return empty;
            try {
              const { orders, pagination } = await load({ state: "active", limit: PAGE_SIZE, offset, sort: "updated_at", dir: "desc" }, token);
              return { orders: orders.filter(order => !isLocallyClosed(order.id)), pagination };
            } catch (error) {
              const status = error instanceof HTTPError ? error.response.status : undefined;
              if (status !== 401 && status !== 403) throw error;
              await client.clearTriggerAuthToken({ address: wallet });
              await onAuthRejected?.();
              return empty;
            }
          },
          getNextPageParam({ pagination: { total, limit, offset } }) {
            const next = offset + limit;
            return next < total ? next : undefined;
          },
          enabled: isEnabled() && !!address(),
          staleTime: 30_000,
          refetchInterval: 30_000,
        })),
      };
    };
  }

  return {
    usePriceOrders: historyHook("trigger-orders", api.orderHistory),
    useRecurringOrders: historyHook("dca-orders", api.dcaOrderHistory),
  };
}

export function createCancelOrder({ api, getAccount, requestWithAuthorization, sign, markClosed, refreshPortfolio, refetchPrice, refetchRecurring }) {
  return async function cancelOrder(order) {
    const account = getAccount();
    if (!account) throw new Error("No account selected");
    if (account.type === "readonly") throw new Error("Read-only wallets cannot cancel orders");

    const recurring = "inputAmountRemaining" in order;
    const initiate = recurring ? api.initiateDcaCancel : api.initiateCancel;
    const confirm = recurring ? api.confirmDcaCancel : api.confirmCancel;
    const { transaction, requestId } = await requestWithAuthorization(token => initiate(order.id, token));
    const signedTransaction = await sign(account, transaction);
    await requestWithAuthorization(token => confirm(order.id, { signedTransaction, cancelRequestId: requestId }, token));

    markClosed(order.id);
    if (recurring) await refetchRecurring?.();
    else await refetchPrice?.();

    const remaining = recurring ? order.inputAmountRemaining : order.remainingInputAmount;
    const mints = [];
    if (Number(remaining) > 0) mints.push(order.inputMint);
    if (order.orderType === "otoco") mints.push(order.outputMint);
    refreshPortfolio(account.address, { affectsPositions: true, mints });
  };
}

export function createClosedOrderCache() {
  const closed = new Map();
  const retention = 60_000;
  return {
    isClosed(id) {
      const expires = closed.get(id);
      if (expires === undefined) return false;
      if (expires > Date.now()) return true;
      closed.delete(id);
      return false;
    },
    markClosed(id) {
      for (const [previous, expiry] of closed) {
        if (expiry <= Date.now()) closed.delete(previous);
      }
      closed.set(id, Date.now() + retention);
    },
  };
}

export function createOrderTokenMetadata({ useQuery, search, scaledUiMultiplier }) {
  return function useOrderTokenMetadata(readMints) {
    const mints = createMemo(() => [...new Set(readMints())].sort().join(","));
    return {
      query: useQuery(() => ({
        queryKey: ["token-infos", mints()],
        enabled: !!mints(),
        staleTime: Infinity,
        async queryFn() {
          const query = mints();
          if (!query) return {};
          const tokens = await search({ query });
          return Object.fromEntries(tokens.map(({ id, symbol, icon, decimals, scaledUiConfig }) => [
            id, { id, symbol, icon, decimals, scaledUiMultiplier: scaledUiMultiplier(scaledUiConfig) },
          ]));
        },
      })),
    };
  };
}

export function orderTokenFallback(mint) {
  return `${mint.slice(0, 4)}…${mint.slice(-4)}`;
}
