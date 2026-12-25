import { html, nothing, render } from "../vendor/lit-html.js";
import { walletDialog } from "../components/dialog.js";
import { legacyView } from "./legacy-view.js";
import { renderView } from "./render-view.js";
import {
  createComponent, createContext, createEffect, createMemo, createSignal, on, onCleanup, useContext,
} from "./solid-reactivity.js";

export function createWalletToast({ useLocation }) {
  const context = createContext();

  function ToastProvider(props) {
    const stack = document.createElement("wa-toast");
    stack.placement = "bottom-center";
    const location = useLocation();

    function show({ message, icon, tone, duration = 2000, onClick }) {
      const item = document.createElement("wa-toast-item");
      item.variant = tone === "error" ? "danger" : "neutral";
      item.duration = duration;
      item.size = "s";
      const content = legacyView(message);
      render(html`
        ${icon ? html`<span slot="icon">${legacyView(icon)}</span>` : nothing}
        ${onClick
          ? html`<button type="button" class="cursor-pointer text-left" @click=${onClick}>${content}</button>`
          : content}`, item);
      stack.append(item);
      return () => { if (item.isConnected) item.hide(); };
    }

    function clear() {
      for (const item of Array.from(stack.children)) item.hide();
    }
    createEffect(on(() => location.pathname, clear, { defer: true }));
    return createComponent(context.Provider, {
      value: { show },
      get children() { return [createMemo(() => props.children), stack]; },
    });
  }

  function useToast() {
    const toast = useContext(context);
    if (!toast) throw new Error("useToast must be used within a ToastProvider");
    return toast;
  }

  return [ToastProvider, useToast];
}

function createAction(label, action, variant = "neutral") {
  const button = document.createElement("wa-button");
  button.variant = variant;
  if (variant === "neutral") button.appearance = "filled";
  button.addEventListener("click", action);
  renderView(button, () => legacyView(label));
  return button;
}

export function createWalletModal() {
  const context = createContext();

  function ModalProvider(props) {
    const [entry, setEntry] = createSignal(null);
    let enableConfirmation;

    function clearDelay() {
      clearTimeout(enableConfirmation);
    }

    function close() {
      clearDelay();
      entry()?.onClose?.();
      setEntry(null);
    }

    function open(options) {
      clearDelay();
      let actions = options.actions;
      if (!actions && "onConfirm" in options) {
        const confirm = createAction(options.confirmText || "Confirm", () => {
          if (confirm.disabled) return;
          options.onConfirm();
          close();
        }, options.confirmStyle === "danger" ? "danger" : "brand");
        if (options.confirmDelayMs) {
          confirm.disabled = true;
          enableConfirmation = setTimeout(() => { confirm.disabled = false; }, options.confirmDelayMs);
        }
        const cancel = createAction(options.cancelText || "Cancel", () => {
          options.onCancel?.();
          close();
        });
        if (options.cancelStyle === "text") cancel.appearance = "plain";
        actions = [cancel, confirm];
      } else if (!actions && "okText" in options) {
        actions = [createAction(options.okText, close)];
      }
      setEntry({ ...options, actions });
    }

    function confirm(options) {
      open(options);
      const current = entry();
      return () => {
        if (entry() === current) close();
      };
    }

    onCleanup(clearDelay);
    return createComponent(context.Provider, {
      value: { open, confirm, alert: options => open({ ...options, okText: "OK" }) },
      get children() {
        const modal = walletDialog({
          when: entry,
          title: options => options.title,
          close,
          body: read => renderView(document.createElement("div"), () => legacyView(read().content)),
          footer: read => {
            const row = document.createElement("div");
            return renderView(row, () => {
              row.className = `flex w-full gap-2 ${read().actionsAlignment === "center" ? "justify-center" : "justify-end"}`;
              return legacyView(read().actions);
            });
          },
        });
        return [createMemo(() => props.children), modal];
      },
    });
  }

  function useModal() {
    const modal = useContext(context);
    if (!modal) throw new Error("useModal must be used within a ModalProvider");
    return modal;
  }

  return [ModalProvider, useModal];
}
