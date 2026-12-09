export const PASSPHRASE_REQUIRED = "SIGNING_PASSPHRASE_REQUIRED";
export const PASSPHRASE_MISMATCH = "SIGNING_PASSPHRASE_MISMATCH";

export class SigningPassphraseError extends Error {
  constructor(code) {
    super(code === PASSPHRASE_MISMATCH
      ? "The BIP-39 passphrase does not match this account."
      : "Enter the BIP-39 passphrase for this account.");
    this.code = code;
  }
}
