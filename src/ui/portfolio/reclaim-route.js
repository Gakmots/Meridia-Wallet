import { createComponent, createMemo } from "../runtime/solid-reactivity.js";
import { ReclaimProvider, useReclaim } from "./reclaim-context.js";
import { ReclaimReview } from "./reclaim-review-screen.js";
import { ReclaimSelection } from "./reclaim-selection-screen.js";
import { reclaimViews } from "./reclaim-selection.js";

function ReclaimContent() {
  const { view } = useReclaim();
  return createMemo(() => {
    switch (view()) {
      case reclaimViews.SELECT: return createComponent(ReclaimSelection, {});
      case reclaimViews.REVIEW: return createComponent(ReclaimReview, {});
      default: return null;
    }
  });
}

export function TokenReclaimScreen() {
  return createComponent(ReclaimProvider, {
    get children() { return createComponent(ReclaimContent, {}); },
  });
}
