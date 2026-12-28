import { html } from "../vendor/lit-html.js";
import { createSignal } from "../runtime/solid-reactivity.js";
import { renderView } from "../runtime/render-view.js";

export function ChainIcon(props) {
  const [failedSource, setFailedSource] = createSignal();
  const node = document.createElement("div");
  node.className = "shrink-0 " + props.class;
  return renderView(node, () => {
    const source = props.src;
    if (source && source !== failedSource()) {
      return html`<img class="size-full object-contain" src=${source} @error=${() => setFailedSource(source)}>`;
    }
    return props.native
      ? html`<img class="size-full" src="/icon/solana-native.svg" alt="">`
      : html`<div class="i-tabler:world size-full"></div>`;
  });
}
