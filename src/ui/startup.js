import { createComponent, createRoot } from "./runtime/solid-reactivity.js";
import { legacyView } from "./runtime/legacy-view.js";
import { renderView } from "./runtime/render-view.js";

export async function startWalletApp({ isPopup, walletClient, Router }) {
  if (navigator.userAgent.includes("Firefox") && isPopup) {
    document.body.style.width = "400px";
    document.body.style.height = "600px";
  }
  await walletClient.init();
  const root = document.getElementById("root");

  return createRoot(dispose => {
    const router = createComponent(Router, {});
    const boundary = root.appendChild(document.createComment("wallet routes"));
    renderView(root, () => legacyView(router), boundary);
    return () => {
      dispose();
      root.replaceChildren();
    };
  });
}
