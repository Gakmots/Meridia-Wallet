import { t } from "../i18n/index.js";
import { html, nothing } from "../vendor/lit-html.js";
import { renderView, resolveView } from "../runtime/render-view.js";

export function assetRow({ token, select, selected, frozen, icon, price, change, holding }) {
  const row = document.createElement("button");
  row.addEventListener("click", () => select(token));
  return renderView(row, () => {
    row.className = `flex h-15 w-full cursor-pointer items-center gap-4 px-4 text-left hover:bg-zinc-900 ${selected() ? "bg-zinc-900/75" : ""}`;
    return html`${resolveView(icon)}<div class="min-w-0 space-y-0.5"><div class="flex items-center gap-1">
      <div class="truncate pb-0.5 leading-none font-semibold">${token.symbol || token.id.slice(0, 4)}</div>
      ${token.isVerified ? html`<div class="i-tabler:rosette-discount-check text-primary-200 size-4 shrink-0"></div>` : nothing}
      ${frozen() ? html`<span class="shrink-0 rounded bg-yellow-900/15 px-1 py-0.5 text-xs leading-none text-yellow-400">${t("Frozen")}</span>` : nothing}
    </div><div class="flex gap-1"><div class="text-sm leading-none text-zinc-400">${resolveView(price)}</div>
      <div class="text-sm leading-none text-zinc-400 ${token.priceChange ? "" : "hidden"}">${resolveView(change)}</div></div></div>
      <div class="flex-1"></div>${resolveView(holding)}`;
  });
}
