import { ApprovalButtons } from "../approvals/approval-controls.js";
import { scaledTokenMultiplier } from "../portfolio/asset-data-api.js";
import { WalletViewMode } from "../runtime/wallet-view-client.js";
import { mergeClasses } from "../vendor/classes.js";
import { useQuery, useQueryClient } from "../vendor/query.js";
import { useNavigate, useSearchParams } from "../vendor/router.js";
import { createLimitOrderControls } from "./limit-order-controls.js";
import { createLimitOrderForm } from "./limit-order-form.js";
import { createMarketSwapForm } from "./market-swap-form.js";
import { formatOrderDuration } from "./order-presentation.js";
import { createOrderPreview } from "./order-preview.js";
import { createOrdersScreen } from "./orders-screen.js";
import { createQuotePresentation } from "./quote-presentation.js";
import { createRecurringOrderForm } from "./recurring-order-form.js";
import { createRecurringOrderState } from "./recurring-order-state.js";
import { createSendCollectibleScreen } from "./send-collectible.js";
import { createSendScreen } from "./send-screen.js";
import { createSwapAssetPicker } from "./swap-asset-picker.js";
import { createSwapAssetSummary } from "./swap-asset-summary.js";
import { createSwapScreen } from "./swap-screen.js";
import { swapModes, swapViews } from "./swap-state.js";
import { createTokenRisk } from "./token-risk.js";
import { createSwapFormParts } from "./trade-form-ui.js";

export function createTradeScreens({
  TokenImage, BalanceAmount, CompactNumber, Percentage, ShortAddress, ScrollArea, Tooltip, ScrollTooltip,
  Menu, PageHeader, PrivateBalance, NumberInput, displaySymbols, walletEvents, wellKnownTokens,
  walletViewMode, minimumSol, nativeReserve, WalletClient, AssetDataApi, TriggerOrdersApi,
  SwapProvider, LimitOrderProvider, OrderList, signWalletTransaction, isOrderClosed,
  SendProvider, SendAssetPicker, SendNftProvider, RecipientField, HardwareWarning, AdditionalNotices,
  TokenAccountWarning, AssetRiskWarning, sendViews, isSolanaAddress, isValidRecipient,
  useWallet, useMetrics, useBack, useBlockExplorer, useAmounts, useToast, useHardwareModeWarning,
  useAddressCurve, useInvalidatePortfolio, useTokenPortfolio, useTokenMarket, useTokenAccount, useAssetRisk,
  useSwap, useLimitOrder, useTriggerSession, useRecurringOrders, useNftSend, useSend,
}, TransactionDetails) {
  const isPopup = walletViewMode === WalletViewMode.POPUP;
  const nativeMint = wellKnownTokens.SOL.id;

  const SwapAssetPicker = createSwapAssetPicker({
    PageHeader, Image: TokenImage, NumberDisplay: CompactNumber, Amount: BalanceAmount, Percentage,
    useSwap, useTokenPortfolio, useQuery, searchTokens: query => AssetDataApi.search(query),
    scaledUiMultiplier: scaledTokenMultiplier, nativeMint,
  });
  const [RecurringOrderProvider, useRecurringOrder] = createRecurringOrderState({
    useSwap, useWallet, useToast, useAmounts, useTriggerSession, useMetrics, useRecurringOrders,
    useTokenPortfolio, useInvalidatePortfolio, useQueryClient,
    api: TriggerOrdersApi, sign: signWalletTransaction, isClosed: isOrderClosed, submittedEvent: walletEvents.ORDER_SUBMITTED,
  });
  const TokenRisk = createTokenRisk({
    Tooltip: ScrollTooltip, ScrollArea, useQuery, fetchWarnings: mints => AssetDataApi.getShield(mints),
  });
  const { Header: SwapHeader, SellCard, BuyCard } = createSwapFormParts({
    Image: TokenImage, Amount: BalanceAmount, NumberInput, Tooltip, TokenRisk, TokenAccountWarning,
    useSwap, useBack, useNavigate,
  });
  const SwapAssetSummary = createSwapAssetSummary({
    Image: TokenImage, ShortAddress, Amount: CompactNumber, Percentage, useNavigate, useSwap, useMetrics, useTokenMarket,
    assetClickedEvent: walletEvents.TOKEN_ROW_CLICKED,
  });
  const { PriceImpact, ExchangeRate, MinimumReceived, NetworkFee, PlatformFee } = createQuotePresentation({
    Image: TokenImage, Amount: BalanceAmount, NumberDisplay: CompactNumber, PrivateBalance, Tooltip,
    useSwap, useAmounts, useTokenPortfolio, classes: mergeClasses, nativeMint,
    dash: displaySymbols.DASH, minus: displaySymbols.MINUS,
  });
  const MarketSwapForm = createMarketSwapForm({
    Header: SwapHeader, SellCard, BuyCard, ApprovalButtons, SwapAssetSummary, PrivateBalance,
    Amount: BalanceAmount, CompactNumber, HardwareWarning, AdditionalNotices, TransactionDetails,
    PriceImpact, ExchangeRate, MinimumReceived, NetworkFee, PlatformFee,
    useSwap, useBack, useTokenPortfolio, useWallet, useAmounts, useHardwareModeWarning, useToast,
    nativeMint, minimumSol, isPopup,
  });
  const RecurringOrderForm = createRecurringOrderForm({
    Header: SwapHeader, SellCard, BuyCard, ApprovalButtons, SwapAssetSummary, Amount: BalanceAmount, CompactNumber,
    NumberInput, HardwareWarning, Menu,
    useSwap, useRecurringOrder, useTokenPortfolio, useWallet, useAmounts, useHardwareModeWarning, useToast, useBack,
    formatDuration: formatOrderDuration, nativeMint, minimumSol, nativeReserve, isPopup,
  });
  const OrderPreview = createOrderPreview({ OrderList, useSwap });
  const limitOrderControls = createLimitOrderControls({
    Menu, NumberInput, Amount: CompactNumber, useMetrics, orderTypeEvent: walletEvents.ORDER_TYPE_SELECTED,
  });
  const LimitOrderForm = createLimitOrderForm({
    Header: SwapHeader, SellCard, BuyCard, ApprovalButtons, SwapAssetSummary, Amount: BalanceAmount, CompactNumber,
    NumberInput, HardwareWarning, ...limitOrderControls,
    useSwap, useLimitOrder, useTokenPortfolio, useWallet, useAmounts, useHardwareModeWarning, useToast, useBack,
    nativeMint, nativeReserve, minimumSol, isPopup,
  });

  const SwapScreen = createSwapScreen({
    SwapProvider, LimitOrderProvider, RecurringOrderProvider,
    MarketForm: MarketSwapForm, LimitForm: LimitOrderForm, DcaForm: RecurringOrderForm,
    AssetPicker: SwapAssetPicker, OrderPreview,
    views: swapViews, modes: swapModes, useSwap, showOrderPreview: !isPopup,
  });

  const SendCollectibleScreen = createSendCollectibleScreen({
    SendNftProvider, PageHeader, Image: TokenImage, ShortAddress, RecipientField,
    HardwareModeWarning: HardwareWarning, AdditionalNotices, isSolanaAddress, isValidRecipient,
    useNftSend, useWallet, useTokenPortfolio, useNavigate, useAddressCurve,
    useBlockExplorer, useToast, useHardwareModeWarning,
  });

  const SendScreen = createSendScreen({
    SendProvider, AssetPicker: SendAssetPicker, PageHeader, TransactionDetail: TransactionDetails,
    NumberDisplay: BalanceAmount,
    TokenIcon: TokenImage, AmountInput: NumberInput, RecipientField, HardwareModeWarning: HardwareWarning, AssetRiskWarning,
    TokenAccountWarning, AdditionalNotices, views: sendViews,
    isSolanaAddress, isValidRecipient, useSend, useWallet, useTokenPortfolio, useNavigate, useAmounts,
    useAddressCurve, useToast, useHardwareModeWarning, useAssetRisk, useTokenAccount,
  });

  const OrdersScreen = createOrdersScreen({
    PageHeader, OrderList, tabMetric: walletEvents.ORDER_TAB_VIEWED, useSearchParams, useMetrics,
  });

  return { SwapScreen, SendScreen, SendCollectibleScreen, OrdersScreen };
}
