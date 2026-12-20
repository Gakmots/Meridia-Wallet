import { html, nothing } from "../vendor/lit-html.js";
import { createComponent, createMemo, createResource, createSignal } from "../runtime/solid-reactivity.js";
import { legacyView } from "../runtime/legacy-view.js";
import { renderView } from "../runtime/render-view.js";

export function createApprovalScreen({
  title, className = "flex flex-1 flex-col space-y-4 p-4", useRequestId, loadPendingRequest, initialView, views,
  AccountBoundary, Header, renderView: createReview,
}) {
  const reviewByName = new Map(views);

  function ApprovalContents({ pending, name, setView }) {
    const hasPendingRequest = createMemo(() => Boolean(pending.latest));
    const displayedView = createMemo(() => {
      if (!hasPendingRequest()) return nothing;
      const Component = reviewByName.get(name());
      return Component ? createReview(Component, () => pending.latest, setView) : nothing;
    });
    const panel = document.createElement("div");
    panel.className = className;
    const header = createComponent(Header, { title });
    return renderView(panel, () => html`${legacyView(header)}${legacyView(displayedView())}`);
  }

  return function ApprovalScreen() {
    const [pending] = createResource(useRequestId(), id => loadPendingRequest({ id }));
    const [name, setView] = createSignal(initialView);
    return createComponent(AccountBoundary, {
      get address() { return pending.latest?.signerAddress; },
      get children() { return createComponent(ApprovalContents, { pending, name, setView }); },
    });
  };
}
