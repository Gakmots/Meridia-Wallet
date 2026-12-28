import { insert } from "../runtime/dom-slots.js";
import { Show, createComponent, createRenderEffect, createSignal, onCleanup, onMount } from "../runtime/solid-reactivity.js";
import { mergeClasses } from "../vendor/classes.js";

const gradientClass = "z-1 absolute left-0 w-full h-12 pointer-events-none flex justify-center";
const topGradient = "top-0 bg-linear-to-t from-zinc-900/0 to-zinc-900 items-start";
const bottomGradient = "bottom-0 bg-linear-to-b from-zinc-900/0 to-zinc-900 items-end";
const edgeTolerance = 5;

export function ScrollArea(props) {
  const [showTop, setShowTop] = createSignal(false);
  const [showBottom, setShowBottom] = createSignal(false);
  const wrapper = document.createElement("div");
  const viewport = document.createElement("div");
  wrapper.className = "relative flex min-h-0 flex-col";
  wrapper.append(viewport);

  function updateGradients() {
    setShowTop(viewport.scrollTop > edgeTolerance);
    setShowBottom(viewport.scrollTop < viewport.scrollHeight - viewport.clientHeight - edgeTolerance);
  }

  function gradient(direction, visible, edgeClass) {
    return createComponent(Show, {
      get when() { return visible(); },
      get children() {
        const overlay = document.createElement("div");
        const icon = document.createElement("div");
        icon.className = `${direction === "up" ? "i-tabler:chevron-up" : "i-tabler:chevron-down"} size-6 text-zinc-400`;
        overlay.append(icon);
        createRenderEffect(() => { overlay.className = mergeClasses(gradientClass, edgeClass, props.gradientClass); });
        return overlay;
      },
    });
  }

  onMount(() => {
    const observer = new ResizeObserver(updateGradients);
    observer.observe(viewport);
    onCleanup(() => observer.disconnect());
  });

  insert(wrapper, gradient("up", showTop, topGradient), viewport);
  viewport.addEventListener("scroll", updateGradients);
  insert(viewport, () => props.children);
  insert(wrapper, gradient("down", showBottom, bottomGradient), null);
  createRenderEffect(() => { viewport.className = mergeClasses("overflow-y-scroll", props.class); });
  return wrapper;
}
