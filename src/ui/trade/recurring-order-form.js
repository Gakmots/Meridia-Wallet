import { html, nothing } from "../vendor/lit-html.js";
import { createComponent, createEffect, createMemo, createSignal, on, Show } from "../runtime/solid-reactivity.js";
import { legacyView } from "../runtime/legacy-view.js";
import { renderView } from "../runtime/render-view.js";
import { assetPair, tradeErrorClass, tradeForm, tradeWarningClass, useLowSolBalance, useTradeAmount } from "./trade-form-ui.js";
import { periodSeconds, recurringOrderLimits } from "./recurring-order-state.js";

const scheduleInput = "focus:ring-primary-200 transition-100 w-14 rounded-lg bg-zinc-950 px-2 py-1.5 text-zinc-100 outline-none focus:ring-1";

export function createRecurringOrderForm({
  Header, SellCard, BuyCard, ApprovalButtons, SwapAssetSummary, Amount, CompactNumber, NumberInput, HardwareWarning, Menu,
  useSwap, useRecurringOrder, useTokenPortfolio, useWallet, useAmounts, useHardwareModeWarning, useToast, useBack,
  formatDuration, nativeMint, minimumSol, nativeReserve, isPopup,
}) {
  function periodMenu(order) {
    return createComponent(Menu.Root, {
      get children() {
        return [
          createComponent(Menu.Trigger, {
            class: "transition-100 focus:ring-primary-200 flex w-[5.5rem] flex-none cursor-pointer items-center justify-between gap-1 rounded-lg bg-zinc-800 py-1.5 pr-1.5 pl-2.5 font-medium text-zinc-100 outline-none hover:bg-zinc-700 focus:ring-1 disabled:cursor-not-allowed disabled:opacity-50",
            get disabled() { return order.isSubmitting(); },
            get children() {
              const label = renderView(document.createElement("span"), order.period);
              const arrow = document.createElement("div");
              arrow.className = "i-tabler:chevron-down size-4 flex-none text-zinc-400";
              return [label, arrow];
            },
          }),
          createComponent(Menu.Portal, {
            get children() {
              return createComponent(Menu.Content, {
                class: "z-100 w-32 origin-top animate-[fadeInUp_120ms_ease-out] rounded-xl bg-zinc-900 py-1 shadow-xl ring-1 ring-zinc-700",
                get children() {
                  return Object.keys(periodSeconds).map(period => createComponent(Menu.Item, {
                    as: "button", onSelect: () => order.setPeriod(period),
                    class: "transition-100 flex w-full cursor-pointer items-center justify-between gap-3 px-3 py-2 text-left hover:bg-zinc-800",
                    get children() {
                      const label = document.createElement("span");
                      return renderView(label, () => {
                        label.className = period === order.period() ? "text-primary-200" : "text-zinc-100";
                        return period;
                      });
                    },
                  }));
                },
              });
            },
          }),
        ];
      },
    });
  }

  return function RecurringOrderForm() {
    const swap = useSwap();
    const order = useRecurringOrder();
    const portfolio = useTokenPortfolio();
    const { selectedAccount } = useWallet();
    const { fromChainAmount } = useAmounts();
    const { isVisible: showHardwareWarning } = useHardwareModeWarning();
    const toast = useToast();
    const back = useBack();
    const [input, setInput] = createSignal(swap.amount());
    const canSubmit = createMemo(() => selectedAccount()?.type !== "readonly" && !showHardwareWarning()
      && !swap.sellTokenAccount.isBlocked() && !swap.buyTokenAccount.isBlocked()
      && !!swap.amount().trim() && !!swap.sellAsset() && !!swap.buyAsset()
      && swap.sellAsset().id !== swap.buyAsset().id && order.isIntervalValid() && order.isOrderCountValid()
      && !order.isOrderTooLow() && !swap.quote()?.error && !order.isSubmitting());
    const outPerOrder = createMemo(() => {
      const value = swap.quote()?.outAmount;
      const token = swap.buyAsset();
      if (!value || !token || !order.orderCountNumber()) return null;
      const estimate = Number(fromChainAmount(value, token.decimals, token.scaledUiMultiplier));
      return Number.isFinite(estimate) && estimate > 0 ? estimate / order.orderCountNumber() : null;
    });
    const duration = createMemo(() => order.totalDuration() === null ? null : formatDuration(order.totalDuration(), "long"));
    const fillBalance = useTradeAmount({ swap, portfolio, fromChainAmount, nativeMint, reserve: nativeReserve, blankZero: true });
    const lowSol = useLowSolBalance(portfolio, nativeMint, minimumSol);

    createEffect(on(order.submitResult, result => {
      if (!result) return;
      setInput("");
      const icon = document.createElement("div");
      icon.className = "i-tabler:check size-5 flex-none text-green-400";
      toast.show({ icon, message: "DCA order placed" });
    }, { defer: true }));

    const estimated = createComponent(Amount, { showZero: true, get value() { return outPerOrder() ?? 0; } });
    const estimate = renderView(document.createElement("div"), () => html`
      <div class="truncate text-2xl font-semibold ${outPerOrder() ? "" : "text-zinc-500"}">${legacyView(estimated)}</div>
      <div class="text-sm leading-4 text-zinc-500">per order</div>`);
    const assets = assetPair({
      swap, portfolio, SellCard, BuyCard, labels: ["Spending", "Receiving"], input, setInput, disabled: order.isSubmitting,
      useBalance: portion => fillBalance(portion, setInput), flip: () => swap.swapAssetPair(), estimate,
    });
    const count = createComponent(NumberInput, {
      class: scheduleInput, placeholder: "10", maxDecimals: 0, get input() { return order.orderCountInput(); },
      setInput: order.setOrderCountInput, onValue: value => order.setOrderCountInput(value ?? ""),
      get disabled() { return order.isSubmitting(); },
    });
    const interval = createComponent(NumberInput, {
      class: scheduleInput, placeholder: "1", get input() { return order.intervalInput(); },
      setInput: order.setIntervalInput, onValue: value => order.setIntervalInput(value ?? ""),
      get disabled() { return order.isSubmitting(); },
    });
    const period = periodMenu(order);
    const amount = createComponent(CompactNumber, { type: "compact", get value() { return order.amountPerOrder() ?? 0; } });
    const notice = createComponent(Show, {
      get when() { return selectedAccount()?.type !== "readonly" && showHardwareWarning(); },
      get children() { return createComponent(HardwareWarning, {}); },
    });
    const recent = createComponent(SwapAssetSummary, { get disabled() { return order.isSubmitting(); } });
    const controls = createComponent(ApprovalButtons, {
      onCancelClick: () => back(), onApproveClick: () => order.submit(), cancelTitle: "Back",
      get approveTitle() { return order.isOrderTooLow() ? `Min $${recurringOrderLimits.minOrderUsd} Each` : "Start DCA"; },
      get isApproveDisabled() { return !canSubmit(); }, get isApproveLoading() { return order.isSubmitting(); }, omitBottomSpacer: !isPopup,
    });
    const header = createComponent(Header, {});

    return tradeForm(() => {
      const quote = swap.quote();
      const issue = !swap.isQuoteLoading() && quote?.errorCode !== 1 && quote?.error;
      const showSchedule = order.amountPerOrder() !== null && order.orderCountNumber() && duration() && swap.sellAsset() && swap.buyAsset();
      return html`${legacyView(header)}${assets}
        <div class="space-y-3 rounded-xl bg-zinc-900 p-4">
          <div class="text-sm text-zinc-400">Schedule</div>
          <div class="flex items-center gap-2">${legacyView(count)}<span class="flex-none text-sm text-zinc-400">orders over</span>
            ${legacyView(interval)}${legacyView(period)}</div>
          ${!order.isOrderCountValid() && order.orderCountInput().trim() ? html`<div class="text-xs text-yellow-400">
            Orders must be between ${recurringOrderLimits.minOrders} and ${recurringOrderLimits.maxOrders}.</div>` : nothing}
          ${!order.isIntervalValid() && order.intervalInput().trim() ? html`<div class="text-xs text-yellow-400">Interval cannot exceed 1 year.</div>` : nothing}
          ${showSchedule ? html`<div class="border-t border-zinc-800 pt-1 text-xs text-zinc-500">
            ${legacyView(amount)} ${swap.sellAsset().symbol} every ${order.intervalNumber()} ${order.period()}${(order.intervalNumber() ?? 1) > 1 ? "s" : ""}
            (${order.orderCountNumber()} orders over ${duration()})</div>` : nothing}
        </div>
        <div class="mt-auto space-y-4">
          ${selectedAccount()?.type === "readonly" ? html`<div class=${tradeWarningClass}>This wallet is read-only and cannot place orders.</div>` : legacyView(notice())}
          ${issue ? html`<div class=${tradeErrorClass}>${issue}</div>` : nothing}
          ${lowSol() ? html`<div class=${tradeWarningClass}>We recommend having at least ${minimumSol} SOL for any DCA order transaction.</div>` : nothing}
          ${order.submitError() ? html`<div class=${tradeErrorClass}>${order.submitError()}</div>` : nothing}
          ${legacyView(recent)}${legacyView(controls)}
        </div>`;
    });
  };
}
