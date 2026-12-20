import { html, nothing } from "../vendor/lit-html.js";
import { renderView } from "../runtime/render-view.js";
import {
  countLabelGraphemes, labelSegments, maxAddressLabelGraphemes, maxLabelCodeUnits,
  maxWalletNameGraphemes, validateLabel,
} from "../../shared/wallet-labels.js";

function graphemeBoundaries(text) {
  return Array.from(labelSegments.segment(text), ({ index }) => index).concat(text.length);
}

export function limitLabelEdit(previous, next, caret, maxGraphemes) {
  // Identify the changed region, including the complete graphemes it touches.
  let suffixLength = 0;
  while (suffixLength < previous.length && suffixLength < next.length - caret
    && previous.at(-1 - suffixLength) === next.at(-1 - suffixLength)) {
    suffixLength++;
  }
  let prefixLength = 0;
  while (prefixLength < previous.length - suffixLength && prefixLength < next.length - suffixLength
    && previous[prefixLength] === next[prefixLength]) {
    prefixLength++;
  }
  const nextEditEnd = next.length - suffixLength;
  const boundaries = graphemeBoundaries(next);
  const start = boundaries.findLast(index => index <= prefixLength) ?? 0;
  const end = boundaries.find(index => index >= nextEditEnd) ?? next.length;
  const prefix = next.slice(0, start);
  const suffix = next.slice(end);
  const limit = Math.max(maxGraphemes, countLabelGraphemes(previous));
  const rejected = { label: previous, caret: start };
  if (countLabelGraphemes(prefix + suffix) > limit) return rejected;

  let inserted = "";
  for (const { segment } of labelSegments.segment(next.slice(start, end))) {
    if (countLabelGraphemes(prefix + inserted + segment + suffix) > limit) break;
    inserted += segment;
  }
  const previousBoundaries = new Set(graphemeBoundaries(previous));
  const joinsPriorGrapheme = (start < prefixLength && previousBoundaries.has(prefixLength))
    || (end > nextEditEnd && previousBoundaries.has(previous.length - suffixLength));
  const label = prefix + inserted + suffix;
  const position = prefix.length + inserted.length;
  const splitsGrapheme = position < label.length && labelSegments.segment(label).containing(position)?.index !== position;
  if ((joinsPriorGrapheme && inserted.length < end - start) || splitsGrapheme) return rejected;
  return { label, caret: position };
}

export function indexedWalletLabel(label, index) {
  if (index === 0) return label;

  const suffix = ` (${index})`;
  let prefix = "";
  let count = 0;
  for (const { segment } of labelSegments.segment(label)) {
    if (count >= maxWalletNameGraphemes - suffix.length
      || prefix.length + segment.length > maxLabelCodeUnits - suffix.length) break;
    prefix += segment;
    count++;
  }
  return `${prefix.trimEnd()}${suffix}`.trimStart();
}

export { walletNameError } from "../../shared/wallet-labels.js";

export function addressLabelError(label) {
  return {
    empty: "Label can't be empty.",
    unsafe: "Label has invalid characters.",
    tooLong: "Label too long.",
  }[validateLabel(label, maxAddressLabelGraphemes)];
}

export function LabelField(props) {
  const outer = document.createElement("div");
  outer.className = "relative";

  function change(event) {
    const input = event.currentTarget;
    const { label, caret } = limitLabelEdit(props.input ?? "", input.value,
      input.selectionEnd ?? input.value.length, props.maxGraphemes);
    if (label !== input.value) {
      input.value = label;
      input.setSelectionRange(caret, caret);
    }
    props.setInput(label);
  }

  return renderView(outer, () => {
    const tone = props.error ? "ring-red-400" : "focus:ring-primary-200";
    return html`<input class="${props.class} ${tone}" .value=${props.input ?? ""}
      id=${props.id ?? nothing} name=${props.name ?? nothing} type=${props.type ?? nothing}
      minlength=${props.minLength ?? nothing} maxlength=${maxLabelCodeUnits} placeholder=${props.placeholder ?? nothing}
      ?required=${props.required} ?disabled=${props.disabled}
      @input=${event => { if (!event.isComposing) change(event); }} @compositionend=${change}>
      <div class="absolute inset-x-0 top-full mt-0.75 flex gap-2 text-xs leading-3">
        <p class="text-red-400">${props.error}</p>
        <p class="ml-auto text-zinc-500">${countLabelGraphemes(props.input ?? "")}/${props.maxGraphemes}</p>
      </div>`;
  });
}
