import { ed25519 } from "../../background/vendor/key-derivation.js";
import {
  Encoding, SolanaError,
  SOLANA_ERROR__KEYS__INVALID_PRIVATE_KEY_BYTE_LENGTH,
  SOLANA_ERROR__SUBTLE_CRYPTO__DISALLOWED_IN_INSECURE_CONTEXT,
} from "../runtime/codecs.js";

export function createSyncSigningKeyFactory({ transactionValidator, transactionTools }) {
  return async function createSyncSigningKey(privateKey) {
    if (privateKey.length !== 32) {
      throw new SolanaError(SOLANA_ERROR__KEYS__INVALID_PRIVATE_KEY_BYTE_LENGTH, { actualLength: privateKey.length });
    }
    if (!globalThis.isSecureContext) throw new SolanaError(SOLANA_ERROR__SUBTLE_CRYPTO__DISALLOWED_IN_INSECURE_CONTEXT);

    const address = Encoding.marshalBase58(ed25519.getPublicKey(privateKey));

    async function signTransaction(input) {
      const { messageBytes, signatures } = transactionValidator.validate(input, address);
      const signature = ed25519.sign(messageBytes, privateKey);
      return Encoding.marshalBase64(transactionTools.marshalTransaction(
        messageBytes, { ...signatures, [address]: signature },
      ));
    }

    async function signMessage(input) {
      const message = Encoding.unmarshalBase64(input);
      return Encoding.marshalBase64(ed25519.sign(message, privateKey));
    }

    return { address, signTransaction, signMessage };
  };
}
