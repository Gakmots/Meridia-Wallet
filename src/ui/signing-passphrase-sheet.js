import { t } from "./i18n/index.js";
import { PASSPHRASE_MISMATCH, PASSPHRASE_REQUIRED } from "../shared/signing-passphrase.js";
import { createPassphraseField } from "./passphrase-field.js";

export class SigningPromptCancelled extends Error {
  constructor() {
    super("BIP-39 passphrase entry cancelled.");
  }
}

export class SigningPassphraseSheet {
  #view = new AbortController();
  #open = false;

  resetView() {
    this.#view.abort(new SigningPromptCancelled());
    this.#view = new AbortController();
  }

  async run(operation) {
    const { signal } = this.#view;
    try {
      return await operation();
    } catch (error) {
      if (error?.code !== PASSPHRASE_REQUIRED) throw error;
    }
    signal.throwIfAborted();
    if (this.#open) throw new SigningPromptCancelled();
    this.#open = true;
    try {
      return await this.#show(operation, signal);
    } finally {
      this.#open = false;
    }
  }

  #show(operation, signal) {
    const dialog = document.createElement("wa-dialog");
    dialog.className = "meridia-signing-sheet";
    dialog.label = t("Enter Passphrase to Sign");

    const form = document.createElement("form");
    const { field, input } = createPassphraseField({ label: t("BIP-39 passphrase"), required: true });
    input.autofocus = true;
    const status = document.createElement("p");
    status.setAttribute("role", "alert");
    status.className = "meridia-signing-status";
    const actions = document.createElement("div");
    actions.className = "meridia-passphrase-actions";
    const cancel = document.createElement("button");
    cancel.className = "wa-neutral wa-filled";
    cancel.type = "button";
    cancel.textContent = t("Cancel");
    const confirm = document.createElement("button");
    confirm.className = "wa-brand";
    confirm.type = "submit";
    confirm.textContent = t("Confirm");
    actions.append(cancel, confirm);
    form.append(field, status, actions);
    dialog.append(form);

    return new Promise((resolve, reject) => {
      let finished = false;
      let submitting = false;
      const finish = (error, result) => {
        if (finished) return;
        finished = true;
        input.value = "";
        signal.removeEventListener("abort", abort);
        dialog.open = false;
        dialog.remove();
        if (error) reject(error);
        else resolve(result);
      };
      const abort = () => finish(signal.reason);
      const dismiss = () => {
        if (!submitting) finish(new SigningPromptCancelled());
      };
      cancel.addEventListener("click", dismiss);
      dialog.addEventListener("wa-hide", event => {
        if (event.target !== dialog || finished) return;
        event.preventDefault();
        dismiss();
      });
      form.addEventListener("submit", async event => {
        event.preventDefault();
        if (submitting || finished || !input.value) return;
        submitting = true;
        input.disabled = confirm.disabled = cancel.disabled = true;
        status.textContent = "";
        input.removeAttribute("aria-invalid");
        const passphrase = input.value;
        input.value = "";
        try {
          finish(null, await operation(passphrase));
        } catch (error) {
          if (finished) return;
          if (error?.code !== PASSPHRASE_MISMATCH && error?.code !== PASSPHRASE_REQUIRED) {
            finish(error);
            return;
          }
          status.textContent = error.message;
          input.setAttribute("aria-invalid", "true");
          submitting = false;
          input.disabled = confirm.disabled = cancel.disabled = false;
          input.focus();
        }
      });

      signal.addEventListener("abort", abort, { once: true });
      document.body.append(dialog);
      try {
        dialog.open = true;
      } catch (error) {
        finish(error);
      }
    });
  }
}
