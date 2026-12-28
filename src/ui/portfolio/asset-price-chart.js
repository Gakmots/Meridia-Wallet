import { bindChartTheme } from "./chart-theme.js";
import { dateLocale, t } from "../i18n/index.js";
import { html, nothing } from "../vendor/lit-html.js";
import { AreaSeries, createChart } from "../vendor/charting.js";
import { createComponent, createEffect, createSignal, on, onCleanup, onMount } from "../runtime/solid-reactivity.js";
import { renderView, resolveView } from "../runtime/render-view.js";

const ranges = {
  "1H": { interval: "30_SECOND", candles: 120 },
  "24H": { interval: "5_MINUTE", candles: 288 },
  "7D": { interval: "1_HOUR", candles: 168 },
  "1M": { interval: "4_HOUR", candles: 180 },
  "3M": { interval: "12_HOUR", candles: 180 },
  "1Y": { interval: "1_DAY", candles: 365 },
};

function formatDate(date, range) {
  if (range === "3M" || range === "1Y") {
    return date.toLocaleDateString(dateLocale, { day: "2-digit", month: "short", year: "numeric" });
  }
  return date.toLocaleDateString(dateLocale, { day: "numeric", month: "short" }) + " "
    + date.toLocaleTimeString(dateLocale, { hour: "2-digit", minute: "2-digit" });
}

export function createAssetPriceChart({ NumberDisplay, fetchCandles, tokenUrl, useMetrics, rangeEvent }) {
  return function AssetPriceChart(props) {
    const { sendEvent } = useMetrics();
    const [range, setRange] = createSignal("1H");
    const [status, setStatus] = createSignal("loading");
    const [hover, setHover] = createSignal(null);
    const host = document.createElement("div");
    host.className = "size-full";
    host.id = "price-chart";

    onMount(() => {
      const chart = createChart(host, {
        layout: { attributionLogo: false, fontFamily: "Inter Variable", fontSize: 11 },
        timeScale: { visible: false }, leftPriceScale: { visible: false }, rightPriceScale: { visible: false },
        grid: { horzLines: { visible: false }, vertLines: { visible: false } },
        crosshair: { horzLine: { visible: false }, vertLine: { labelVisible: true, color: "#52525b" } },
        handleScroll: false, handleScale: false,
      });
      const series = chart.addSeries(AreaSeries, {
        priceLineVisible: false, lineWidth: 2,
      });
      bindChartTheme(chart, "#09090b", series, "#c7f284", "aa");
      chart.subscribeCrosshairMove(({ point, time, seriesData }) => {
        const data = seriesData.get(series);
        const isInside = point && point.x >= 0 && point.x <= host.clientWidth && point.y >= 0 && point.y <= host.clientHeight;
        setHover(isInside && time && data && "value" in data ? { time: new Date(data.time * 1_000), value: data.value } : null);
      });
      createEffect(on([() => props.mint, range], ([mint, timeframe]) => {
        if (!mint) return;
        setStatus("loading");
        const controller = new AbortController();
        onCleanup(() => controller.abort());
        void fetchCandles({ mint, to: Date.now(), type: "price", ...ranges[timeframe] }, controller.signal).then(reply => {
          if (controller.signal.aborted) return;
          if (!reply.candles.length) {
            setStatus("no-data");
            return;
          }
          series.setData(reply.candles.map(({ open, close, time }) => ({ time, value: (open + close) / 2 })));
          chart.timeScale().fitContent();
          setStatus("ready");
        }).catch(error => {
          if (controller.signal.aborted) return;
          console.error("Unable to load token chart", error);
          setStatus("no-data");
        });
      }));
      onCleanup(() => chart.remove());
    });

    function selectRange(next) {
      if (next === range()) return;
      setRange(next);
      sendEvent(rangeEvent, { mint: props.mint, timeframe: next });
    }

    const price = createComponent(NumberDisplay, { type: "long", prefix: "$", get value() { return hover()?.value ?? props.price ?? 0; } });
    const node = document.createElement("div");
    node.className = "relative mt-2";
    return renderView(node, () => html`
      <div class="h-48 w-full">${host}
        <button class="top--2 hover:text-primary-200 transition-100 absolute right-0 z-11 flex cursor-pointer items-center gap-1 rounded-bl-md bg-zinc-800/70 px-2 py-1 text-sm text-zinc-300"
          @click=${() => window.open(tokenUrl(props.mint, "asset_chart_tokens"), "_blank")}><div>${t("View on Jupiter")}</div><div class="i-tabler:external-link mb-0.25 size-4"></div></button>
        <div class="absolute top-0 z-10 ml-2 p-2 text-sm leading-none text-zinc-400">
          <div class="flex items-center gap-1.5"><div class="flex"><div class="max-w-40 truncate pb-0.5">${props.symbol}</div>/USD</div>
            <div class="size-1 rounded-full bg-zinc-600"></div><div>${formatDate(hover()?.time ?? new Date(), range())}</div></div>
          <div>${resolveView(price)}</div>
        </div>
        ${status() === "loading" ? html`<div class="absolute inset-0 z-10 flex h-48 w-full items-center justify-center bg-zinc-950"><wa-spinner label=${t("Loading")} class="size-10  bg-zinc-500"></wa-spinner></div>`
          : status() === "no-data" ? html`<div class="absolute inset-0 z-10 flex h-48 w-full items-center justify-center bg-zinc-950 text-sm font-semibold tracking-wider text-zinc-500">${t("NO DATA")}</div>` : nothing}
      </div>
      <div class="grid grid-cols-6 p-1">${Object.keys(ranges).map(next => html`<button
        class="transition-100 cursor-pointer py-1 text-center text-sm font-medium text-gray-500 hover:text-zinc-300 ${next === range() ? "bg-zinc-900 rounded text-zinc-50" : ""}"
        @click=${() => selectRange(next)}>${t(next)}</button>`)}</div>`);
  };
}
