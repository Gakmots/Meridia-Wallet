import { mergeClasses } from "../vendor/classes.js";
import { className, spread } from "../runtime/dom-properties.js";
import { insert } from "../runtime/dom-slots.js";
import { createComponent, createRenderEffect, createSignal, mergeProps, onCleanup, onMount } from "../runtime/solid-reactivity.js";

export function PrivateBalance(props) {
  const [flashing, setFlashing] = createSignal(false);
  const span = document.createElement("span");
  const stopFlash = () => setTimeout(() => setFlashing(false), 1000);
  let timer = stopFlash();
  let observer;
  if (typeof window !== "undefined" && "MutationObserver" in window) {
    observer = new MutationObserver(() => {
      clearTimeout(timer);
      setFlashing(true);
      timer = stopFlash();
    });
    onMount(() => observer.observe(span, { subtree: true, characterData: true }));
  }
  onCleanup(() => {
    observer?.disconnect();
    clearTimeout(timer);
  });
  spread(span, mergeProps(props, {
    get class() {
      return mergeClasses(props.class, { "animate-[flash-background_1s_ease-out_forwards]": flashing() });
    },
  }), false, true);
  insert(span, () => props.children);
  return span;
}

export function createStatLabel(Tooltip) {
  return function StatLabel(props) {
    const [open, setOpen] = createSignal(false);
    return createComponent(Tooltip, {
      onOpenChange: setOpen,
      get trigger() {
        const span = document.createElement("span");
        insert(span, () => props.label);
        createRenderEffect(() => className(span, mergeClasses("border-b border-dashed border-zinc-500 transition-100", {
          "border-zinc-300 text-zinc-50": open(),
        })));
        return span;
      },
      get content() {
        const tip = document.createElement("div");
        tip.className = "mt-1.5 max-w-56 rounded-md bg-zinc-900 px-2.5 py-1.5 text-xs ring-1 ring-zinc-700";
        insert(tip, () => props.tip);
        return tip;
      },
    });
  };
}
