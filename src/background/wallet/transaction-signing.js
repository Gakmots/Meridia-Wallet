import { WalletApi } from "../services/wallet-api.js";
import { SIGNING_REJECTED, WalletState } from "../runtime/extension-and-solana.js";
import { WalletRoute } from "../../shared/wallet-routes.js";
import { UnsupportedTransactionVersionError } from "../../shared/hardware-transaction-version.js";
import { assertSupportedTransactionVersions } from "../approval/transaction-policy.js";
import { WalletMetrics } from "../services/transaction-risk-and-telemetry.js";
import { AddressScreening } from "../services/address-screening.js";
import {
  ApprovalWindowManager, EncryptedAccountStore, PendingTransactions,
} from "./account-and-request-state.js";
import { AutoApproveSessions, TransactionRequest } from "./settings-and-request-policy.js";
import { getAutoApproveSettingsForTransactions, isAutoApproveSessionCurrent } from "./automatic-approval.js";
import { sendNotification } from "./notifications.js";
import { passphrases } from "./operation-state.js";
import { signWithSoftwareSigner, signingPassphraseApproval } from "./signing-policy.js";
import {
  assertCanSignForAccount, assertIsConnectedOrigin, assertIsInitialised, assertSignerNotFlagged,
  getWalletState,
} from "./wallet-access.js";

export async function signAndSendTransactions(request, sender) {
  const { origin, signerAddress, transactions } = request;
  const supportedChain = chain => chain === "solana:mainnet" || chain === "solana:devnet";
  if (!Array.isArray(transactions) || transactions.length === 0 ||
      !transactions.every(entry => typeof entry?.transaction === "string" && supportedChain(entry.chain))) {
    throw new Error("invalid sign and send request");
  }

  await Promise.all([assertIsInitialised(), assertIsConnectedOrigin(origin)]);
  await assertCanSignForAccount(origin, signerAddress);

  const signingRequest = {
    origin, signerAddress, transactions: transactions.map(({ transaction }) => transaction),
  };
  TransactionRequest.sanitise(signingRequest, signerAddress);
  if (signingRequest.transactions.length !== transactions.length) {
    throw new Error("invalid sign and send request");
  }
  const { signedTransactions } = await signTransactions(signingRequest, sender);
  if (signedTransactions.length !== transactions.length) {
    throw new Error("invalid signed transaction response");
  }
  const broadcasts = await Promise.all(signedTransactions.map((transaction, index) => {
    const network = transactions[index].chain === "solana:mainnet" ? "mainnet" : "devnet";
    return WalletApi.postBroadcast(transaction, network);
  }));
  return { signatures: broadcasts.map(({ signature }) => signature) };
}

export async function signTransactions(request, sender) {
  await Promise.all([assertIsInitialised(), assertIsConnectedOrigin(request.origin)]);
  await assertCanSignForAccount(request.origin, request.signerAddress);

  const sanitizedRequest = TransactionRequest.sanitise(request, request.signerAddress);
  const requestId = crypto.randomUUID();
  const signingBatchId = crypto.randomUUID();
  const account = await EncryptedAccountStore.mustGet(request.signerAddress);
  const screening = AddressScreening.screen([account.address]);
  const hardwareAccount = ["ledger", "keystone", "trezor"].includes(account.type);
  assertSupportedTransactionVersions(sanitizedRequest, account.type);
  if (request.refreshBlockhash && (request.transactions.length !== 1 || !hardwareAccount)) {
    throw new Error("Blockhash refresh requires a single hardware transaction");
  }

  const approval = { requestId, origin: request.origin, path: WalletRoute.APPROVE_TRANSACTION };
  const pending = { type: account.type, signerAddress: account.address, transactions: request.transactions };

  function recordSignatures(signatures, viewMode, refreshed = false) {
    return Promise.all(signatures.map((signature, index) => WalletMetrics.recordTransactionSigned({
      origin: request.origin,
      walletType: account.type,
      signerAddress: account.address,
      signingBatchId,
      transaction: refreshed ? signature : request.transactions[index],
      signedTransaction: signature,
      viewMode,
    })));
  }

  if (account.type === "readonly") {
    PendingTransactions.register(requestId, pending);
    await ApprovalWindowManager.promptForUserApproval(approval);
    throw new Error("Account is read-only and cannot sign transactions");
  }

  if (hardwareAccount) {
    const { type, path } = account;
    PendingTransactions.register(requestId, {
      ...pending,
      signerAddress: type === "ledger" ? account.address : request.signerAddress,
      refreshBlockhash: request.refreshBlockhash,
      path,
      ...(type === "keystone" && { mfp: account.mfp }),
      ...(type === "trezor" && { devicePrepared: request.devicePrepared }),
    });
    const { isApproved, signatures, viewMode, lastValidBlockHeight, v1Unsupported } = await ApprovalWindowManager.promptForUserApproval({
      ...approval,
      forcePopup: request.forcePopup ?? false,
    });
    if (v1Unsupported && sanitizedRequest.some(({ version }) => version === 1)) {
      throw new UnsupportedTransactionVersionError();
    }
    if (!isApproved || !signatures) throw new Error(SIGNING_REJECTED);
    await assertSignerNotFlagged(request.origin, screening);
    await recordSignatures(signatures, viewMode, request.refreshBlockhash);
    return { signedTransactions: signatures, lastValidBlockHeight };
  }

  if (account.type !== "standalone" && account.type !== "mnemonic") return;

  const needsPassphrase = account.requiresPassphrase && !passphrases.has(account.address);
  const decision = request.skipApproval || needsPassphrase ? { mode: "manual" }
    : await getAutoApproveSettingsForTransactions(request.origin, sender, request.transactions, account.address, sanitizedRequest);
  const automatic = decision.mode === "session";
  let viewMode;
  let signedTransactions;
  try {
    if (request.skipApproval) {
      const { state } = await getWalletState({});
      if (state === WalletState.LOCKED) {
        const { isApproved } = await ApprovalWindowManager.promptForUserApproval({ ...approval, path: WalletRoute.UNLOCK });
        if (!isApproved) throw new Error("Wallet is locked");
      }
    } else if (!automatic) {
      await PendingTransactions.register(requestId, {
        ...pending, ...(decision.mode === "offer" && { autoApproveSessionMinutes: decision.minutes }),
      });
      const confirmation = await ApprovalWindowManager.promptForUserApproval({
        ...approval, validate: signingPassphraseApproval(account),
      });
      if (!confirmation.isApproved) throw new Error(SIGNING_REJECTED);
      viewMode = confirmation.viewMode;
    }
    await assertSignerNotFlagged(request.origin, screening);
    signedTransactions = await signWithSoftwareSigner(
      account, signer => Promise.all(request.transactions.map(transaction => signer.signTransaction(transaction))),
      { passphrase: request.signingPassphrase }, automatic ? decision : undefined,
    );
  } catch (error) {
    if (decision.reservation) {
      await AutoApproveSessions.release(decision.reservation).catch(releaseError => {
        console.error("Could not release Auto Approve spending reservation", releaseError);
      });
    }
    throw error;
  }

  if (decision.mode === "offer") {
    try {
      if (await isAutoApproveSessionCurrent(decision, false)) {
        await AutoApproveSessions.assess({ ...decision, start: true });
      }
    } catch (error) {
      console.error("Could not start Auto Approve session", error);
    }
  }
  await recordSignatures(signedTransactions, viewMode);
  if (automatic && decision.shouldNotify) {
    sendNotification({ title: "Transaction Signed", description: "Transaction signed successfully on " + request.origin + "." });
  }
  return { signedTransactions };
}

export async function getPendingTransaction({ id }) {
  const pending = await PendingTransactions.get(id);
  if (!pending) throw new Error(`Failed to find transaction ${id}`);
  return pending;
}
