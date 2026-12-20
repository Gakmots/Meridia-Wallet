import { spread } from "../runtime/dom-properties.js";
import { createMemo, mergeProps } from "../runtime/solid-reactivity.js";
import { mergeClasses } from "../vendor/classes.js";
import { encodeQR } from "../vendor/qr.js";

export function QrCode(props) {
  const svg = createMemo(() => encodeQR(props.payload, "svg", { border: 0, ecc: props.ecc }));
  const wrapper = document.createElement("div");
  spread(wrapper, mergeProps(props, {
    get class() { return mergeClasses("size-64 p-3 rounded bg-zinc-950 fill-zinc-50", props.class); },
    get innerHTML() { return svg(); },
  }));
  return wrapper;
}
