import { createAutoApproveSettings } from "../../background/storage/auto-approve-settings.js";
import { Mutex as WalletMutex } from "../../background/vendor/concurrency.js";
import { isAddress as isSolanaAddress } from "../../shared/solana-kit.js";
import { createStatLabel } from "../components/balance-feedback.js";
import { Tooltip } from "../components/tooltip.js";
import { jupiterLinks } from "../runtime/jupiter-links.js";
import { AssetDataApi, WalletApi } from "../runtime/wallet-data.js";
import { legacyWalletSettings, walletStorage } from "../runtime/wallet-environment.js";
import { useQuery } from "../vendor/query.js";
import { createAssetMarketQueries } from "./asset-market-data.js";
import { calloutDefaults } from "./home-callouts.js";
import { useNftAsset } from "./paged-tabs.js";

const StatLabel = createStatLabel(Tooltip);

const { useTokenMarket, useStockIssuers, useStockRedemption } = createAssetMarketQueries({
  useQuery: useQuery, searchTokens: query => AssetDataApi.search(query), stockIssuersUrl: () => jupiterLinks.STOCK_ISSUER_METADATA,
  fetchStockVariants: symbol => AssetDataApi.getStockVariants(symbol),
});

const portfolioRangeStorage = walletStorage.defineItem("local:net_worth_chart_range", { fallback: "7d" });

const portfolioCalloutStorage = walletStorage.defineItem("local:home_banner_state", { fallback: calloutDefaults });

const useCollectibleAsset = mint => useNftAsset({
  mint, useQuery: useQuery, fetchAsset: address => WalletApi.getNftAsset(address), isAddress: isSolanaAddress,
});

createAutoApproveSettings(walletStorage, WalletMutex, legacyWalletSettings);

export { StatLabel, portfolioCalloutStorage, portfolioRangeStorage, useCollectibleAsset, useStockIssuers, useStockRedemption, useTokenMarket };
