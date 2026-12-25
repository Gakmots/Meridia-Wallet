import { insert } from "../runtime/dom-slots.js";

export function disclosure(props) {
  const panel = document.createElement("wa-details");
  panel.className = props.class ?? "";
  panel.open = Boolean(props.defaultOpen);
  const summary = document.createElement("div");
  summary.className = props.summaryClass ?? "";
  summary.slot = "summary";
  insert(summary, props.summary());
  panel.append(summary);
  insert(panel, props.body(), null);
  if (props.onOpenChange) {
    panel.addEventListener("wa-show", event => {
      if (event.target === panel) props.onOpenChange(true);
    });
    panel.addEventListener("wa-hide", event => {
      if (event.target === panel) props.onOpenChange(false);
    });
  }
  return panel;
}
