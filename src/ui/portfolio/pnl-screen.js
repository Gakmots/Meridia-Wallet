import { t } from "../i18n/index.js";
import { html, nothing } from "../vendor/lit-html.js";
import { createComponent, createMemo, createSignal, For } from "../runtime/solid-reactivity.js";
import { renderView, resolveView } from "../runtime/render-view.js";
import { WalletRoute } from "../wallet-routes.js";

const statLabels = [
  [t("All-time PnL"), "pnlTotal"], [t("Unrealised"), "pnlUnrealised"], [t("Realised"), "pnlRealised"],
];

function skeleton() {
  return html`<tr>
    <td class="flex h-15 items-center gap-2 px-4">
      <wa-skeleton effect="sheen" class="size-8 rounded-full bg-zinc-800"></wa-skeleton>
      <div class="space-y-1"><wa-skeleton effect="sheen" class="h-4 w-16"></wa-skeleton><wa-skeleton effect="sheen" class="h-3 w-16"></wa-skeleton></div>
    </td>
    <td class="h-15"><div class="flex flex-col items-end space-y-1"><wa-skeleton effect="sheen" class="h-4 w-16"></wa-skeleton><wa-skeleton effect="sheen" class="h-3 w-12"></wa-skeleton></div></td>
    <td class="h-15 px-4"><div class="flex flex-col items-end space-y-1"><wa-skeleton effect="sheen" class="h-4 w-16"></wa-skeleton></div></td>
  </tr>`;
}

export function createPortfolioPnLScreen({
  PageHeader, Calendar, TokenIcon, RelativeTime, CompactNumber, PrivateBalance, Empty, rowMetric,
  fetchCalendar, fetchPositions, useQuery, useWallet, usePortfolioPnL, useTokenPortfolio, useAmounts, useMetrics, useNavigate,
  dash, minus,
}) {
  return function PortfolioPnLScreen() {
    const pnl = usePortfolioPnL();
    const { sendEvent } = useMetrics();
    const { formatLargeNumbers } = useAmounts();
    const { selectedAccount } = useWallet();
    const portfolio = useTokenPortfolio();
    const balances = createMemo(() => new Map((portfolio.data?.tokens ?? []).map(({ aggregateBalance, ...token }) => [
      token.id, { ...token, ...aggregateBalance },
    ])));
    const navigate = useNavigate();
    const [sort, setSort] = createSignal("recent");
    const [month, setMonth] = createSignal(new Date().toISOString().slice(0, 7));
    const address = () => selectedAccount()?.address;
    const positions = useQuery(() => ({
      queryKey: ["positions", address(), sort()], queryFn: () => fetchPositions(address(), { sort: sort() }),
      enabled: !!address(), refetchInterval: 60_000,
    }));
    const calendarQuery = useQuery(() => ({
      queryKey: ["pnl-calendar", address(), month()], queryFn: () => fetchCalendar(address(), month()),
      enabled: !!address(), retry: false, refetchInterval: 60_000,
    }));

    function refresh() {
      if (positions.isFetching) return;
      pnl.refetch();
      positions.refetch();
      calendarQuery.refetch();
    }
    function select(token) {
      sendEvent(rowMetric, { token_symbol: token.symbol, mint: token.id, source: "pnl_page" });
      navigate(WalletRoute.ASSETS(token.id));
    }

    const header = PageHeader({ title: t("Spot PnL Analysis") });
    const calendar = createComponent(Calendar, {
      get month() { return month(); }, onMonthChange: setMonth, calendar: calendarQuery,
    });
    const stats = statLabels.map(([label, key]) => {
      const value = () => pnl.data?.total[key] ?? 0;
      const balance = createComponent(PrivateBalance, {
        get children() {
          if (!pnl.data) return dash;
          return Math.abs(value()) < 0.01 ? "$0.00" : formatLargeNumbers(value(), "currency", true);
        },
      });
      return { label, value, balance };
    });

    const rows = createComponent(For, {
      get each() { return positions.data?.positions ?? []; },
      children: token => {
        const icon = createComponent(TokenIcon, { src: token.icon, class: "mr-2 size-8" });
        const traded = createComponent(RelativeTime, { date: new Date(token.lastActiveTime) });
        const value = () => balances().get(token.id)?.value ?? 0;
        const amount = () => balances().get(token.id)?.amount ?? 0;
        const compactValue = createComponent(CompactNumber, { type: "compact", get value() { return value(); }, prefix: "$" });
        const compactAmount = createComponent(CompactNumber, { type: "compact", get value() { return amount(); } });
        const gain = createComponent(CompactNumber, { type: "compact", value: token.pnlTotal, prefix: token.pnlTotal > 0 ? "+$" : `${minus}$` });
        const color = token.pnlTotal > 0 ? "text-green-400" : token.pnlTotal < 0 ? "text-red-400" : "text-zinc-400";
        const row = document.createElement("tr");
        row.className = "cursor-pointer hover:bg-zinc-900";
        row.addEventListener("click", () => select(token));
        return renderView(row, () => html`
          <td class="flex h-15 items-center px-4">${resolveView(icon)}<div>
            <div class="max-w-32 truncate text-sm font-medium">${token.symbol || token.id.slice(0, 4)}</div>
            <div class="text-xs text-zinc-400">${resolveView(traded)}</div></div></td>
          <td class="space-y--0.25 h-15 text-right text-sm">
            <div class="font-medium${value() < 0.01 ? " text-zinc-400" : ""}">${resolveView(compactValue)}</div>
            <div class="text-xs text-zinc-400">${amount() > 0.01 ? resolveView(compactAmount) : dash}</div>
          </td>
          <td class="h-15 px-4 text-right text-sm font-medium ${color}">${resolveView(gain)}</td>`);
      },
    });

    const empty = createMemo(() => !positions.isLoading && !positions.data?.positions?.length
      ? createComponent(Empty, { type: "pnl" }) : undefined);
    const center = document.createElement("div");
    center.className = "flex flex-col";
    const sortStyle = "transition-100 flex cursor-pointer items-center gap-0.5 px-4 py-2 text-sm font-normal text-zinc-400 hover:text-zinc-50";
    const arrow = direction => html`<div class="i-tabler:arrow-down text-primary-200 size-4${sort() === direction ? "" : " opacity-0"}"></div>`;

    return renderView(center, () => html`
      <div class="flex h-14 items-center gap-1 bg-zinc-900 px-4">${header}<div class="flex-1"></div>
        <button class="transition-100 rounded-md bg-zinc-800 p-2 text-zinc-300 ${positions.isFetching
          ? "cursor-wait" : "cursor-pointer hover:text-zinc-50 hover:ring-1 hover:ring-primary-200"}"
          @click=${refresh} ?disabled=${positions.isFetching}>
          <div class="i-tabler:refresh size-4${positions.isFetching ? " animate-spin animate-direction-reverse" : ""}"></div></button>
      </div>
      <div class="grid grid-cols-3 gap-4 bg-zinc-900 px-4 pt-2 pb-4">${stats.map(({ label, value, balance }) => html`
        <div><div class="mb-1 text-sm leading-none text-zinc-400">${label}</div>
          ${pnl.isLoading ? html`<wa-skeleton effect="sheen" class="h-4 w-16"></wa-skeleton>`
            : html`<div class="leading-none font-medium ${value() >= 0.01 ? "text-green-400" : value() <= -0.01 ? "text-red-400" : ""}">${resolveView(balance)}</div>`}
        </div>`)}</div>
      ${resolveView(calendar)}
      <div><table class="w-full">
        <thead><tr class="border-b border-zinc-800">
          <th class="${sortStyle} justify-start" @click=${() => setSort("recent")}><div>${t("Last Traded")}</div>${arrow("recent")}</th>
          <th class="py-2 text-right text-sm font-normal text-zinc-400">${t("Balance")}</th>
          <th class="${sortStyle} justify-end" @click=${() => setSort("profit")}>${arrow("profit")}<div>${t("Total PnL")}</div></th>
        </tr></thead>
        <tbody class="divide-y divide-zinc-900">${positions.isLoading ? Array.from({ length: 20 }, skeleton) : resolveView(rows)}</tbody>
      </table>
      ${positions.isLoading ? nothing : positions.data?.positions?.length ? html`
        <div class="border-t border-zinc-800 p-3 text-center text-zinc-500">${t("No more trades")}</div>` : resolveView(empty())}</div>`);
  };
}
