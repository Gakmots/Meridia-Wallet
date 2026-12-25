import { createRenderEffect } from "../runtime/solid-reactivity.js";

export function DeviceProgress(props) {
  const progress = document.createElement("wa-progress-bar");
  progress.setAttribute("label", "Device connection progress");
  createRenderEffect(() => { progress.value = props.value; });
  return progress;
}
