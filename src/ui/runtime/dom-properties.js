import { createRenderEffect, untrack } from "./solid-reactivity.js";
import { bindEvent } from "./dom-events.js";
import { insert } from "./dom-slots.js";

const mutableDefaults = new Set(["defaultSelected", "defaultValue", "defaultChecked", "defaultMuted"]);
const propertyAliases = new Map([
  ["class", "className"], ["readonly", "readOnly"], ["novalidate", "noValidate"],
  ["formnovalidate", "formNoValidate"], ["defaultchecked", "defaultChecked"],
  ["defaultselected", "defaultSelected"], ["defaultmuted", "defaultMuted"],
  ["playsinline", "playsInline"], ["allowfullscreen", "allowFullscreen"],
  ["ismap", "isMap"], ["nomodule", "noModule"],
]);
const namespaces = new Map([
  ["xlink", "http://www.w3.org/1999/xlink"],
  ["xml", "http://www.w3.org/XML/1998/namespace"],
]);

export function setAttribute(node, name, value) {
  if (value == null) node.removeAttribute(name);
  else node.setAttribute(name, value);
}

export function className(node, value) {
  setAttribute(node, "class", value);
}

export function classList(node, classes, previous = {}) {
  const active = Object.create(null);
  for (const [names, enabled] of Object.entries(classes ?? {})) {
    if (!enabled || !names || names === "undefined") continue;
    for (const name of names.trim().split(/\s+/).filter(Boolean)) active[name] = true;
  }
  for (const name of Object.keys(previous ?? {})) {
    if (!active[name]) node.classList.remove(...name.trim().split(/\s+/).filter(Boolean));
  }
  for (const name of Object.keys(active)) {
    if (!previous?.[name]) node.classList.add(name);
  }
  return active;
}

export function style(node, value, previous) {
  if (typeof value === "string") {
    node.style.cssText = value;
    return value;
  }
  if (typeof previous === "string") node.style.cssText = "";
  else {
    for (const name of Object.keys(previous ?? {})) {
      if (value?.[name] == null) node.style.removeProperty(name);
    }
  }
  const applied = Object.create(null);
  for (const [name, propertyValue] of Object.entries(value ?? {})) {
    if (propertyValue == null) continue;
    node.style.setProperty(name, propertyValue);
    applied[name] = propertyValue;
  }
  if (!value && previous) node.removeAttribute("style");
  return applied;
}

export function use(callback, element, argument) {
  return untrack(() => callback(element, argument));
}

function setProp(node, name, value, isSvg) {
  if (name.startsWith("attr:")) return setAttribute(node, name.slice(5), value);
  if (name.startsWith("bool:")) return node.toggleAttribute(name.slice(5), !!value);
  if (name.startsWith("prop:")) {
    node[name.slice(5)] = value;
    return;
  }

  const key = propertyAliases.get(name) ?? name;
  const isText = key === "textContent" || key === "innerText" || key === "innerHTML";
  if (isText || !isSvg && (key === "value" || key === "className" || typeof node[key] === "boolean"
    || mutableDefaults.has(key))) {
    if (key === "className") className(node, value);
    else node[key] = value;
    return;
  }

  const delimiter = name.indexOf(":");
  const namespace = isSvg && delimiter !== -1 ? namespaces.get(name.slice(0, delimiter)) : undefined;
  if (namespace) {
    if (value == null) node.removeAttributeNS(namespace, name.slice(delimiter + 1));
    else node.setAttributeNS(namespace, name, value);
    return;
  }
  setAttribute(node, name === "className" ? "class" : name === "htmlFor" ? "for" : name, value);
}

export function spread(node, props = {}, isSvg = false, skipChildren = false) {
  if (!skipChildren) insert(node, () => props.children);
  createRenderEffect(() => {
    if (typeof props.ref === "function") use(props.ref, node);
  });

  const values = new Map();
  const events = new Map();
  let appliedClasses;
  let appliedStyles;

  function update(name, value) {
    if (name === "style") appliedStyles = style(node, value, appliedStyles);
    else if (name === "classList") appliedClasses = classList(node, value, appliedClasses);
    else if (values.get(name) !== value) {
      if (name.startsWith("on")) events.set(name, bindEvent(node, name, value, events.get(name)));
      else setProp(node, name, value, isSvg);
    }
  }

  createRenderEffect(() => {
    for (const name of values.keys()) {
      if (name in props) continue;
      update(name, undefined);
      values.delete(name);
      events.delete(name);
    }
    for (const name in props) {
      if (name === "children" || name === "ref") continue;
      const value = props[name];
      update(name, value);
      values.set(name, value);
    }
  });
}
