import { decodeCredentialId, decodePrfInput, encodeBase64, PRF_BYTES } from "../shared/passkey-prf.js";

function randomBytes() {
  return crypto.getRandomValues(new Uint8Array(PRF_BYTES));
}

function readPrfOutput(credential) {
  const first = credential.getClientExtensionResults().prf?.results?.first;
  if (!first || first.byteLength !== PRF_BYTES) return;
  return new Uint8Array(first);
}

export class WebAuthnPrf {
  static async isSupported() {
    try {
      return !!globalThis.isSecureContext && typeof PublicKeyCredential !== "undefined" &&
        await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
    } catch {
      return false;
    }
  }

  static isCancellation(error) {
    return ["NotAllowedError", "AbortError", "OperationError"].includes(error?.name);
  }

  static async register(onProgress) {
    onProgress?.("registering");
    const input = randomBytes();
    const credential = await navigator.credentials.create({
      publicKey: {
        rp: { name: "Meridia Wallet" },
        user: { id: randomBytes(), name: "meridia-wallet", displayName: "Meridia Wallet" },
        challenge: randomBytes(),
        pubKeyCredParams: [{ type: "public-key", alg: -7 }, { type: "public-key", alg: -257 }],
        authenticatorSelection: {
          authenticatorAttachment: "platform",
          residentKey: "required",
          userVerification: "required",
        },
        attestation: "none",
        extensions: { prf: { eval: { first: input } } },
      },
    });
    if (!credential) throw new DOMException("Passkey registration cancelled.", "NotAllowedError");
    const prf = credential.getClientExtensionResults().prf;
    if (!prf?.enabled) throw new Error("This passkey does not support WebAuthn PRF. Use your wallet password.");
    const kdfSalt = encodeBase64(input);
    onProgress?.("verifying");
    // Request an assertion now to verify that this credential can unlock the vault.
    const registrationOutput = readPrfOutput(credential);
    try {
      const secret = await this.evaluate(credential.id, kdfSalt);
      if (registrationOutput && registrationOutput.some((value, index) => value !== secret[index])) {
        secret.fill(0);
        throw new Error("The passkey returned inconsistent PRF output. Use your wallet password.");
      }
      return { credentialId: credential.id, kdfSalt, secret };
    } finally {
      registrationOutput?.fill(0);
    }
  }

  static async evaluate(credentialId, salt, signal) {
    const input = decodePrfInput(salt);
    const credential = await navigator.credentials.get({
      publicKey: {
        challenge: randomBytes(),
        userVerification: "required",
        allowCredentials: [{ type: "public-key", id: decodeCredentialId(credentialId) }],
        extensions: { prf: { eval: { first: input } } },
      },
      signal,
    });
    if (!credential) throw new DOMException("Passkey not selected.", "NotAllowedError");
    if (credential.id !== credentialId) throw new Error("Select the passkey registered for this wallet.");
    const output = readPrfOutput(credential);
    if (!output) throw new Error("This passkey did not return PRF output. Use your wallet password.");
    return output;
  }
}
