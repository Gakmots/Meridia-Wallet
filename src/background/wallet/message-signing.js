import { Encoding, WalletState } from "../runtime/extension-and-solana.js";
import {
  address as assertSolanaAddress, compileOffchainMessageV1Envelope, getOffchainMessageV1Encoder,
} from "../../shared/solana-kit.js";
import { WalletSettings } from "./setup.js";
import { bytesToHex, ed25519 } from "../vendor/key-derivation.js";
import { encodeSignInMessage } from "./sign-in-message.js";
import { WalletRoute } from "../../shared/wallet-routes.js";
import {
  LEDGER_OFFCHAIN_ENVELOPE_LIMIT, LEDGER_OFFCHAIN_UNSUPPORTED, decodeLedgerSignature,
  ledgerMessageMatches, ledgerSignersMatch,
} from "../approval/ledger-message.js";
import { MessageValidation } from "../approval/message-validation.js";
import { isExtensionUrl, parseHostname } from "../services/site-policy.js";
import { TrezorOcmsUnsupportedError } from "../../shared/trezor-error.js";
import { WalletMetrics } from "../services/transaction-risk-and-telemetry.js";
import { AddressScreening } from "../services/address-screening.js";
import { ApprovalWindowManager, EncryptedAccountStore, PendingMessages } from "./account-and-request-state.js";
import { ConnectedSites, MAX_OFFCHAIN_MESSAGE_BYTES } from "./settings-and-request-policy.js";
import { getAutoApproveContext } from "./automatic-approval.js";
import { sendNotification } from "./notifications.js";
import { passphrases } from "./operation-state.js";
import { signWithSoftwareSigner, signingPassphraseApproval } from "./signing-policy.js";
import {
  assertCanSignForAccount, assertIsConnectedOrigin, assertIsInitialised, assertSignerNotFlagged,
  getWalletState, listAccounts,
} from "./wallet-access.js";

export async function signMessages(request, sender, skipConnectionCheck) {
  const { origin, signerAddress, messages } = request;
  await Promise.all([
    assertIsInitialised(),
    skipConnectionCheck ? Promise.resolve() : assertIsConnectedOrigin(origin),
  ]);
  await assertCanSignForAccount(origin, signerAddress);

  let siwsMismatch;
  for (const message of messages) {
    const bytes = Encoding.unmarshalBase64(message);
    MessageValidation.assertDoesNotContainTransactionPayload(bytes);
    const mismatch = MessageValidation.getSiwsMismatch(bytes, origin);
    if (mismatch) siwsMismatch = { ...siwsMismatch, ...mismatch };
  }

  const requestId = crypto.randomUUID();
  const account = await EncryptedAccountStore.mustGet(signerAddress);
  const screening = AddressScreening.screen([account.address]);
  const pending = { type: account.type, signerAddress, messages };
  const approval = { requestId, origin, path: WalletRoute.APPROVE_MESSAGE };
  const rejectionMessage = "User rejected the signing of the message";

  function recordMessages(signatures, viewMode) {
    signatures.forEach((_signature, index) => {
      WalletMetrics.recordMessageSigned({
        origin, walletType: account.type, signerAddress: account.address,
        message: messages[index], viewMode,
      });
    });
  }

  switch (account.type) {
    case "readonly":
      PendingMessages.register(requestId, { ...pending, siwsMismatch });
      await ApprovalWindowManager.promptForUserApproval(approval);
      throw new Error("Account is read-only and cannot sign messages");

    case "ledger":
    case "keystone":
    case "trezor": {
      PendingMessages.register(requestId, {
        ...pending, path: account.path,
        ...(account.type === "keystone" && { mfp: account.mfp }),
        siwsMismatch,
      });
      const { isApproved, signatures, viewMode } = await ApprovalWindowManager.promptForUserApproval({
        ...approval, forcePopup: request.forcePopup ?? false,
      });
      if (!isApproved || !signatures) throw new Error(rejectionMessage);
      await assertSignerNotFlagged(origin, screening);
      recordMessages(signatures, viewMode);
      return { signatures };
    }

    case "standalone":
    case "mnemonic": {
      await PendingMessages.register(requestId, { ...pending, siwsMismatch });
      const needsPassphrase = account.requiresPassphrase && !passphrases.has(account.address);
      const session = request.skipApproval || needsPassphrase || siwsMismatch
        ? undefined : await getAutoApproveContext(origin, sender, signerAddress);
      const autoApprove = session?.active === true;

      let viewMode;
      if (request.skipApproval) {
        const { state } = await getWalletState({});
        if (state === WalletState.LOCKED) {
          const { isApproved } = await ApprovalWindowManager.promptForUserApproval({ ...approval, path: WalletRoute.UNLOCK });
          if (!isApproved) throw new Error("Wallet is locked");
        }
      } else if (!autoApprove) {
        const decision = await ApprovalWindowManager.promptForUserApproval({
          ...approval, validate: signingPassphraseApproval(account),
        });
        if (!decision.isApproved) throw new Error(rejectionMessage);
        viewMode = decision.viewMode;
      }

      await assertSignerNotFlagged(origin, screening);
      const signatures = await signWithSoftwareSigner(
        account,
        signer => Promise.all(messages.map(message => signer.signMessage(message))),
        { passphrase: request.signingPassphrase }, autoApprove ? session : undefined,
      );
      recordMessages(signatures, viewMode);
      if (autoApprove && session.shouldNotify) {
        sendNotification({
          title: "Message Signed",
          description: `Message signed successfully on ${origin}.`,
        });
      }
      return { signatures };
    }
  }
}

export async function signOffchainMessage(request, sender) {
  if (request.messageVersion !== 1) throw new Error("Unsupported off-chain message version");
  await Promise.all([assertIsInitialised(), assertIsConnectedOrigin(request.origin)]);
  await assertCanSignForAccount(request.origin, request.signerAddress);
  const messageBytes = Encoding.unmarshalBase64(request.message);
  if (messageBytes.length === 0) throw new Error("Off-chain message must not be empty");
  if (messageBytes.length > MAX_OFFCHAIN_MESSAGE_BYTES) throw new Error("Off-chain message must not exceed 64 KiB");
  MessageValidation.assertDoesNotContainTransactionPayload(messageBytes);
  const siwsMismatch = MessageValidation.getSiwsMismatch(messageBytes, request.origin);
  let messageText;
  try {
    messageText = new TextDecoder("utf-8", {
      fatal: true,
      ignoreBOM: true,
    }).decode(messageBytes);
  } catch {
    throw new Error("Off-chain message must be valid UTF-8");
  }
  if (request.requiredSigners.length === 0) throw new Error("Required signers must not be empty");
  if (request.requiredSigners.length > 255) throw new Error("Required signers must not contain more than 255 signers");
  const requiredSignerKeys = request.requiredSigners.map(key => Encoding.unmarshalBase64(key));
  const signerKey = Encoding.unmarshalBase58(request.signerAddress);
  const signerFingerprint = bytesToHex(signerKey);
  const requiredSignerFingerprints = requiredSignerKeys.map(bytesToHex);
  if (requiredSignerKeys.some(key => key.length !== 32)) throw new Error("Required signers must be 32-byte public keys");
  if (new Set(requiredSignerFingerprints).size !== requiredSignerFingerprints.length) throw new Error("Required signers must not contain duplicates");
  if (!requiredSignerFingerprints.includes(signerFingerprint)) throw new Error("Required signers must include the signer's public key");
  const additionalRequiredSigners = request.requiredSigners.filter((_key, index) => requiredSignerFingerprints[index] !== signerFingerprint);
  const requestId = crypto.randomUUID();
  const account = await EncryptedAccountStore.mustGet(request.signerAddress);
  const screening = AddressScreening.screen([account.address]);
  switch (account.type) {
    case "ledger": {
      const requiredSignatories = requiredSignerKeys.map(key => ({ address: assertSolanaAddress(Encoding.marshalBase58(key)) }));
      const size = getOffchainMessageV1Encoder().getSizeFromValue({ version: 1, content: messageText, requiredSignatories });
      if (size > LEDGER_OFFCHAIN_ENVELOPE_LIMIT) {
        throw new Error(`Off-chain messages on Ledger must not exceed ${LEDGER_OFFCHAIN_ENVELOPE_LIMIT} bytes including required signers`);
      }
      await PendingMessages.register(requestId, {
        type: "ledger", signerAddress: request.signerAddress, messages: [request.message], path: account.path,
        additionalRequiredSigners, siwsMismatch,
      });
      const { isApproved, signatures, viewMode } = await ApprovalWindowManager.promptForUserApproval({
        requestId, origin: request.origin, path: WalletRoute.APPROVE_MESSAGE, forcePopup: request.forcePopup ?? false,
      });
      if (!isApproved || !signatures?.[0]) throw new Error("User rejected the signing of the message");
      await assertSignerNotFlagged(request.origin, screening);

      const signed = decodeLedgerSignature(Encoding.unmarshalBase64(signatures[0]));
      if (!ledgerMessageMatches(signed.signedMessage, messageBytes)) throw new Error(LEDGER_OFFCHAIN_UNSUPPORTED);
      if (!ledgerSignersMatch(signed.signedMessage, requiredSignerKeys) || !ed25519.verify(signed.signature, signed.signedMessage, signerKey)) {
        throw new Error("The connected Ledger device does not match the requested account");
      }
      const signature = Encoding.marshalBase64(signed.signature);
      const signedOffchainMessage = Encoding.marshalBase64(signed.signedMessage);
      WalletMetrics.recordMessageSigned({
        origin: request.origin, walletType: account.type, signerAddress: account.address,
        message: request.message, viewMode,
      });
      return { signature, signedOffchainMessage };
    }
    case "trezor": {
      const requiredSignatories = requiredSignerKeys.map(key => ({ address: assertSolanaAddress(Encoding.marshalBase58(key)) }));
      const envelope = compileOffchainMessageV1Envelope({ version: 1, content: messageText, requiredSignatories });
      const content = new Uint8Array(envelope.content);
      await PendingMessages.register(requestId, {
        type: "trezor", signerAddress: request.signerAddress, messages: [request.message],
        path: account.path, additionalRequiredSigners, siwsMismatch,
      });
      const { isApproved, signatures, viewMode, ocmsUnsupported } = await ApprovalWindowManager.promptForUserApproval({
        requestId, origin: request.origin, path: WalletRoute.APPROVE_MESSAGE, forcePopup: request.forcePopup ?? false,
      });
      if (ocmsUnsupported && isExtensionUrl(request.origin)) throw new TrezorOcmsUnsupportedError();
      if (!isApproved || !signatures?.[0]) throw new Error("User rejected the signing of the message");
      await assertSignerNotFlagged(request.origin, screening);
      assertValidOffchainSignature(
        Encoding.unmarshalBase64(signatures[0]), content, signerKey,
        "The connected Trezor does not match the requested off-chain message or account",
      );
      WalletMetrics.recordMessageSigned({
        origin: request.origin, walletType: account.type, signerAddress: account.address,
        message: request.message, viewMode,
      });
      return { signature: signatures[0], signedOffchainMessage: Encoding.marshalBase64(content) };
    }
    case "standalone":
    case "mnemonic": {
      const requiredSignatories = requiredSignerKeys.map(key => ({ address: assertSolanaAddress(Encoding.marshalBase58(key)) }));
      const envelope = compileOffchainMessageV1Envelope({ version: 1, content: messageText, requiredSignatories });
      const content = new Uint8Array(envelope.content);
      const signedOffchainMessage = Encoding.marshalBase64(content);

      await PendingMessages.register(requestId, {
        type: account.type, signerAddress: request.signerAddress, messages: [request.message],
        additionalRequiredSigners, siwsMismatch,
      });
      const needsPassphrase = account.requiresPassphrase && !passphrases.has(account.address);
      const session = needsPassphrase || siwsMismatch || additionalRequiredSigners.length
        ? undefined : await getAutoApproveContext(request.origin, sender, account.address);
      const autoApprove = session?.active === true;

      const approval = { requestId, origin: request.origin };
      let viewMode;
      if (!autoApprove) {
        const decision = await ApprovalWindowManager.promptForUserApproval({
          ...approval, path: WalletRoute.APPROVE_MESSAGE, validate: signingPassphraseApproval(account),
        });
        if (!decision.isApproved) throw new Error("User rejected the signing of the message");
        viewMode = decision.viewMode;
      }

      await assertSignerNotFlagged(request.origin, screening);
      const signature = await signWithSoftwareSigner(
        account, signer => signer.signMessage(signedOffchainMessage), undefined, autoApprove ? session : undefined,
      );
      assertValidOffchainSignature(
        Encoding.unmarshalBase64(signature), content, signerKey, "The signing account produced an invalid off-chain message signature",
      );
      WalletMetrics.recordMessageSigned({
        origin: request.origin, walletType: account.type, signerAddress: account.address,
        message: request.message, viewMode,
      });
      if (autoApprove && session.shouldNotify) {
        sendNotification({
          title: "Message Signed",
          description: `Message signed successfully on ${request.origin}.`,
        });
      }
      return { signature, signedOffchainMessage };
    }
    case "keystone":
    case "readonly":
      throw new Error("Account does not support off-chain message signing");
  }
}

export async function signIn(request, sender) {
  assertNoSignInLineBreaks(request);
  if (sender.frameId !== 0) await assertIsConnectedOrigin(request.origin);
  const host = new URL(request.origin).host;
  if (request.uri) {
    try {
      new URL(request.uri);
    } catch {
      throw new Error("Invalid sign-in URI");
    }
  }

  const [{ accounts }, { selectedAccountIdx }] = await Promise.all([listAccounts(), WalletSettings.get()]);
  const signIn = { ...request, domain: request.domain || host, address: request.address || accounts[selectedAccountIdx].address };
  const signedMessage = Encoding.marshalBase64(encodeSignInMessage(signIn));
  const { signatures } = await signMessages({
    origin: request.origin, signerAddress: signIn.address, messages: [signedMessage], forcePopup: request.forcePopup,
  }, sender, true);
  await ConnectedSites.append(parseHostname(request.origin) ?? "");
  return { signature: signatures[0], signedMessage };
}

export function assertNoSignInLineBreaks(request) {
  const fields = [
    request.domain, request.address, request.statement, request.uri, request.version, request.chainId,
    request.nonce, request.issuedAt, request.expirationTime, request.notBefore, request.requestId, ...(request.resources ?? []),
  ];
  if (fields.some(value => value && /[\r\n]/.test(value))) throw new Error("Invalid sign-in request");
}

export function assertValidOffchainSignature(signature, message, publicKey, errorMessage) {
  if (signature.length !== 64 || !ed25519.verify(signature, message, publicKey)) throw new Error(errorMessage);
}

export async function getPendingMessage({ id }) {
  const pending = await PendingMessages.get(id);
  if (!pending) throw new Error(`Failed to find message ${id}`);
  return pending;
}
