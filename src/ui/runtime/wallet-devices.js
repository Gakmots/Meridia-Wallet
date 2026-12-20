import { createWalletDevices } from "../hardware/wallet-devices.js";
import { checkTransactionVersions } from "./solana-transactions.js";
import { transactionTools, transactionValidator } from "./wallet-data.js";

const { KeystoneWallet, LedgerWallet } = createWalletDevices({ validator: transactionValidator, transactions: transactionTools, checkVersions: checkTransactionVersions });

export { KeystoneWallet, LedgerWallet };
