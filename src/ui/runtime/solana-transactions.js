import { createSolanaTransactionValidator } from "../../shared/solana-transaction-validation.js";
import { Encoding } from "./codecs.js";

export { maxTransactionVersion, assertSupportedTransactionVersions as checkTransactionVersions } from "../../shared/hardware-transaction-version.js";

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
