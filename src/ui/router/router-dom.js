// Router's client renderer shares the extension's DOM and reactive runtime.
export { createComponent, mergeProps } from "../runtime/solid-reactivity.js";
export { delegateEvents, isServer, memo, spread, template } from "../runtime/wallet-dom.js";

// Extension documents have no server request context.
export function getRequestEvent() {
  return undefined;
}
