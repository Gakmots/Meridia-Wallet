import { t } from "../i18n/index.js";
import { html } from "../vendor/lit-html.js";
import { renderView, resolveView } from "../runtime/render-view.js";
import { createComponent, Show } from "../runtime/solid-reactivity.js";
import { QrCode } from "../components/qr-code.js";

export function SyncQr({ readPayload, direction }) {
  const qr = createComponent(Show, {
    get when() { return readPayload(); },
    children: payload => createComponent(QrCode, {
      class: "size-full rounded-2xl bg-zinc-50 fill-zinc-950 p-4",
      get payload() { return payload(); },
      ecc: "low",
    }),
  });
  return renderView(document.createElement("div"), () => html`
    <div class="flex items-center justify-center">
      <div class="flex size-64 items-center justify-center rounded-2xl bg-zinc-800">
        ${readPayload() ? resolveView(qr) : html`<wa-spinner label=${t("Loading")}></wa-spinner>`}
      </div>
    </div>
    <div class="mt-4 text-center leading-tight text-zinc-400">
      <p>${t("On Jupiter Mobile, tap on")}</p><p>${t("Your Wallet ➙ Settings ➙ Jupiter Sync")}</p>
      <p>${t("and select")} <span class="font-medium text-zinc-300">${direction}</span></p>
    </div>`);
}
