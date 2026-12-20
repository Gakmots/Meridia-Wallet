import { onCleanup } from "./solid-reactivity.js";

export function observeEvent(target, type, listener, options) {
  target.addEventListener(type, listener, options);
  return onCleanup(() => target.removeEventListener(type, listener, options));
}

export function startOwnedTimer(callback, delay, schedule) {
  const timer = schedule(callback, delay);
  return onCleanup(() => clearInterval(timer));
}
