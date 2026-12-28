import { t } from "../i18n/index.js";
import { html } from "../vendor/lit-html.js";
import { renderView, resolveView } from "../runtime/render-view.js";
import { createComponent } from "../runtime/solid-reactivity.js";
import { ShortAddress } from "../components/short-address.js";
import { mergeClasses } from "../vendor/classes.js";

export function ResolvedAddress(props) {
  const address = createComponent(ShortAddress, {
    get address() { return props.address; },
    class: "border-b border-dashed border-zinc-500 whitespace-nowrap",
  });
  const notice = document.createElement("wa-callout");
  notice.variant = "success";
  return renderView(notice, () => {
    notice.className = mergeClasses("text-sm", props.class);
    return html`<div class="flex flex-wrap items-baseline gap-x-1">
      <span class="i-tabler:check size-4 shrink-0"></span>${t("This domain resolves to")} ${resolveView(address)}
    </div>`;
  });
}
