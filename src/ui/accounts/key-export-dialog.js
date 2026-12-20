import { html } from "../vendor/lit-html.js";
import { createComponent, createSignal, onMount } from "../runtime/solid-reactivity.js";
import { legacyView } from "../runtime/legacy-view.js";
import { renderView } from "../runtime/render-view.js";

const passwordField = "password-input";
const keyWarnings = [
  "Anyone with your keys will have complete control of your wallet",
  "Never share your keys with any app or website",
  "Jupiter will never ask you for your keys",
];

export function createKeyExportDialog({ Dialog, WalletClient, useModal }) {
  return function KeyExportDialog(props) {
    const { alert } = useModal();
    const [open, setOpen] = createSignal(true);
    const [submitting, setSubmitting] = createSignal(false);
    onMount(() => document.getElementById(passwordField)?.focus());

    async function reveal(event) {
      event.preventDefault();
      const form = event.currentTarget;
      const password = new FormData(form).get(passwordField)?.toString().trim();
      const address = props.address;
      if (submitting() || !password || !address) return;
      setSubmitting(true);
      try {
        const result = await WalletClient.export({ password, address });
        if (props.address !== address) return;
        props.onConfirm(result, address);
        form.reset();
        setOpen(false);
      } catch (error) {
        alert({
          title: "Could not reveal wallet keys",
          content: error.message === "unauthorized" ? "The wallet password is incorrect." : error.message,
        });
      } finally {
        setSubmitting(false);
      }
    }

    function dialogContent() {
      const title = createComponent(Dialog.Title, {
        class: "font-semibold", get children() { return props.title ?? "Confirm Password"; },
      });
      const closeIcon = document.createElement("div");
      closeIcon.className = "i-tabler:x size-5";
      const close = createComponent(Dialog.CloseButton, {
        class: "transition-100 -m-2 cursor-pointer rounded-md bg-zinc-900 p-2 text-zinc-500 hover:bg-zinc-950 hover:text-zinc-200",
        children: closeIcon,
      });
      const heading = document.createElement("div");
      heading.className = "flex items-center justify-between border-b border-zinc-700 p-4";
      renderView(heading, () => html`${legacyView(title)}${legacyView(close)}`);

      const notice = document.createElement("div");
      notice.className = "leading-5 text-zinc-400";
      notice.textContent = "On the next screen, your private key and seed phrase will be revealed.";
      const warnings = document.createElement("div");
      warnings.className = "space-y-5 rounded-md bg-zinc-950 p-4 text-zinc-300 ring-1 ring-zinc-800";
      renderView(warnings, () => keyWarnings.map(text => html`
        <div class="flex items-center gap-3"><div class="i-tabler:alert-triangle size-6 flex-none text-red-500"></div><div class="leading-5">${text}</div></div>`));

      const form = document.createElement("form");
      form.addEventListener("submit", reveal);
      renderView(form, () => html`
        <input class="focus:ring-primary-200 transition-100 w-full rounded-md bg-zinc-800 p-3 ring-1 ring-zinc-700 outline-none"
          placeholder="Confirm password to continue" type="password" id=${passwordField} name=${passwordField} autocomplete="current-password">
        <div class="mt-3 flex justify-between gap-3">
          <button class="transition-100 flex-1 cursor-pointer rounded-md bg-zinc-800 p-2.5 font-semibold active:bg-zinc-800/75"
            type="reset" @click=${props.onExit}>Cancel</button>
          <button class="transition-100 flex-1 cursor-pointer rounded-md bg-red-500 p-2.5 font-semibold active:bg-red-700"
            type="submit" ?disabled=${submitting()}>Reveal</button>
        </div>`);

      return [heading, createComponent(Dialog.Description, { class: "space-y-4 p-4", children: [notice, warnings, form] })];
    }

    return createComponent(Dialog, {
      get open() { return open(); },
      onOpenChange: requested => { if (!requested) props.onExit(); },
      get children() {
        return createComponent(Dialog.Portal, {
          get children() {
            const overlay = createComponent(Dialog.Overlay, { class: "fixed inset-0 backdrop-blur" });
            const content = createComponent(Dialog.Content, {
              class: "max-w-95vw w-md rounded-md bg-zinc-900 ring-1 ring-zinc-700",
              get children() { return dialogContent(); },
            });
            const wrapper = document.createElement("div");
            wrapper.className = "fixed inset-0 flex items-center justify-center";
            return [overlay, renderView(wrapper, () => legacyView(content))];
          },
        });
      },
    });
  };
}
