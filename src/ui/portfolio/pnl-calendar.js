import { dateLocale, t } from "../i18n/index.js";
import { html, nothing, render } from "../vendor/lit-html.js";
import { Show, createComponent, createEffect, createMemo, createSignal, onCleanup } from "../runtime/solid-reactivity.js";
import { renderView, resolveView } from "../runtime/render-view.js";
import { calendarDays, monthsBetween, offsetMonth, realisedPnlSeries, utcMonth } from "./calendar-days.js";
import { PnlCalendarChart } from "./pnl-calendar-chart.js";

const monthAndYear = new Intl.DateTimeFormat(dateLocale, { month: "short", year: "numeric", timeZone: "UTC" });
const shortMonth = new Intl.DateTimeFormat(dateLocale, { month: "short", timeZone: "UTC" });
const fullDay = new Intl.DateTimeFormat(dateLocale, { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
const navButton = "transition-100 flex size-6 cursor-pointer items-center justify-center rounded-md text-zinc-400 hover:bg-zinc-800 hover:text-zinc-50";

function dayColor(day) {
  const pnl = day.entry?.pnlRealised ?? 0;
  if (pnl > 0) return "bg-green-400/70";
  if (pnl < 0) return "bg-red-400/50";
  if (day.isFuture) return "bg-zinc-800/40";
  return day.isToday ? "bg-zinc-600" : "bg-zinc-800";
}

function pnlColor(pnl) {
  if (pnl >= 0.01) return "text-green-400";
  if (pnl <= -0.01) return "text-red-400";
  return "";
}

export function createPnlCalendar({ StatLabel, monthChangedMetric, useMetrics, useAmounts, dash }) {
  return function PnlCalendar(props) {
    const { calendar } = props;
    const { sendEvent } = useMetrics();
    const { formatLargeNumbers } = useAmounts();
    const locale = new Intl.Locale(monthAndYear.resolvedOptions().locale);
    const firstDay = (locale.getWeekInfo?.() ?? locale.weekInfo)?.firstDay ?? 1;
    const weekdayFormat = new Intl.DateTimeFormat(dateLocale, { weekday: "narrow", timeZone: "UTC" });
    const weekdays = Array.from({ length: 7 }, (_, i) => weekdayFormat.format(Date.UTC(2024, 0, (firstDay - 1 + i) % 7 + 1)));

    const now = createMemo(() => {
      // Refresh the UTC day when the periodically polled query settles.
      void calendar.dataUpdatedAt;
      void calendar.errorUpdatedAt;
      return new Date();
    });
    const currentMonth = createMemo(() => utcMonth(now()));
    const [hover, setHover] = createSignal();
    const entries = () => calendar.data?.days ?? [];
    const days = createMemo(() => calendarDays(props.month, entries(), firstDay, now().toISOString().slice(0, 10)));
    const series = createMemo(() => realisedPnlSeries(days()));
    const weekCount = createMemo(count => Math.max(count, days().length / 7), 5);
    const total = createMemo(() => entries().reduce((sum, entry) => sum + entry.pnlRealised, 0));
    const monthDate = () => Date.parse(`${props.month}-01`);
    const monthLabel = () => monthAndYear.format(monthDate());
    const formatPnl = amount => Math.abs(amount) < 0.01 ? "$0.00" : formatLargeNumbers(amount, "currency", true);

    function changeMonth(month) {
      setHover(undefined);
      props.onMonthChange(month);
      sendEvent(monthChangedMetric, { months_back: monthsBetween(month, currentMonth()) });
    }

    function hoverDay(event, day) {
      setHover(day.isFuture || calendar.isPending ? undefined : { day: day.day, anchor: event.currentTarget.getBoundingClientRect() });
    }

    const body = createComponent(Show, {
      get when() { return !calendar.isError || calendar.data; },
      get fallback() {
        return html`<div class="flex size-full flex-col items-center justify-center gap-1 text-sm text-zinc-400">
          ${t("Unable to load PnL calendar. Please try again.")}
          <button class="transition-100 text-primary-200 hover:text-primary-100 cursor-pointer font-medium"
            @click=${() => calendar.refetch()}>${t("Try again")}</button></div>`;
      },
      get children() {
        const chart = PnlCalendarChart({
          get series() { return series(); }, get month() { return props.month; },
          get loading() { return calendar.isPending; }, get selectedDay() { return hover()?.day; }, onHover: setHover,
        });
        return () => html`<div class="flex h-full gap-4">
          <div class="grid w-fit flex-none grid-cols-7 gap-[3px] self-start ${calendar.isPending ? "animate-pulse" : ""}"
            @mouseleave=${() => setHover(undefined)}>
            ${weekdays.map(label => html`<div class="h-3 text-center text-[10px] leading-3 text-zinc-500">${label}</div>`)}
            ${days().map(day => day ? html`<div class="transition-100 size-3.5 rounded-sm ${dayColor(day)}
                ${hover()?.day === day.day ? "ring-1 ring-zinc-400" : ""}" @mouseenter=${event => hoverDay(event, day)}></div>`
              : html`<div class="size-3.5"></div>`)}
          </div><div class="min-w-0 flex-1">${chart}</div>
        </div>`;
      },
    });

    const tooltipContainer = document.createElement("div");
    createEffect(() => {
      const current = hover();
      if (!current) {
        tooltipContainer.remove();
        return;
      }
      const entry = entries().find(day => day.day === current.day);
      const { anchor } = current;
      render(html`<div class="pointer-events-none fixed z-999 w-max -translate-x-1/2 -translate-y-full rounded-md bg-zinc-900 px-2.5 py-1.5 text-xs ring-1 ring-zinc-700"
        style=${`top:${anchor.top - 6}px`}>
        <div class="font-medium text-zinc-50">${fullDay.format(Date.parse(current.day))}</div>
        ${entry ? html`<div class="mt-1 grid grid-cols-[auto_auto] gap-x-4">
          <span class="text-zinc-400">${t("Daily PnL")}</span><span class="text-right font-medium ${pnlColor(entry.pnlRealised)}">${formatPnl(entry.pnlRealised)}</span>
          <span class="text-zinc-400">${t("Volume")}</span><span class="text-right font-medium">${formatLargeNumbers(entry.volume, "currency")}</span>
          <span class="text-zinc-400">${t("Trades")}</span><span class="text-right font-medium">${entry.trades}</span>
        </div>` : html`<div class="text-zinc-400">${t("No realised PnL")}</div>`}
      </div>`, tooltipContainer);
      if (!tooltipContainer.isConnected) document.body.append(tooltipContainer);
      const tooltip = tooltipContainer.firstElementChild;
      const half = tooltip.offsetWidth / 2;
      tooltip.style.left = `${Math.min(Math.max(anchor.left + anchor.width / 2, half + 8), window.innerWidth - half - 8)}px`;
    });
    onCleanup(() => tooltipContainer.remove());

    const realised = createComponent(StatLabel, {
      get label() { return t`${shortMonth.format(monthDate())} realised`; },
      get tip() { return t`Realised PnL in ${monthLabel()}`; },
    });
    const streak = createComponent(StatLabel, {
      label: t("Win streak"), tip: t("Current run of trading days with positive realised PnL (resets on any trading day at or below $0)"),
    });
    const best = createComponent(StatLabel, { label: t("Best"), tip: t("Longest run of trading days with positive realised PnL") });
    const streakValue = value => calendar.isPending ? html`<wa-skeleton effect="sheen" class="h-2.5 w-5 rounded bg-zinc-800"></wa-skeleton>`
      : html`<span class="font-medium text-zinc-50">${value === undefined ? dash : `${value}d`}</span>`;

    const panel = document.createElement("div");
    panel.className = "bg-zinc-900 px-4 pb-4";
    return renderView(panel, () => html`
      <div class="flex h-8 items-center gap-1">
        <button class=${navButton} @click=${() => changeMonth(offsetMonth(props.month, -1))}><div class="i-tabler:chevron-left size-4"></div></button>
        <div class="w-18 text-center text-sm font-medium">${monthLabel()}</div>
        <button class="${navButton} disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-transparent disabled:hover:text-zinc-400"
          ?disabled=${props.month === currentMonth()} @click=${() => changeMonth(offsetMonth(props.month, 1))}><div class="i-tabler:chevron-right size-4"></div></button>
        ${props.month !== currentMonth() ? html`<button class="transition-100 ml-1 cursor-pointer rounded bg-zinc-800 p-1.5 text-xs leading-none font-semibold text-zinc-400 hover:text-zinc-100"
          @click=${() => changeMonth(currentMonth())}>${t("Today")}</button>` : nothing}
      </div>
      <div class="mt-1 transition-[height] duration-150" style=${`height:${12 + 17 * weekCount()}px`}>${resolveView(body())}</div>
      <div class="mt-1 flex items-center justify-between text-xs text-zinc-400">
        <div class="flex items-center gap-1">${resolveView(realised)}
          ${calendar.isPending ? html`<wa-skeleton effect="sheen" class="h-2.5 w-10 rounded bg-zinc-800"></wa-skeleton>`
            : html`<span class="font-medium whitespace-nowrap ${pnlColor(total()) || "text-zinc-50"}">${calendar.data ? formatPnl(total()) : dash}</span>`}
        </div>
        <div class="flex items-center gap-1">${resolveView(streak)}${streakValue(calendar.data?.currentStreak)}
          <span class="text-zinc-600">·</span>${resolveView(best)}${streakValue(calendar.data?.longestStreak)}
        </div>
      </div>
    `);
  };
}
