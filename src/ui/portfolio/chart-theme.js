import { darkMode } from "../i18n/index.js";
import { onCleanup } from "../runtime/solid-reactivity.js";

// Canvas colors do not inherit CSS variables. Keep the chart and its selected range mounted.
export function bindChartTheme(chart, background, area, darkLine, opacity) {
  function apply() {
    const dark = darkMode();
    chart.applyOptions({ layout: {
      background: { color: dark ? background : "#ffffff" },
      textColor: dark ? "#d1d4dc" : "#456079",
    } });
    if (area) {
      const lineColor = dark ? darkLine : "#007466";
      area.applyOptions({ lineColor, topColor: lineColor + opacity, bottomColor: lineColor + "00" });
    }
  }
  apply();
  document.addEventListener("meridia-theme", apply);
  onCleanup(() => document.removeEventListener("meridia-theme", apply));
}
