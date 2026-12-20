import { createTrezorWallet } from "./trezor-wallet.js";
import { trezorConnect } from "../vendor/trezor-connect.js";

export const TrezorWallet = createTrezorWallet(trezorConnect);
