import { Encoding } from "../../shared/solana-encoding.js";

export const WalletState = { CLEAN: "CLEAN", LOCKED: "LOCKED", UNLOCKED: "UNLOCKED" };
export const SIGNING_REJECTED = "User rejected the signing of the transaction";

export { Encoding };
export {
  getOffchainMessageV1Encoder, getUtf8Decoder, getUtf8Encoder, installEd25519Fallback,
  isAddress as isSolanaAddress, isSignature,
} from "../../shared/solana-kit.js";

export function getTransactionSizeLimit({ messageBytes }) {
  return messageBytes[0] === 0x81 ? 4096 : 1232;
}

