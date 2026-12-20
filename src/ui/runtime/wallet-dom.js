import { createEffect, createMemo, getOwner, onCleanup, runWithOwner, splitProps, untrack } from "./solid-reactivity.js";
import { insert } from "./dom-slots.js";
import { spread } from "./dom-properties.js";

export { insert } from "./dom-slots.js";
export { addEventListener, delegateEvents } from "./dom-events.js";
export { classList, className, setAttribute, spread, style, use } from "./dom-properties.js";

const svgNamespace = "http://www.w3.org/2000/svg";
const svgTags = new Set(["svg", "g", "path", "circle", "rect", "line", "polygon", "polyline", "defs", "use", "symbol", "ellipse"]);

export const isServer = false;
export const memo = read => createMemo(() => read());

// Parse each static template once, then clone its root for each instance.
export function template(markup, importNode = false, svg = false) {
  let original;
  function clone() {
    if (!original) {
      const fragment = document.createElement("template");
      fragment.innerHTML = markup;
      const root = fragment.content.firstChild;
      original = svg ? root.firstChild : root;
    }
    return importNode ? document.importNode(original, true) : original.cloneNode(true);
  }
  clone.cloneNode = clone;
  return clone;
}

export function Dynamic(props) {
  const [selection, attributes] = splitProps(props, ["component"]);
  const component = createMemo(() => selection.component);
  return createMemo(() => {
    const target = component();
    if (typeof target === "function") return untrack(() => target(attributes));
    if (typeof target !== "string") return;

    const svg = svgTags.has(target);
    const node = svg ? document.createElementNS(svgNamespace, target)
      : document.createElement(target, { is: untrack(() => attributes.is) });
    spread(node, attributes, svg);
    return node;
  });
}

export function Portal(props) {
  const marker = document.createTextNode("");
  const owner = getOwner();
  const shadow = props.useShadow;
  let content;
  createEffect(() => {
    const mount = props.mount || document.body;
    content ??= runWithOwner(owner, () => createMemo(() => props.children));

    const wrapper = props.isSVG ? document.createElementNS(svgNamespace, "g") : document.createElement("div");
    Object.defineProperty(wrapper, "_$host", { get: () => marker.parentNode, configurable: true });
    const root = shadow && wrapper.attachShadow ? wrapper.attachShadow({ mode: "open" }) : wrapper;
    insert(root, content);
    mount.append(wrapper);
    onCleanup(() => wrapper.remove());
    props.ref?.(wrapper);
  });
  return marker;
}
