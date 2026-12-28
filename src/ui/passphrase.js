import { t } from "./i18n/index.js";
import "./vendor/web-awesome.js";
import { extensionMessenger } from "./runtime/extension-transport.js";
import { createPassphraseField } from "./passphrase-field.js";

const parameters = new URLSearchParams(window.location.search);
const requestId = parameters.get("requestId");
const form = document.getElementById("passphrase-form");
const status = document.getElementById("passphrase-status");
const submit = form.querySelector('button[type="submit"]');
const cancel = document.getElementById("cancel");
document.querySelector("h1").textContent = t("Enter your BIP-39 passphrase");
submit.textContent = t("Continue");
cancel.textContent = t("Cancel");
const { field, input } = createPassphraseField({
  label: t("BIP-39 passphrase"),
  required: true,
});
document.getElementById("passphrase-field").append(field);
document.getElementById("request-context").textContent = t`Export key for ${parameters.get("address") ?? ""}`;
submit.disabled = !requestId;
input.focus();

form.addEventListener("submit", async event => {
  event.preventDefault();
  if (!requestId || submit.disabled || !input.value) return;
  submit.disabled = true;
  const passphrase = input.value;
  input.value = "";
  try {
    const result = await extensionMessenger.sendMessage("passphrasePopupResult", { requestId, passphrase });
    if (!result?.accepted) throw new Error();
  } catch {
    status.textContent = t("The export request is no longer available. Try again from the wallet.");
  }
});

cancel.addEventListener("click", () => {
  input.value = "";
  if (!requestId) window.close();
  else extensionMessenger.sendMessage("passphrasePopupResult", { requestId, cancelled: true }).catch(() => window.close());
});
