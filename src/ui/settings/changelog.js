import { t } from "../i18n/index.js";
import { html } from "../vendor/lit-html.js";
import { renderView } from "../runtime/render-view.js";
import { releaseNotes } from "./release-notes.js";
import { renderSettingsPage } from "./settings-layout.js";

const categories = [
  { key: "added", title: t("New Features"), icon: "i-tabler:sparkles", color: "text-green-400" },
  { key: "changed", title: t("Changes"), icon: "i-tabler:refresh", color: "text-zinc-300" },
  { key: "removed", title: t("Removed"), icon: "i-tabler:trash", color: "text-red-400" },
  { key: "fixed", title: t("Bug Fixes"), icon: "i-tabler:hammer", color: "text-yellow-400" },
];

function categoryContent({ title, icon, color }, changes) {
  return html`
    <div class="flex items-center gap-2 font-semibold ${color}"><div class="${icon} size-4"></div><span>${title}</span></div>
    <ul class="list-outside list-disc space-y-1 pl-4 leading-5 text-zinc-300">
      ${changes.map(change => html`<li>${change}</li>`)}
    </ul>`;
}

function releaseCategories(entry) {
  return categories.filter(({ key }) => entry[key]?.length);
}

function releaseChanges(entry) {
  return releaseCategories(entry).map(category => html`
    <div class="space-y-2 text-sm">${categoryContent(category, entry[category.key])}</div>`);
}

export function ReleaseChanges({ entry }) {
  return releaseCategories(entry).map(category => {
    const section = document.createElement("div");
    section.className = "space-y-2 text-sm";
    return renderView(section, () => categoryContent(category, entry[category.key]));
  });
}

export function createChangelogScreen(PageHeader) {
  return function ChangelogScreen() {
    return renderSettingsPage(PageHeader, t("What's New"), header => html`
      ${header}
      ${releaseNotes.map(entry => html`
        <div class="space-y-1">
          <div class="flex items-baseline gap-2">
            <h2 class="font-semibold text-zinc-50">v${entry.version}</h2><span class="text-sm text-zinc-500">${entry.date}</span>
          </div>
          <div class="space-y-3 rounded-xl bg-zinc-900 p-4">${releaseChanges(entry)}</div>
        </div>`)}
    `);
  };
}
