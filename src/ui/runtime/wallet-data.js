import { http, HTTPError } from "../../shared/http.js";
import { getCompiledTransactionMessageCodec, getCompiledTransactionMessageDecoder, getCompiledTransactionMessageEncoder, getTransactionDecoder, getTransactionEncoder, isAddress as isSolanaAddress } from "../../shared/solana-kit.js";
import { createWalletApi } from "../../shared/wallet-api.js";
import { createContactQuery } from "../address-book/contact-query.js";
import { createAssetDataApi } from "../portfolio/asset-data-api.js";
import { createTokenPortfolioQuery } from "../portfolio/portfolio-queries.js";
import { createSearchApi } from "../search/search-api.js";
import { createDomainResolution } from "../trade/recipient-domain.js";
import { useQuery } from "../vendor/query.js";
import { createWalletTransactionTools, getTransactionSizeLimit } from "./solana-transactions.js";
import { browserApi, useWallet, WalletClient } from "./wallet-environment.js";

const { TransactionValidator: transactionValidator, transactionTools: transactionTools } = createWalletTransactionTools({
  transactionDecoder: getTransactionDecoder(), transactionEncoder: getTransactionEncoder(), messageDecoder: getCompiledTransactionMessageDecoder(), messageEncoder: getCompiledTransactionMessageEncoder(), messageCodec: getCompiledTransactionMessageCodec(),
  getTransactionSizeLimit,
});

const useContacts = createContactQuery({ WalletClient, useQuery: useQuery });

const jupiterDataApiKey = "jup_pub_e2624718e608581f4765271b48e3a0867afc6dc0247aa2be083bb22a0499e582".trim();

const jupiterDataHttp = http.create({
    prefixUrl: "https://api.jup.ag",
    headers: jupiterDataApiKey ? {
      "x-api-key": jupiterDataApiKey
    } : {}
  });

const AssetDataApi = createAssetDataApi(jupiterDataHttp);

const SearchApi = createSearchApi(jupiterDataHttp, AssetDataApi);

const useDomainResolution = createDomainResolution(SearchApi);

const WalletApi = createWalletApi({
  http: http.create({
    headers: { "x-extension-version": browserApi.runtime.getManifest().version },
    retry: { statusCodes: [408, 413, 500, 502, 503] },
  }),
  HttpError: HTTPError,
  isBlockhash: isSolanaAddress,
});

const useTokenPortfolio = createTokenPortfolioQuery({
  useWallet: () => useWallet(), useQuery: useQuery, client: WalletClient, fetchHoldings: address => WalletApi.getHoldings(address),
});

export { AssetDataApi, SearchApi, WalletApi, jupiterDataHttp, transactionTools, transactionValidator, useContacts, useDomainResolution, useTokenPortfolio };
