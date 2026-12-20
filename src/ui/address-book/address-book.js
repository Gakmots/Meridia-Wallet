import { html, nothing } from "../vendor/lit-html.js";
import { createComponent, createMemo } from "../runtime/solid-reactivity.js";
import { legacyView } from "../runtime/legacy-view.js";
import { renderView } from "../runtime/render-view.js";
import { contactEditorRoute, createContactRow } from "./contact-row.js";

const tabs = [
  { label: "Saved", value: "saved", icon: "i-tabler:bookmark", empty: "Addresses you save will appear here" },
  { label: "Recent", value: "recent", icon: "i-tabler:clock-hour-4", empty: "Addresses you recently sent to will appear here" },
  { label: "My Wallets", value: "my-wallets" },
];

function emptyState(tab, addContact) {
  return html`<div class="flex flex-col items-center p-3">
    <div class="my-4 flex size-20 items-center justify-center rounded-full bg-linear-to-b from-zinc-800 to-zinc-950">
      <div class="flex size-12 items-center justify-center rounded-full bg-zinc-700">
        <div class="size-7 text-zinc-400 ${tab.icon}"></div>
      </div>
    </div>
    <div class="mb-2 font-medium">No addresses yet</div>
    <div class="text-center text-sm leading-4 text-zinc-400">${tab.empty}</div>
    <div class="mt-8 w-full space-y-2">${tab.value === "saved" ? html`
      <button class="bg-primary-200 active:bg-primary-200/80 transition-100 group relative w-full cursor-pointer rounded-md py-2.5 font-semibold text-zinc-950"
        @click=${addContact}><div>Save New Address</div><div class="i-tabler:plus transition-200 absolute top-1/2 right-3 size-5 -translate-y-1/2 group-hover:rotate-90"></div></button>` : nothing}</div>
  </div>`;
}

function addContactBar(addContact) {
  return html`<div class="fixed bottom-0 left-0 z-1 flex w-full justify-center">
    <div class="flex grid w-full max-w-md grid-cols-1 items-center gap-4 border-t border-zinc-700 bg-zinc-950 p-4 font-semibold">
      <button class="transition-100 group relative cursor-pointer rounded-xl bg-zinc-800 p-2.25 text-zinc-300 active:bg-zinc-800/75"
        @click=${addContact}><div>Save New Address</div><div class="absolute top-0 right-3 flex h-full items-center justify-center"><div class="i-tabler:plus transition-200 size-5.5 group-hover:rotate-90"></div></div></button>
    </div>
  </div>`;
}

export function createAddressBook(dependencies) {
  const { PageHeader, SortableList, WalletClient, useContacts, useNavigate, useSearchParams, useWallet } = dependencies;
  const ContactRow = createContactRow(dependencies);

  return function AddressBookScreen() {
    const contacts = useContacts();
    const { accounts } = useWallet();
    const [search, setSearch] = useSearchParams();
    const navigate = useNavigate();
    const activeTab = () => search.tab || "saved";
    const entries = createMemo(() => {
      const tab = activeTab();
      return tab === "my-wallets" ? accounts() : contacts.data?.[tab];
    });
    const addContact = () => navigate(contactEditorRoute());
    const listMode = createMemo(() => entries()?.length ? activeTab() : null);
    const list = createMemo(() => {
      const tab = listMode();
      if (!tab) return undefined;
      const sortable = tab === "saved";
      return createComponent(SortableList, {
        get items() { return entries() ?? []; },
        async save(addresses) {
          await WalletClient.reorderSavedContacts({ addresses });
          await contacts.refetch();
        },
        insetTop: 48, insetBottom: 76, class: "space-y-2 p-4",
        children: contact => ContactRow({ contact, sortable, activeTab, contacts }),
      });
    });

    function chooseTab(tab) {
      if (activeTab() === tab) return;
      setSearch({ tab }, { replace: true });
      window.scrollTo(0, 0);
    }
    const header = PageHeader({ title: "Address Book" });
    const page = document.createElement("div");
    page.className = "bg-zinc-950";
    return renderView(page, () => {
      const tab = tabs.find(option => option.value === activeTab());
      const sortedList = legacyView(list());
      return html`
        <div class="space-y-4 p-4">${header}</div>
        <div class="mx-0.1 mt--2 sticky top-0 z-10 flex h-12 items-center border-b border-zinc-800 bg-zinc-950">
          <div class="flex items-center gap-2 px-3">${tabs.map(({ label, value }) => html`
            <button class="transition-100 flex h-12 min-w-18 cursor-pointer items-center justify-center border-t-4 border-t-transparent px-2 text-center font-medium ${value === activeTab()
              ? "border-b-2 border-b-primary-200" : "text-zinc-500 hover:text-zinc-300 border-b-2 border-b-transparent"}"
              @click=${() => chooseTab(value)}>${label}</button>`)}</div>
        </div>
        ${tab && (tab.value === "my-wallets" || entries() !== undefined) ? html`
          <div class=${tab.value === "saved" ? "relative flex flex-1 flex-col" : nothing}>
            ${tab.value !== "my-wallets" && entries()?.length === 0 ? emptyState(tab, addContact) : sortedList}
            ${tab.value === "saved" && sortedList ? addContactBar(addContact) : nothing}
            ${sortedList || tab.value === "my-wallets" ? html`
              <div class="border-t border-zinc-800 p-3 text-center text-zinc-500${tab.value === "saved" ? " mb-19" : ""}">No more addresses</div>` : nothing}
          </div>` : nothing}`;
    });
  };
}
