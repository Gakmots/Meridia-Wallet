import { html, repeat } from "../vendor/lit-html.js";
import { insert } from "./dom-slots.js";
import { legacyView } from "./legacy-view.js";
import { renderView } from "./render-view.js";
import {
  createComponent, createContext, createEffect, createMemo, createSignal, on, onCleanup, useContext,
} from "./solid-reactivity.js";

function toastAppearance(tone) {
  switch (tone) {
    case "error":
      return ["bg-red-950 ring-red-800 text-red-100", "text-red-400 hover:text-red-100"];
    case "neutral":
      return ["bg-zinc-900 ring-zinc-700", "text-zinc-500 hover:text-zinc-50"];
    default:
      return ["", ""];
  }
}

export function createWalletToast({ useLocation }) {
  const context = createContext();

  function ToastProvider(props) {
    const [toasts, setToasts] = createSignal([]);
    const timers = new Map();
    const location = useLocation();

    function clear() {
      for (const timer of timers.values()) clearTimeout(timer);
      timers.clear();
      setToasts([]);
    }

    function dismiss(id) {
      clearTimeout(timers.get(id));
      timers.delete(id);
      setToasts(items => items.filter(item => item.id !== id));
    }

    function show(options) {
      const id = crypto.randomUUID();
      setToasts(items => [...items, { ...options, id }]);
      timers.set(id, setTimeout(() => dismiss(id), options.duration ?? 2000));
      return () => dismiss(id);
    }

    function toastView(item) {
      const [cardClass, buttonClass] = toastAppearance(item.tone ?? "neutral");
      return html`
        <div class="pointer-events-auto animate-[fadeInUp_200ms_ease-out]">
          <div class="flex w-full items-start gap-3 rounded-xl px-4 py-3 shadow-lg ring-1 ${cardClass} ${item.onClick ? "cursor-pointer" : ""}"
            @click=${() => item.onClick?.()}>
            ${legacyView(item.icon)}
            <div class="min-w-0 flex-1 text-sm font-medium break-words">${legacyView(item.message)}</div>
            <button type="button" aria-label="Dismiss"
              class="transition-100 i-tabler:x size-4 flex-none cursor-pointer ${buttonClass}"
              @click=${event => { event.stopPropagation(); dismiss(item.id); }}>
            </button>
          </div>
        </div>`;
    }

    onCleanup(clear);
    createEffect(on(() => location.pathname, clear, { defer: true }));
    return createComponent(context.Provider, {
      value: { show },
      get children() {
        const stack = document.createElement("div");
        stack.className = "pointer-events-none fixed bottom-24 left-0 z-100 flex w-full flex-col items-center gap-2 px-4";
        renderView(stack, () => repeat(toasts(), item => item.id, toastView));
        return [createMemo(() => props.children), stack];
      },
    });
  }

  function useToast() {
    const toast = useContext(context);
    if (!toast) throw new Error("useToast must be used within a ToastProvider");
    return toast;
  }

  return [ToastProvider, useToast];
}

const cancelClass = "transition-100 cursor-pointer rounded-md px-4 py-2 text-center font-semibold text-zinc-300";
const confirmClass = "transition-100 cursor-pointer rounded-md px-4 py-2 text-center font-semibold disabled:cursor-not-allowed disabled:opacity-50";
const okClass = "transition-100 cursor-pointer rounded-md bg-zinc-800 px-4 py-2 text-center font-semibold text-zinc-300 active:bg-zinc-800/75";

function createAction(label, action, className) {
  const button = document.createElement("button");
  button.className = className;
  button.addEventListener("click", action);
  renderView(button, () => legacyView(label));
  return button;
}

function createModalBody(Dialog, ScrollArea, readEntry) {
  const title = document.createElement("div");
  title.className = "flex items-center justify-between border-b border-zinc-700 p-4";
  const icon = document.createElement("div");
  icon.className = "i-tabler:x size-5";
  insert(title, [
    createComponent(Dialog.Title, {
      class: "font-semibold",
      get children() { return readEntry()?.title; },
    }),
    createComponent(Dialog.CloseButton, {
      class: "transition-100 -m-2 cursor-pointer rounded-md bg-zinc-900 p-2 text-zinc-500 hover:bg-zinc-800 hover:text-zinc-200",
      children: icon,
    }),
  ], null);

  const scrollArea = createComponent(ScrollArea, {
    class: "max-h-70vh",
    gradientClass: "rounded-md",
    get children() {
      return createComponent(Dialog.Description, {
        class: "space-y-4 p-4",
        get children() {
          const body = document.createElement("div");
          const actions = document.createElement("div");
          renderView(body, () => legacyView(readEntry()?.content));
          renderView(actions, () => legacyView(readEntry()?.actions));
          const actionRow = createMemo(() => {
            const entry = readEntry();
            actions.className = `flex items-center gap-2 ${entry?.actionsAlignment === "center" ? "justify-center" : "justify-end"}`;
            return entry?.actions ? actions : null;
          });
          return [body, actionRow];
        },
      });
    },
  });
  return [title, scrollArea];
}

export function createWalletModal({ Dialog, ScrollArea }) {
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
        const cancelTone = options.cancelStyle === "text"
          ? "hover:text-zinc-50 active:text-zinc-400" : "bg-zinc-800 active:bg-zinc-800/75";
        const styles = {
          primary: "bg-primary-200 active:bg-primary-200/80 text-zinc-950",
          danger: "bg-red-500 active:bg-red-700",
        };
        const confirm = createAction(options.confirmText || "Confirm", () => {
          if (confirm.disabled) return;
          options.onConfirm();
          close();
        }, `${confirmClass} ${styles[options.confirmStyle || "primary"] ?? ""}`);
        if (options.confirmDelayMs) {
          confirm.disabled = true;
          enableConfirmation = setTimeout(() => { confirm.disabled = false; }, options.confirmDelayMs);
        }
        const cancel = createAction(options.cancelText || "Cancel", () => {
          options.onCancel?.();
          close();
        }, `${cancelClass} ${cancelTone}`);
        actions = [cancel, confirm];
      } else if (!actions && "okText" in options) {
        actions = [createAction(options.okText, close, okClass)];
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
        const modal = createComponent(Dialog, {
          get open() { return Boolean(entry()); },
          onOpenChange: open => { if (!open) close(); },
          get children() {
            return createComponent(Dialog.Portal, {
              get children() {
                const overlay = createComponent(Dialog.Overlay, { class: "fixed inset-0 z-100 backdrop-blur" });
                const frame = document.createElement("div");
                frame.className = "fixed inset-0 z-101 flex items-center justify-center";
                insert(frame, createComponent(Dialog.Content, {
                  class: "max-w-95vw w-md rounded-md bg-zinc-900 ring-1 ring-zinc-700",
                  get children() { return createModalBody(Dialog, ScrollArea, entry); },
                }), null);
                return [overlay, frame];
              },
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
