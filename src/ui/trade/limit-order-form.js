import { t } from "../i18n/index.js";
import { html, nothing } from "../vendor/lit-html.js";
import { batch, createComponent, createEffect, createSignal, on, Show } from "../runtime/solid-reactivity.js";
import { renderView, resolveView } from "../runtime/render-view.js";
import { formatPercentInput, relativePriceControls } from "./limit-order-controls.js";
import {
  formatPriceInput, limitOrderDetails, limitOrderTypes, maximumTrailingPct, minimumOrderUsd, minimumTrailingPct,
  priceMetrics, tradeSide, triggerPresets,
} from "./limit-order-options.js";
import { assetPair, tradeForm, useLowSolBalance, useTradeAmount } from "./trade-form-ui.js";

const { LIMIT, OCO, OTOCO, TSL } = limitOrderTypes;
const triggerBox = "space-y-3 rounded-xl bg-zinc-900 p-4";
const numberStyle = "w-full bg-transparent text-right text-2xl font-semibold outline-none";
const caution = "text-xs text-yellow-400";

function node(view, className = "") {
  const element = document.createElement("div");
  element.className = className;
  return renderView(element, view);
}

export function createLimitOrderForm({
  Header, SellCard, BuyCard, ApprovalButtons, SwapAssetSummary, Amount, CompactNumber, NumberInput, HardwareWarning,
  OrderTypeMenu, ExpiryMenu, SlippageMenu, BracketPrice, useSwap, useLimitOrder, useTokenPortfolio, useWallet, useAmounts,
  useHardwareModeWarning, useToast, useBack, nativeMint, nativeReserve, minimumSol, isPopup,
}) {
  return function LimitOrderForm() {
    const swap = useSwap();
    const order = useLimitOrder();
    const portfolio = useTokenPortfolio();
    const { selectedAccount } = useWallet();
    const { fromChainAmount, removeInsignificantZeros } = useAmounts();
    const { isVisible: showHardwareWarning } = useHardwareModeWarning();
    const toast = useToast();
    const back = useBack();
    const [input, setInput] = createSignal(swap.amount());
    const lowSol = useLowSolBalance(portfolio, nativeMint, minimumSol);
    const fillBalance = useTradeAmount({ swap, portfolio, fromChainAmount, nativeMint, reserve: nativeReserve, blankZero: true });
    const readOnly = () => selectedAccount()?.type === "readonly";
    const isOco = () => order.orderType() === OCO;
    const isOto = () => order.orderType() === OTOCO;
    const isTrailing = () => order.orderType() === TSL;
    const disabled = order.isSubmitting;
    const symbol = () => order.triggerAsset()?.symbol ?? "asset";
    const showEntry = () => order.orderType() === LIMIT || isOto();
    const showBracket = () => isOco() || isOto();
    const title = () => {
      if (order.isOrderTooLow()) return t`Min Order $${minimumOrderUsd}`;
      if (isOco()) return t("Place TP + SL Sell");
      if (isOto()) return t("Place Buy → TP / SL");
      if (isTrailing()) return t("Place TSL");
      if (order.triggerSide() === tradeSide.SELL) return t("Place Limit Sell");
      return order.triggerSide() === tradeSide.BUY ? t("Place Limit Buy") : t("Place Order");
    };

    createEffect(on(order.submitResult, count => {
      if (!count) return;
      setInput("");
      const icon = document.createElement("div");
      icon.className = "i-tabler:check size-5 flex-none text-green-400";
      toast.show({ icon, message: t`${limitOrderDetails[order.orderType()].name} order placed` });
    }, { defer: true }));

    function complete() {
      const entry = !!order.triggerPriceInput().trim();
      const bracket = !!order.tpPriceInput().trim() && !!order.slPriceInput().trim();
      return isTrailing() ? order.trailingPctValue() !== null : isOco() ? bracket : isOto() ? entry && bracket : entry;
    }
    const canSubmit = () => !!selectedAccount() && !readOnly() && !showHardwareWarning() && complete()
      && !swap.sellTokenAccount.isBlocked() && !swap.buyTokenAccount.isBlocked()
      && !!swap.amount().trim() && !order.isOrderTooLow() && !!swap.sellAsset() && !!swap.buyAsset()
      && swap.sellAsset().id !== swap.buyAsset().id && !swap.isQuoteLoading() && swap.quote() !== null && !disabled();

    const estimated = createComponent(Amount, { get value() { return order.displayOutputAmount() ?? 0; }, showZero: true });
    const estimate = node(() => html`<div class="truncate text-2xl font-semibold ${order.displayOutputAmount() ? "" : "text-zinc-500"}">${resolveView(estimated)}</div>`);
    const assets = assetPair({
      swap, portfolio, SellCard, BuyCard, labels: [t("Allocate"), t("To Buy")], input, setInput, disabled,
      useBalance: fraction => fillBalance(fraction, setInput),
      flip() {
        const value = order.displayOutputAmount();
        const decimals = swap.buyAsset()?.decimals;
        batch(() => {
          swap.swapAssetPair();
          setInput(value !== null && decimals !== undefined ? removeInsignificantZeros(value.toFixed(decimals)) : "");
        });
      },
      estimate,
    });

    function price(read, type = () => "long") {
      return createComponent(CompactNumber, {
        get value() { return read() ?? 0; }, get type() { return type(); }, prefix: "$", showZero: true,
      });
    }
    function slippage() {
      return createComponent(SlippageMenu, {
        get value() { return order.slSlippageBpsInput(); }, setValue: order.setSlSlippageBpsInput, get disabled() { return disabled(); },
      });
    }
    function triggerCaption() {
      if (order.triggerSide() === tradeSide.SELL) return order.triggerCondition() === "below" ? t("Stop Loss when") : t("Take Profit when");
      if (order.triggerSide() === tradeSide.BUY) return order.triggerCondition() === "above" ? t("Buy Above when") : t("Buy Below when");
      return t("Trigger when");
    }

    function entryPanel() {
      const entry = createComponent(NumberInput, {
        class: numberStyle, get placeholder() { return order.marketValue() ? formatPriceInput(order.marketValue()) : "0.00"; },
        get input() { return order.triggerPriceInput(); }, setInput: order.setTriggerPriceInput,
        onValue: value => order.setTriggerPriceInput(value ?? ""), max: 1e17,
        get maxDecimals() { return order.metric() === priceMetrics.MCAP ? 0 : 10; }, get disabled() { return disabled(); },
      });
      const market = price(order.marketValue, () => order.metric() === priceMetrics.MCAP ? "compact" : "long");
      const percent = relativePriceControls({
        get value() { return order.currentVariancePercent(); },
        apply: order.applyPercentPreset, get presets() { return triggerPresets[order.triggerSide()] ?? []; },
        get disabled() { return disabled(); },
      });
      return node(() => {
        const condition = order.triggerCondition();
        return html`
          <div class="flex min-h-7 items-center justify-between gap-2">
            <div class="flex min-w-0 items-center gap-1.5 text-sm text-zinc-300">
              <div class="size-4 flex-none ${condition === "above" ? "i-tabler:arrow-up text-primary-200"
                : condition === "below" ? "i-tabler:arrow-down text-red-400" : "i-tabler:arrows-up-down text-zinc-500"}"></div>
              <span class="flex-none whitespace-nowrap">${triggerCaption()}</span><span class="truncate text-zinc-500">${symbol()}</span>
              ${order.canFlipTrigger() ? html`<button class="transition-100 flex flex-none cursor-pointer items-center text-zinc-400 hover:text-zinc-100"
                title=${t("Trigger on the other token")} ?disabled=${disabled()} @click=${order.flipTriggerAsset}><div class="i-tabler:arrows-left-right size-4"></div></button>` : nothing}
            </div>
            <div class="flex w-[7.75rem] flex-none justify-end"><div class="flex h-7 items-center rounded bg-zinc-800 p-0.5 text-xs">
              ${[[priceMetrics.PRICE, t("Price")], [priceMetrics.MCAP, t("MCap")]].map(([metric, label]) => {
                const available = metric !== priceMetrics.MCAP || order.isMcapModeReady();
                return html`<button class="transition-100 h-6 cursor-pointer rounded px-2 disabled:cursor-not-allowed disabled:opacity-40
                  ${metric === order.metric() ? "bg-zinc-700 text-zinc-100" : available ? "text-zinc-400 hover:text-zinc-100" : ""}"
                  title=${available ? nothing : t("MCap unavailable for this asset")} ?disabled=${!available} @click=${() => order.setMetric(metric)}>${label}</button>`;
              })}
            </div></div>
          </div>${resolveView(entry)}
          <div class="flex items-center justify-between gap-2 text-xs text-zinc-500">
            <button class="transition-100 flex flex-none cursor-pointer items-baseline gap-2 text-left hover:text-zinc-300"
              title=${t("Set to market")} ?disabled=${disabled() || !order.marketValue()} @click=${order.setTriggerPriceToMarket}>
              <span>${t("Market:")}</span><span class="text-sm text-zinc-300">${resolveView(market)}</span></button>
            <div class="flex items-center gap-1">${percent}</div>
          </div>
          ${order.priceVarianceBad() ? html`<div class=${caution}>${t("Trigger price is too close to market (within 1%).")}</div>` : nothing}
          ${order.triggerMintViolation() ? html`<div class=${caution}>${order.triggerMintViolation()}</div>` : nothing}`;
      }, triggerBox);
    }

    function trailingPanel() {
      const field = createComponent(NumberInput, {
        class: numberStyle, placeholder: "10", max: maximumTrailingPct, maxDecimals: 2,
        get input() { return order.trailingPctInput(); }, setInput: order.setTrailingPctInput,
        onValue: value => order.setTrailingPctInput(value ?? ""), get disabled() { return disabled(); },
      });
      const slip = slippage();
      const market = price(() => order.triggerAsset()?.price);
      const stop = price(order.trailingStopPriceUsd);
      const slider = () => Math.min(maximumTrailingPct, Math.max(minimumTrailingPct, order.trailingPctValue() ?? minimumTrailingPct));
      return node(() => html`
        <div class="flex min-h-7 items-center justify-between gap-2">
          <div class="flex min-w-0 items-center gap-1.5 text-sm text-zinc-300"><div class="i-tabler:trending-down size-4 flex-none text-red-400"></div>
            <span class="flex-none whitespace-nowrap">${t("Trailing Sell when")}</span><span class="truncate text-zinc-500">${symbol()}</span></div>${resolveView(slip)}</div>
        <div class="flex items-end justify-between gap-3"><div class="flex flex-none flex-col gap-0.5">
          <span class="text-[9px] font-medium tracking-wide text-zinc-500 uppercase">${t("Trail distance")}</span><span class="text-sm text-zinc-300">${t("% below peak")}</span></div>
          <div class="flex min-w-0 items-center justify-end">${resolveView(field)}<span class="text-2xl font-semibold text-zinc-500">%</span></div></div>
        <div class="flex items-center justify-between gap-2 text-xs text-zinc-500">
          <div class="flex flex-none items-baseline gap-2"><span>${t("Market:")}</span><span class="text-sm text-zinc-300">${resolveView(market)}</span></div>
          <input type="range" step="0.5" min=${minimumTrailingPct} max=${maximumTrailingPct} .value=${String(slider())} ?disabled=${disabled()}
            class="accent-primary-200 w-40 cursor-pointer disabled:cursor-not-allowed disabled:opacity-50" @input=${event => order.setTrailingPctInput(Number(event.currentTarget.value).toFixed(1))}>
        </div>
        ${order.trailingPctInput().trim() && order.trailingPctValue() === null ? html`<div class=${caution}>${t("Trailing % must be between")} ${minimumTrailingPct}${t("% and")} ${maximumTrailingPct}%.</div>` : nothing}
        ${order.triggerMintViolation() ? html`<div class=${caution}>${order.triggerMintViolation()}</div>` : nothing}
        ${order.trailingPctValue() !== null && order.trailingStopPriceUsd() !== null ? html`<div class="flex items-center justify-between gap-2 text-xs text-zinc-500">
          <span class="flex-none">${formatPercentInput(order.trailingPctValue())}${t("% below current market price is")}</span>
          <span class="text-right text-sm font-semibold text-zinc-100">${resolveView(stop)}</span></div>` : nothing}`, triggerBox);
    }

    function bracketPanel() {
      const fields = [
        { direction: "up", title: t("Take Profit when"), input: order.tpPriceInput, set: order.setTpPriceInput, apply: order.applyTpPercentPreset, presets: [50, 100], seed: 10 },
        { direction: "down", title: t("Stop Loss when"), input: order.slPriceInput, set: order.setSlPriceInput, apply: order.applySlPercentPreset, presets: [-10, -20], seed: -10 },
      ];
      const rows = fields.map(field => {
        const slip = field.direction === "down" ? slippage() : undefined;
        return createComponent(BracketPrice, {
          direction: field.direction, title: field.title, get assetSymbol() { return symbol(); },
          get input() { return field.input(); }, setInput: field.set, applyPercent: field.apply, presets: field.presets,
          onFocusSeed: () => field.apply(field.seed), get referenceLabel() { return isOco() ? t("Market") : t("Trigger"); },
          get referenceValue() { return order.bracketReferenceUsd(); }, get disabled() { return disabled(); },
          get onFlip() { return order.canFlipTrigger() ? order.flipTriggerAsset : undefined; },
          slippageLabel: t("Auto"), slippageControl: slip,
        });
      });
      return node(() => html`${resolveView(rows)}
        ${[order.bracketViolation(), order.triggerMintViolation()].map(issue => issue
          ? html`<div class="px-1 pt-1 text-xs text-yellow-400">${issue}</div>` : nothing)}`, "space-y-2");
    }

    const entry = createComponent(Show, { get when() { return showEntry(); }, get children() { return entryPanel(); } });
    const trailing = createComponent(Show, { get when() { return isTrailing(); }, get children() { return trailingPanel(); } });
    const bracket = createComponent(Show, { get when() { return showBracket(); }, get children() { return bracketPanel(); } });
    const triggerPrice = price(order.triggerPriceUsd);
    const takeProfit = price(order.tpPriceUsdValue);
    const stopLoss = price(order.slPriceUsdValue);
    function explanation() {
      const sell = swap.sellAsset();
      const buy = swap.buyAsset();
      const side = order.effectiveTradeSide();
      const amount = swap.amount().trim();
      if (!sell || !buy || !order.triggerAsset() || !side || !amount) return nothing;
      const from = sell.symbol || sell.id.slice(0, 4);
      const to = buy.symbol || buy.id.slice(0, 4);
      const verb = side === tradeSide.SELL ? t`Sell ${amount} ${from}` : t`Buy ${to} with ${amount} ${from}`;
      const uncertainty = html`${t("Your set slippage applies;")} ${to} ${t("returned may differ from estimates.")}`;
      const condition = order.triggerCondition();
      const highlight = condition === "above" ? "text-primary-200" : condition === "below" ? "text-red-400" : "";
      const pairValid = order.tpPriceUsdValue() !== null && order.slPriceUsdValue() !== null;
      let sentence;
      if (isTrailing()) {
        if (order.trailingPctValue() === null) return nothing;
        sentence = html`${t("This order triggers if")} ${symbol()} ${t("drops")} ${formatPercentInput(order.trailingPctValue())}${t("% from its highest peak after activation. The stop price automatically follows")} ${symbol()} ${t("upward as the market climbs to lock in your profits.")}<br>${t("Your set slippage applies.")} ${to} ${t("returned may differ from estimates.")}`;
      } else if (isOco()) {
        if (!pairValid) return nothing;
        sentence = html`${t("Sell")} ${amount} ${from} ${t("when")} ${symbol()} ${t("goes")} <span class="text-primary-200">${t("above")} ${resolveView(takeProfit)}</span>
          ${t("or")} <span class="text-red-400">${t("below")} ${resolveView(stopLoss)}</span>. ${uncertainty}`;
      } else {
        if (order.triggerPriceUsd() === null || (isOto() && !pairValid)) return nothing;
        sentence = html`${verb} ${t("when")} ${symbol()} ${t("goes")} <span class=${highlight}>${t(condition ?? "to")} ${resolveView(triggerPrice)}</span>.
          ${isOto() ? html`${t("Once filled, automatically")} <span class="text-primary-200">${t("take profit at")} ${resolveView(takeProfit)}</span>
            ${t("or")} <span class="text-red-400">${t("stop loss at")} ${resolveView(stopLoss)}</span>. ${uncertainty}` : html`${to} ${t("returned may differ from estimates.")}`}`;
      }
      return html`<div class="rounded-xl bg-zinc-900/60 px-4 py-3 text-xs leading-relaxed text-zinc-400 ring-1 ring-zinc-800">${sentence}</div>`;
    }
    const header = createComponent(Header, {});
    const typeMenu = createComponent(OrderTypeMenu, { order });
    const expiry = createComponent(ExpiryMenu, { order });
    const warning = createComponent(Show, { get when() { return !readOnly() && showHardwareWarning(); }, get children() { return createComponent(HardwareWarning, {}); } });
    const recent = createComponent(SwapAssetSummary, { get disabled() { return disabled(); } });
    const actions = createComponent(ApprovalButtons, {
      onCancelClick: () => back(), onApproveClick: () => order.submit(), cancelTitle: t("Back"), get approveTitle() { return title(); },
      get isApproveDisabled() { return !canSubmit(); }, get isApproveLoading() { return disabled(); }, omitBottomSpacer: !isPopup,
    });
    return tradeForm(() => html`${resolveView(header)}
      <div class="flex gap-2"><div class="min-w-0 flex-1">${resolveView(typeMenu)}</div><div class="min-w-0 flex-1">${resolveView(expiry)}</div></div>
      ${assets}${resolveView(trailing())}${resolveView(entry())}${resolveView(bracket())}
      <div class="mt-auto space-y-4">${explanation()}
        ${readOnly() ? html`<wa-callout variant="warning">${t("This wallet is read-only and cannot place orders.")}</wa-callout>` : resolveView(warning())}
        ${!swap.isQuoteLoading() && order.quoteError() ? html`<wa-callout variant="danger">${order.quoteError()}</wa-callout>` : nothing}
        ${lowSol() ? html`<wa-callout variant="warning">${t("We recommend having at least")} ${minimumSol} ${t("SOL for any limit order transaction.")}</wa-callout>` : nothing}
        ${order.persistentSubmitError() ? html`<wa-callout variant="danger">${order.persistentSubmitError()}</wa-callout>` : nothing}
        ${resolveView(recent)}${resolveView(actions)}
      </div>`);
  };
}
