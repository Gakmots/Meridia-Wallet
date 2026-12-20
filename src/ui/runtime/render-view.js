import { render } from "../vendor/lit-html.js";
import { createRenderEffect } from "./solid-reactivity.js";

// Mount a Lit region inside the current wallet route. The route owner disposes the effect.
export function renderView(container, view, before = null) {
  createRenderEffect(() => render(view(), container, { renderBefore: before }));
  return container;
}
