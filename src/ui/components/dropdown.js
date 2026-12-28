import { iconElement } from "./icon.js";
import { insert } from "../runtime/dom-slots.js";
import { createRenderEffect } from "../runtime/solid-reactivity.js";

const actions = new WeakMap();

function bindClasses(element, props, fallback = "") {
  createRenderEffect(() => {
    element.className = props.class ?? fallback;
    for (const [names, enabled] of Object.entries(props.classList ?? {})) {
      if (enabled) element.classList.add(...names.split(" "));
    }
  });
}

export function menuItem(props) {
  const item = document.createElement("wa-dropdown-item");
  const row = document.createElement("div");
  bindClasses(row, props, "px-3 py-2");
  insert(row, props.children);
  item.append(row);
  createRenderEffect(() => { item.disabled = Boolean(props.disabled); });
  actions.set(item, props.onSelect);
  return item;
}

export function iconMenuItem(title, icon, onSelect, { danger = false } = {}) {
  return menuItem({
    class: "flex w-full cursor-pointer items-center gap-3 rounded p-3 hover:bg-zinc-800",
    classList: { "text-red-500": danger },
    onSelect,
    children: [iconElement(icon), title],
  });
}

export function dropdown({ trigger, items, placement = "bottom-end", distance = 4, wide }) {
  const menu = document.createElement("wa-dropdown");
  menu.placement = placement;
  menu.distance = distance;
  if (wide) menu.className = "wide-menu";
  const button = document.createElement("button");
  button.type = "button";
  button.slot = "trigger";
  if (trigger.label) button.setAttribute("aria-label", trigger.label);
  bindClasses(button, trigger);
  createRenderEffect(() => { button.disabled = Boolean(trigger.disabled); });
  insert(button, trigger.children);
  menu.append(button);
  insert(menu, items, null);
  // A menu inside a wallet or contact row must never select the row.
  menu.addEventListener("click", event => event.stopPropagation());
  menu.addEventListener("wa-select", event => {
    const { item } = event.detail;
    if (!item.disabled && item.closest("wa-dropdown") === menu) actions.get(item)?.(event);
  });
  return menu;
}
