import { TrezorWallet } from "../services/wallet-api-and-hardware.js";

export async function trezorGetAddresses(request) {
  return TrezorWallet.getAddresses(request);
}

export async function trezorSignTransaction(request) {
  return TrezorWallet.signTransaction(request);
}

export async function trezorSignOffchainMessage(request) {
  return TrezorWallet.signOffchainMessage(request);
}
