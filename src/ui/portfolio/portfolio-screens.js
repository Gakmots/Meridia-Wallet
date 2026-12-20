import { decorateJupiterUrl } from "../../shared/jupiter-links.js";
import { RelativeTime } from "../runtime/relative-time.js";
import { useWindowScroll } from "../runtime/window-scroll.js";
import { useInfiniteQuery, useQuery } from "../vendor/query.js";
import { useLocation, useNavigate, useParams, useSearchParams } from "../vendor/router.js";
import { createAssetDetails } from "./asset-details.js";
import { plainAssetDescription } from "./asset-market-data.js";
import { createAssetPriceChart } from "./asset-price-chart.js";
import { createAssetTrades } from "./asset-trades.js";
import { createCollectibleDetails } from "./collectible-details.js";
import { createDefiTab } from "./defi-tab.js";
import { createPortfolioEmptyState } from "./empty-state.js";
import { createPortfolioHistoryChart } from "./history-chart.js";
import {
  createPortfolioCallouts, PortfolioCalloutCarousel, showPortfolioCallouts, showPortfolioFunding,
} from "./home-callouts.js";
import { createActivityTab, createCollectiblesTab } from "./paged-tabs.js";
import { createPnlCalendar } from "./pnl-calendar.js";
import { createPortfolioPnLScreen } from "./pnl-screen.js";
import { createPortfolioQueries } from "./portfolio-queries.js";
import { createTokenList } from "./token-list.js";
import { createTransactionDetails } from "./transaction-details.js";
import { createWalletHome } from "./wallet-home.js";

export function createPortfolioScreens({
  TokenImage, BalanceAmount, CompactNumber, Percentage, ShortAddress, Dialog, ScrollArea, Tooltip,
  Menu, Collapsible, PageHeader, ChangeAmount, Avatar, PrivateBalance, StatLabel,
  jupiterLinks, displaySymbols, walletEvents, wellKnownTokens, balanceMask, isAutoEarnLink,
  portfolioRangeStorage, portfolioCalloutStorage, isExpandedWallet, WalletClient, WalletApi, AssetDataApi,
  useWallet, useModal, useSettings, useMetrics, useBack, useBlockExplorer, useAmounts, useClipboardFeedback,
  useCollectibleAsset, useCachedAccountBalances, useTokenPortfolio, useTokenMarket, useStockIssuers, useStockRedemption,
}) {
  const { DASH: dash, MINUS: minus } = displaySymbols;
  const onRamp = source => jupiterLinks.ONRAMP(source);

  const {
    usePortfolioActivity, useDeFiPortfolio, useNetWorthHistory, useNetWorthRange, usePortfolioPnL,
  } = createPortfolioQueries({
    useWallet, useQuery, useInfiniteQuery, client: WalletClient, api: WalletApi,
    rangeStorage: portfolioRangeStorage,
  });

  const usePortfolioCallouts = createPortfolioCallouts({
    Image: TokenImage, Amount: BalanceAmount,
    useWallet, useModal, useNavigate, useQuery, useDeFiPortfolio, useTokenPortfolio,
    client: WalletClient, storage: portfolioCalloutStorage,
    fetchBanners: address => WalletApi.getHomeBanners(address), decorate: decorateJupiterUrl,
  });
  const PortfolioEmptyState = createPortfolioEmptyState({
    useNavigate, onRamp, lendUrl: source => jupiterLinks.LEND(source),
  });
  const TransactionDetails = createTransactionDetails({
    Dialog, Image: TokenImage, ShortAddress, ChangeAmount, ScrollArea,
    dash, tokenClickEvent: walletEvents.TOKEN_ROW_CLICKED,
    useBlockExplorer, useMetrics, useNavigate, useSearchParams,
  });
  const ActivityTab = createActivityTab({
    Image: TokenImage, Amount: CompactNumber, Empty: PortfolioEmptyState, TransactionDetails,
    usePortfolioActivity, useScroll: useWindowScroll, dash,
  });
  const CollectiblesTab = createCollectiblesTab({
    Image: TokenImage, Empty: PortfolioEmptyState, useWallet, useInfiniteQuery,
    fetchNfts: query => WalletApi.getNfts(query),
    useScroll: useWindowScroll, useNavigate,
  });
  const DefiTab = createDefiTab({
    Image: TokenImage, Tooltip, Collapsible, CompactNumber, Percentage, Empty: PortfolioEmptyState,
    useDeFiPortfolio, useSettings, useWallet, useMetrics, useNavigate,
    portfolioUrl: (address, source) => jupiterLinks.PORTFOLIO(address, source), decorateUrl: decorateJupiterUrl,
    expandedEvent: walletEvents.DEFI_POSITION_EXPANDED, mask: balanceMask, dash,
  });
  const TokenList = createTokenList({
    Menu, Tooltip, Icon: TokenImage, Amount: BalanceAmount, CompactNumber, Percentage, Empty: PortfolioEmptyState,
    useTokenPortfolio, useNavigate, useSettings, useMetrics, rowMetric: walletEvents.TOKEN_ROW_CLICKED,
    homeMetric: walletEvents.HOME_ACTION_CLICKED, onRamp, isAutoEarnLink, mask: balanceMask,
  });

  const AccountAssetsScreen = createAssetDetails({
    Image: TokenImage, ShortAddress, NumberDisplay: CompactNumber, PrivateBalance, Percentage, StatLabel,
    PriceChart: createAssetPriceChart({
      NumberDisplay: CompactNumber, fetchCandles: (query, signal) => AssetDataApi.getChart(query, signal),
      tokenUrl: (mint, source) => jupiterLinks.TOKENS(mint, source),
      useMetrics, rangeEvent: walletEvents.TOKEN_CHART_TIMEFRAME_SELECTED,
    }),
    Trades: createAssetTrades({
      Amount: CompactNumber, RelativeTime, ShortAddress, useQuery,
      fetchTrades: (address, mint) => WalletApi.getPnlActivity(address, mint), useWallet, useBlockExplorer,
    }),
    useParams, useSearchParams, useNavigate, useBack, useWallet, useQuery, useTokenPortfolio, useTokenMarket,
    useStockIssuers, useStockRedemption, useAmounts, useClipboardFeedback,
    fetchDescription: mint => AssetDataApi.getDescription(mint),
    fetchPosition: (address, mint) => WalletApi.getPnlPosition(address, mint),
    onRamp, nativeMint: wellKnownTokens.SOL.id, stableMint: wellKnownTokens.USDC.id, dash,
  });

  const PortfolioPnLScreen = createPortfolioPnLScreen({
    PageHeader,
    Calendar: createPnlCalendar({
      StatLabel, monthChangedMetric: walletEvents.PNL_CALENDAR_MONTH_CHANGED, useMetrics, useAmounts, dash,
    }),
    TokenIcon: TokenImage, RelativeTime, CompactNumber, PrivateBalance,
    Empty: PortfolioEmptyState, rowMetric: walletEvents.TOKEN_ROW_CLICKED, dash, minus, useQuery,
    fetchCalendar: (address, month) => WalletApi.getPnlCalendar(address, month),
    fetchPositions: (address, options) => WalletApi.getPnlPositions(address, options),
    useWallet, usePortfolioPnL, useTokenPortfolio, useAmounts, useMetrics, useNavigate,
  });

  const PortfolioHistoryChart = createPortfolioHistoryChart({
    Menu, Tooltip, rangeMetric: walletEvents.NET_WORTH_CHART_RANGE_SELECTED, useMetrics, useWallet,
  });
  const CollectibleDetailsScreen = createCollectibleDetails({
    PageHeader, Image: TokenImage, ShortAddress,
    plainDescription: plainAssetDescription, useAsset: useCollectibleAsset,
    useParams, useLocation, useNavigate, useWallet, useBlockExplorer, useClipboardFeedback,
  });

  const WalletHome = createWalletHome({
    HistoryChart: PortfolioHistoryChart, Callouts: PortfolioCalloutCarousel,
    Tokens: TokenList, DeFi: DefiTab, NFTs: CollectiblesTab, Activity: ActivityTab,
    Balance: BalanceAmount, ChangeAmount, Percentage, Avatar, CompactNumber,
    expanded: isExpandedWallet, balanceMask, emptyValue: dash, onrampUrl: () => onRamp("home_buy"),
    showCalloutsFor: showPortfolioCallouts, showFundingFor: showPortfolioFunding,
    metrics: { tabVisited: walletEvents.PAGE_TAB_VISITED, homeAction: walletEvents.HOME_ACTION_CLICKED },
    useNavigate, useSearchParams, useSettings, useMetrics, useDeFiPortfolio, useTokenPortfolio, usePortfolioPnL,
    usePortfolioActivity, useCallouts: usePortfolioCallouts, useWallet, useCachedAccountBalances,
    useNetWorthRange, useNetWorthHistory, useModal, useClipboardFeedback,
  });

  return { WalletHome, AccountAssetsScreen, CollectibleDetailsScreen, PortfolioPnLScreen, TransactionDetails };
}
