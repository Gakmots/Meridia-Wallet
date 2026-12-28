import { t } from "../i18n/index.js";
import { useClipboardFeedback } from "../runtime/clipboard-feedback.js";
import { classList, spread } from "../runtime/dom-properties.js";
import { insert } from "../runtime/dom-slots.js";
import { Show, createComponent, createMemo, createRenderEffect, splitProps } from "../runtime/solid-reactivity.js";
import { Tooltip } from "./tooltip.js";

const copyButtonClass = "flex max-w-[calc(100vw-2rem)] cursor-pointer items-center gap-1 rounded bg-zinc-700/50 px-1.5 py-1 text-xs break-all ring-1 ring-zinc-700 backdrop-blur";

export function ShortAddress(props) {
  const [options, attributes] = splitProps(props, [
    "address", "startLength", "iconOnly", "withCopyIcon", "copyOnTriggerClick", "onCopyAddress", "showCheckmark", "tooltipPlacement",
  ]);
  const { copyToClipboard, showCheckmark } = useClipboardFeedback();
  const copied = () => options.showCheckmark?.() ?? showCheckmark();

  function copy(event) {
    event.stopImmediatePropagation();
    if (options.onCopyAddress) options.onCopyAddress(event);
    else copyToClipboard(options.address);
  }

  function copyIcon() {
    const icon = document.createElement("div");
    icon.className = "size-4 flex-none";
    createRenderEffect(previous => classList(icon, {
      "i-tabler:copy-check-filled": copied(),
      "i-tabler:copy": !copied(),
    }, previous));
    return icon;
  }

  return createComponent(Tooltip, {
    gutter: 2,
    get triggerClass() { return options.withCopyIcon ? "flex items-center gap-1" : undefined; },
    get triggerLabel() { return options.iconOnly ? t("Copy address") : undefined; },
    get placement() { return options.tooltipPlacement; },
    get onTriggerClick() { return options.copyOnTriggerClick ? copy : undefined; },
    get content() {
      const button = document.createElement("button");
      const label = document.createElement("div");
      button.className = copyButtonClass;
      label.className = "text-left";
      button.type = "button";
      button.addEventListener("click", copy);
      insert(label, () => options.address);
      button.append(label, copyIcon());
      return button;
    },
    get trigger() {
      const trigger = document.createElement("span");
      spread(trigger, attributes, false, true);
      insert(trigger, createComponent(Show, {
        get when() { return options.iconOnly; },
        get fallback() {
          return [createMemo(() => options.address.slice(0, options.startLength ?? 5)), "…", createMemo(() => options.address.slice(-5))];
        },
        get children() { return copyIcon(); },
      }));
      return options.withCopyIcon ? [trigger, copyIcon()] : trigger;
    },
  });
}
