import { ShortAddress } from "../components/short-address.js";
import { delegateEvents } from "../runtime/dom-events.js";
import { insert } from "../runtime/dom-slots.js";
import { jupiterLinks } from "../runtime/jupiter-links.js";
import { Show, createComponent, createRenderEffect } from "../runtime/solid-reactivity.js";
import { template } from "../runtime/wallet-dom.js";

const noticeLayout = template(`<div class="flex flex-1 flex-col"><div class="flex flex-1 flex-col items-center justify-center text-center"><div class="my-4 flex size-20 items-center justify-center rounded-full bg-linear-to-b from-zinc-800 to-zinc-950"><div class="flex size-12 items-center justify-center rounded-full bg-zinc-700"><div class="i-tabler:shield-x size-7 text-zinc-400"></div></div></div><div class="mb-2 font-medium"></div><div class="text-sm text-zinc-400">The address <span class="inline-flex"></span> </div><div class="mt-2.5 text-sm text-zinc-400">If you believe this is a mistake, contact support at <a class="text-primary-200 underline" target="_blank">support.jup.ag</a></div></div></div>`);
const actionClass = "transition-100 bg-primary-200 active:bg-primary-200/80 mt-6 h-10.5 w-full cursor-pointer rounded-xl font-semibold text-zinc-950";
const importAdvice = {
  seed: "from this seed phrase has been flagged as high-risk, so addresses from this seed phrase can't be added.",
  device: "on this device has been flagged as high-risk, so addresses from this device can't be added.",
  sync: "has been flagged as high-risk, so this sync can't continue.",
  address: "has been flagged as high-risk, so this address can't be added.",
};
const restrictedAdvice = "has been flagged as high-risk and can't be used in Meridia Wallet for now. Your other addresses aren't affected.";

export function BlockedAddressNotice(props) {
  const notice = noticeLayout();
  const [, heading, description, support] = notice.firstElementChild.children;
  const addressSlot = description.firstElementChild;
  const supportLink = support.firstElementChild;

  insert(heading, () => props.importing ? "Import blocked" : "Address restricted");
  insert(addressSlot, createComponent(ShortAddress, {
    class: "cursor-pointer border-b border-dashed border-zinc-500 font-medium text-zinc-50",
    get address() { return props.address; },
    copyOnTriggerClick: true,
  }));
  insert(description, () => Object.hasOwn(importAdvice, props.importing) ? importAdvice[props.importing] : restrictedAdvice, null);
  createRenderEffect(() => {
    const query = new URLSearchParams({ category: "using_jupiter_products", wallet: props.address });
    supportLink.setAttribute("href", `${jupiterLinks.SUPPORT}requests/new?${query}`);
  });

  delegateEvents(["click"]);
  insert(notice, createComponent(Show, {
    get when() { return props.action; },
    children: action => {
      const button = document.createElement("button");
      button.className = actionClass;
      button.$$click = () => action().onClick();
      insert(button, () => action().label);
      return button;
    },
  }), null);
  return notice;
}
