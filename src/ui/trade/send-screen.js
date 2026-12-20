import { html, nothing } from "../vendor/lit-html.js";
import { createComponent, createEffect, createMemo, createSignal, on } from "../runtime/solid-reactivity.js";
import { legacyView } from "../runtime/legacy-view.js";
import { renderView } from "../runtime/render-view.js";
import { ApprovalButtons } from "../approvals/approval-controls.js";
import { WalletRoute } from "../wallet-routes.js";

import { errorStyle, readOnlyWarning, recipientAddressWarning, warningStyle } from "./send-warnings.js";

const presetStyle = "transition-100 ml-1 cursor-pointer rounded bg-zinc-800 p-1.5 text-xs leading-none font-semibold text-zinc-400 hover:text-zinc-100 disabled:cursor-not-allowed disabled:opacity-50";

function sendActivity(result) {
  return {
    status: "success", timestamp: result.timestamp, type: "Send",
    platform: result.recipientLabel ?? result.recipientAddress, platformImage: result.tokenIcon,
    signature: result.signature, tags: [],
    balanceChanges: [{ id: result.tokenId, symbol: result.tokenSymbol, icon: result.tokenIcon, amount: -result.amount, value: 0 }],
  };
}

export function createSendScreen({
  SendProvider, AssetPicker, PageHeader, TransactionDetail, NumberDisplay, TokenIcon, AmountInput, RecipientField,
  HardwareModeWarning, AssetRiskWarning, TokenAccountWarning, AdditionalNotices,
  views, isSolanaAddress, isValidRecipient, useSend, useWallet, useTokenPortfolio, useNavigate, useAmounts,
  useAddressCurve, useToast, useHardwareModeWarning, useAssetRisk, useTokenAccount,
}) {
  function SendForm() {
    const {
      setView, sendResult, selectedAsset, amount, setAmount, recipient, setRecipient, recipientAddress, recipientLabel,
      domainQuery, isExecuting, executeError, submit,
    } = useSend();
    const { selectedAccount } = useWallet();
    const portfolio = useTokenPortfolio();
    const navigate = useNavigate();
    const { fromChainAmount } = useAmounts();
    const { isOnCurve } = useAddressCurve();
    const toast = useToast();
    const [amountInput, setAmountInput] = createSignal(amount());
    const [showTransaction, setShowTransaction] = createSignal(false);
    const { isVisible: hardwareMode } = useHardwareModeWarning();
    const { isVisible: assetRisk } = useAssetRisk(() => [selectedAsset()]);
    const tokenAccount = useTokenAccount(() => selectedAsset().id, "spend");

    const recipientIsToken = () => portfolio.data?.tokens?.some(token => token.id === recipientAddress()) ?? false;
    const validRecipient = () => isValidRecipient({
      address: recipientAddress(), isDomainError: domainQuery.isError, isToken: recipientIsToken(),
    });
    const allowed = () => {
      try {
        return !domainQuery.isLoading && !domainQuery.isError && selectedAccount()?.type !== "readonly"
          && !recipientIsToken() && !hardwareMode() && !tokenAccount.isBlocked() && !isExecuting()
          && !!recipientAddress() && isSolanaAddress(recipientAddress()) && !!amount() && Number(amount()) <= selectedAsset().amount;
      } catch {
        return false;
      }
    };
    createEffect(on(sendResult, result => {
      if (!result) return;
      setAmountInput("");
      const address = result.recipientAddress;
      const displayRecipient = result.recipientLabel ?? `${address.slice(0, 5)}…${address.slice(-5)}`;
      const icon = document.createElement("div");
      icon.className = "i-tabler:check size-5 flex-none text-green-400";
      toast.show({ icon, message: `Sent ${result.displayAmount} ${result.tokenSymbol} to ${displayRecipient}`,
        onClick: () => setShowTransaction(true) });
    }, { defer: true }));

    function preset(half) {
      const { rawAmount, decimals, scaledUiMultiplier } = selectedAsset();
      const raw = half ? (BigInt(rawAmount) / 2n).toString() : rawAmount.toString();
      setAmountInput(raw.startsWith("-") ? "" : fromChainAmount(raw, decimals, scaledUiMultiplier));
    }
    function openContacts() {
      const search = new URLSearchParams();
      if (amountInput()) search.set("amount", amountInput());
      if (selectedAsset()?.id) search.set("mint", selectedAsset().id);
      navigate(`${WalletRoute.ADDRESS_BOOK}?${search}`);
    }
    const home = () => navigate(WalletRoute.HOME);
    const header = PageHeader({ title: "Send Asset", onBack: home });
    const transaction = createMemo(() => sendResult() ? sendActivity(sendResult()) : null);
    const transactionDialog = createComponent(TransactionDetail, {
      get transaction() { return showTransaction() ? transaction() : null; },
      onClose: () => setShowTransaction(false),
    });
    const balance = createComponent(NumberDisplay, {
      get value() { return selectedAsset().amount; },
      override: { minimumFractionDigits: 2, maximumFractionDigits: 6 }, showZero: true,
    });
    const icon = createComponent(TokenIcon, { get src() { return selectedAsset().icon; }, class: "size-7.5" });
    const amountField = createComponent(AmountInput, {
      class: "w-full text-right text-2xl font-semibold outline-none disabled:cursor-not-allowed disabled:opacity-50",
      placeholder: "0.00", get input() { return amountInput(); }, setInput: setAmountInput,
      onValue: value => setAmount(value ?? ""), get disabled() { return isExecuting(); },
    });
    const fiat = createComponent(NumberDisplay, {
      get value() { return selectedAsset().price * (Number(amountInput()) || 0); },
      prefix: "$", override: { minimumFractionDigits: 2, maximumFractionDigits: 2 },
    });
    const recipientField = createComponent(RecipientField, {
      get recipient() { return recipient(); }, setRecipient,
      get recipientAddress() { return recipientAddress(); }, get recipientLabel() { return recipientLabel(); },
      get isDomainLoading() { return domainQuery.isLoading; }, get isDomainError() { return domainQuery.isError; },
      get resolvedAddress() { return validRecipient() ? domainQuery.data : undefined; },
      get isRecipientToken() { return recipientIsToken(); }, get disabled() { return isExecuting(); },
      onAddressBookClick: openContacts,
    });
    const warning = createMemo(() => {
      if (!recipient() || domainQuery.isLoading) return;
      if (selectedAccount()?.type === "readonly") return readOnlyWarning;
      if (hardwareMode()) return createComponent(HardwareModeWarning, {});
      if (!validRecipient()) return;
      const text = recipientAddressWarning(selectedAccount()?.address, recipientAddress(), isOnCurve);
      if (text) return text;
      if (assetRisk()) return createComponent(AssetRiskWarning, { get tokens() { return [selectedAsset()]; }, type: "send" });
    });
    const accountWarning = createMemo(() => tokenAccount.issue()
      ? createComponent(TokenAccountWarning, { tokenAccount }) : undefined);
    const notices = createComponent(AdditionalNotices, {});
    const buttons = ApprovalButtons({
      onCancelClick: home, onApproveClick: () => { if (allowed()) submit(); },
      cancelTitle: "Back", approveTitle: "Send",
      get isApproveDisabled() { return !allowed(); },
      get isApproveLoading() { return domainQuery.isLoading || isExecuting(); },
    });

    const page = document.createElement("div");
    page.className = "flex flex-1 flex-col space-y-4 p-4";
    return renderView(page, () => {
      const notice = warning();
      return html`${header}${legacyView(transactionDialog)}
        <div class="space-y-3 rounded-xl bg-zinc-900 p-4">
          <div class="flex items-center justify-between">
            <div class="text-zinc-400">Asset</div>
            <div class="flex items-center text-zinc-400">
              <div class="i-tabler:wallet mr-0.5 size-4.5"></div><div>${legacyView(balance)}</div>
              <button class=${presetStyle} ?disabled=${isExecuting()} @click=${() => preset(true)}>Half</button>
              <button class=${presetStyle} ?disabled=${isExecuting()} @click=${() => preset(false)}>Max</button>
            </div>
          </div>
          <div class="flex items-center gap-1">
            <button class="hover:ring-primary-200 transition-100 group flex flex-none cursor-pointer items-center rounded-full bg-zinc-800 p-1.5 ring-1 ring-zinc-800 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:ring-zinc-800"
              ?disabled=${isExecuting()} @click=${() => setView(views.ASSET)}>
              ${legacyView(icon)}<div class="ml-2 max-w-24 truncate font-semibold">${selectedAsset().symbol || selectedAsset().id.slice(0, 4)}</div>
              <div class="i-tabler:chevron-down transition-100 mx-1 size-5 text-zinc-500 group-hover:text-zinc-300"></div>
            </button>
            <div class="min-w-0 flex-1">${legacyView(amountField)}
              <div class="truncate text-right text-sm leading-4 text-zinc-500">${legacyView(fiat)}</div>
            </div>
          </div>
        </div>
        ${legacyView(recipientField)}<div class="flex-1"></div>
        ${typeof notice === "string" ? html`<div class=${warningStyle}>${notice}</div>` : legacyView(notice)}
        ${accountWarning() ? html`<div class=${warningStyle}>${legacyView(accountWarning())}</div>` : nothing}
        ${legacyView(notices)}
        ${executeError() ? html`<div class=${errorStyle}>${executeError()}</div>` : nothing}
        ${buttons}`;
    });
  }

  function SendContents() {
    const { view } = useSend();
    return createMemo(() => view() === views.FORM ? createComponent(SendForm, {})
      : view() === views.ASSET ? createComponent(AssetPicker, {}) : undefined);
  }

  return function SendScreen() {
    return createComponent(SendProvider, { get children() { return createComponent(SendContents, {}); } });
  };
}
