import { html } from "../vendor/lit-html.js";
import { createComponent } from "../runtime/solid-reactivity.js";
import { legacyView } from "../runtime/legacy-view.js";
import { renderView } from "../runtime/render-view.js";
import { swapModes } from "./swap-state.js";

export function createOrderPreview({ OrderList, useSwap }) {
  return function OrderPreview() {
    const { mode } = useSwap();
    const orders = createComponent(OrderList, {
      get tab() { return mode() === swapModes.DCA ? "recurring" : "limit"; },
    });
    const panel = document.createElement("div");
    panel.className = "space-y-3 rounded-xl bg-zinc-900 p-4";
    return renderView(panel, () => html`<div class="flex items-center justify-between"><div class="text-sm text-zinc-400">Open Orders</div></div>
      ${legacyView(orders)}`);
  };
}
