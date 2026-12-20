import { AreaSeries, createChart } from "../../ui/vendor/charting-source.js";

export function createTickerChart(onHover) {
  const host = document.createElement("div");
  host.className = "chart-container";
  let chart;
  let series;
  let displayed;

  function dispose() {
    chart?.remove();
    chart = series = displayed = undefined;
  }

  function update(token) {
    if (token.chartData.length <= 1) {
      dispose();
      return;
    }
    if (displayed === token) return;
    displayed = token;
    if (!chart) {
      chart = createChart(host, {
        width: host.clientWidth, height: 140,
        layout: {
          background: { color: "transparent" }, attributionLogo: false, fontFamily: "Inter Variable", fontSize: 11,
        },
        leftPriceScale: { visible: false }, rightPriceScale: { visible: false }, timeScale: { visible: false },
        grid: { horzLines: { visible: false }, vertLines: { visible: false } },
        crosshair: { horzLine: { visible: false }, vertLine: { labelVisible: false, color: "#52525b" } },
        handleScroll: false, handleScale: false,
      });
      series = chart.addSeries(AreaSeries, { priceLineVisible: false, lineWidth: 2 });
      chart.subscribeCrosshairMove(({ point, time, seriesData }) => {
        const value = seriesData.get(series)?.value;
        const inside = point && point.x >= 0 && point.x <= host.clientWidth && point.y >= 0 && point.y <= host.clientHeight;
        onHover(inside && time && value !== undefined ? { time: new Date(time * 1_000), value } : null);
      });
    }
    const color = token.priceChange >= 0 ? "#c7f284" : "#f43f5e";
    series.applyOptions({ lineColor: color, topColor: color + "aa", bottomColor: color + "00" });
    series.setData(token.chartData);
    chart.timeScale().fitContent();
  }

  return { host, update, dispose };
}
