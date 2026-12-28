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
  if (!props.action) return panel;

  // Keep independent actions outside the keyboard handler on WA's summary.
  const group = document.createElement("div");
  group.className = "disclosure-with-action";
  group.append(panel, props.action);
  return group;
}
