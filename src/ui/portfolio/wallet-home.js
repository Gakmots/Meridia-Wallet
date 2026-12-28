import { t } from "../i18n/index.js";
import { choiceGroup } from "../components/choice-group.js";
import { html, nothing } from "../vendor/lit-html.js";
import { createComponent, createEffect, createMemo, createSignal, on } from "../runtime/solid-reactivity.js";
import { renderView, resolveView } from "../runtime/render-view.js";
import { DesktopAccountIdentity, desktopAccountBalance, renderDesktopDashboard } from "../desktop-portfolio.js";
import { WalletRoute } from "../wallet-routes.js";

const tabs = new Map([["Tokens", "tokens"], ["DeFi", "defi"], ["NFTs", "nfts"], ["Activity", "activity"]]);
const tabOptions = [...tabs.keys()].map(label => [label, t(label)]);
const pnlPeriods = {
  "24h": { period: "1d", label: t("1D PnL") }, "7d": { period: "7d", label: t("1W PnL") },
  "30d": { period: "30d", label: t("1M PnL") }, "90d": { period: "total", label: t("All-time PnL") },
};
const actions = [
  { label: "Swap", icon: "i-tabler:arrows-left-right", route: WalletRoute.SWAP },
  { label: "Send", icon: "i-tabler:arrow-up-right", route: WalletRoute.SEND },
  { label: "Receive", icon: "i-tabler:arrow-down-left", route: WalletRoute.RECEIVE },
  { label: "Buy", icon: "i-tabler:credit-card" },
];
const usdPrecision = { minimumFractionDigits: 2, maximumFractionDigits: 2 };

export function createWalletHome({
  HistoryChart, Callouts, Tokens, DeFi, NFTs, Activity, Balance, ChangeAmount, Percentage, Avatar, CompactNumber,
  expanded, balanceMask, emptyValue, onrampUrl, showCalloutsFor, showFundingFor, metrics, useNavigate, useSearchParams,
  useSettings, useMetrics, useDeFiPortfolio, useTokenPortfolio, usePortfolioPnL, usePortfolioActivity,
  useCallouts, useWallet, useCachedAccountBalances, useNetWorthRange, useNetWorthHistory, useModal, useClipboardFeedback,
}) {
  return function WalletHome() {
    const navigate = useNavigate();
    const [search, setSearch] = useSearchParams();
    const { settings, updateUserSettings } = useSettings();
    const { sendEvent } = useMetrics();
    const tab = createMemo(() => tabs.has(search.tab) ? search.tab : "Tokens");
    createEffect(() => sendEvent(metrics.tabVisited, { page: "home", tab: tabs.get(tab()) }));

    function selectTab(next) {
      if (tab() === next) return;
      setSearch({ tab: next === "Tokens" ? undefined : next }, { replace: true });
      if (expanded) document.getElementById("root").scrollTop = 0;
      else window.scrollTo(0, 0);
    }

    const { query: defi, data: defiPortfolio } = useDeFiPortfolio();
    const tokens = useTokenPortfolio();
    const pnl = usePortfolioPnL();
    const activity = usePortfolioActivity(() => false);
    const callouts = useCallouts();
    const { selectedAccount, accounts, selectPortfolioAccount, isSwitching } = useWallet();
    const { query: balances } = useCachedAccountBalances();
    const [range, setRange] = useNetWorthRange();
    const { query: history } = useNetWorthHistory(range);
    const currentPeriod = () => pnlPeriods[range()];
    const netWorth = () => (tokens.data?.totalValue ?? 0) + defiPortfolio.totalValue;
    const [hover, setHover] = createSignal();
    createEffect(on(() => selectedAccount()?.address, () => setHover(undefined), { defer: true }));
    const hoveredChange = createMemo(() => {
      const point = hover();
      if (!point) return;
      const variation = netWorth() - point.value;
      return { ...point, variation, percentage: point.value > 0 ? variation / point.value : undefined };
    });
    const refreshing = () => defi.isFetching || tokens.isFetching || pnl.isFetching;
    const canTrade = () => !!selectedAccount() && selectedAccount().type !== "readonly";
    const showFunding = () => canTrade() && showFundingFor({
      address: selectedAccount().address, tokens: tokens.data?.tokens, balances: balances.data?.balances,
    }) === true;
    const showCallouts = () => callouts().length > 0 && !!selectedAccount() && (!canTrade() || showCalloutsFor({
      address: selectedAccount().address, tokens: tokens.data?.tokens, defi: defi.data, balances: balances.data?.balances,
    }) === false);

    const { alert } = useModal();
    const { copyToClipboard, showCheckmark } = useClipboardFeedback();
    const { copyToClipboard: copyRailAddress } = useClipboardFeedback();
    function refresh() {
      history.refetch();
      defi.refetch();
      tokens.refetch();
      pnl.refetch();
      if (tab() === "Activity") activity.refetch();
    }
    function toggleBalances() {
      return updateUserSettings({ type: "setShowBalances", showBalances: !settings.showBalances });
    }
    function activate({ route, label }) {
      sendEvent(metrics.homeAction, { action: label.toLowerCase() });
      if (route) navigate(route);
      else window.open(onrampUrl(), "_blank");
    }

    function chartControl(label, className, activate, disabled) {
      const button = document.createElement("button");
      button.className = "transition-100 cursor-pointer rounded-md bg-zinc-900/50 p-1 text-zinc-500 hover:bg-zinc-800 hover:text-zinc-300";
      button.addEventListener("click", activate);
      createEffect(() => {
        button.disabled = disabled();
        if (expanded) button.setAttribute("aria-label", label());
      });
      return renderView(button, () => html`<div class="size-4 ${className()}"></div>`);
    }
    const visibilityButton = chartControl(
      () => settings.showBalances ? t("Hide balances") : t("Show balances"),
      () => settings.showBalances ? "i-tabler:eye" : "i-tabler:eye-off", toggleBalances, () => false,
    );
    const refreshButton = chartControl(() => t("Refresh portfolio"),
      () => `i-tabler:refresh${refreshing() ? " animate-spin animate-direction-reverse" : ""}`, refresh, refreshing,
    );
    const chart = createComponent(HistoryChart, {
      desktop: expanded,
      get hidden() { return expanded && !settings.showBalances; },
      get current() { return (!expanded || settings.showBalances) && tokens.data && defi.data ? netWorth() : undefined; },
      get history() { return !expanded || settings.showBalances ? history.data?.points : undefined; },
      get isError() { return expanded && !settings.showBalances || history.isLoadingError || tokens.isLoadingError || defi.isLoadingError; },
      get range() { return range(); },
      onHover: setHover, onRangeChange: setRange, controls: [visibilityButton, refreshButton],
    });
    const identity = expanded ? createComponent(DesktopAccountIdentity, {
      get account() { return selectedAccount(); }, get copied() { return showCheckmark(); },
      copy: copyToClipboard, receive: () => navigate(WalletRoute.RECEIVE),
    }) : undefined;
    const amount = createComponent(Balance, {
      get value() { return hover()?.value ?? netWorth(); },
      prefix: "$", override: usdPrecision, showZero: true, fractionClass: "text-zinc-500",
      get rolling() { return hover() ? "snap" : "animate"; },
    });
    const periodChange = createComponent(ChangeAmount, {
      get value() { return pnl.data?.[currentPeriod()?.period]?.pnlTotal ?? 0; },
      prefix: "$",
    });
    const hoverAmount = createComponent(ChangeAmount, { get value() { return hoveredChange()?.variation ?? 0; }, prefix: "$" });
    const hoverPercent = createComponent(Percentage, { get value() { return hoveredChange()?.percentage ?? 0; }, hideBackground: true });
    const banners = createMemo(() => showCallouts() ? createComponent(Callouts, {
      get slots() { return callouts(); },
    }) : undefined);
    const panels = [
      createComponent(Tokens, {
        desktop: expanded, get canTrade() { return canTrade(); },
        get isVisible() { return tab() === "Tokens"; }, get showsFunding() { return showFunding(); },
      }),
      createComponent(DeFi, { get isVisible() { return tab() === "DeFi"; } }),
      createComponent(NFTs, { get isVisible() { return tab() === "NFTs"; } }),
      createComponent(Activity, { get isVisible() { return tab() === "Activity"; } }),
    ];

    function balanceValue() {
      if (tokens.isLoading || defi.isLoading) return html`<wa-skeleton effect="sheen" class="h-9 w-44 rounded bg-zinc-800"></wa-skeleton>`;
      if (!settings.showBalances) return balanceMask;
      return html`<div class="flex items-center gap-1">${resolveView(amount)}${tokens.isFetching || defi.isFetching
        ? html`<div class="i-tabler:loader size-4 animate-spin text-zinc-400"></div>` : nothing}</div>`;
    }
    function changeValue() {
      if (pnl.isLoading || !currentPeriod()) return html`<wa-skeleton effect="sheen" class="h-5 w-20 rounded bg-zinc-800"></wa-skeleton>`;
      if (!settings.showBalances) return balanceMask;
      return pnl.data ? resolveView(periodChange) : emptyValue;
    }

    const home = document.createElement("div");
    home.className = "relative";
    const desktopClass = name => expanded ? ` ${name}` : "";
    renderView(home, () => {
      const point = hoveredChange();
      const masked = settings.showBalances ? "" : " text-zinc-400";
      return html`<div class="space-y-4 bg-zinc-900 px-4 pt-4 pb-2${desktopClass("desktop-hero")}">
        <div class="relative pb-4${desktopClass("desktop-hero-summary")}">
          ${resolveView(identity)}${resolveView(chart)}
          <div class="transition-100 pointer-events-none relative text-3xl font-semibold${desktopClass("desktop-hero-value")}${masked}">${balanceValue()}</div>
          <div class="pointer-events-none relative flex h-7 items-center justify-between font-medium wallet-chart-label${desktopClass("desktop-hero-change")}">
            <button class="transition-100 group pointer-events-auto flex cursor-pointer items-center border-b border-dashed border-transparent text-zinc-300 hover:border-zinc-300 hover:text-zinc-50${masked}${point ? " opacity-0" : ""}"
              @click=${() => navigate(WalletRoute.PNL)}>
              ${currentPeriod() ? html`<div class="mr-1.25">${currentPeriod().label}:</div>` : nothing}
              ${changeValue()}<div class="i-tabler:chevron-right mr--1 ml-0.75 size-4.5"></div>
            </button>
            ${point ? html`<div class="absolute inset-0 flex min-w-0 items-center gap-1.25 whitespace-nowrap text-zinc-400">
              ${settings.showBalances ? [resolveView(hoverAmount), point.percentage ? resolveView(hoverPercent) : nothing] : balanceMask}
              <div class="truncate">${t("since")} ${point.isInterpolated ? "~" : ""}${point.since}</div>
            </div>` : nothing}
          </div>
        </div>
        <div class="flex items-center justify-between gap-2${desktopClass("desktop-hero-actions")}">
          ${actions.map(action => html`<button class="group flex cursor-pointer flex-col items-center justify-center gap-2" @click=${() => activate(action)}>
            <div class="group-hover:ring-primary-200 transition-100 flex size-12 items-center justify-center rounded-full bg-zinc-800 ring-1 ring-zinc-800 group-active:bg-zinc-800/75">
              <div class="size-5.5 text-primary-200 ${action.icon}"></div>
            </div>
            <div class="transition-100 text-sm font-medium text-zinc-400 group-hover:text-zinc-100">${t(action.label)}</div>
          </button>`)}
        </div>
        ${resolveView(banners())}
      </div>
      <div class="mx-0.1 sticky top-0 z-10 flex h-12 items-center border-b border-zinc-800 bg-zinc-900${desktopClass("desktop-portfolio-tabs")}">
        <div class="portfolio-tabs px-3">${choiceGroup(t("Portfolio"), tabOptions, tab(), selectTab)}</div>
      </div>
      ${resolveView(panels)}`;
    });
    if (!expanded) return home;

    return renderDesktopDashboard(home, {
      get accounts() { return accounts(); }, get selectedAddress() { return selectedAccount()?.address; },
      get busy() { return isSwitching(); },
      avatar: address => createComponent(Avatar, { id: address, class: "size-7" }),
      balance: address => desktopAccountBalance({
        showBalances: () => settings.showBalances, mask: balanceMask,
        cached: () => balances.data?.balances[address],
        hasLiveBalance: () => selectedAccount()?.address === address && tokens.data && defi.data?.allFetchersSucceeded,
        liveBalance: netWorth, unavailable: () => emptyValue,
        format: balance => createComponent(CompactNumber, { value: balance, type: "compact", prefix: "$", showZero: true }),
      }),
      copy: copyRailAddress, add: () => navigate(WalletRoute.ONBOARD),
      async select(address) {
        try {
          await selectPortfolioAccount(address);
        } catch {
          alert({ title: t("Could not switch wallet"), content: t("Try selecting the wallet again.") });
        }
      },
    });
  };
}
