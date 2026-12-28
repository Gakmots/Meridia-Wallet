import { renderView } from "../runtime/render-view.js";

export function setupCard(view) {
  const card = document.createElement("wa-card");
  card.className = "setup-card";
  return renderView(card, view);
}
