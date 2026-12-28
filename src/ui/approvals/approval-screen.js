import { html, nothing } from "../vendor/lit-html.js";
import { createComponent, createMemo, createResource, createSignal } from "../runtime/solid-reactivity.js";
import { renderView, resolveView } from "../runtime/render-view.js";

export function createApprovalScreen({
  title, className = "flex flex-1 flex-col space-y-4 p-4", useRequestId, loadPendingRequest, initialView, views,
  AccountBoundary, Header, createRequestState, renderView: createReview,
}) {
  const reviewByName = new Map(views);

  function ApprovalContents({ pending, requestId }) {
    const current = createMemo(() => {
      const request = pending.latest;
      if (!request || request.id !== requestId()) return;
      const [name, setView] = createSignal(initialView);
      return { request, name, setView, state: createRequestState?.(request) };
    });
    const displayedView = createMemo(() => {
      const active = current();
      if (!active) return nothing;
      const Component = reviewByName.get(active.name());
      return Component ? createReview(Component, () => active.request, active.setView, active.state) : nothing;
    });
    const panel = document.createElement("div");
    panel.className = className;
    const header = createComponent(Header, { title });
    return renderView(panel, () => html`${resolveView(header)}${resolveView(displayedView())}`);
  }

  return function ApprovalScreen() {
    const requestId = useRequestId();
    const [pending] = createResource(requestId, id => loadPendingRequest({ id }));
    return createComponent(AccountBoundary, {
      get address() { return pending.latest?.signerAddress; },
      get children() { return createComponent(ApprovalContents, { pending, requestId }); },
    });
  };
}
