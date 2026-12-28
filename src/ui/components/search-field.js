import { t } from "../i18n/index.js";
import { html, nothing } from "../vendor/lit-html.js";

export function searchField(value, update, {
  id = "asset-input", placeholder = t("Search token name / symbol / address"), maxLength = nothing,
} = {}) {
  function clear() {
    update("");
    document.getElementById(id)?.focus();
  }

  return html`<div class="wallet-search flex items-center rounded-xl bg-zinc-900">
    <div class="flex items-center justify-center pr-2.5 pl-3.5"><span class="i-tabler:search size-5.5 text-zinc-500"></span></div>
    <input class="w-full py-3 pr-3" type="search" id=${id} placeholder=${placeholder} aria-label=${placeholder}
      maxlength=${maxLength} autocomplete="off" autocorrect="off" spellcheck="false"
      .value=${value} @input=${event => update(event.currentTarget.value)}>
    ${value ? html`<button type="button" aria-label=${t("Clear search")}
      class="i-tabler:x transition-100 mr-3 size-4 flex-none cursor-pointer text-zinc-500 hover:text-zinc-50"
      @mousedown=${event => event.preventDefault()} @click=${clear}></button>` : nothing}
  </div>`;
}
