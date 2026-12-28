import { html, nothing } from "../vendor/lit-html.js";
import { renderView } from "../runtime/render-view.js";

export const lockOptions = [
  { label: "1 minute", value: 1 },
  { label: "10 minutes", value: 10 },
  { label: "30 minutes", value: 30 },
  { label: "1 hour", value: 60 },
  { label: "8 hours", value: 480 },
  { label: "1 day", value: 1440 },
  { label: "1 week", value: 10080 },
  { label: "Never", value: -1 },
];

export const analyticsTitle = "Send analytics to Jupiter";
export const binaryPreferenceOptions = [
  { label: "Enable", icon: "i-tabler:check text-green-400", value: true },
  { label: "Disable", icon: "i-tabler:x text-red-400", value: false },
];

export function renderSettingsPage(PageHeader, title, renderContent, onBack = undefined) {
  const page = document.createElement("div");
  page.className = "space-y-4 p-4";
  const header = PageHeader({ title, onBack });
  return renderView(page, () => renderContent(header));
}

export function preferenceRow({ label, icon, selected, disabled, choose, progress }) {
  const graphic = typeof icon === "string" ? html`<span class="size-5 ${icon}"></span>` : icon;
  return html`<wa-button class="settings-row" variant=${selected ? "brand" : "neutral"}
    appearance=${selected ? "outlined" : "filled"} aria-pressed=${String(selected)}
    ?disabled=${disabled} @click=${choose}>
    ${graphic}<span class="flex-1">${label}</span>
    ${progress ? html`<span class="text-sm text-zinc-400">${progress}</span>` : nothing}
    ${selected ? html`<span aria-hidden="true" class="i-tabler:check size-4"></span>` : nothing}
  </wa-button>`;
}

export function preferenceOptions({ options, selectedValue, change, saving = false }) {
  return options.map(({ label, icon, value }) => preferenceRow({
    label, icon, selected: value === selectedValue, disabled: saving, choose: () => change(value),
  }));
}
