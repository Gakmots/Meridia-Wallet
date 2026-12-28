import { html, nothing } from "../vendor/lit-html.js";
import { renderView, resolveView } from "../runtime/render-view.js";
import { collectRecipientMatches } from "./recipient-matches.js";
import { AddressTags } from "../accounts/wallet-account-list.js";
import { ShortAddress } from "../components/short-address.js";
import { Tooltip } from "../components/tooltip.js";
import { Avatar } from "../components/wallet-avatar.js";
import { createComponent, createEffect, createMemo, createSelector, createSignal, onMount, Show } from "../runtime/solid-reactivity.js";
import { observeEvent } from "../runtime/owned-browser-effects.js";
import { useContacts } from "../runtime/wallet-data.js";
import { useWallet, walletViewMode } from "../runtime/wallet-environment.js";
import { WalletViewMode } from "../runtime/wallet-view-client.js";
import { mergeClasses } from "../vendor/classes.js";
import { useNavigate } from "../vendor/router.js";
import { isValidRecipient, recipientError } from "./recipient-domain.js";
import { createRecipientField } from "./recipient-field.js";
import { ResolvedAddress } from "./resolved-address-notice.js";

const contactPageSize = walletViewMode === WalletViewMode.SIDE_PANEL ? 5 : 3;
const suggestionViewportHeight = 128;
const panelGap = 8;

function useRecipientSuggestions(input, onChange) {
  const contacts = useContacts();
  const { accounts, selectedAccount } = useWallet();
  const [activeAddress, setActiveAddress] = createSignal();
  const [isOpen, setOpen] = createSignal(false);
  const groups = createMemo(() => isOpen() ? collectRecipientMatches({
    input: input(),
    recent: contacts.data?.recent ?? [],
    saved: contacts.data?.saved ?? [],
    wallets: accounts(),
    selectedAddress: selectedAccount()?.address,
    recentLimit: contactPageSize,
  }) : []);
  const rows = createMemo(() => groups().flatMap(group => group.rows));

  function pick(address) {
    setOpen(false);
    onChange(address);
  }

  function onKeyDown(event) {
    const entries = rows();
    if (!entries.length || event.isComposing) return;
    const index = entries.findIndex(entry => entry.address === activeAddress());
    switch (event.key) {
      case "ArrowDown":
        setActiveAddress(entries[Math.min(index + 1, entries.length - 1)].address);
        break;
      case "ArrowUp":
        setActiveAddress(entries[Math.max(index - 1, 0)].address);
        break;
      case "Enter":
        if (index < 0) return;
        pick(entries[index].address);
        break;
      case "Escape":
        setOpen(false);
        break;
      default: return;
    }
    event.preventDefault();
  }

  function open() {
    setActiveAddress(undefined);
    setOpen(true);
  }

  return {
    groups,
    isActive: createSelector(activeAddress),
    onKeyDown,
    onInput(event) {
      open();
      onChange(event.currentTarget.value);
    },
    onFocus: open,
    onBlur: () => setOpen(false),
    pick,
  };
}

function matchedLabel(label, match) {
  if (!match) return label;
  const { start, end } = match;
  return html`${label.slice(0, start)}<span class="text-primary-200">${label.slice(start, end)}</span>${label.slice(end)}`;
}

function suggestionRow(entry, suggestions) {
  const row = document.createElement("div");
  const avatar = createComponent(Avatar, { id: entry.address, class: "size-6.5 shrink-0" });
  const tags = entry.label && createComponent(AddressTags, { address: entry.address, class: "shrink-0" });
  const address = createComponent(ShortAddress, {
    address: entry.address,
    class: mergeClasses("border-b border-dashed border-zinc-500 text-zinc-400", { "text-xs": !!entry.label }),
  });
  row.addEventListener("click", () => suggestions.pick(entry.address));
  createEffect(() => {
    const active = suggestions.isActive(entry.address);
    row.className = mergeClasses("transition-100 flex h-12 scroll-mt-7 cursor-pointer items-center gap-3 px-3 hover:bg-zinc-800/75", {
      "bg-zinc-800": active,
    });
    if (active) row.scrollIntoView({ block: "nearest" });
  });
  return renderView(row, () => html`${resolveView(avatar)}
    <div class="min-w-0 text-sm">
      ${entry.label ? html`<div class="flex items-center font-semibold">
        <span class="truncate">${matchedLabel(entry.label, entry.labelMatch)}</span>${resolveView(tags)}
      </div>` : nothing}
      ${resolveView(address)}
    </div>`);
}

function RecipientSuggestions({ suggestions }) {
  return createComponent(Show, {
    get when() { return suggestions.groups().length > 0; },
    get children() {
      const panel = document.createElement("div");
      panel.className = "absolute inset-x-0 top-full z-50 mt-1 divide-y divide-zinc-800 overflow-y-auto overscroll-contain rounded-xl bg-zinc-900 pb-1 shadow-xl ring-1 ring-zinc-700";
      panel.addEventListener("mousedown", event => event.preventDefault());
      function resize() {
        const bottom = document.querySelector("[data-bottom-bar]")?.getBoundingClientRect().top ?? window.innerHeight;
        panel.style.maxHeight = `${Math.max(suggestionViewportHeight, bottom - panel.getBoundingClientRect().top - panelGap)}px`;
      }
      onMount(() => {
        resize();
        observeEvent(window, "resize", resize);
      });
      return renderView(panel, () => html`${suggestions.groups().map(group => html`<div>
        <div class="sticky top-0 z-1 flex h-7 items-center bg-zinc-900 px-3 text-xs font-medium text-zinc-400">${group.title}</div>
        ${group.rows.map(entry => suggestionRow(entry, suggestions))}
      </div>`)}`);
    },
  });
}

const RecipientField = createRecipientField({
  AddressTags, ResolvedAddress, Suggestions: RecipientSuggestions, Tooltip,
  isValidRecipient, recipientError, useNavigate, useSuggestions: useRecipientSuggestions,
});

export { RecipientField };
