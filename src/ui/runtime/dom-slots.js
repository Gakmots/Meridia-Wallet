import { nothing, render, repeat } from "../vendor/lit-html.js";
import { createRenderEffect } from "./solid-reactivity.js";
import { legacyView } from "./legacy-view.js";

function slotContent(value) {
  if (!Array.isArray(value)) return value ?? nothing;

  const values = value.flat(Infinity).filter(item => item != null);
  // Reuse recovered list items by node identity instead of rebuilding them.
  return repeat(values, (item, index) => item?.nodeType ? item : index, item => item);
}

function insertStatic(parent, value, marker) {
  if (value?.nodeType) {
    parent.insertBefore(value, marker ?? null);
    return;
  }

  const text = typeof value === "string" || typeof value === "number" ? String(value) : "";
  if (marker === undefined) parent.textContent = text;
  else parent.insertBefore(parent.ownerDocument.createTextNode(text), marker);
}

// A null marker appends a slot. A node marker puts it before a static sibling.
// Without a marker the recovered view uses the whole element for text content.
export function insert(parent, content, marker) {
  if (typeof content !== "function" && !Array.isArray(content)) {
    insertStatic(parent, content, marker);
    return;
  }

  let end;
  createRenderEffect(() => {
    const value = legacyView(content);
    if (!end) {
      end = parent.ownerDocument.createComment("");
      if (marker === undefined && !value?.nodeType && !Array.isArray(value)) parent.replaceChildren(end);
      else parent.insertBefore(end, marker ?? null);
    }
    render(slotContent(value), parent, { renderBefore: end });
  });
}
