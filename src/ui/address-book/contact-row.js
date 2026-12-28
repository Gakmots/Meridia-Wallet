import { t } from "../i18n/index.js";
import { dropdown, menuItem } from "../components/dropdown.js";
import { html, nothing } from "../vendor/lit-html.js";
import { createComponent, createRenderEffect } from "../runtime/solid-reactivity.js";
import { renderView, resolveView } from "../runtime/render-view.js";
import { WalletRoute } from "../wallet-routes.js";

const sendParams = {
  [WalletRoute.SEND_NFT]: ["mint", "name", "image"],
  [WalletRoute.SEND]: ["amount", "mint"],
};

export function contactEditorRoute(address, type = "new", label) {
  const query = new URLSearchParams({ type });
  if (address) query.set("address", address);
  if (label !== undefined) query.set("label", label);
  return `${WalletRoute.ADDRESS_BOOK_SAVE}?${query}`;
}

function menuChild(icon, title) {
  const wrapper = document.createElement("div");
  wrapper.className = `${icon} size-5`;
  if (!title) return wrapper;
  const caption = document.createElement("div");
  caption.textContent = title;
  return [wrapper, caption];
}

export function createContactRow({
  Avatar, AddressTags, ShortAddress, WalletClient, getTransform, useClipboardFeedback,
  bindDragHandle, useDragItem, useSortState, useBlockExplorer, useModal, useNavigate, useSearchParams, useWallet,
}) {
  function actionsMenu({ contact, activeTab, contacts }) {
    const navigate = useNavigate();
    const { openExplorer } = useBlockExplorer();
    const { confirm } = useModal();
    const { accounts } = useWallet();
    const address = () => contact.address;
    const alreadySaved = () => contacts.data?.saved?.some(item => item.address === address())
      || accounts().some(account => account.address === address());

    function deleteContact() {
      confirm({
        title: t("Confirm Delete Address"),
        content: t("Are you sure you want to delete this address from the address book? This action cannot be undone."),
        confirmText: t("Delete"), confirmStyle: "danger",
        async onConfirm() {
          const tab = activeTab();
          if (tab === "recent") await WalletClient.deleteRecentContact({ address: address() });
          if (tab === "saved") await WalletClient.deleteSavedContact({ address: address() });
          await contacts.refetch();
        },
      });
    }

    return dropdown({
      trigger: {
        class: "transition-100 h-full cursor-pointer px-4 text-zinc-500 hover:text-zinc-100",
        label: t("Address actions"),
        get children() { return menuChild("i-tabler:dots-vertical"); },
      },
      get items() {
        const item = (title, icon, run, danger = false, disabled = false) => menuItem({
          disabled, class: "flex w-full items-center gap-3 rounded p-3",
          classList: { "text-red-500": danger, "cursor-pointer hover:bg-zinc-800": !disabled, "cursor-not-allowed opacity-50": disabled },
          onSelect: run,
          get children() { return menuChild(icon, title); },
        });
        const tab = activeTab();
        const saved = alreadySaved();
        return [
          item(t("View on Explorer"), "i-tabler:external-link", () => openExplorer({ type: "address", value: address() })),
          tab === "saved" && item(t("Edit Address"), "i-tabler:edit",
            () => navigate(contactEditorRoute(address(), "edit", contact.label))),
          tab === "recent" && item(t("Save Address"), saved ? "i-tabler:bookmark-filled" : "i-tabler:bookmark-plus",
            () => navigate(contactEditorRoute(address())), false, saved),
          tab !== "my-wallets" && item(t("Delete Address"), "i-tabler:trash-x", deleteContact, true),
        ];
      },
    });
  }

  return function ContactRow({ contact, sortable, activeTab, contacts }) {
    const navigate = useNavigate();
    const [search] = useSearchParams();
    const drag = useDragItem(contact.address);
    const [sort] = useSortState() ?? [];
    const { copyToClipboard, showCheckmark } = useClipboardFeedback();
    const row = document.createElement("div");
    const handle = document.createElement("button");
    handle.className = `group relative px-4 h-full flex items-center text-zinc-50 transition-100 ${sortable ? "cursor-move" : "cursor-pointer"}`;
    handle.setAttribute("aria-label", sortable ? t("Reorder saved address") : t("Address icon"));
    handle.addEventListener("click", event => event.stopPropagation());
    if (sortable) bindDragHandle(handle, () => drag.dragActivators);
    if (typeof drag.ref === "function") drag.ref(row);
    else drag.ref = row;

    function select() {
      const route = search.next === WalletRoute.SEND_NFT ? WalletRoute.SEND_NFT : WalletRoute.SEND;
      const query = new URLSearchParams({ recipient: contact.address });
      for (const key of sendParams[route]) {
        if (search[key]) query.set(key, search[key]);
      }
      navigate(`${route}?${query}`);
    }
    row.addEventListener("click", event => { if (!event.target.closest?.("button, [role=button]")) select(); });
    createRenderEffect(() => {
      const moving = sortable && sort?.active.draggable;
      row.className = "group relative cursor-pointer w-full h-17 bg-zinc-900 rounded-xl flex items-center"
        + (sortable && drag.isActiveDraggable ? " bg-zinc-800 duration-0 z-10" : "")
        + (moving ? " transition-transform" : !sort?.active.draggable ? " transition-colors duration-100 hover:bg-zinc-800/75" : "");
      const transform = getTransform(drag.transform);
      row.style.transform = transform.transform ?? "";
    });

    const avatar = createComponent(Avatar, {
      id: contact.address,
      class: `size-9 transition-100${sortable ? " group-hover:opacity-25" : ""}`,
    });
    renderView(handle, () => html`${resolveView(avatar)}${sortable ? html`
      <div class="i-tabler:arrows-move transition-100 absolute top-1/2 left-1/2 size-6 -translate-x-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100"></div>` : nothing}`);
    const tags = createComponent(AddressTags, { address: contact.address, class: "shrink-0" });
    const shortAddress = createComponent(ShortAddress, { address: contact.address });
    const menu = actionsMenu({ contact, activeTab, contacts });

    return renderView(row, () => html`${handle}
      <div class="min-w-0 text-left">
        <div class="flex items-center">
          ${contact.label ? html`<div class="truncate font-semibold">${contact.label}</div>`
            : html`<div class="font-semibold text-zinc-400">${t("Unknown")}</div>`}${resolveView(tags)}
        </div>
        <button class="transition-100 flex flex-1 cursor-pointer items-center justify-center gap-1 text-sm text-zinc-400 hover:text-zinc-100"
          @click=${event => { event.stopImmediatePropagation(); copyToClipboard(contact.address); }}>
          ${resolveView(shortAddress)}<div class="size-4 ${showCheckmark() ? "i-tabler:copy-check-filled" : "i-tabler:copy"}"></div>
        </button>
      </div><div class="flex-1"></div>${resolveView(menu)}`);
  };
}
