import { onCleanup } from "../runtime/solid-reactivity.js";

// Canvas colors do not inherit CSS variables. Keep the chart and its selected range mounted.
export function bindChartTheme(chart, area, opacity) {
  function apply() {
    const palette = getComputedStyle(document.documentElement);
    chart.applyOptions({ layout: {
      background: { color: "transparent" },
      textColor: palette.getPropertyValue("--wa-color-text-quiet").trim(),
    } });
    if (area) {
      const lineColor = palette.getPropertyValue("--wa-color-brand-fill-loud").trim();
      area.applyOptions({ lineColor, topColor: lineColor + opacity, bottomColor: lineColor + "00" });
    }
  }
  apply();
  document.addEventListener("meridia-theme", apply);
  onCleanup(() => document.removeEventListener("meridia-theme", apply));
}
