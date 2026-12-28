import { t } from "../i18n/index.js";
import { html, nothing } from "../vendor/lit-html.js";
import { createComponent, createMemo } from "../runtime/solid-reactivity.js";
import { resolveView } from "../runtime/render-view.js";

const warningStyle = "rounded-xl bg-yellow-900/15 px-4 py-3 text-sm text-yellow-400 ring-1 ring-yellow-800";

function mismatchWarning({ domain, uri }) {
  const field = domain && uri ? t("domain and URI") : domain ? t("domain") : uri ? "URI" : "";
  return html`
    <div class=${warningStyle}>
      ${t("The")} ${field} ${t("in this request does not match the requesting site. Proceed only if you trust this site.")}
    </div>
  `;
}

export function createMessageReview({ AddressLabel, ApprovalButtons, WalletClient, hasExtraSigners, formatSigner, useModal }) {
  return function MessageReview(props) {
    const offchainRequest = createMemo(() => hasExtraSigners(props.pendingMsg) ? props.pendingMsg : undefined);
    const additionalSigners = createMemo(() => offchainRequest()?.additionalRequiredSigners.map(formatSigner) ?? []);
    const { alert } = useModal();

    async function answer(isApproved) {
      const request = props.pendingMsg;
      if (!isApproved) return WalletClient.approve({ id: request.id, isApproved: false });
      if (["standalone", "mnemonic", "privy", "readonly"].includes(request.type)) {
        return WalletClient.approveReviewedSignature(request.id, alert);
      }
      props.setView(request.type);
    }

    const signer = createComponent(AddressLabel, {
      get address() { return props.pendingMsg.signerAddress; },
    });
    const buttons = ApprovalButtons({
      onApproveClick: () => answer(true),
      onCancelClick: () => answer(false),
      approveTitle: t("Sign"),
      get isApproveDisabled() { return props.pendingMsg.type === "readonly"; },
    });

    return () => {
      const { messages, siwsMismatch, type } = props.pendingMsg;
      const otherSigners = additionalSigners();
      return html`
        <p class="leading-5 text-zinc-400">
          ${offchainRequest()
            ? t("Review the message before signing:")
            : t("Signing the following message will prove you control the signing account:")}
        </p>
        <div class="flex h-13 items-center justify-between rounded-xl bg-zinc-900 px-4">
          <div class="text-zinc-400">${t("Signer")}</div>
          <div class="font-medium">${resolveView(signer)}</div>
        </div>
        ${messages?.map(message => html`
          <div class="rounded-xl bg-zinc-900 px-4 py-3 leading-5 break-words whitespace-pre-line">
            <div>${message}</div>
          </div>`)}
        ${otherSigners.length ? html`
          <div class="space-y-2">
            <p class="text-sm leading-5 text-zinc-400">${t("This off-chain message also commits to these required signers:")}</p>
            ${otherSigners.map(address => html`
              <div class="rounded-xl bg-zinc-900 px-3 py-2 text-sm leading-5 break-all">${address}</div>`)}
          </div>` : nothing}
        ${siwsMismatch ? mismatchWarning(siwsMismatch) : nothing}
        ${type === "readonly" ? html`
          <div class="flex flex-1 items-end">
            <div class="flex-1 ${warningStyle}">${t("This wallet is read-only and cannot perform any actions.")}</div>
          </div>` : nothing}
        ${buttons}
      `;
    };
  };
}
