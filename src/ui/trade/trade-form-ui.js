import { html, nothing } from "../vendor/lit-html.js";
import { createComponent, createMemo, Show } from "../runtime/solid-reactivity.js";
import { legacyView } from "../runtime/legacy-view.js";
import { renderView } from "../runtime/render-view.js";
import { WalletRoute } from "../wallet-routes.js";
import { swapModeLabels, swapModes, swapViews } from "./swap-state.js";

const valueFormat = { minimumFractionDigits: 2, maximumFractionDigits: 2 };
const pickStyle = "hover:ring-primary-200 transition-100 group flex flex-none cursor-pointer items-center rounded-full bg-zinc-800 p-1 ring-1 ring-zinc-800 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:ring-zinc-800";
const balanceButton = "transition-100 ml-1 cursor-pointer rounded bg-zinc-800 p-1.5 text-xs leading-none font-semibold text-zinc-400 hover:text-zinc-100 disabled:cursor-not-allowed disabled:opacity-50";

export const tradeWarningClass = "rounded-xl bg-yellow-900/15 px-4 py-3 text-sm text-yellow-400 ring-1 ring-yellow-800";
export const tradeErrorClass = "rounded-xl bg-red-900/15 px-4 py-3 text-sm text-red-400 ring-1 ring-red-800";

export function tradeForm(view) {
  const root = document.createElement("div");
  root.className = "flex flex-1 flex-col space-y-4 px-4 py-1";
  return renderView(root, view);
}

export function createSwapFormParts({
  useSwap, useBack, useNavigate, Image, Amount, NumberInput, Tooltip, TokenRisk, TokenAccountWarning,
}) {
  function Header() {
    const { mode, setMode } = useSwap();
    const back = useBack();
    const navigate = useNavigate();
    const node = document.createElement("div");
    node.className = "-mx-4 flex h-12 items-center gap-2 border-b border-zinc-800 px-4";
    return renderView(node, () => html`
      <button class="transition-100 flex flex-none cursor-pointer items-center justify-center text-zinc-500 hover:text-zinc-200" @click=${back}>
        <div class="i-tabler:arrow-left size-5"></div></button>
      <div class="flex min-w-0 items-center gap-1">
        ${Object.entries(swapModeLabels).map(([value, label]) => html`<button
          class="transition-100 flex h-12 cursor-pointer items-center justify-center border-t-4 border-t-transparent border-b-2 px-2 text-center font-medium
            ${mode() === value ? "border-b-primary-200 text-zinc-100" : "text-zinc-500 hover:text-zinc-300 border-b-transparent"}"
          @click=${() => setMode(value)}>${label}</button>`)}
      </div><div class="flex-1"></div>
      <button class="transition-100 flex size-9 flex-none cursor-pointer items-center justify-center rounded-full text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
        title="Your orders" @click=${() => navigate(mode() === swapModes.DCA ? `${WalletRoute.ORDERS}?tab=recurring` : WalletRoute.ORDERS)}>
        <div class="i-tabler:history size-5"></div></button>`);
  }

  function balanceIndicator(props) {
    function badge() {
      const node = document.createElement("div");
      const amount = createComponent(Amount, {
        get value() { return props.balance ?? 0; }, showZero: true,
        override: { minimumFractionDigits: 2, maximumFractionDigits: 6 },
      });
      return renderView(node, () => {
        const issue = props.tokenAccount.issue();
        node.className = `flex items-center ${issue ? "text-yellow-400" : "text-zinc-400"}`;
        return html`<div class="mr-0.5 size-4.5 ${issue ? "i-tabler:alert-triangle" : "i-tabler:wallet"}"></div>${legacyView(amount)}`;
      });
    }
    return createComponent(Show, {
      get when() { return props.tokenAccount.issue(); },
      get fallback() { return badge(); },
      get children() {
        return createComponent(Tooltip, {
          get trigger() { return badge(); },
          get content() {
            const node = document.createElement("div");
            node.className = "mt-1.5 max-w-64 rounded-md bg-zinc-900 px-2.5 py-1.5 text-sm text-yellow-400 ring-1 ring-zinc-700";
            const warning = createComponent(TokenAccountWarning, { get tokenAccount() { return props.tokenAccount; } });
            return renderView(node, () => legacyView(warning));
          },
        });
      },
    });
  }

  function assetCard(props, input) {
    const indicator = balanceIndicator(props);
    const logo = createComponent(Image, { get src() { return props.asset?.icon; }, class: "size-7" });
    const risk = createComponent(TokenRisk, { get asset() { return props.asset; } });
    const root = document.createElement("div");
    root.className = "space-y-3 rounded-xl bg-zinc-900 p-4";
    return renderView(root, () => html`
      <div class="flex items-center justify-between"><div class="text-zinc-400">${props.label}</div>
        ${props.isBalanceFetched ? html`<div class="flex items-center">${legacyView(indicator)}
          ${props.onBalanceClick ? ["Half", "Max"].map(label => html`<button class=${balanceButton}
            ?disabled=${!props.balance || props.disabled} @click=${() => props.onBalanceClick(label.toLowerCase())}>${label}</button>`) : nothing}</div>`
          : html`<div class="h-5 ${input ? "w-32" : "w-20"} animate-pulse rounded bg-zinc-800"></div>`}</div>
      <div class="flex items-center gap-1"><div class="flex h-14 flex-col items-start justify-center">
        <button class=${pickStyle} ?disabled=${props.disabled} @click=${props.onAssetClick}>
          ${props.asset ? html`${legacyView(logo)}<div class="ml-2 max-w-24 truncate font-semibold">${props.asset.symbol || props.asset.id.slice(0, 4)}</div>`
            : html`<div class="size-7 animate-pulse rounded-full bg-zinc-700"></div><div class="ml-2 h-5 w-12 animate-pulse rounded bg-zinc-700"></div>`}
          <div class="i-tabler:chevron-down transition-100 mx-1 size-5 text-zinc-500 group-hover:text-zinc-300"></div></button>
        ${legacyView(risk)}</div>
        <div class="flex h-14 min-w-0 flex-1 flex-col justify-center gap-1 ${input ? "" : "text-right"}">${legacyView(props.children)}</div></div>`);
  }

  function SellCard(props) {
    const field = createComponent(NumberInput, {
      class: "w-full pl-2 text-right text-2xl font-semibold outline-none disabled:cursor-not-allowed disabled:opacity-50",
      placeholder: "0.00", get input() { return props.amountInput; }, get setInput() { return props.setAmountInput; },
      get onValue() { return props.onValue; }, get disabled() { return props.disabled; },
    });
    const usd = createComponent(Amount, {
      prefix: "$", override: valueFormat, get value() { return (props.asset?.price ?? 0) * (Number(props.amountInput) || 0); },
    });
    const amount = document.createElement("div");
    amount.className = "truncate text-right text-sm leading-4 text-zinc-500";
    renderView(amount, () => legacyView(usd));
    const card = Object.create(props, { children: { value: [field, amount] } });
    return assetCard(card, true);
  }

  function BuyCard(props) { return assetCard(props, false); }

  return { Header, SellCard, BuyCard };
}

export function swapPairButton(disabled, flip) {
  const node = document.createElement("div");
  node.className = "flex items-center justify-center";
  return renderView(node, () => html`<button
    class="transition-100 -my-6 flex size-9 cursor-pointer items-center justify-center rounded-full bg-zinc-900 text-zinc-400 ring-3 ring-zinc-950 hover:bg-zinc-800 hover:text-zinc-100 disabled:cursor-not-allowed disabled:opacity-50"
    ?disabled=${disabled()} @click=${flip}><div class="i-tabler:arrows-left-right size-5 rotate-90"></div></button>`);
}

export function assetPair({ swap, portfolio, SellCard, BuyCard, labels, input, setInput, disabled, useBalance, flip, estimate }) {
  const selling = createComponent(SellCard, {
    label: labels[0], tokenAccount: swap.sellTokenAccount, get asset() { return swap.sellAsset(); },
    get balance() { return swap.sellBalance(); }, get isBalanceFetched() { return portfolio.isFetched; },
    get amountInput() { return input(); }, setAmountInput: setInput, onValue: amount => swap.setAmount(amount ?? ""),
    get disabled() { return disabled(); }, onAssetClick: () => swap.setView(swapViews.SELL_ASSET), onBalanceClick: useBalance,
  });
  const buying = createComponent(BuyCard, {
    label: labels[1], tokenAccount: swap.buyTokenAccount, get asset() { return swap.buyAsset(); },
    get balance() { return swap.buyBalance(); }, get isBalanceFetched() { return portfolio.isFetched; },
    get disabled() { return disabled(); }, onAssetClick: () => swap.setView(swapViews.BUY_ASSET), get children() { return estimate; },
  });
  const button = swapPairButton(disabled, flip);
  const node = document.createElement("div");
  node.className = "space-y-1";
  return renderView(node, () => html`${legacyView(selling)}${button}${legacyView(buying)}`);
}

export function useTradeAmount({ swap, portfolio, fromChainAmount, nativeMint, reserve = 0n, blankZero = false }) {
  return function fillBalance(fraction, setInput) {
    const asset = swap.sellAsset();
    const balance = portfolio.data?.tokens.find(token => token.id === asset?.id)?.rawAmount;
    if (!balance || !asset?.decimals) return;
    let raw = fraction === "half" ? BigInt(balance) / 2n : BigInt(balance);
    if (fraction === "max" && asset.id === nativeMint) raw -= reserve;
    setInput(raw < 0n || (blankZero && raw === 0n) ? "" : fromChainAmount(raw.toString(), asset.decimals, asset.scaledUiMultiplier));
  };
}

export function useLowSolBalance(portfolio, mint, minimum) {
  return createMemo(() => portfolio.isFetched && (portfolio.data?.tokens.find(token => token.id === mint)?.amount ?? 0) < minimum);
}
