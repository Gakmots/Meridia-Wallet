import { HTTPError, TimeoutError } from "../../shared/http.js";
import { createEffect, createMemo, on } from "../runtime/solid-reactivity.js";
import { useQuery } from "../vendor/query.js";

const addressRefreshMs = 30000;
const validTokensStaleMs = 300000;

function retryDepositRequest(failureCount, error) {
  return !(error instanceof TimeoutError) && (!(error instanceof HTTPError) || error.response.status >= 500) && failureCount < 3;
}

export function createDepositQueries({ WalletApi, useWallet }) {
  function useDepositIcons() {
    return {
      query: useQuery(() => ({
        queryKey: ["deposit-chain-icons"],
        queryFn: () => WalletApi.getDepositChainIcons(),
        staleTime: Infinity,
      })),
    };
  }

  function useDepositTokens(chainId) {
    return {
      query: useQuery(() => ({
        queryKey: ["deposit-tokens", chainId()],
        queryFn: async ({ queryKey: [, id] }) => {
          if (id === undefined) throw new Error("No network selected");
          return WalletApi.getDepositTokens({ chainId: id });
        },
        enabled: chainId() !== undefined,
        retry: retryDepositRequest,
        staleTime: query => query.state.data?.allChecksSucceeded ? validTokensStaleMs : 0,
      })),
    };
  }

  function useDepositAddresses(shouldPoll) {
    const { selectedAccount } = useWallet();
    const query = useQuery(() => ({
      queryKey: ["multichain-deposit", selectedAccount()?.address],
      queryFn: async ({ queryKey: [, address] }) => {
        if (!address) throw new Error("No wallet address available");
        return WalletApi.getMultichainDepositAddresses({ destinationAddress: address });
      },
      enabled: !!selectedAccount()?.address,
      retry: retryDepositRequest,
      staleTime: addressRefreshMs,
      refetchInterval: shouldPoll() ? addressRefreshMs : false,
    }));
    const polling = createMemo(shouldPoll);
    createEffect(on(polling, active => {
      if (active && query.isStale && !query.isFetching) query.refetch();
    }));
    return query;
  }

  return { useDepositAddresses, useDepositIcons, useDepositTokens };
}
