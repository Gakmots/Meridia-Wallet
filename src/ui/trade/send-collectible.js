import { t } from "../i18n/index.js";
import { transactionAction } from "./transaction-action.js";
import { html, nothing } from "../vendor/lit-html.js";
import { createComponent, createEffect, createMemo, on } from "../runtime/solid-reactivity.js";
import { renderView, resolveView } from "../runtime/render-view.js";
import { ApprovalButtons } from "../approvals/approval-controls.js";
import { WalletRoute } from "../wallet-routes.js";
import { errorStyle, readOnlyWarning, recipientAddressWarning, warningStyle } from "./send-warnings.js";

export function createSendCollectibleScreen({
  SendNftProvider, PageHeader, Image, ShortAddress, RecipientField, HardwareModeWarning, AdditionalNotices,
  isSolanaAddress, isValidRecipient, useNftSend, useWallet, useTokenPortfolio, useNavigate,
  useAddressCurve, useBlockExplorer, useToast, useHardwareModeWarning,
}) {
  function SendCollectibleForm() {
    const {
      recipient, setRecipient, recipientAddress, recipientLabel, domainQuery, mint, name, image,
      asset, isNonTransferable, isExecuting, executeError, sendResult, submit,
    } = useNftSend();
    const { selectedAccount } = useWallet();
    const portfolio = useTokenPortfolio();
    const navigate = useNavigate();
    const { isOnCurve } = useAddressCurve();
    const { openExplorer } = useBlockExplorer();
    const toast = useToast();
    const { isVisible: hardwareMode } = useHardwareModeWarning();
    const recipientIsToken = () => portfolio.data?.tokens?.some(token => token.id === recipientAddress()) ?? false;
    const validRecipient = () => isValidRecipient({
      address: recipientAddress(), isDomainError: domainQuery.isError, isToken: recipientIsToken(),
    });
    const canSend = () => !domainQuery.isLoading && !domainQuery.isError && selectedAccount()?.type !== "readonly"
      && !recipientIsToken() && !hardwareMode() && !isExecuting() && !sendResult() && asset.isSuccess && !isNonTransferable()
      && !!mint() && isSolanaAddress(mint()) && !!recipientAddress() && isSolanaAddress(recipientAddress());
    createEffect(on(sendResult, result => {
      if (!result) return;
      const recipient = result.recipientLabel ?? `${result.recipientAddress.slice(0, 5)}…${result.recipientAddress.slice(-5)}`;
      const icon = document.createElement("div");
      icon.className = "i-tabler:check size-5 flex-none text-green-400";
      toast.show({
        icon, message: t`Sent ${result.name || "NFT"} to ${recipient}`,
        action: transactionAction(result.signature, openExplorer),
      });
    }, { defer: true }));

    const back = () => navigate(`${WalletRoute.HOME}?tab=NFTs`);
    const header = PageHeader({ title: t("Send NFT"), onBack: back });
    const preview = createComponent(Image, {
      get src() { return image(); }, class: "size-20 rounded-xl object-cover", hd: true,
      get fallback() {
        const node = document.createElement("div");
        node.className = "flex size-20 items-center justify-center rounded-xl bg-zinc-800";
        return renderView(node, () => html`<div class="i-tabler:question-mark size-10 text-zinc-400"></div>`);
      },
    });
    const address = createComponent(ShortAddress, { get address() { return mint(); }, startLength: 7 });
    const field = createComponent(RecipientField, {
      get recipient() { return recipient(); }, setRecipient,
      get recipientAddress() { return recipientAddress(); }, get recipientLabel() { return recipientLabel(); },
      get isDomainLoading() { return domainQuery.isLoading; }, get isDomainError() { return domainQuery.isError; },
      get resolvedAddress() { return validRecipient() ? domainQuery.data : undefined; },
      get isRecipientToken() { return recipientIsToken(); }, get disabled() { return isExecuting(); },
      onAddressBookClick() {
        const params = new URLSearchParams({ next: WalletRoute.SEND_NFT, mint: mint(), name: name(), image: image() });
        navigate(`${WalletRoute.ADDRESS_BOOK}?${params}`);
      },
    });
    const showHardwareWarning = createMemo(() => hardwareMode() && !!recipient() && !domainQuery.isLoading);
    const hardwareWarning = createMemo(() => showHardwareWarning() ? createComponent(HardwareModeWarning, {}) : undefined);
    const notices = createComponent(AdditionalNotices, {});
    const buttons = ApprovalButtons({
      onCancelClick: back, onApproveClick: () => { if (canSend()) void submit(); },
      cancelTitle: t("Back"), get approveTitle() { return sendResult() ? t("Sent") : t("Send"); },
      get isApproveDisabled() { return !canSend(); },
      get isApproveLoading() { return domainQuery.isLoading || isExecuting() || asset.isLoading; },
    });

    function warning() {
      if (isNonTransferable()) return html`<div class=${errorStyle}>${t("This is a non-transferable (soulbound) NFT and cannot be sent.")}</div>`;
      if (asset.isError) return html`<div class="flex items-center justify-between gap-3 ${errorStyle}">
        <span>${t("Couldn't verify whether this NFT can be sent.")}</span><button class="transition-100 flex-none cursor-pointer font-medium text-red-300 hover:text-red-200"
          @click=${() => asset.refetch()}>${t("Retry")}</button></div>`;
      if (!recipient() || domainQuery.isLoading) return nothing;
      if (selectedAccount()?.type === "readonly") return html`<div class=${warningStyle}>${readOnlyWarning}</div>`;
      if (hardwareMode()) return resolveView(hardwareWarning());
      if (!validRecipient()) return nothing;
      const text = recipientAddressWarning(selectedAccount()?.address, recipientAddress(), isOnCurve);
      return text ? html`<div class=${warningStyle}>${text}</div>` : nothing;
    }

    const page = document.createElement("div");
    page.className = "flex flex-1 flex-col space-y-4 p-4";
    return renderView(page, () => html`${header}
      <div class="rounded-xl bg-zinc-900 p-4"><div class="flex items-start gap-4">
        ${resolveView(preview)}
        <div class="min-w-0 flex-1"><div class="line-clamp-2 text-base leading-5 font-semibold break-words">${name() || "NFT"}</div>
          <div class="text-sm text-zinc-400">${resolveView(address)}</div></div></div></div>
      ${resolveView(field)}<div class="flex-1"></div>
      ${warning()}${resolveView(notices)}
      ${executeError() ? html`<div class=${errorStyle}>${executeError()}</div>` : nothing}
      ${buttons}`);
  }

  return function SendCollectibleScreen() {
    return createComponent(SendNftProvider, { get children() { return createComponent(SendCollectibleForm, {}); } });
  };
}
