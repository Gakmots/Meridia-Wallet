import { mergeClasses } from "../vendor/classes.js";
import { spread } from "../runtime/dom-properties.js";
import { createEffect, createMemo, mergeProps, on, splitProps } from "../runtime/solid-reactivity.js";

const decimalInput = /^\d*\.?\d*$/;
const singleDigit = /^\d$/;
const withoutGrouping = value => value.replaceAll(",", "");

export function NumberInput(props) {
  const [input, attributes] = splitProps(props, ["class", "classList", "input", "setInput", "onValue", "max", "maxDecimals"]);
  const value = createMemo(() => input.input);
  createEffect(on(value, text => {
    if (!input.onValue) return;
    const parsed = withoutGrouping(text);
    input.onValue(parsed !== "" && decimalInput.test(parsed) ? parsed : null);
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
      const text = event.data?.trim();
      const current = event.target.value.trim();
      if (!text || event.inputType.startsWith("delete")) return;

      const { selectionStart, selectionEnd } = event.target;
      const next = current.substring(0, selectionStart ?? 0) + text + current.substring(selectionEnd ?? 0);
      const parsed = withoutGrouping(next);
      const decimal = parsed.indexOf(".");
      if (input.maxDecimals != null && decimal !== -1
        && (input.maxDecimals === 0 || parsed.length - decimal - 1 > input.maxDecimals)) {
        event.preventDefault();
        return;
      }
      if (input.max != null && parsed !== "" && Number(parsed) > input.max) {
        event.preventDefault();
        return;
      }
      const singleAllowed = text.length === 1 && (singleDigit.test(text) || (text === "." && !current.includes(".")));
      if (!singleAllowed && !decimalInput.test(parsed)) event.preventDefault();
    },
    onInput(event) {
      input.setInput(event.target.value.trim());
    },
  }), false, true);
  return element;
}
