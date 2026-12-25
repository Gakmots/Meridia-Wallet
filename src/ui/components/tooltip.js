import { insert } from "../runtime/dom-slots.js";
import { createRenderEffect, createSignal } from "../runtime/solid-reactivity.js";

export function Tooltip(props) {
  const [visible, setVisible] = createSignal(false);
  const trigger = document.createElement("button");
  trigger.type = "button";
  trigger.id = `tip-${crypto.randomUUID()}`;
  const tip = document.createElement("wa-tooltip");
  tip.for = trigger.id;
  tip.showDelay = tip.hideDelay = 0;
  tip.trigger = "hover focus click";
  tip.withoutArrow = true;
  createRenderEffect(() => {
    trigger.className = props.triggerClass ?? "flex cursor-pointer items-center";
    if (props.triggerLabel) trigger.setAttribute("aria-label", props.triggerLabel);
    tip.disabled = trigger.disabled = Boolean(props.triggerDisabled);
    tip.placement = props.placement ?? "top";
    tip.distance = props.gutter ?? 6;
  });
  trigger.addEventListener("click", event => props.onTriggerClick?.(event));
  tip.addEventListener("wa-show", () => {
    setVisible(true);
    props.onOpenChange?.(true);
  });
  tip.addEventListener("wa-after-hide", () => setVisible(false));
  tip.addEventListener("wa-hide", () => props.onOpenChange?.(false));
  tip.addEventListener("click", event => event.stopPropagation());
  insert(trigger, () => props.trigger);
  insert(tip, () => visible() ? props.content : null);
  return [trigger, tip];
}
