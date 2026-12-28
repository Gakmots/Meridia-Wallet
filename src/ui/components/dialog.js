import { insert } from "../runtime/dom-slots.js";
import { createComponent, onCleanup, Show } from "../runtime/solid-reactivity.js";

// Mount only while open so closing also releases sensitive form data and reactive effects.
export function walletDialog({ when, title, body, close, footer }) {
  return createComponent(Show, {
    get when() { return when(); },
    children: current => {
      const opener = document.activeElement;
      const dialog = document.createElement("wa-dialog");
      // Solid unmounts the dialog before its asynchronous close animation finishes.
      onCleanup(() => queueMicrotask(() => {
        if (opener?.isConnected && document.activeElement === document.body) opener.focus({ preventScroll: true });
      }));
      const label = document.createElement("span");
      label.slot = "label";
      insert(label, () => title(current()));
      dialog.append(label);
      insert(dialog, body(current), null);
      if (footer) {
        const actions = document.createElement("div");
        actions.slot = "footer";
        actions.className = "flex w-full justify-end gap-2";
        insert(actions, footer(current));
        dialog.append(actions);
      }
      dialog.addEventListener("wa-hide", event => {
        if (event.target === dialog && when()) close();
      });
      dialog.open = true;
      return dialog;
    },
  });
}
