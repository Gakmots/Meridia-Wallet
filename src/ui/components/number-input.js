import { validDecimal } from "./decimal-input.js";
import { mergeClasses } from "../vendor/classes.js";
import { spread } from "../runtime/dom-properties.js";
import { createEffect, createMemo, mergeProps, on, splitProps } from "../runtime/solid-reactivity.js";

export function NumberInput(props) {
  const [input, attributes] = splitProps(props, ["class", "classList", "input", "setInput", "onValue", "max", "maxDecimals"]);
  const value = createMemo(() => input.input);
  createEffect(on(value, text => {
    if (!input.onValue) return;
    input.onValue(text && validDecimal(text, input) ? text : null);
  }, { defer: true }));

  const element = document.createElement("input");
  spread(element, mergeProps(attributes, {
    get value() { return value(); },
    get class() { return mergeClasses("focus:outline-none", input.class, input.classList); },
    type: "text",
    inputmode: "decimal",
    autocomplete: "off",
    spellcheck: false,
    onBeforeInput(event) {
      if (!event.cancelable || !event.data || event.inputType.startsWith("delete")) return;
      const { value, selectionStart, selectionEnd } = element;
      // Only a single typed comma is unambiguously a decimal key. Never strip grouping from pasted amounts.
      const insert = event.inputType === "insertText" && event.data === "," ? "." : event.data.trim();
      const next = value.slice(0, selectionStart) + insert + value.slice(selectionEnd);
      if (!insert || !validDecimal(next, input)) {
        event.preventDefault();
      } else if (insert !== event.data) {
        event.preventDefault();
        element.value = next;
        input.setInput(next);
        const caret = selectionStart + insert.length;
        element.setSelectionRange(caret, caret);
      }
    },
    onInput() {
      // Autofill and composition can bypass beforeinput. Clear the quote with invalid input.
      const text = element.value.trim();
      // An empty spending-limit field means unlimited. Restore that field on rejected edits.
      const next = validDecimal(text, input) ? text : input.onValue ? "" : value();
      if (element.value !== next) element.value = next;
      input.setInput(next);
    },
  }), false, true);
  return element;
}
