import { html, nothing } from "../vendor/lit-html.js";
import { renderView } from "../runtime/render-view.js";

const labelStyle = "text-xs font-medium text-zinc-400 uppercase";
const passwordStyle = "focus:ring-primary-200 transition-100 w-full rounded-xl bg-zinc-950 p-3 ring-1 ring-zinc-800 outline-none";

export function renderWalletLabel({
  form, heading, labelInput, enterPassword, confirmPassword, hidePasswords,
  confirmation, biometricToggle, busy, saving, submit,
}) {
  const panel = document.createElement("div");
  panel.className = "w-full space-y-3 rounded-xl bg-zinc-900 p-6";
  form.className = "space-y-3 rounded bg-zinc-900";
  form.addEventListener("submit", event => {
    event.preventDefault();
    submit();
  });

  function passwordField({ label, name, placeholder, readOnly, onInput }) {
    return html`
      <div class=${hidePasswords() ? "hidden" : ""}>
        <label class=${labelStyle} for=${name}>${label}</label>
        <input class=${passwordStyle} id=${name} name=${name} type="password" placeholder=${placeholder}
          minlength="6" ?disabled=${busy()} ?readonly=${readOnly()} @input=${onInput}>
      </div>
    `;
  }

  renderView(form, () => {
    const buttonStyle = busy()
      ? "cursor-wait bg-zinc-700"
      : "cursor-pointer active:bg-primary-200/80 bg-primary-200 text-zinc-950";
    return html`
      <div><label class=${labelStyle}>Wallet Label</label>${labelInput}</div>
      ${passwordField(enterPassword)}
      ${passwordField(confirmPassword)}
      ${confirmation() ?? nothing}
      ${biometricToggle() ? html`<div class="pt-3">${biometricToggle()}</div>` : nothing}
      <button class="transition-100 mt-2 w-full rounded-xl p-2.5 font-semibold ${buttonStyle}" ?disabled=${busy()}>
        ${saving() ? "Loading..." : "Next"}
      </button>
    `;
  });

  return renderView(panel, () => html`
    ${heading}
    <p class="leading-tight text-zinc-400">${hidePasswords()
      ? "Enter a short label for your wallet."
      : "Enter a short label for your wallet, and secure it with a strong password."}</p>
    ${form}
  `);
}
