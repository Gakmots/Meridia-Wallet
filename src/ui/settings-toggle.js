import { createRenderEffect } from "./runtime/solid-reactivity.js";

export function renderSwitch(props) {
  const label = document.createElement("label");
  label.className = "flex items-center";
  const input = document.createElement("input");
  input.type = "checkbox";
  input.className = "sr-only";
  input.setAttribute("role", "switch");
  const track = document.createElement("span");
  track.className = "inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent shadow-sm transition-shadow data-[disabled]:cursor-not-allowed transition-property-[box-shadow,color,background-color] ring-1 ring-zinc-800 bg-zinc-700 data-[checked]:bg-primary-200/20 hover:ring-primary-200 data-[disabled]:hover:ring-zinc-800";
  track.setAttribute("aria-hidden", "true");
  const thumb = document.createElement("span");
  thumb.className = "pointer-events-none block h-4 w-4 translate-x-0 rounded-full shadow-lg transition-transform data-[checked]:translate-x-4 bg-zinc-400 data-[checked]:bg-primary-200";
  track.append(thumb);
  label.append(input, track);

  createRenderEffect(() => {
    input.checked = Boolean(props.checked);
    input.disabled = Boolean(props.disabled);
    input.setAttribute("aria-label", props.title);
    track.toggleAttribute("data-disabled", input.disabled);
    track.toggleAttribute("data-checked", input.checked);
    thumb.toggleAttribute("data-checked", input.checked);
  });
  input.addEventListener("change", () => {
    const next = input.checked;
    input.checked = Boolean(props.checked);
    props.onChange(next);
  });
  input.addEventListener("focus", () => track.classList.add("ring-primary-200"));
  input.addEventListener("blur", () => track.classList.remove("ring-primary-200"));
  return label;
}

export function renderSettingsToggle(props, classNames) {
  const panel = document.createElement("div");
  const copy = document.createElement("div");
  copy.className = "min-w-0 flex-1 space-y-1 leading-4";
  const heading = document.createElement("div");
  heading.className = "leading-4 font-medium";
  const description = document.createElement("div");
  description.className = "text-sm leading-4 text-zinc-400";
  copy.append(heading, description);
  panel.append(copy, renderSwitch(props));
  createRenderEffect(() => {
    panel.className = classNames(
      "px-4 py-3 rounded-xl bg-zinc-900 flex items-center gap-3", props.disabled && "opacity-50", props.cardClass,
    );
    heading.textContent = props.title;
    description.textContent = props.description ?? "";
  });
  return panel;
}
