import { t } from "../i18n/index.js";
import { isWebLink } from "./web-link.js";
import { dropdown, menuItem } from "../components/dropdown.js";
import { html, nothing } from "../vendor/lit-html.js";
import { createComponent, createMemo, createSignal, For, Show } from "../runtime/solid-reactivity.js";
import { renderView, resolveView } from "../runtime/render-view.js";
import { DesktopSmallBalanceToggle, DesktopTokenSearch, DesktopTokenTable, desktopElement, matchPortfolioTokens } from "../desktop-portfolio.js";
import { WalletRoute } from "../wallet-routes.js";

const MINIMUMS = [[t("None"), 0], ["≥$0.01", 0.01], ["≥$1.00", 1], ["≥$5.00", 5]];
const precision = { minimumFractionDigits: 2, maximumFractionDigits: 2 };
const toolButton = "transition-100 relative flex size-11 cursor-pointer items-center justify-center border-l border-zinc-800 hover:bg-zinc-900/50 hover:text-zinc-50";
const listEnd = "border-t border-zinc-800 p-3 text-center text-zinc-500";

const loadingRow = () => html`<div class="flex h-15 items-center gap-4 px-4">
  <wa-skeleton effect="sheen" class="size-8 rounded-full bg-zinc-900 ring-1 ring-zinc-800"></wa-skeleton>
  <div class="flex flex-col items-start gap-1"><wa-skeleton effect="sheen" class="h-4 w-12 rounded bg-zinc-900"></wa-skeleton>
    <wa-skeleton effect="sheen" class="h-3 w-24 rounded bg-zinc-900"></wa-skeleton></div>
  <div class="flex-1"></div>
  <div class="flex flex-col items-end gap-1"><wa-skeleton effect="sheen" class="h-4 w-20 rounded bg-zinc-900"></wa-skeleton>
    <wa-skeleton effect="sheen" class="h-3 w-12 rounded bg-zinc-900"></wa-skeleton></div>
</div>`;

export function createTokenList({
  Tooltip, Icon, Amount, CompactNumber, Percentage, Empty,
  useTokenPortfolio, useNavigate, useSettings, useMetrics, rowMetric, homeMetric, onRamp, isAutoEarnLink, mask,
}) {
  function currency(value, className) {
    return createComponent(Amount, { get value() { return value(); }, class: className, prefix: "$", override: precision });
  }

  function tokenPrice(token) {
    return createComponent(CompactNumber, { value: token.price, prefix: "$", type: "long" });
  }

  function tokenAmount(token) {
    return createComponent(CompactNumber, { value: token.amount, type: "long" });
  }

  function Funding({ navigate, sendEvent }) {
    const options = [
      {
        icon: "i-tabler:arrow-down-left", title: t("Receive on Solana"), action: "receive",
        description: t("From an exchange or another wallet"),
        open: () => navigate(WalletRoute.RECEIVE),
      },
      {
        icon: "i-tabler:building-bridge-2", title: t("Receive from other chains"), action: "receive_cross_chain",
        description: t("Ethereum, Base and more"),
        open: () => navigate(`${WalletRoute.RECEIVE}?chain=ethereum`),
      },
      {
        icon: "i-tabler:credit-card", title: t("Buy with card"), action: "buy",
        description: t("Up to $50,000 · about 5 min · KYC"),
        open: () => window.open(onRamp("empty_state_buy"), "_blank", "noopener,noreferrer"),
      },
    ];
    return html`<div class="space-y-4 p-4"><div class="space-y-1">
      <div class="text-lg font-semibold">${t("Add funds to get started")}</div>
      <div class="text-sm text-zinc-400">${t("Receive crypto or buy it with a card.")}</div></div>
      <div class="space-y-2">${options.map(({ icon, title, description, action, open }) => html`
        <button class="transition-100 flex w-full cursor-pointer items-center gap-3 rounded-xl bg-zinc-900 px-4 py-2.5 text-left hover:bg-zinc-800"
          @click=${() => { sendEvent(homeMetric, { action, placement: "empty_state" }); open(); }}>
          <div class="${icon} size-8 shrink-0 text-primary-200"></div>
          <div class="min-w-0 flex-1"><div class="font-medium">${title}</div><div class="text-sm text-zinc-400">${description}</div></div>
          <div class="i-tabler:chevron-right size-4.5 shrink-0 text-zinc-400"></div>
        </button>`)}</div></div>`;
  }

  return function Tokens(props) {
    const navigate = useNavigate();
    const query = useTokenPortfolio();
    const { settings, updateUserSettings } = useSettings();
    const { sendEvent } = useMetrics();
    const [tooltipOpen, setTooltipOpen] = createSignal(false);
    const [search, setSearch] = createSignal("");
    const [showSmall, setShowSmall] = createSignal(false);
    const held = createMemo(() => query.data?.tokens.map(({ aggregateBalance, ...token }) => ({ ...token, ...aggregateBalance })));
    const visible = createMemo(() => held()?.filter(token => token.amount > 0 && token.value >= settings.holdingsValueFilter) ?? []);
    const belowMinimum = createMemo(() => held()?.filter(token => token.amount > 0 && token.value < settings.holdingsValueFilter) ?? []);
    const isEmpty = createMemo(() => held()?.every(token => token.amount === 0));
    const hiddenValue = createMemo(() => belowMinimum().filter(token => token.price && !token.tags?.includes("jup-lend-earn"))
      .reduce((total, token) => total + token.value, 0));
    const desktopTokens = createMemo(() => matchPortfolioTokens(showSmall() ? (held() ?? []).filter(token => token.amount > 0) : visible(), search()));

    function openToken(token) {
      sendEvent(rowMetric, { token_symbol: token.symbol, mint: token.id, source: "portfolio_tab" });
      navigate(WalletRoute.ASSETS(token.id));
    }

    function HoldingsToolbar() {
      const value = currency(() => query.data?.totalValue ?? 0, "font-medium text-zinc-50");
      const excluded = currency(hiddenValue);
      const trigger = document.createElement("div");
      renderView(trigger, () => {
        trigger.className = `flex items-center cursor-pointer text-zinc-400 transition-100 group border-b border-zinc-500 border-dashed gap-1 ${tooltipOpen() ? "border-zinc-300" : ""}`;
        return html`<div>${t("Holdings:")}</div>
          ${!query.data ? html`<wa-skeleton effect="sheen" class="h-5 w-20 rounded bg-zinc-800"></wa-skeleton>`
            : settings.showBalances ? resolveView(value) : html`<div class="text-zinc-400">${mask}</div>`}`;
      });
      const tip = document.createElement("div");
      tip.className = "mt-1.5 max-w-56 rounded-md bg-zinc-900 px-2.5 py-1.5 text-sm ring-1 ring-zinc-700";
      renderView(tip, () => html`${t("Excludes Jupiter Lend deposits, which are counted in DeFi positions.")}
        ${settings.showBalances && hiddenValue() >= 0.01
          ? html`<div class="mt-1.5">${t("Includes")} ${resolveView(excluded)} ${t("in tokens hidden by your minimum value filter.")}</div>` : nothing}`);
      const holdings = createComponent(Tooltip, { trigger, content: tip, onOpenChange: setTooltipOpen });

      const filterIcon = document.createElement("div");
      renderView(filterIcon, () => html`<div class="i-tabler:filter-2-cog size-5"></div>
        ${settings.holdingsValueFilter !== 0 ? html`<div class="bg-primary-200 absolute top-1 right-1 size-2 rounded-full"></div>` : nothing}`);
      const filter = dropdown({
        trigger: {
          label: t("Minimum value"), class: toolButton, children: filterIcon
        },
        items: MINIMUMS.map(([label, value]) => menuItem({
          children: label,
          get classList() { return { "text-primary-200": value === settings.holdingsValueFilter }; },
          onSelect: () => updateUserSettings({ type: "setHoldingsValueFilter", value }),
        })),
      });
      const bar = document.createElement("div");
      return renderView(bar, () => {
        bar.className = `flex items-center justify-between border-b border-zinc-800 pl-4 text-sm ${props.desktop ? "desktop-holdings-toolbar" : ""}`;
        return html`${resolveView(holdings)}<div class="flex items-center text-zinc-400">
          <button class=${toolButton} @click=${() => navigate(WalletRoute.TOKEN_RECLAIM)}>
            <div class="i-tabler:recycle size-5"></div>
            ${query.data?.reclaimableCount ? html`<div class="bg-primary-200 absolute top-1 right-1 flex h-3.5 min-w-3.5 items-center justify-center rounded px-0.5 text-xs font-bold text-zinc-950">${query.data.reclaimableCount}</div>` : nothing}
          </button>${resolveView(filter)}</div>`;
      });
    }

    function tokenAction(link) {
      if (!link || !isWebLink(link.url)) return nothing;
      const earn = isAutoEarnLink(link.url);
      function open() {
        if (earn) navigate(WalletRoute.SETTINGS_AUTO_EARN);
        else window.open(link.url, "_blank", "noopener,noreferrer");
      }
      return html`<button type="button" @click=${open}
        class="relative z-1 bg-primary-200/7 text-primary-200 hover:ring-primary-200 ring-primary-200/40 transition-100 py-0.1 group flex cursor-pointer items-end rounded px-0.75 text-xs leading-none font-medium ring-1">
        ${link.label}<span class="${earn ? "i-tabler:pig-money" : "i-tabler:external-link"} size-3.5 ml-1 text-primary-200/75 group-hover:text-primary-200 transition-100"></span>
      </button>`;
    }

    function tokenRow(token) {
      const row = document.createElement("div");
      row.className = "token-row relative flex h-15 w-full items-center gap-3 px-4 text-left hover:bg-zinc-900";
      const icon = createComponent(Icon, { src: token.icon });
      const value = currency(() => token.value);
      const price = tokenPrice(token);
      const amount = tokenAmount(token);
      const percent = createComponent(Percentage, { value: token.priceChange });
      const symbol = token.symbol || token.id.slice(0, 4);
      return renderView(row, () => html`
        <button type="button" class="absolute inset-0 cursor-pointer" aria-label=${symbol} @click=${() => openToken(token)}></button>
        ${resolveView(icon)}
        <div class="min-w-0 space-y-0.5"><div class="flex items-center gap-1">
          <div class="truncate pb-0.5 leading-none font-semibold">${symbol}</div>
          ${token.isVerified ? html`<div class="i-tabler:rosette-discount-check text-primary-200 size-4 shrink-0"></div>` : nothing}
          ${tokenAction(token.links?.[0])}
        </div><div class="flex gap-1"><div class="text-sm leading-none text-zinc-400">${resolveView(price)}</div>
          <div class="text-sm leading-none text-zinc-400 ${token.priceChange ? "" : "hidden"}">${resolveView(percent)}</div>
        </div></div><div class="flex-1"></div>
        ${settings.showBalances ? html`<div class="space-y-0.5 text-right">
          <div class="leading-none font-medium">${resolveView(value)}</div><div class="text-sm leading-none text-zinc-400">${resolveView(amount)}</div></div>`
          : html`<div class="text-lg text-zinc-500">${mask}</div>`}`);
    }

    function desktopList() {
      return [
        createComponent(DesktopTokenSearch, { onSearch: setSearch }),
        createComponent(DesktopTokenTable, {
          get tokens() { return desktopTokens(); }, get showBalances() { return settings.showBalances; }, get canTrade() { return props.canTrade; },
          mask, icon: src => createComponent(Icon, { src }),
          price: token => desktopElement("span", "desktop-token-price", [
            tokenPrice(token),
            Number.isFinite(token.priceChange) ? createComponent(Percentage, { value: token.priceChange }) : null,
          ]),
          amount: (token, symbol) => [tokenAmount(token), " ", symbol],
          value: amount => currency(() => amount), open: openToken,
          swap: mint => navigate(WalletRoute.SWAP + "?" + new URLSearchParams({ sell: mint })),
          send: mint => navigate(WalletRoute.SEND + "?" + new URLSearchParams({ mint })),
        }),
        createComponent(DesktopSmallBalanceToggle, {
          get count() { return matchPortfolioTokens(belowMinimum(), search()).length; },
          get expanded() { return showSmall(); }, toggle: () => setShowSmall(!showSmall()),
        }),
      ];
    }

    const toolbar = createComponent(Show, {
      get when() { return (query.data || !props.showsFunding) && (!isEmpty() || (query.data?.reclaimableCount ?? 0) > 0); },
      get children() { return HoldingsToolbar(); },
    });
    const rows = createComponent(Show, {
      get when() { return !props.showsFunding && !!query.data && !isEmpty(); },
      get children() { return props.desktop ? desktopList() : createComponent(For, {
        get each() { return visible(); }, children: tokenRow,
      }); },
    });
    const empty = createComponent(Show, {
      get when() { return !props.showsFunding && isEmpty(); },
      get children() { return createComponent(Empty, { type: "token" }); },
    });

    function body() {
      if (props.showsFunding) return Funding({ navigate, sendEvent });
      if (!query.data && (!props.desktop || !query.isError)) return Array.from({ length: props.desktop ? 4 : 20 }, loadingRow);
      if (isEmpty()) return resolveView(empty());
      if (props.desktop && query.isError && !query.data) return html`
        <button type="button" class="desktop-text-button" @click=${() => query.refetch()}>${t("Retry loading tokens")}</button>`;
      return resolveView(rows());
    }

    const root = document.createElement("div");
    return renderView(root, () => {
      root.className = [props.desktop && "desktop-holdings", !props.isVisible && "hidden"].filter(Boolean).join(" ");
      const hidden = belowMinimum().length;
      return html`<div>${resolveView(toolbar())}${body()}</div>
        ${!props.desktop && !isEmpty() ? hidden
          ? html`<div class=${listEnd}>${hidden === 1 ? t`${hidden} hidden token` : t`${hidden} hidden tokens`}</div>`
          : query.data ? html`<div class=${listEnd}>${t("No more tokens")}</div>` : nothing : nothing}`;
    });
  };
}
