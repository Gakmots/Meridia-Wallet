import { createComponent, Show } from "../runtime/solid-reactivity.js";

export function WalletLoadingScreen(props) {
  return createComponent(Show, {
    get when() { return props.isVisible; },
    get children() {
      const overlay = document.createElement("div");
      overlay.className = "fixed inset-0 z-100 h-full w-full bg-zinc-950";
      return overlay;
    },
  });
}

export function IndexScreen() {
  return createComponent(WalletLoadingScreen, { isVisible: true });
}
