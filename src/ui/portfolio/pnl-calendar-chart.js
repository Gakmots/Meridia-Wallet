import { bindChartTheme } from "./chart-theme.js";
import { html } from "../vendor/lit-html.js";
import { BaselineSeries, LineStyle, LineType, createChart } from "../vendor/charting.js";
import { createEffect, on, onCleanup } from "../runtime/solid-reactivity.js";
import { renderView } from "../runtime/render-view.js";

const timestamp = day => Date.parse(day) / 1_000;

function priceScaleWithZero(original) {
  const info = original();
  if (!info?.priceRange) return info;
  const { minValue, maxValue } = info.priceRange;
  return {
    ...info,
    priceRange: { minValue: Math.min(minValue, 0), maxValue: Math.max(maxValue, 0) },
  };
}

export function PnlCalendarChart(props) {
  const root = document.createElement("div");
  root.className = "relative size-full";
  const host = document.createElement("div");
  host.className = "size-full";
  renderView(root, () => html`${host}
    <svg class="pointer-events-none absolute inset-0 size-full transition-opacity duration-200 ${props.loading ? "" : "opacity-0"}"
      viewBox="0 0 240 100" preserveAspectRatio="none">
      <defs>
        <linearGradient id="pnl-chart-shimmer" x1="0%" x2="100%">
          <stop offset="0%" stop-color="#27272a"></stop><stop offset="50%" stop-color="#52525b"></stop>
          <stop offset="100%" stop-color="#27272a"></stop>
          <animate attributeName="x1" from="-100%" to="100%" dur="1s" repeatCount="indefinite"></animate>
          <animate attributeName="x2" from="0%" to="200%" dur="1s" repeatCount="indefinite"></animate>
        </linearGradient>
      </defs>
      <path fill="none" stroke="url(#pnl-chart-shimmer)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"
        vector-effect="non-scaling-stroke" d="M0,62 C17,62 17,58 34,60 S51,52 68,56 S85,42 102,48 S119,54 136,46 S153,40 170,44 S187,44 204,40 S221,36 240,30"></path>
    </svg>`);

  const chart = createChart(host, {
    layout: { attributionLogo: false },
    timeScale: { visible: false }, leftPriceScale: { visible: false }, rightPriceScale: { visible: false },
    grid: { horzLines: { visible: false }, vertLines: { visible: false } },
    crosshair: {
      horzLine: { visible: false },
      vertLine: { labelVisible: false, color: "#52525b" },
    },
    handleScroll: false, handleScale: false,
  });
  const series = chart.addSeries(BaselineSeries, {
    baseValue: { type: "price", price: 0 },
    topLineColor: "#34d399", topFillColor1: "#34d39966", topFillColor2: "#34d39900",
    bottomLineColor: "#fb7185", bottomFillColor1: "#fb718500", bottomFillColor2: "#fb718566",
    lineWidth: 2, lineType: LineType.Curved, priceLineVisible: false, lastValueVisible: false,
    autoscaleInfoProvider: priceScaleWithZero,
  });
  bindChartTheme(chart, "#18181b");
  series.createPriceLine({ price: 0, color: "#3f3f46", lineWidth: 1, lineStyle: LineStyle.SparseDotted, axisLabelVisible: false });

  function fitRange() {
    const length = props.series.length;
    if (length > 1) chart.timeScale().setVisibleLogicalRange({ from: 0.5, to: length - 1.5 });
    else chart.timeScale().fitContent();
  }

  const resize = new ResizeObserver(([{ contentRect }]) => {
    chart.resize(contentRect.width, contentRect.height);
    fitRange();
  });
  resize.observe(host);
  chart.subscribeCrosshairMove(event => {
    if (event.point && !event.sourceEvent) return;
    const point = event.seriesData.get(series);
    if (typeof event.time !== "number" || !event.point || !point) {
      props.onHover(undefined);
      return;
    }
    const bounds = host.getBoundingClientRect();
    const y = "value" in point ? series.priceToCoordinate(point.value) ?? event.point.y : event.point.y;
    props.onHover({
      day: new Date(event.time * 1_000).toISOString().slice(0, 10),
      anchor: new DOMRect(bounds.left + event.point.x, bounds.top + y, 0, 0),
    });
  });

  createEffect(() => {
    series.setData(props.series.map(({ day, pnl }) => ({ time: timestamp(day), value: pnl })));
    fitRange();
  });
  let animation;
  createEffect(on([() => props.loading, () => props.month], ([loading]) => {
    animation?.cancel();
    if (!loading) animation = host.animate?.(
      [{ clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0)" }],
      { duration: 1_500, easing: "ease" },
    );
  }));
  createEffect(() => {
    const selected = props.series.find(({ day }) => day === props.selectedDay);
    if (selected && series.priceToCoordinate(selected.pnl) !== null) {
      chart.setCrosshairPosition(selected.pnl, timestamp(selected.day), series);
    } else chart.clearCrosshairPosition();
  });
  createEffect(() => {
    host.style.clipPath = props.loading ? "inset(0 100% 0 0)" : "";
    const shimmer = root.querySelector("svg");
    if (props.loading) shimmer?.unpauseAnimations?.();
    else shimmer?.pauseAnimations?.();
  });
  onCleanup(() => {
    animation?.cancel();
    resize.disconnect();
    props.onHover(undefined);
    chart.remove();
  });
  return root;
}
