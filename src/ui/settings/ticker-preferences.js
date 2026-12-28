import { t } from "../i18n/index.js";
import { html, nothing } from "../vendor/lit-html.js";
import { createSignal } from "../runtime/solid-reactivity.js";
import { renderSwitch } from "../settings-toggle.js";
import { preferenceOptions, renderSettingsPage } from "./settings-layout.js";

const supportedSites = {
  x: "X",
  google: "Google",
  yahooFinance: "Yahoo Finance",
  coinMarketCap: "CoinMarketCap",
  chatgpt: "ChatGPT",
  claude: "Claude",
  gemini: "Gemini",
};
const tokenModes = [
  { label: t("Verified only"), icon: "i-tabler:rosette-discount-check text-primary-200", value: "verified" },
  { label: t("All tokens"), icon: "i-tabler:coins text-green-400", value: "enable" },
];
const modeDescription = {
  verified: t("Ticker badges will appear on supported sites for verified tokens only, allowing you to quickly view token info and swap."),
  enable: t("Ticker badges will appear for all detected tokens, including unverified ones. Always verify the contract address before swapping."),
};

export function createTickerPreferences({ PageHeader, useSettings }) {
  return function TickerWidgetSettingsScreen() {
    const { settings, updateUserSettings } = useSettings();
    const [changed, setChanged] = createSignal(false);
    function save(setting) {
      setChanged(true);
      return updateUserSettings(setting);
    }

    const widgetSwitch = renderSwitch({
      title: t("Ticker widget"),
      get checked() { return settings.tickerWidget !== "disable"; },
      onChange: enabled => save({ type: "setTickerWidget", value: enabled ? "verified" : "disable" }),
    });
    const siteSwitches = Object.entries(supportedSites).map(([site, name]) => ({
      name,
      control: renderSwitch({
        title: name,
        get checked() { return !settings.tickerDisabledSites.includes(site); },
        onChange: enabled => save({ type: "setTickerSiteEnabled", site, enabled }),
      }),
    }));
    const selectTokenMode = value => {
      if (value !== settings.tickerWidget) return save({ type: "setTickerWidget", value });
    };

    return renderSettingsPage(PageHeader, t("Ticker Widget"), header => {
      const mode = settings.tickerWidget;
      return html`${header}
        <div class="space-y-2">
          <div class="flex h-13 items-center justify-between rounded-xl bg-zinc-900 px-4"><div>${t("Ticker widget")}</div>${widgetSwitch}</div>
          ${mode === "disable" ? html`<div class="leading-tight text-zinc-300">${t("Ticker badges are disabled on all sites.")}</div>` : nothing}
        </div>
        ${mode !== "disable" ? html`
          <div class="space-y-2">
            <div class="text-sm font-medium text-zinc-400">${t("Tokens")}</div>
            ${preferenceOptions({ options: tokenModes, selectedValue: mode, change: selectTokenMode })}
            <div class="leading-tight text-zinc-300">${modeDescription[mode]}</div>
          </div>
          <div class="space-y-2">
            <div class="text-sm font-medium text-zinc-400">${t("Sites")}</div>
            <div class="divide-y divide-zinc-800 rounded-xl bg-zinc-900">
              ${siteSwitches.map(({ name, control }) => html`<div class="flex h-13 items-center justify-between px-4"><div>${name}</div>${control}</div>`)}
            </div>
          </div>` : nothing}
        ${changed() ? html`<div class="leading-tight text-yellow-400">${t("Please reload the page for the changes to take effect.")}</div>` : nothing}`;
    });
  };
}
