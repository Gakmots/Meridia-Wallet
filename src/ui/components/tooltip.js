import { createComponent, createEffect, createSignal, on } from "../runtime/solid-reactivity.js";
import { ScrollTooltip } from "../vendor/overlay-primitives.js";

export function Tooltip(props) {
  const [open, setOpen] = createSignal(false);
  const openAfterMouseEvent = () => requestAnimationFrame(() => setOpen(true));
  createEffect(on(open, value => props.onOpenChange?.(value)));

  return createComponent(ScrollTooltip, {
    openDelay: 0,
    closeDelay: 0,
    get placement() { return props.placement; },
    get gutter() { return props.gutter; },
    get open() { return open(); },
    onOpenChange: value => setOpen(value),
    get children() {
      return [
        createComponent(ScrollTooltip.Trigger, {
          get class() { return props.triggerClass ?? "flex cursor-pointer items-center"; },
          get "aria-label"() { return props.triggerLabel; },
          get disabled() { return props.triggerDisabled; },
          get onClick() { return props.onTriggerClick; },
          onMouseDown: openAfterMouseEvent,
          onMouseUp: openAfterMouseEvent,
          get children() { return props.trigger; },
        }),
        createComponent(ScrollTooltip.Portal, {
          get children() {
            return createComponent(ScrollTooltip.Content, {
              class: "z-999",
              onClick: event => event.stopImmediatePropagation(),
              get children() { return props.content; },
            });
          },
        }),
      ];
    },
  });
}
