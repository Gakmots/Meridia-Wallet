import { normalizePassphrase } from "../../shared/bip39.js";
import {
  PASSPHRASE_MISMATCH,
  PASSPHRASE_REQUIRED,
  SigningPassphraseError,
} from "../../shared/signing-passphrase.js";

export async function useSoftwareSigner({
  encryption, decodeBase64, createSigner, derivePrivateKey, assertUnlocked, session, requestPassphrase,
}, account, operation, { purpose = "sign", passphrase, approvalSignal } = {}) {
  if (!account.requiresPassphrase) {
    const privateKey = await encryption.decrypt(decodeBase64(account.privateKey));
    try {
      return await operation(await createSigner(privateKey), privateKey);
    } finally {
      privateKey.fill(0);
    }
  }

  const sessionSignal = session.signal;
  const signal = approvalSignal ? AbortSignal.any([sessionSignal, approvalSignal]) : sessionSignal;
  await assertUnlocked();
  signal.throwIfAborted();

  if (purpose === "export") passphrase = await requestPassphrase(account.address, signal);
  const entered = passphrase !== undefined;
  if (entered && (typeof passphrase !== "string" || passphrase.length === 0)) {
    throw new SigningPassphraseError(PASSPHRASE_REQUIRED);
  }

  const bytes = entered ? new TextEncoder().encode(normalizePassphrase(passphrase))
    : await session.read(account.address, signal);
  if (!bytes) throw new SigningPassphraseError(PASSPHRASE_REQUIRED);

  let mnemonicBytes;
  let privateKey;
  try {
    signal.throwIfAborted();
    mnemonicBytes = await encryption.decrypt(decodeBase64(account.mnemonic));
    privateKey = await derivePrivateKey(
      new TextDecoder().decode(mnemonicBytes),
      new TextDecoder().decode(bytes),
      account,
    );
    const signer = await createSigner(privateKey);
    if (signer.address !== account.address) throw new SigningPassphraseError(PASSPHRASE_MISMATCH);

    signal.throwIfAborted();
    const result = await operation(signer, privateKey);
    if (entered && purpose === "sign") await session.remember(account.address, bytes, signal);
    signal.throwIfAborted();
    return result;
  } finally {
    privateKey?.fill(0);
    mnemonicBytes?.fill(0);
    bytes.fill(0);
  }
}
