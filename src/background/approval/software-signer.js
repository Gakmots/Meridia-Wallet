import {
  createKeyPairFromPrivateKeyBytes, getAddressFromPublicKey, getTransactionEncoder, partiallySignTransaction, signBytes,
} from "../../shared/solana-kit.js";
import { Encoding } from "../../shared/solana-encoding.js";
import { SolanaTransaction } from "./solana-transaction.js";

export class SoftwareSigner {
  #keyPair;
  #address;

  constructor(keyPair, address) {
    this.#keyPair = keyPair;
    this.#address = address;
  }

  static async fromPrivateKey(privateKey) {
    const keyPair = await createKeyPairFromPrivateKeyBytes(privateKey);
    return new SoftwareSigner(keyPair, await getAddressFromPublicKey(keyPair.publicKey));
  }

  get address() {
    return this.#address;
  }

  async signTransaction(transaction) {
    const { messageBytes, signatures } = SolanaTransaction.validate(transaction, this.#address);
    const signed = await partiallySignTransaction([this.#keyPair], { messageBytes, signatures });
    return Encoding.marshalBase64(getTransactionEncoder().encode(signed));
  }

  async signMessage(encodedMessage) {
    const message = Encoding.unmarshalBase64(encodedMessage);
    return Encoding.marshalBase64(await signBytes(this.#keyPair.privateKey, message));
  }
}
