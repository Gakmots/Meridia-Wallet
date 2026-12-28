import { t } from "../i18n/index.js";
import { html } from "../vendor/lit-html.js";
import { createSignal, onMount } from "../runtime/solid-reactivity.js";
import { walletDialog } from "../components/dialog.js";
import { renderView } from "../runtime/render-view.js";

const passwordField = "password-input";
const keyWarnings = [
  t("Anyone with your keys will have complete control of your wallet"),
  t("Never share your keys with any app or website"),
  t("Jupiter will never ask you for your keys"),
];

export function createKeyExportDialog({ WalletClient, useModal }) {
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
          title: t("Could not reveal wallet keys"),
          content: error.message === "unauthorized" ? t("The wallet password is incorrect.") : error.message,
        });
      } finally {
        setSubmitting(false);
      }
    }

    function dialogContent() {
      const notice = document.createElement("div");
      notice.className = "leading-5 text-zinc-400";
      notice.textContent = t("On the next screen, your private key and seed phrase will be revealed.");
      const warnings = document.createElement("div");
      warnings.className = "space-y-5 rounded-md bg-zinc-950 p-4 text-zinc-300 ring-1 ring-zinc-800";
      renderView(warnings, () => keyWarnings.map(text => html`
        <div class="flex items-center gap-3"><div class="i-tabler:alert-triangle size-6 flex-none text-red-500"></div><div class="leading-5">${text}</div></div>`));

      const form = document.createElement("form");
      form.addEventListener("submit", reveal);
      renderView(form, () => html`
        <input class="focus:ring-primary-200 transition-100 w-full rounded-md bg-zinc-800 p-3 ring-1 ring-zinc-700 outline-none"
          placeholder=${t("Confirm password to continue")} type="password" id=${passwordField} name=${passwordField} autocomplete="current-password">
        <div class="mt-3 flex justify-between gap-3">
          <button class="wa-neutral wa-filled flex-1"
            type="reset" @click=${props.onExit}>${t("Cancel")}</button>
          <button class="wa-danger flex-1"
            type="submit" ?disabled=${submitting()}>${t("Reveal")}</button>
        </div>`);

      const content = document.createElement("div");
      content.className = "space-y-4";
      content.append(notice, warnings, form);
      return content;
    }

    return walletDialog({
      when: open,
      title: () => props.title ?? t("Confirm Password"),
      body: dialogContent,
      close: props.onExit,
    });
  };
}
