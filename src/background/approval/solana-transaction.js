import {
  getCompiledTransactionMessageDecoder, getCompiledTransactionMessageEncoder,
  getTransactionDecoder, getTransactionEncoder,
} from "../../shared/solana-kit.js";
import { Encoding, getTransactionSizeLimit } from "../runtime/extension-and-solana.js";
import { createSolanaTransactionValidator } from "../../shared/solana-transaction-validation.js";

export const SolanaTransaction = createSolanaTransactionValidator({
  decodeBase64: value => Encoding.unmarshalBase64(value),
  transactionDecoder: getTransactionDecoder(),
  transactionEncoder: getTransactionEncoder(),
  messageDecoder: getCompiledTransactionMessageDecoder(),
  messageEncoder: getCompiledTransactionMessageEncoder(),
  getTransactionSizeLimit,
});
