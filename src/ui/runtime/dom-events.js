const delegated = new Set([
  "beforeinput", "click", "dblclick", "contextmenu", "focusin", "focusout", "input",
  "keydown", "keyup", "mousedown", "mousemove", "mouseout", "mouseover", "mouseup",
  "pointerdown", "pointermove", "pointerout", "pointerover", "pointerup", "touchend", "touchmove", "touchstart",
]);
const registered = new WeakMap();

function callDelegated(event, target, name) {
  const handler = target[name];
  if (!handler || target.disabled) return;

  const data = target[`${name}Data`];
  if (data === undefined) handler.call(target, event);
  else handler.call(target, data, event);
}

function dispatchDelegated(event) {
  const receiver = event.currentTarget;
  const path = event.composedPath();
  const targetProperty = Object.getOwnPropertyDescriptor(event, "target");
  const currentTargetProperty = Object.getOwnPropertyDescriptor(event, "currentTarget");
  const setTarget = target => Object.defineProperty(event, "target", { configurable: true, value: target });
  const handlerName = `$$${event.type}`;
  let current;

  Object.defineProperty(event, "currentTarget", { configurable: true, get: () => current });
  setTarget(path[0] ?? event.target);
  try {
    for (const node of path) {
      if (node === receiver) break;
      current = node;
      callDelegated(event, node, handlerName);
      if (event.cancelBubble) break;

      // Layers moved outside the route still bubble through their logical
      // owner. Existing focus and scroll guards use this same link.
      if (node._$host) {
        current = node._$host;
        while (current) {
          callDelegated(event, current, handlerName);
          if (event.cancelBubble) break;
          current = current._$host ?? current.parentNode ?? current.host;
        }
        break;
      }

      if (node.nodeType === Node.DOCUMENT_FRAGMENT_NODE && node.host) setTarget(node.host);
    }
  } finally {
    if (targetProperty) Object.defineProperty(event, "target", targetProperty);
    else delete event.target;
    if (currentTargetProperty) Object.defineProperty(event, "currentTarget", currentTargetProperty);
    else delete event.currentTarget;
  }
}

export function delegateEvents(events, ownerDocument = document) {
  let listeners = registered.get(ownerDocument);
  if (!listeners) {
    listeners = new Set();
    registered.set(ownerDocument, listeners);
  }
  for (const event of events) {
    if (listeners.has(event)) continue;
    ownerDocument.addEventListener(event, dispatchDelegated);
    listeners.add(event);
  }
}

function attachEvent(node, type, handler, capture = false) {
  const listener = Array.isArray(handler) ? event => handler[0].call(node, handler[1], event) : handler;
  const options = capture || (typeof listener === "object" ? listener : undefined);
  node.addEventListener(type, listener, options);
  return () => node.removeEventListener(type, listener, options);
}

export function addEventListener(node, event, handler, delegate = false) {
  if (delegate) {
    const name = `$$${event}`;
    node[name] = Array.isArray(handler) ? handler[0] : handler;
    node[`${name}Data`] = Array.isArray(handler) ? handler[1] : undefined;
  } else if (handler) attachEvent(node, event, handler);
}

export function bindEvent(node, property, handler, detach) {
  detach?.();
  const capture = property.startsWith("oncapture:");
  const explicit = capture || property.startsWith("on:");
  const event = explicit ? property.slice(property.indexOf(":") + 1) : property.slice(2).toLowerCase();
  if (!explicit && delegated.has(event)) {
    addEventListener(node, event, handler, true);
    if (handler) delegateEvents([event], node.ownerDocument);
    return () => addEventListener(node, event, undefined, true);
  }
  if (handler) return attachEvent(node, event, handler, capture);
}
