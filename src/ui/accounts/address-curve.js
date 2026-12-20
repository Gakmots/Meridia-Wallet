import { ed25519 } from "../../background/vendor/key-derivation.js";
import { getAddressEncoder, isAddress } from "../../shared/solana-kit.js";

export function isOnCurve(address) {
  if (!isAddress(address)) return false;
  try {
    ed25519.Point.fromBytes(getAddressEncoder().encode(address));
    return true;
  } catch {
    return false;
  }
}

export function useAddressCurve() {
  return { isOnCurve };
}
