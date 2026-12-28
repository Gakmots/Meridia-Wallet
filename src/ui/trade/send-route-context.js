import { useAmounts } from "../components/amount-format.js";
import { useCollectibleAsset } from "../portfolio/wallet-portfolio-context.js";
import { AssetDataApi, useContacts, useDomainResolution, useTokenPortfolio, WalletApi } from "../runtime/wallet-data.js";
import { prefetchScreening, useBlockExplorer, useToast, useMetrics, useWallet, WalletClient } from "../runtime/wallet-environment.js";
import { signWalletTransaction } from "./order-context.js";
import { createSendProviders } from "./send-state.js";

const { SendProvider, useSend, SendNftProvider, useNftSend } = createSendProviders({
  WalletApi, WalletClient, AssetDataApi, useWallet, useTokenPortfolio, useAmounts, useMetrics, useContacts, useBlockExplorer, useToast,
  useDomainResolution, useCollectibleAsset, prefetchScreening, signWalletTransaction,
});

export { SendNftProvider, SendProvider, useNftSend, useSend };
