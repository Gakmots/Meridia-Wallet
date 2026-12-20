import { html, nothing } from "../vendor/lit-html.js";
import { AreaSeries, LineType, createChart } from "../vendor/charting.js";
import { createComponent, createEffect, createMemo, createUniqueId, on, onCleanup, onMount } from "../runtime/solid-reactivity.js";
import { legacyView } from "../runtime/legacy-view.js";
import { renderView } from "../runtime/render-view.js";
import { historyRanges, interpolatePortfolioHistory } from "./history-series.js";

const shimmerTrace = "M0 56 " + [6, 39, 72].map(x =>
  `H${x + 4} L${x + 5} 53 L${x + 6} 56 H${x + 9} L${x + 10} 59 L${x + 11.5} 38 L${x + 13} 64 L${x + 14} 56 H${x + 18} L${x + 20} 51 L${x + 22} 56`,
).join(" ") + " H100";
const hiddenPath = "inset(0 100% 0 0)";
const utcSeconds = milliseconds => Math.floor(milliseconds / 1_000);

function shimmer(active) {
  const id = createUniqueId();
  const wrapper = document.createElement("div");
  wrapper.className = "contents";
  renderView(wrapper, () => html`<svg class="absolute inset-0 size-full transition-opacity duration-200${active() ? "" : " opacity-0"}"
    viewBox="0 0 100 80" preserveAspectRatio="none" fill="none" stroke-width="1.5">
    <path d="M0 56 H100" stroke="#27272a" vector-effect="non-scaling-stroke"></path>
    <defs>
      <linearGradient id=${`${id}-fade`}>
        <stop offset="0" stop-color="#fff" stop-opacity="0"></stop>
        <stop offset="0.6" stop-color="#fff" stop-opacity="0.25"></stop>
        <stop offset="1" stop-color="#fff" stop-opacity="1"></stop>
      </linearGradient>
      <mask id=${id} maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="80">
        <rect y="0" width="70" height="80" fill=${`url(#${id}-fade)`}>
          <animate attributeName="x" from="-70" to="100" dur="1.5s" repeatCount="indefinite"></animate>
        </rect>
      </mask>
    </defs><path stroke="#c7f284" vector-effect="non-scaling-stroke" mask=${`url(#${id})`} d=${shimmerTrace}></path>
  </svg>`);
  createEffect(() => {
    const svg = wrapper.firstElementChild;
    if (active()) svg?.unpauseAnimations?.();
    else svg?.pauseAnimations?.();
  });
  return wrapper;
}

function chartRangeMenu(Menu, currentRange, selectRange) {
  return createComponent(Menu.Root, {
    get children() {
      return [
        createComponent(Menu.Trigger, {
          class: "transition-100 group flex cursor-pointer items-center gap-0.5 rounded-md bg-zinc-900/50 py-1 pr-1 pl-2 text-xs font-medium text-zinc-500 hover:bg-zinc-800 hover:text-zinc-300",
          get children() {
            const label = document.createElement("span");
            const chevron = document.createElement("div");
            chevron.className = "i-tabler:chevron-down size-4";
            return [renderView(label, () => historyRanges[currentRange()]?.label), chevron];
          },
        }),
        createComponent(Menu.Portal, {
          get children() {
            return createComponent(Menu.Content, {
              class: "z-100 origin-top animate-[fadeInUp_120ms_ease-out] rounded-xl bg-zinc-900 py-1 shadow-xl ring-1 ring-zinc-700",
              get children() {
                return Object.entries(historyRanges).map(([range, { label }]) => createComponent(Menu.Item, {
                  as: "button",
                  class: "transition-100 flex w-full cursor-pointer items-center px-3 py-1.5 text-left text-sm hover:bg-zinc-800",
                  onSelect: () => selectRange(range),
                  get children() {
                    const caption = document.createElement("span");
                    caption.textContent = label;
                    createEffect(() => {
                      caption.className = `font-semibold ${range === currentRange() ? "text-primary-200" : "text-zinc-100"}`;
                    });
                    return caption;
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

export function createPortfolioHistoryChart({ Menu, Tooltip, rangeMetric, useMetrics, useWallet }) {
  return function PortfolioHistoryChart(props) {
    const { sendEvent } = useMetrics();
    const { selectedAccount } = useWallet();
    const range = () => historyRanges[props.range];
    const points = createMemo(() => {
      const config = range();
      if (props.history && config && props.current !== undefined) {
        return interpolatePortfolioHistory(props.history, props.current, config, new Date());
      }
    });
    const state = createMemo(() => {
      const data = points();
      return data ? data.filter(point => point.value !== undefined).length > 1 ? "ready" : "empty"
        : props.isError ? "blank" : "loading";
    });
    const canvas = document.createElement("div");
    canvas.className = "size-full";
    createEffect(() => { canvas.style.clipPath = state() === "ready" ? "" : hiddenPath; });

    onMount(() => {
      const chart = createChart(canvas, {
        autoSize: true,
        layout: { background: { color: props.desktop ? "#101f30" : "#18181b" }, attributionLogo: false },
        timeScale: { visible: false }, leftPriceScale: { visible: false }, rightPriceScale: { visible: false },
        grid: { horzLines: { visible: false }, vertLines: { visible: false } },
        crosshair: { horzLine: { visible: false }, vertLine: { labelVisible: false, color: "#52525b" } },
        handleScroll: false, handleScale: false,
      });
      const series = chart.addSeries(AreaSeries, {
        lineColor: props.desktop ? "#7ae7d2" : "#c7f284",
        topColor: props.desktop ? "#7ae7d24d" : "#c7f28466",
        bottomColor: props.desktop ? "#7ae7d200" : "#c7f28400",
        priceLineVisible: false, lastValueVisible: false, lineWidth: 2, lineType: LineType.Curved,
      });
      chart.subscribeCrosshairMove(event => {
        const all = points() ?? [];
        const index = all.findIndex(point => utcSeconds(point.time) === event.time);
        const point = all[index];
        const config = range();
        props.onHover(point?.value !== undefined && config && index < all.length - 1
          ? { ...point, since: config.formatSince(point.time) } : undefined);
      });
      createEffect(() => {
        const data = points() ?? [];
        series.setData(data.map(({ time, value }) => value === undefined
          ? { time: utcSeconds(time) } : { time: utcSeconds(time), value }));
        if (data.length > 2) chart.timeScale().setVisibleLogicalRange({ from: 0.5, to: data.length - 1.5 });
      });
      let animation;
      createEffect(on([() => state() === "ready", () => props.range, () => selectedAccount()?.address], ([ready]) => {
        animation?.cancel();
        if (ready) animation = canvas.animate?.([{ clipPath: hiddenPath }, { clipPath: "inset(0)" }], { duration: 1500, easing: "ease" });
      }));
      onCleanup(() => {
        animation?.cancel();
        props.onHover(undefined);
        chart.remove();
      });
    });

    const loading = shimmer(() => state() === "loading");
    const info = createMemo(() => state() === "empty" ? Tooltip({
      get trigger() {
        const node = document.createElement("div");
        node.className = "i-tabler:info-circle size-4 text-zinc-500";
        return node;
      },
      get content() {
        const message = document.createElement("div");
        message.className = "mt-1 max-w-60 rounded bg-zinc-700/50 px-1.5 py-1 text-sm ring-1 ring-zinc-700 backdrop-blur";
        message.textContent = "History is recorded automatically for wallets with more than 150 JUP actively staked. Wallets without recorded history have no chart data.";
        return message;
      },
    }) : undefined);
    const showRange = createMemo(() => !!range());
    const options = createMemo(() => showRange() ? chartRangeMenu(Menu, () => props.range, next => {
      if (next === props.range) return;
      props.onRangeChange(next);
      sendEvent(rangeMetric, { range: next });
    }) : undefined);
    const surface = document.createElement("div");
    surface.className = "absolute inset-x-0 top-2.5 -bottom-2.5";
    if (!props.desktop) surface.style.maskImage = "linear-gradient(to right, rgb(0 0 0 / 0.1) 30%, #000 70%)";
    surface.append(canvas, loading);
    const outer = document.createElement("div");
    outer.className = `absolute -inset-x-4 inset-y-0 z-0${props.desktop ? " desktop-hero-chart" : ""}`;
    return renderView(outer, () => html`${surface}
      <div class="absolute top-1 right-4 z-10 flex items-center gap-1">
        ${legacyView(info())}${legacyView(options())}${legacyView(props.controls)}
      </div>
      ${props.desktop && (props.hidden || state() === "empty" || state() === "blank")
        ? html`<p class="desktop-chart-status">${props.hidden ? "Balances hidden"
          : state() === "empty" ? "No balance history" : "Balance history unavailable"}</p>` : nothing}`);
  };
}
