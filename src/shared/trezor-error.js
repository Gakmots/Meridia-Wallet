export class TrezorOcmsUnsupportedError extends Error {
  name = "TrezorOcmsUnsupportedError";

  constructor() {
    super("Off-chain message signing requires Trezor firmware 2.12.4 or later. Please update your device in Trezor Suite.");
  }

  static is(error) {
    return error instanceof Error && error.name === "TrezorOcmsUnsupportedError";
  }
}
