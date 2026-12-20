import { createSignal, onCleanup } from "./solid-reactivity.js";

export function useWindowScroll() {
  const [y, setY] = createSignal(window.scrollY);
  function update() { setY(window.scrollY); }
  window.addEventListener("scroll", update, { passive: true });
  onCleanup(() => window.removeEventListener("scroll", update));
  return { get y() { return y(); } };
}
