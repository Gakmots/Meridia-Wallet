import { t } from "../i18n/index.js";
import { html, nothing } from "../vendor/lit-html.js";
import { batch, createComponent, createEffect, createMemo, createSignal, on, Show } from "../runtime/solid-reactivity.js";
import { renderView, resolveView } from "../runtime/render-view.js";
import { assetPair, tradeForm, useLowSolBalance, useTradeAmount } from "./trade-form-ui.js";

function receiptTransaction(receipt) {
  if (!receipt) return null;
  return {
    status: "success", timestamp: receipt.timestamp, type: "Swap", platform: "Jupiter",
    platformImage: "https://static.jup.ag/jup/icon.png", signature: receipt.signature, tags: [],
    balanceChanges: [
      { id: receipt.sellId, symbol: receipt.sellSymbol, icon: receipt.sellIcon, amount: -receipt.sellAmount, value: 0 },
      { id: receipt.buyId, symbol: receipt.buySymbol, icon: receipt.buyIcon, amount: receipt.buyAmount, value: 0 },
    ],
  };
}

function checkIcon() {
  const icon = document.createElement("div");
  icon.className = "i-tabler:check size-5 flex-none text-green-400";
  return icon;
}

export function createMarketSwapForm({
  Header, SellCard, BuyCard, ApprovalButtons, SwapAssetSummary, PrivateBalance, Amount, CompactNumber, HardwareWarning, AdditionalNotices,
  TransactionDetails, PriceImpact, ExchangeRate, MinimumReceived, NetworkFee, PlatformFee,
  useBack, useSwap, useTokenPortfolio, useWallet, useAmounts, useHardwareModeWarning, useToast, nativeMint, minimumSol, isPopup,
}) {
  return function MarketSwapForm() {
    const back = useBack();
    const swap = useSwap();
    const portfolio = useTokenPortfolio();
    const { selectedAccount } = useWallet();
    const { fromChainAmount } = useAmounts();
    const { isVisible: showHardwareWarning } = useHardwareModeWarning();
    const toast = useToast();
    const [input, setInput] = createSignal(swap.amount());
    const [expanded, setExpanded] = createSignal(false);
    const [showReceipt, setShowReceipt] = createSignal(false);
    const quote = swap.quote;
    const loading = swap.isQuoteLoading;
    const disabled = swap.isExecuting;
    const lowSol = useLowSolBalance(portfolio, nativeMint, minimumSol);
    const readOnly = () => selectedAccount()?.type === "readonly";
    const fillBalance = useTradeAmount({ swap, portfolio, fromChainAmount, nativeMint });
    const output = createMemo(() => {
      const token = swap.buyAsset();
      const value = quote()?.outAmount;
      return token?.decimals && value ? fromChainAmount(value, token.decimals, token.scaledUiMultiplier) : null;
    });
    const canSubmit = createMemo(() => !readOnly() && !showHardwareWarning()
      && !swap.sellTokenAccount.isBlocked() && !swap.buyTokenAccount.isBlocked()
      && !!quote()?.transaction && !quote()?.error && !loading() && !disabled());

    createEffect(on(swap.swapResult, receipt => {
      if (!receipt) return;
      setInput("");
      toast.show({
        icon: checkIcon(),
        message: [
          t("Swapped "), createComponent(CompactNumber, { value: receipt.sellAmount, type: "compact" }), " ", receipt.sellSymbol,
          t(" to "), createComponent(CompactNumber, { value: receipt.buyAmount, type: "compact" }), " ", receipt.buySymbol,
        ],
        onClick: () => setShowReceipt(true),
      });
    }, { defer: true }));

    function flip() {
      const buy = swap.buyAsset();
      const currentQuote = quote();
      batch(() => {
        swap.swapAssetPair();
        if (loading()) setInput("");
        else if (currentQuote && buy) {
          setInput(currentQuote.outAmount ? fromChainAmount(currentQuote.outAmount, buy.decimals, buy.scaledUiMultiplier) : "");
        }
      });
    }

    const received = createComponent(PrivateBalance, { get children() { return output(); } });
    const estimatedValue = createComponent(Amount, {
      get value() { return quote()?.outUsdValue ?? 0; }, prefix: "$",
      override: { minimumFractionDigits: 2, maximumFractionDigits: 2 },
    });
    const impact = createComponent(PriceImpact, {
      get classList() { return { hidden: !quote()?.priceImpact }; },
      get priceImpact() { return quote()?.priceImpact; }, prefix: "(", suffix: ")",
    });
    const estimate = renderView(document.createElement("div"), () => loading()
      ? html`<div class="flex flex-col items-end space-y-2"><wa-skeleton effect="sheen" class="h-6 w-36 rounded bg-zinc-800"></wa-skeleton>
          <wa-skeleton effect="sheen" class="h-4 w-26 rounded bg-zinc-800"></wa-skeleton></div>`
      : html`<div class="transition-100 cursor-not-allowed truncate pl-2 text-2xl font-semibold outline-none ${output() ? "" : "text-zinc-500"}">${output() ? resolveView(received) : "0.00"}</div>
          <div class="inline-flex justify-end gap-1 text-sm leading-4 text-zinc-500">${resolveView(estimatedValue)} ${resolveView(impact)}</div>`);

    const assets = assetPair({
      swap, portfolio, SellCard, BuyCard, labels: [t("Selling"), t("Buying")], input, setInput, disabled,
      useBalance: fraction => fillBalance(fraction, setInput), flip, estimate,
    });
    const rate = createComponent(ExchangeRate, {
      class: "text-sm font-medium", get classList() { return { "text-zinc-500": loading() || quote() == null }; },
      get buyAsset() { return swap.buyAsset(); }, get sellAsset() { return swap.sellAsset(); }, get quote() { return loading() ? null : quote(); },
    });
    const briefNetworkFee = createComponent(NetworkFee, {
      class: "text-sm font-medium text-zinc-400", get isLoading() { return loading(); }, get quote() { return quote(); },
    });
    const fees = [
      [t("Min Receive"), createComponent(MinimumReceived, { get isLoading() { return loading(); } })],
      [t("Network Fee"), createComponent(NetworkFee, { get isLoading() { return loading(); }, get quote() { return quote(); } })],
      [t("Platform Fee"), createComponent(PlatformFee, { get isLoading() { return loading(); }, get feeBps() { return quote()?.platformFee?.feeBps ?? 0; } })],
    ];
    const receipt = createComponent(TransactionDetails, {
      get transaction() { return showReceipt() ? receiptTransaction(swap.swapResult()) : null; },
      onClose: () => setShowReceipt(false), hideSwapAgain: true,
    });
    const notice = createComponent(Show, { get when() { return !readOnly() && showHardwareWarning(); }, get children() { return createComponent(HardwareWarning, {}); } });
    const notices = createComponent(AdditionalNotices, {});
    const recent = createComponent(SwapAssetSummary, { get disabled() { return disabled(); } });
    const actions = createComponent(ApprovalButtons, {
      onCancelClick: () => back(), onApproveClick: () => swap.submit(), cancelTitle: t("Back"), approveTitle: t("Swap"),
      get isApproveDisabled() { return !canSubmit(); }, get isApproveLoading() { return disabled(); }, omitBottomSpacer: !isPopup,
    });
    const header = createComponent(Header, {});

    return tradeForm(() => {
      const same = swap.sellAsset() && swap.buyAsset() && swap.sellAsset().id === swap.buyAsset().id;
      const error = !loading() && swap.sellAsset()?.id !== swap.buyAsset()?.id && quote()?.errorCode !== 1 && quote()?.error;
      return html`${resolveView(header)}${assets}
        <div class="group transition-all-100 cursor-pointer rounded-xl bg-zinc-900 hover:ring-1 hover:ring-zinc-700" @click=${() => setExpanded(!expanded())}>
          <div class="flex items-center py-3 pr-3 pl-4">
            ${swap.sellAsset() && swap.buyAsset() ? resolveView(rate) : html`<wa-skeleton effect="sheen" class="h-4 w-32 rounded bg-zinc-800"></wa-skeleton>`}
            <div class="flex-1"></div>${!expanded() && quote()?.transaction ? resolveView(briefNetworkFee) : nothing}
            <div class="i-tabler:chevron-down transition-100 ml-2 size-5 text-zinc-400 group-hover:text-zinc-100 ${expanded() ? "rotate-180" : ""}"></div></div>
          ${expanded() ? fees.map(([label, value]) => html`<div class="flex h-13 items-center justify-between border-t border-zinc-800 px-4">
            <div class="flex-none text-zinc-400">${label}</div><div class="min-w-0 font-medium">${resolveView(value)}</div></div>`) : nothing}
        </div>${resolveView(receipt)}
        <div class="mt-auto space-y-4">
          ${readOnly() ? html`<wa-callout variant="warning">${t("This wallet is read-only and cannot perform any actions.")}</wa-callout>` : resolveView(notice())}
          ${resolveView(notices)}
          ${same ? html`<wa-callout variant="danger">${t("Select different assets to swap.")}</wa-callout>` : nothing}
          ${error ? html`<wa-callout variant="danger">${error}</wa-callout>` : nothing}
          ${lowSol() ? html`<wa-callout variant="warning">${t("We recommend having at least")} ${minimumSol} ${t("SOL for any limit or DCA swap transaction.")}</wa-callout>` : nothing}
          ${resolveView(recent)}${resolveView(actions)}</div>`;
    });
  };
}
