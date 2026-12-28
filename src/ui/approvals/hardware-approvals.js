import { t } from "../i18n/index.js";
import { UNSUPPORTED_TRANSACTION_VERSION } from "../../shared/hardware-transaction-version.js";
import { openDeviceReconnect } from "../hardware/reconnect-device.js";
import { html, nothing } from "../vendor/lit-html.js";
import { createMemo, createSignal, onCleanup, onMount, untrack } from "../runtime/solid-reactivity.js";

const LEDGER_PROMPT = {
  UNLOCK: t("Unlock your Ledger device"),
  OPEN_APP: t("Open the Solana app on your Ledger device"),
  APPROVE: t("Approve on your Ledger device"),
};
const TREZOR_PROMPT = t("Approve in Trezor Suite and on your device");

function approvalError(error) {
  return html`<div class="space-y-2 rounded-xl bg-red-900/15 px-4 py-3 text-red-400 ring-1 ring-red-800">${t("Error:")} ${error}</div>`;
}

function devicePrompt({ instruction, total, progress }) {
  return html`
    <div class="flex flex-col items-center justify-center gap-6 rounded-xl bg-zinc-900 py-10">
      <wa-spinner label=${t("Loading")} class="size-12  text-zinc-500"></wa-spinner>
      <div class="text-zinc-400">
        ${instruction}${total > 1 ? html`<span> (${progress}/${total})</span>` : nothing}
      </div>
    </div>
  `;
}

function offchainMessageUnsupported(device) {
  return html`
    <div class="space-y-2 rounded-xl bg-yellow-900/15 px-4 py-3 text-yellow-400 ring-1 ring-yellow-800">
      <div class="flex items-center gap-2">
        <div class="i-tabler:info-triangle size-5"></div>
        <div class="font-semibold">${t("Not Supported")}</div>
      </div>
      <div class="leading-5">${device} ${t("requires off-chain message signing, which the app must support. Try a different wallet or contact the app's team.")}</div>
    </div>
  `;
}

const keystoneTroubleshooting = html`
  <p class="leading-5 text-yellow-400">${t("Facing issues? Ensure that your Keystone device is unlocked and in the main page, then re-connect and re-approve the connection.")}</p>
`;
const ledgerTroubleshooting = html`
  <p class="leading-5 text-yellow-400">${t("Facing issues? Ensure that your Ledger device is unlocked and in the Solana app, then re-connect and re-approve the connection.")}</p>
`;

function waitForTrezor() {
  return new Promise(resolve => setTimeout(resolve, 1500));
}

export function createHardwareApprovals({
  ApprovalButtons, Keystone, Ledger, LedgerAction, WalletApi, WalletClient,
  hasExtraSigners, decodeBase64, encodeBase64, isExtensionUrl, isOffchainMessageUnsupported,
  isLedgerDisconnected, isLedgerMessageUnsupported, isLedgerBlindSigningRequired,
  replaceBlockhash, useMetrics, useSearchParams,
}) {
  async function reportUnsupportedVersion(id, error) {
    if (error?.code !== UNSUPPORTED_TRANSACTION_VERSION) return false;
    await WalletClient.approve({ id, isApproved: false, v1Unsupported: true });
    return true;
  }

  async function refreshBlockhash(transaction) {
    const { blockhash, lastValidBlockHeight } = await WalletApi.getLatestBlockhash();
    return { transaction: replaceBlockhash(transaction, blockhash), lastValidBlockHeight };
  }

  async function signTransactions({ transactions, shouldRefreshBlockhash, prepare, sign, isDisposed, onSign }) {
    if (!(await prepare())) return null;
    const signatures = [];
    let lastValidBlockHeight;
    for (const transaction of transactions) {
      if (isDisposed()) return null;
      onSign();
      const refreshed = shouldRefreshBlockhash ? await refreshBlockhash(transaction) : undefined;
      if (isDisposed()) return null;
      lastValidBlockHeight = refreshed?.lastValidBlockHeight;
      signatures.push(await sign(refreshed?.transaction ?? transaction));
    }
    return isDisposed() ? null : { signatures, lastValidBlockHeight };
  }

  function deviceButtons({ sign, back, error, disconnected = () => false, unsupported = () => false }) {
    return ApprovalButtons({
      onApproveClick: sign,
      onCancelClick: back,
      cancelTitle: t("Back"),
      get approveTitle() { return error() === null ? t("Sign") : disconnected() ? t("Connect Ledger") : t("Retry"); },
      get isApproveDisabled() { return error() === null || unsupported(); },
    });
  }

  function reconnectLink(device, showError) {
    return device ? html`<button class="cursor-pointer text-primary-200" type="button"
      @click=${() => openDeviceReconnect(device).catch(() => showError(t("Could not open the device reconnect page.")))}>${t("Reconnect")} ${device === "ledger" ? "Ledger" : "Keystone"}</button>` : nothing;
  }

  function hardwareFeedback({ error, instruction, progress, total, sign, back, troubleshooting = nothing, device, showError }) {
    const buttons = deviceButtons({ sign, back, error });
    return () => html`
      ${error() ? [approvalError(error()), troubleshooting, reconnectLink(device, showError)]
        : devicePrompt({ instruction: instruction(), progress: progress(), total: total() })}
      ${buttons}
    `;
  }

  function TrezorMessageApproval(props) {
    const [query] = useSearchParams();
    const origin = createMemo(() => typeof query.origin === "string" ? query.origin : "");
    const [error, setError] = createSignal(null);
    const { recordError } = useMetrics();
    let active = true;
    onCleanup(() => { active = false; });

    async function sign() {
      const request = props.pendingMsg;
      if (request.type !== "trezor" || !hasExtraSigners(request)) return;
      setError(null);
      try {
        const message = request.messages[0];
        if (message === undefined) throw new Error("No message to sign");
        let result;
        try {
          const { signature } = await WalletClient.trezorSignOffchainMessage({
            signerAddress: request.signerAddress,
            path: request.path,
            message,
            additionalRequiredSigners: request.additionalRequiredSigners,
          });
          result = { isApproved: true, signatures: [signature] };
        } catch (error) {
          if (!isOffchainMessageUnsupported(error) || !isExtensionUrl(origin())) throw error;
          result = { isApproved: false, ocmsUnsupported: true };
        }
        if (active) await WalletClient.approve({ id: request.id, ...result });
      } catch (failure) {
        recordError(failure, { error: { type: "trezor:sign-msg" } });
        setError(failure instanceof Error ? failure.message : t("Unknown error occurred."));
      }
    }

    onMount(() => sign());
    const buttons = deviceButtons({ sign, back: () => props.setView("message"), error });
    return () => html`
      ${hasExtraSigners(props.pendingMsg)
        ? error() ? approvalError(error()) : devicePrompt({ instruction: TREZOR_PROMPT })
        : offchainMessageUnsupported("Trezor")}
      ${buttons}
    `;
  }

  function KeystoneMessageApproval(props) {
    const [error, setError] = createSignal(null);
    const { recordError } = useMetrics();
    const [signedCount, setSignedCount] = createSignal(0);

    async function sign() {
      setError(null);
      if (props.pendingMsg.type !== "keystone") return;
      try {
        const signatures = [];
        for (const message of props.pendingMsg.messages) {
          const { mfp, path } = props.pendingMsg;
          const signature = await Keystone.signMessage(mfp, path, message);
          setSignedCount(count => count + 1);
          signatures.push(encodeBase64(signature));
        }
        WalletClient.approve({ id: props.pendingMsg.id, isApproved: true, signatures });
      } catch (failure) {
        recordError(failure, { error: { type: "keystone:sign-msg" } });
        setError(failure instanceof Error ? failure.message : t("Unknown error occurred."));
      }
    }

    onMount(() => sign());
    return hardwareFeedback({
      error,
      instruction: () => t("Approve with your Keystone device"),
      progress: () => signedCount() + 1,
      total: () => props.pendingMsg.messages.length,
      sign,
      back: () => props.setView("message"),
      troubleshooting: keystoneTroubleshooting,
      device: "keystone",
      showError: setError,
    });
  }

  function LedgerMessageApproval(props) {
    const canSign = createMemo(() => props.pendingMsg.type === "ledger" && hasExtraSigners(props.pendingMsg));
    const [error, setError] = createSignal(null);
    const [needsConnection, setNeedsConnection] = createSignal(false);
    const [unsupported, setUnsupported] = createSignal(false);
    const [needsBlindSigning, setNeedsBlindSigning] = createSignal(false);
    const [instruction, setInstruction] = createSignal(LEDGER_PROMPT.APPROVE);
    const { recordError } = useMetrics();

    async function sign() {
      setError(null);
      setNeedsConnection(false);
      setUnsupported(false);
      setNeedsBlindSigning(false);
      if (props.pendingMsg.type !== "ledger" || !hasExtraSigners(props.pendingMsg)) return;
      try {
        setInstruction(LEDGER_PROMPT.APPROVE);
        const requiredSigners = props.pendingMsg.additionalRequiredSigners.map(decodeBase64);
        const message = props.pendingMsg.messages[0];
        if (message === undefined) throw new Error("No message to sign");
        const signature = await Ledger.signOffchainMessage(props.pendingMsg.path, message, requiredSigners, action => {
          switch (action) {
            case LedgerAction.UnlockDevice:
              setInstruction(LEDGER_PROMPT.UNLOCK);
              break;
            case LedgerAction.ConfirmOpenApp:
              setInstruction(LEDGER_PROMPT.OPEN_APP);
              break;
            case LedgerAction.SignPersonalMessage:
              setInstruction(LEDGER_PROMPT.APPROVE);
              break;
          }
        });
        await WalletClient.approve({ id: props.pendingMsg.id, isApproved: true, signatures: [encodeBase64(signature)] });
      } catch (failure) {
        console.error(failure);
        recordError(failure, { error: { type: "ledger:sign-msg", ...Ledger.describeError(failure) } });
        setNeedsConnection(isLedgerDisconnected(failure));
        setUnsupported(isLedgerMessageUnsupported(failure));
        setNeedsBlindSigning(isLedgerBlindSigningRequired(failure));
        setError(Ledger.extractErrorMessage(failure));
      }
    }

    async function pairAndSign() {
      setError(null);
      try {
        await openDeviceReconnect("ledger");
      } catch (failure) {
        setError(Ledger.extractErrorMessage(failure));
        return;
      }
      setNeedsConnection(false);
      setError(t("Grant device access in the reconnect tab, then retry."));
    }

    const back = () => props.setView("message");
    const buttons = deviceButtons({
      sign: () => needsConnection() ? pairAndSign() : sign(), back, error,
      disconnected: needsConnection, unsupported,
    });
    const backOnly = deviceButtons({ sign: () => {}, back, error: () => null });
    onMount(() => { sign(); });
    return () => !canSign() ? [offchainMessageUnsupported("Ledger"), backOnly] : html`
      ${error() ? [
        approvalError(error()),
        !unsupported() && !needsBlindSigning() ? html`
          <p class="leading-5 text-yellow-400">${t("Connect and unlock your Ledger, then open the Solana app and try again.")}</p>
        ` : nothing,
      ] : devicePrompt({ instruction: instruction() })}
      ${buttons}
    `;
  }

  function KeystoneTransactionApproval(props) {
    const [error, setError] = createSignal(null);
    const { recordError } = useMetrics();
    const [progress, setProgress] = createSignal(0);
    let disposed = false;
    onCleanup(() => { disposed = true; });

    async function sign() {
      setError(null);
      if (props.pendingTx.type !== "keystone") return;
      try {
        setProgress(0);
        const signatures = [];
        let lastValidBlockHeight;
        for (const transaction of props.pendingTx.transactions) {
          if (disposed) return;
          setProgress(count => count + 1);
          const { mfp, path, signerAddress, refreshBlockhash: shouldRefreshBlockhash } = props.pendingTx;
          const result = await Keystone.signTransaction(mfp, path, signerAddress, transaction, shouldRefreshBlockhash ? async () => {
            const refreshed = await refreshBlockhash(transaction);
            if (disposed) throw new Error("Signing cancelled");
            return refreshed;
          } : undefined);
          lastValidBlockHeight = result.lastValidBlockHeight;
          signatures.push(encodeBase64(result.signature));
        }
        if (disposed) return;
        WalletClient.approve({ id: props.pendingTx.id, isApproved: true, signatures, lastValidBlockHeight });
      } catch (failure) {
        if (disposed) return;
        if (await reportUnsupportedVersion(props.pendingTx.id, failure)) return;
        recordError(failure, { error: { type: "keystone:sign-tx" } });
        setError(failure instanceof Error ? failure.message : t("Unknown error occurred."));
      }
    }

    onMount(() => sign());
    return hardwareFeedback({
      error,
      instruction: () => t("Approve with your Keystone device"),
      progress,
      total: () => props.pendingTx.transactions.length,
      sign,
      back: () => props.setView("simulation"),
      troubleshooting: keystoneTroubleshooting,
      device: "keystone",
      showError: setError,
    });
  }

  function LedgerTransactionApproval(props) {
    const clearSigning = untrack(() => props.ledgerSigning?.enabled() !== false);
    const [error, setError] = createSignal(null);
    const { recordError } = useMetrics();
    const [progress, setProgress] = createSignal(0);
    const [instruction, setInstruction] = createSignal(LEDGER_PROMPT.APPROVE);
    let disposed = false;
    onCleanup(() => { disposed = true; });

    async function sign() {
      setError(null);
      const request = props.pendingTx;
      if (request.type !== "ledger") return;
      try {
        const result = await signTransactions({
          transactions: request.transactions,
          shouldRefreshBlockhash: !!request.refreshBlockhash,
          prepare() {
            setInstruction(LEDGER_PROMPT.APPROVE);
            setProgress(0);
            return true;
          },
          async sign(transaction) {
            const signature = await Ledger.signTransaction(request.path, request.signerAddress, transaction, action => {
              if (action === LedgerAction.UnlockDevice) setInstruction(LEDGER_PROMPT.UNLOCK);
              else if (action === LedgerAction.ConfirmOpenApp) setInstruction(LEDGER_PROMPT.OPEN_APP);
              else setInstruction(LEDGER_PROMPT.APPROVE);
            }, clearSigning);
            return encodeBase64(signature);
          },
          isDisposed: () => disposed,
          onSign: () => setProgress(count => count + 1),
        });
        if (result) WalletClient.approve({ id: request.id, isApproved: true, ...result });
      } catch (failure) {
        if (disposed || await reportUnsupportedVersion(request.id, failure)) return;
        console.error(failure);
        const message = Ledger.extractErrorMessage(failure);
        recordError(failure, { error: { type: "ledger:sign-tx", ...Ledger.describeError(failure) } });
        setError(message);
      }
    }

    onMount(() => sign());
    return hardwareFeedback({
      error,
      instruction: instruction,
      progress,
      total: () => props.pendingTx.transactions.length,
      sign,
      back: () => props.setView("simulation"),
      troubleshooting: ledgerTroubleshooting,
      device: "ledger",
      showError: setError,
    });
  }

  function TrezorTransactionApproval(props) {
    const [error, setError] = createSignal(null);
    const { recordError } = useMetrics();
    const [progress, setProgress] = createSignal(0);
    let disposed = false;
    onCleanup(() => { disposed = true; });

    async function sign() {
      const request = props.pendingTx;
      if (request.type !== "trezor") return;
      try {
        setProgress(0);
        setError(null);
        const result = await signTransactions({
          transactions: request.transactions,
          shouldRefreshBlockhash: !!request.refreshBlockhash,
          async prepare() {
            if (request.refreshBlockhash && !request.devicePrepared) {
              const accounts = await WalletClient.trezorGetAddresses({ path: request.path });
              if (accounts[0]?.address !== request.signerAddress) throw new Error("The connected Trezor does not match the requested account");
              await waitForTrezor();
            }
            return true;
          },
          async sign(transaction) {
            const { signature } = await WalletClient.trezorSignTransaction({
              signerAddress: request.signerAddress, path: request.path, transaction,
            });
            if (request.transactions.length > 1) await waitForTrezor();
            return signature;
          },
          isDisposed: () => disposed,
          onSign: () => setProgress(count => count + 1),
        });
        if (result) WalletClient.approve({ id: request.id, isApproved: true, ...result });
      } catch (failure) {
        if (disposed || await reportUnsupportedVersion(request.id, failure)) return;
        recordError(failure, { error: { type: "trezor:sign-tx" } });
        setError(failure instanceof Error ? failure.message : t("Unknown error occurred."));
      }
    }

    onMount(() => sign());
    return hardwareFeedback({
      error,
      instruction: () => TREZOR_PROMPT,
      progress,
      total: () => props.pendingTx.transactions.length,
      sign,
      back: () => props.setView("simulation"),
    });
  }

  return {
    KeystoneMessageApproval, KeystoneTransactionApproval,
    LedgerMessageApproval, LedgerTransactionApproval,
    TrezorMessageApproval, TrezorTransactionApproval,
  };
}
