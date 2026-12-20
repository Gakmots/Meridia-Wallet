import { createWalletApi } from "../../shared/wallet-api.js";
import { isSolanaAddress as isBlockhash } from "../runtime/extension-and-solana.js";
import { HttpError, walletHttpClient as http } from "../runtime/http-client.js";

export const WalletApi = createWalletApi({ http, HttpError, isBlockhash });
