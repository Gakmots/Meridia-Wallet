import { t } from "../i18n/index.js";
import { html, nothing } from "../vendor/lit-html.js";
import { renderView, resolveView } from "../runtime/render-view.js";
import { createComponent } from "../runtime/solid-reactivity.js";
import { ShortAddress } from "../components/short-address.js";
import { jupiterLinks } from "../runtime/jupiter-links.js";

const importAdvice = {
  seed: t("from this seed phrase has been flagged as high-risk, so addresses from this seed phrase can't be added."),
  device: t("on this device has been flagged as high-risk, so addresses from this device can't be added."),
  sync: t("has been flagged as high-risk, so this sync can't continue."),
  address: t("has been flagged as high-risk, so this address can't be added."),
};
const restrictedAdvice = t("has been flagged as high-risk and can't be used in Meridia Wallet for now. Your other addresses aren't affected.");

export function BlockedAddressNotice(props) {
  const address = createComponent(ShortAddress, {
    class: "cursor-pointer border-b border-dashed border-zinc-500 font-medium text-zinc-50",
    get address() { return props.address; },
    copyOnTriggerClick: true,
  });
  const notice = document.createElement("div");
  notice.className = "flex flex-1 flex-col";
  return renderView(notice, () => {
    const query = new URLSearchParams({ category: "using_jupiter_products", wallet: props.address });
    const advice = Object.hasOwn(importAdvice, props.importing) ? importAdvice[props.importing] : restrictedAdvice;
    return html`<div class="flex flex-1 flex-col items-center justify-center text-center">
      <div class="i-tabler:shield-x my-4 size-7 text-zinc-400"></div>
      <div class="mb-2 font-medium">${props.importing ? t("Import blocked") : t("Address restricted")}</div>
      <div class="text-sm text-zinc-400">${t("The address")} <span class="inline-flex">${resolveView(address)}</span> ${advice}</div>
      <div class="mt-2.5 text-sm text-zinc-400">${t("If you believe this is a mistake, contact support at")}
        <a class="text-primary-200 underline" target="_blank" rel="noopener noreferrer"
          href=${`${jupiterLinks.SUPPORT}requests/new?${query}`}>support.jup.ag</a>
      </div>
    </div>${props.action ? html`<wa-button variant="brand" class="mt-6 w-full" @click=${() => props.action.onClick()}>${props.action.label}</wa-button>` : nothing}`;
  });
}
