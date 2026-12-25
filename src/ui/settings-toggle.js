import { createRenderEffect } from "./runtime/solid-reactivity.js";

export function renderSwitch(props) {
  const control = document.createElement("wa-switch");
  createRenderEffect(() => {
    control.checked = Boolean(props.checked);
    control.disabled = Boolean(props.disabled);
    control.setAttribute("aria-label", props.title);
  });
  control.addEventListener("change", () => {
    const requested = control.checked;
    // The wallet stays authoritative while a confirmation or storage write is pending.
    control.checked = Boolean(props.checked);
    props.onChange(requested);
  });
  return control;
}

export function renderSettingsToggle(props, classNames) {
  const panel = document.createElement("wa-card");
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
      "setting-card", props.disabled && "opacity-50", props.cardClass,
    );
    heading.textContent = props.title;
    description.textContent = props.description ?? "";
  });
  return panel;
}
