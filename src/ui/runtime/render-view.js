import { render } from "../vendor/lit-html.js";
import { createRenderEffect } from "./solid-reactivity.js";

// Mount a Lit region inside the current wallet route. The route owner disposes the effect.
export function renderView(container, view, before = null) {
  createRenderEffect(() => render(view(), container, { renderBefore: before }));
  return container;
}

// Solid children can be nodes, nested accessors, or arrays. Read them inside
// the current effect so Lit observes the right signals and skips boolean guards.
export function resolveView(value) {
  while (typeof value === "function") value = value();
  if (Array.isArray(value)) return value.map(resolveView);
  return typeof value === "boolean" ? null : value;
}
