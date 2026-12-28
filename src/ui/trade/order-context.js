import { useAmounts } from "../components/amount-format.js";
import { CompactNumber } from "../components/compact-number.js";
import { NumberInput } from "../components/number-input.js";
import { ShortAddress } from "../components/short-address.js";
import { TokenImage } from "../components/token-image.js";
import { LedgerDeviceNotConnectedError } from "../hardware/ledger-wallet.js";
import { TrezorOcmsUnsupportedError } from "../../shared/trezor-error.js";
import { LedgerAction } from "../hardware/wallet-devices.js";
import { scaledTokenMultiplier } from "../portfolio/asset-data-api.js";
import { useInvalidatePortfolio } from "../portfolio/invalidate-portfolio.js";
import { wellKnownTokens } from "../portfolio/token-constants.js";
import { PageHeader } from "../router/wallet-header.js";
import { maxTransactionVersion } from "../runtime/solana-transactions.js";
import { AssetDataApi, jupiterDataHttp, useTokenPortfolio } from "../runtime/wallet-data.js";
import { LedgerWallet } from "../runtime/wallet-devices.js";
import { useBack, useBlockExplorer, useMetrics, useModal, useToast, useWallet, WalletClient, walletEventTypes } from "../runtime/wallet-environment.js";
import { useWindowScroll } from "../runtime/window-scroll.js";
import { skipToken, useInfiniteQuery, useQuery, useQueryClient } from "../vendor/query.js";
import { useLocation, useNavigate, useParams, useSearchParams } from "../vendor/router.js";
import { createLimitOrderState } from "./limit-order-state.js";
import { createOrderDetailsContent } from "./order-details-content.js";
import { createOrderDetailsScreen } from "./order-details-screen.js";
import { createCancelOrder, createClosedOrderCache, createOrderHistoryHooks, createOrderTokenMetadata, orderTokenFallback } from "./order-history.js";
import { createOrdersList } from "./order-list.js";
import { createOrderCards } from "./order-presentation.js";
import { createSwapApi } from "./swap-api.js";
import { createSwapState } from "./swap-state.js";
import { createTokenAccountHook } from "./token-account.js";
import { tradeErrorMessage } from "./trade-errors.js";
import { createTriggerOrdersApi } from "./trigger-orders-api.js";
import { createTriggerAuthStatus, createTriggerSession, createWalletTransactionSigner } from "./trigger-session.js";

const TriggerOrdersApi = createTriggerOrdersApi(jupiterDataHttp);


const signWalletTransaction = createWalletTransactionSigner(WalletClient);

const useTriggerSession = createTriggerSession({
  api: TriggerOrdersApi, client: WalletClient, useWallet, useToast: useToast,
  supportsLedgerMessages: progress => LedgerWallet.canSignOffchainMessage(progress),
  ledgerUnlockAction: () => LedgerAction.UnlockDevice, requiresTransaction: error => TrezorOcmsUnsupportedError.is(error),
});

const { isClosed: isOrderClosed, markClosed: markOrderClosed } = createClosedOrderCache();

function useCancelOrder({ refetchPriceOrders, refetchDcaOrders }) {
  const { selectedAccount } = useWallet();
  const { callWithAuthRetry } = useTriggerSession();
  return {
    cancel: createCancelOrder({
      api: TriggerOrdersApi, getAccount: selectedAccount, requestWithAuthorization: callWithAuthRetry,
      sign: signWalletTransaction, markClosed: markOrderClosed, refreshPortfolio: useInvalidatePortfolio(),
      refetchPrice: refetchPriceOrders, refetchRecurring: refetchDcaOrders,
    }),
  };
}

const { usePriceOrders, useRecurringOrders } = createOrderHistoryHooks({
  api: TriggerOrdersApi, client: WalletClient, useWallet: () => useWallet(), useInfiniteQuery: useInfiniteQuery, isLocallyClosed: isOrderClosed,
});

const useOrderTokenMetadata = createOrderTokenMetadata({
  useQuery: useQuery, search: query => AssetDataApi.search(query), scaledUiMultiplier: scaledTokenMultiplier,
});

const SwapApi = createSwapApi(jupiterDataHttp);

const useTokenAccount = createTokenAccountHook({ useTokenPortfolio, nativeMint: wellKnownTokens.SOL.id });

const [SwapProvider, useSwap] = createSwapState({
  api: SwapApi, useSearchParams, useTokenPortfolio, useInvalidatePortfolio: useInvalidatePortfolio, useAmounts: useAmounts, useWallet,
  useMetrics, useModal, useToast, useBlockExplorer, useTokenAccount, walletVersion: maxTransactionVersion,
  lookupTokens: query => AssetDataApi.search(query), scaledUiMultiplier: scaledTokenMultiplier, nativeMint: wellKnownTokens.SOL.id, stableMint: wellKnownTokens.USDC.id,
  sign: signWalletTransaction, events: { assetChanged: walletEventTypes.SWAP_ASSET_CHANGED, submitted: walletEventTypes.SWAP_SUBMITTED },
});

const [LimitOrderProvider, useLimitOrder] = createLimitOrderState({
  useSwap, useWallet, useToast: useToast, useAmounts: useAmounts, useTriggerSession, useMetrics, usePriceOrders, useTokenPortfolio,
  useInvalidatePortfolio: useInvalidatePortfolio, useQueryClient: useQueryClient, useQuery: useQuery, skipQuery: skipToken, api: TriggerOrdersApi,
  sign: signWalletTransaction, isClosed: isOrderClosed, lookupTokens: query => AssetDataApi.search(query), submittedEvent: walletEventTypes.ORDER_SUBMITTED,
  nativeMint: wellKnownTokens.SOL.id, stableMints: [wellKnownTokens.USDC.id, wellKnownTokens.USDT.id],
});

const { PriceOrder, RecurringOrder } = createOrderDetailsContent({
  Amount: CompactNumber, ShortAddress: ShortAddress, NumberInput: NumberInput, useAmounts: useAmounts, useBlockExplorer: useBlockExplorer,
  useTriggerSession, usePriceOrders, useToast: useToast, updateOrder: TriggerOrdersApi.updateOrder,
});

const OrderDetailsScreen = createOrderDetailsScreen({
  PageHeader: PageHeader, PriceOrder, RecurringOrder, useParams: useParams, useLocation: useLocation, useBack: useBack,
  usePriceOrders, useRecurringOrders, useTokenPortfolio, useTokenMetadata: useOrderTokenMetadata, fallbackSymbol: orderTokenFallback,
  useCancel: useCancelOrder, useToast: useToast, errorMessage: tradeErrorMessage,
});

const useTriggerAuthStatus = createTriggerAuthStatus({
  client: WalletClient, useWallet, useQuery: useQuery, useTriggerSession,
  pairDevice: () => LedgerWallet.pairDevice(), isPairingRequired: error => error instanceof LedgerDeviceNotConnectedError,
});

const { PriceOrderCard, RecurringOrderCard } = createOrderCards({
  Image: TokenImage, Amount: CompactNumber, useAmounts: useAmounts, nativeMint: wellKnownTokens.SOL.id, quoteMints: [wellKnownTokens.USDC.id, wellKnownTokens.USDT.id, wellKnownTokens.SOL.id],
});

const OrderList = createOrdersList({
  useAuth: useTriggerAuthStatus, usePriceOrders, useRecurringOrders, useTokenPortfolio, useTokenMetadata: useOrderTokenMetadata,
  useCancel: useCancelOrder, useWallet, useToast: useToast, useNavigate, useScroll: useWindowScroll,
  fallbackSymbol: orderTokenFallback, errorMessage: tradeErrorMessage, PriceOrderCard, RecurringOrderCard,
});

export { LimitOrderProvider, OrderDetailsScreen, OrderList, SwapProvider, TriggerOrdersApi, isOrderClosed, signWalletTransaction, useLimitOrder, useRecurringOrders, useSwap, useTokenAccount, useTriggerSession };
