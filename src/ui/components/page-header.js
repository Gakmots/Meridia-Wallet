import { html } from "../vendor/lit-html.js";
import { renderView } from "../runtime/render-view.js";

export function createPageHeader(useBack) {
  return function PageHeader(props) {
    const back = useBack();
    return renderView(document.createElement("div"), () => html`
      <button class="group transition-100 flex h-6 cursor-pointer items-center gap-2" @click=${() => (props.onBack ?? back)()}
        ><div class="transition-100 flex items-center justify-center text-zinc-500 group-hover:text-zinc-200"
          ><div class="i-tabler:arrow-left size-5"></div></div><div class="font-semibold text-zinc-200">${props.title}</div></button>
    `);
  };
}
