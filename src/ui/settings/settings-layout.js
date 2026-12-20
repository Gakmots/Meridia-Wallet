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

export function checkmark(selected, hiddenFromAT = false) {
  return html`<div class="bg-primary-200/15 transition-100 flex size-6 items-center justify-center rounded-full${selected ? "" : " opacity-0"}"
    aria-hidden=${hiddenFromAT ? "true" : nothing}><div class="i-tabler:check text-primary-200 size-4"></div></div>`;
}

export function preferenceOptions({ options, selectedValue, change, saving, explicitType = false }) {
  return options.map(({ label, icon, value }) => {
    const selected = value === selectedValue;
    const tone = selected ? "ring-1 ring-primary-200 text-zinc-50" : "text-zinc-400";
    const disabledStyle = explicitType ? " disabled:cursor-not-allowed disabled:opacity-50" : "";
    return html`<button type=${explicitType ? "button" : nothing}
      class="transition-100 group flex w-full cursor-pointer items-center gap-4 rounded-xl bg-zinc-900 px-4 py-4 hover:bg-zinc-800/75 hover:text-zinc-50${disabledStyle} ${tone}"
      aria-pressed=${explicitType ? String(selected) : nothing} ?disabled=${saving} @click=${() => change(value)}
      ><div class="size-5 ${icon}"></div><div>${label}</div><div class="flex-1"></div>${checkmark(selected, explicitType)}</button>`;
  });
}
