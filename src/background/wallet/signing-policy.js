import { SoftwareSigner } from "../approval/software-signer.js";
import { Encoding } from "../runtime/extension-and-solana.js";
import { extensionBrowser } from "../runtime/browser.js";
import { isExtensionPage } from "../services/site-policy.js";
import { RuntimeMessenger } from "../messaging/runtime-messenger.js";
import { ApprovalWindowManager, WalletEncryption } from "./account-and-request-state.js";
import { AutoApproveSessions } from "./settings-and-request-policy.js";
import { PassphrasePopup } from "../passphrase-popup.js";
import { useSoftwareSigner } from "../approval/software-signing.js";
import { deriveMnemonicPrivateKey } from "./account-import.js";
import { isAutoApproveSessionCurrent } from "./automatic-approval.js";
import { passphrases, signingPolicyMutex } from "./operation-state.js";
import { assertIsUnlocked } from "./wallet-access.js";

const passphrasePopup = new PassphrasePopup();

export function withSoftwareSigner(account, operation, options) {
  return useSoftwareSigner({
    encryption: WalletEncryption,
    decodeBase64: value => Encoding.unmarshalBase64(value),
    createSigner: key => SoftwareSigner.fromPrivateKey(key),
    derivePrivateKey: (mnemonic, passphrase, record) => deriveMnemonicPrivateKey(mnemonic, passphrase, record),
    assertUnlocked: () => assertIsUnlocked(),
    session: passphrases,
    requestPassphrase: (address, signal) => passphrasePopup.request({
      browser: extensionBrowser, messenger: RuntimeMessenger, isExtensionPage, address, signal,
    }),
  }, account, operation, options);
}

export async function verifyBiometricSigning(enable = false) {
  const result = await ApprovalWindowManager.runPasskeyPopup({ verify: true });
  if (!result.success || typeof result.prfOutput !== "string") {
    if (result.cancelled) throw new Error("Biometric confirmation was cancelled.");
    throw new Error(result.error ?? "Biometric confirmation was cancelled.");
  }
  const secret = Encoding.unmarshalBase64(result.prfOutput);
  try {
    await WalletEncryption.verifyPasskeyAssertion(secret, enable);
  } finally {
    secret.fill(0);
  }
}

export async function signWithSoftwareSigner(account, operation, options, autoApproval) {
  return signingPolicyMutex.runExclusive(async () => {
    if (autoApproval && !await isAutoApproveSessionCurrent(autoApproval)) {
      throw new Error("The Auto Approve session ended. Review the request again.");
    }
    if ((await WalletEncryption.getPasskeySettings()).biometricSigning) {
      await verifyBiometricSigning();
    }
    return withSoftwareSigner(account, operation, options);
  });
}

export async function setBiometricSigning({ enabled, password }) {
  return signingPolicyMutex.runExclusive(async () => {
    await assertIsUnlocked();
    if (enabled === true) {
      if (!(await WalletEncryption.getPasskeySettings()).passkeyCredentialId) {
        throw new Error("Set up Biometric Unlock first.");
      }
      await verifyBiometricSigning(true);
    } else if (enabled === false && typeof password === "string") {
      await WalletEncryption.verifyPassword(password);
      await WalletEncryption.disableBiometricSigning();
    } else {
      throw new Error("Invalid Biometric Signing preference.");
    }
    await AutoApproveSessions.clear();
    return {};
  });
}

export function signingPassphraseApproval(account) {
  if (!account.requiresPassphrase) return;
  return async (passphrase, approvalSignal) => {
    if (passphrase === undefined && passphrases.has(account.address)) return;
    await withSoftwareSigner(account, () => {}, { passphrase, approvalSignal });
  };
}
