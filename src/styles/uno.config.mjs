import { icons as tabler } from "@iconify-json/tabler";
import { presetIcons } from "@unocss/preset-icons";
import { presetWind4 } from "@unocss/preset-wind4";

const signalColors = {
  primary: { 100: "#e9facd", 200: "#c7f284", 500: "#7bc41e" },
  green: {
    300: "oklch(84.5% 0.143 164.978)",
    400: "oklch(76.5% 0.177 163.223)",
    500: "oklch(69.6% 0.17 162.48)",
    800: "oklch(43.2% 0.095 166.913)",
    900: "oklch(37.8% 0.077 168.94)",
    950: "oklch(26.2% 0.051 172.552)",
  },
  red: {
    100: "oklch(94.1% 0.03 12.58)",
    200: "oklch(89.2% 0.058 10.001)",
    300: "oklch(81% 0.117 11.638)",
    400: "oklch(71.2% 0.194 13.428)",
    500: "oklch(64.5% 0.246 16.439)",
    600: "oklch(58.6% 0.253 17.585)",
    700: "oklch(51.4% 0.222 16.935)",
    800: "oklch(45.5% 0.188 13.697)",
    900: "oklch(41% 0.159 10.272)",
    950: "oklch(27.1% 0.105 12.094)",
  },
};

export const walletStyleConfig = {
  presets: [
    presetWind4({ preflights: { reset: false } }),
    presetIcons({ collections: { tabler }, extraProperties: { color: "inherit" } }),
  ],
  theme: {
    colors: signalColors,
    font: { sans: '"Inter Variable", sans-serif' },
  },
  variants: [
    matcher => {
      const prefix = "ui-expanded:";
      if (!matcher.startsWith(prefix)) return;
      return {
        matcher: matcher.slice(prefix.length),
        selector: selector => `${selector}[data-expanded], :where([data-expanded]) ${selector}`,
      };
    },
  ],
};
