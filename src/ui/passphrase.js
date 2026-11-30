import { E as messenger } from "./extension-messenger.js";
import { createPassphraseField } from "./passphrase-field.js";

const parameters = new URLSearchParams(window.location.search);
const requestId = parameters.get("requestId");
const form = document.getElementById("passphrase-form");
const status = document.getElementById("passphrase-status");
const submit = form.querySelector('button[type="submit"]');
const cancel = document.getElementById("cancel");
const { field, input } = createPassphraseField({
  label: "BIP-39 passphrase",
  required: true,
  description: "The passphrase is case-sensitive. It is kept encrypted in memory until the wallet locks.",
});
document.getElementById("passphrase-field").append(field);
const action = parameters.get("purpose") === "export" ? "Export key for" : "Sign with";
const origin = parameters.get("origin");
const source = origin?.startsWith("https://") || origin?.startsWith("http://") ? ` on ${origin}` : "";
document.getElementById("request-context").textContent = `${action} ${parameters.get("address") ?? ""}${source}`;
submit.disabled = !requestId;
input.focus();

form.addEventListener("submit", async event => {
  event.preventDefault();
  if (!requestId || submit.disabled || !input.value) return;
  submit.disabled = true;
  const passphrase = input.value;
  input.value = "";
  try {
    const result = await messenger.sendMessage("passphrasePopupResult", { requestId, passphrase });
    if (!result?.accepted) throw new Error();
  } catch {
    status.textContent = "The signing request is no longer available. Retry from the wallet.";
  }
});

cancel.addEventListener("click", () => {
  input.value = "";
  if (!requestId) window.close();
  else messenger.sendMessage("passphrasePopupResult", { requestId, cancelled: true }).catch(() => window.close());
});
