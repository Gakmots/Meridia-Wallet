import { createSolanaTransactionValidator } from "../../shared/solana-transaction-validation.js";
import { Encoding, SolanaError, SOLANA_ERROR__TRANSACTION_ERROR__UNSUPPORTED_VERSION } from "./codecs.js";

const versionOneAccounts = new Set(["standalone", "mnemonic", "privy"]);

export function maxTransactionVersion(accountType) {
  return versionOneAccounts.has(accountType) ? 1 : 0;
}

export function checkTransactionVersions(transactions, accountType) {
  if (maxTransactionVersion(accountType) === 1 || !transactions.some(transaction => transaction.version === 1)) return;
  const error = new SolanaError(SOLANA_ERROR__TRANSACTION_ERROR__UNSUPPORTED_VERSION);
  error.code = "SOLANA_TRANSACTION_VERSION_UNSUPPORTED";
  error.message = "Solana transaction version 1 is not supported";
  throw error;
}

export function getTransactionSizeLimit({ messageBytes }) {
  return messageBytes[0] === 0x81 ? 4096 : 1232;
}

export function createWalletTransactionTools({
  transactionDecoder, transactionEncoder, messageDecoder, messageEncoder, messageCodec, getTransactionSizeLimit,
}) {
  const TransactionValidator = createSolanaTransactionValidator({
    decodeBase64: value => Encoding.unmarshalBase64(value),
    transactionDecoder, transactionEncoder, messageDecoder, messageEncoder, getTransactionSizeLimit,
  });

  function unmarshalTransaction(input) {
    return transactionDecoder.decode(typeof input === "string" ? Encoding.unmarshalBase64(input) : input);
  }

  function marshalTransaction(messageBytes, signatures) {
    return transactionEncoder.encode({ messageBytes, signatures });
  }

  function replaceBlockhash(input, blockhash) {
    const transaction = unmarshalTransaction(input);
    const message = messageCodec.decode(transaction.messageBytes);
    const signatures = Object.fromEntries(Object.keys(transaction.signatures).map(address => [address, null]));
    return Encoding.marshalBase64(marshalTransaction(messageCodec.encode({ ...message, lifetimeToken: blockhash }), signatures));
  }

  return { TransactionValidator, transactionTools: { marshalTransaction, unmarshalTransaction, replaceBlockhash } };
}
