import { t } from "../i18n/index.js";
import { iconElement } from "../components/icon.js";
import { dropdown, iconMenuItem } from "../components/dropdown.js";
import { balanceMask } from "../components/amount-display.js";
import { CompactNumber } from "../components/compact-number.js";
import { ShortAddress } from "../components/short-address.js";
import { Avatar } from "../components/wallet-avatar.js";
import { createComponent, createEffect, createMemo, createRenderEffect, createSignal, mergeProps, on as onDependencies, onMount } from "../runtime/solid-reactivity.js";
import { spread, style, use } from "../runtime/dom-properties.js";
import { KeystoneIcon, LedgerIcon } from "../hardware/device-icons.js";
import { html, nothing } from "../vendor/lit-html.js";
import { renderView, resolveView } from "../runtime/render-view.js";
import { useBlockExplorer, useModal, useSettings, useWallet, WalletClient, walletStorage } from "../runtime/wallet-environment.js";
import { mergeClasses } from "../vendor/classes.js";
import { useQuery } from "../vendor/query.js";
import { useNavigate } from "../vendor/router.js";
import { transformStyle as getTransform, createSortable as useDragItem, useDragDropContext as useSortState } from "../vendor/sortable.js";
import { WalletRoute } from "../wallet-routes.js";
import { createAccountTypeBadge } from "./account-type-badge.js";
import { SortableList } from "./sortable-list.js";

const AddressTags = createAccountTypeBadge({
  useWallet, LedgerIcon, KeystoneIcon, classes: mergeClasses,
});

function useCachedAccountBalances() {
  const query = useQuery(() => ({
    queryKey: ["account-balances"],
    queryFn: () => WalletClient.getCachedAccountBalances(),
    refetchInterval: 30_000,
  }));
  return { query };
}

function AccountMenu(props) {
  const navigate = useNavigate();
  const { updateUserSettings } = useSettings();
  const { accounts, refresh } = useWallet();
  const { openExplorer } = useBlockExplorer();
  const modal = useModal();
  const { address } = props.account;

  function confirmDeletion() {
    modal.confirm({
      title: t("Confirm Delete Wallet"),
      content: t("Are you sure you want to delete this wallet? This action cannot be undone. Make sure you have a suitable backup of your seed phrase or private key before proceeding!"),
      confirmText: t("Delete"),
      confirmStyle: "danger",
      async onConfirm() {
        await updateUserSettings({ type: "deleteAccount", address });
        await refresh();
      },
    });
  }

  const rename = iconMenuItem(t("Rename Wallet"), "i-tabler:edit", () => navigate(WalletRoute.ACCOUNTS_RENAME(address)));
  const explorer = iconMenuItem(t("View on Explorer"), "i-tabler:external-link", () => openExplorer({ type: "address", value: address }));
  const items = createMemo(() => {
    const actions = [rename];
    if (["standalone", "mnemonic"].includes(props.account.type)) {
      actions.push(iconMenuItem(t("Export Key/Seed"), "i-tabler:key", () => navigate(WalletRoute.ACCOUNTS_KEY(address))));
    }
    actions.push(explorer);
    if (accounts().length > 1) actions.push(iconMenuItem(t("Delete Wallet"), "i-tabler:trash-x", confirmDeletion, { danger: true }));
    return actions;
  });
  return dropdown({
    trigger: {
      label: t("Wallet actions"),
      class: "transition-100 h-full cursor-pointer px-4 text-zinc-500 hover:text-zinc-100",
      children: iconElement("i-tabler:dots-vertical"),
    },
    items,
  });
}

function accountHandle(dragItem, avatar) {
  const handle = document.createElement("button");
  handle.type = "button";
  handle.setAttribute("aria-label", t("Reorder wallet"));
  handle.className = "group transition-100 relative flex h-full cursor-move items-center px-4 text-zinc-50";
  handle.addEventListener("click", event => event.stopPropagation());
  spread(handle, mergeProps(() => dragItem.dragActivators), false, true);
  return renderView(handle, () => html`${resolveView(avatar)}
    <span class="i-tabler:arrows-move transition-100 absolute top-1/2 left-1/2 size-6 -translate-x-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100"></span>`);
}

function AccountRow(props) {
  const { settings } = useSettings();
  const { selectedAccount, switchAccount } = useWallet();
  const { address } = props.account;
  const dragItem = useDragItem(address);
  const [sortState] = useSortState() ?? [];
  const row = document.createElement("div");
  row.dataset.address = address;
  if (typeof dragItem.ref === "function") use(dragItem.ref, row);
  else dragItem.ref = row;
  createRenderEffect(previous => style(row, getTransform(dragItem.transform), previous));
  createRenderEffect(() => {
    const dragging = Boolean(sortState?.active.draggable);
    row.className = mergeClasses("group relative cursor-pointer w-full h-17 bg-zinc-900 rounded-xl flex items-center", {
      "ring-1 ring-primary-200": selectedAccount()?.address === address,
      "bg-zinc-800 duration-0 z-1": dragItem.isActiveDraggable,
      "transition-transform": dragging,
      "transition-colors duration-100 hover:bg-zinc-800/75": !dragging,
      "z-2": props.showSortingTip && !dragging,
    });
  });
  function select(event) {
    if (props.isPicker && event.detail > 1) return;
    if (props.isPicker || selectedAccount()?.address !== address) switchAccount(address);
  }
  row.addEventListener("click", select);
  const avatar = createComponent(Avatar, {
    id: address, class: props.isPicker ? "size-9" : "transition-100 size-9 group-hover:opacity-25",
  });
  const handle = props.isPicker ? html`<div class="flex h-full items-center px-4">${resolveView(avatar)}</div>`
    : accountHandle(dragItem, avatar);
  const tags = createComponent(AddressTags, { address, class: "shrink-0" });
  const copy = createComponent(ShortAddress, { address, copyOnTriggerClick: true, withCopyIcon: true });
  const menu = props.isPicker ? nothing : createComponent(AccountMenu, { get account() { return props.account; } });

  function balance() {
    if (!settings.showBalances) return html`<span class="text-sm text-zinc-500">${balanceMask}</span>`;
    const { tokens, defi } = props.balance ?? {};
    if (tokens === undefined || defi === undefined) return nothing;
    return resolveView(createComponent(CompactNumber, {
      class: "font-medium text-zinc-50", value: tokens + defi, type: "compact", prefix: "$", showZero: true,
    }));
  }
  return renderView(row, () => html`${handle}
    <div class="min-w-0 text-left">
      <div class="flex items-center"><button type="button" class="truncate font-semibold">${props.account.label}</button>${resolveView(tags)}</div>
      <div class="text-sm text-zinc-400">${resolveView(copy)}</div>
    </div>
    <div class="flex-1"></div>
    <div class="text-right ${props.isPicker ? "mr-4" : "mr-2"}">${balance()}</div>${resolveView(menu)}
    ${props.showSortingTip ? html`<wa-callout class="absolute top-16 left-0" @click=${event => event.stopPropagation()}>
      ${t("Drag the wallet icon to reorder the wallet")}
      <button type="button" aria-label=${t("Dismiss")} class="i-tabler:x size-4" @click=${props.onDismissSortingTip}></button>
    </wa-callout>` : nothing}`);
}

const sortingTipStorage = walletStorage.defineItem("local:sorting_tip_dismissed", { fallback: false });

function AccountList(props) {
  const { accounts, selectedAccount, updateAccountsOrder } = useWallet();
  const accountAddresses = createMemo(() => accounts().map(account => account.address));
  const [showSortingTip, setShowSortingTip] = createSignal(false);
  const { query: balancesQuery } = useCachedAccountBalances();
  let list;

  createEffect(onDependencies(accountAddresses, (addresses, previous) => {
    const initial = !previous?.length;
    if (!initial && !props.scrollToNewAccounts) return;
    const address = initial ? selectedAccount()?.address : addresses.findLast(item => !previous.includes(item));
    if (!address) return;
    list.querySelector(`[data-address="${address}"]`)?.scrollIntoView({
      block: "center", behavior: initial ? "instant" : "smooth",
    });
    if (!initial) props.onFollowed();
  }));

  onMount(() => {
    WalletClient.refreshAccountBalances().then(() => balancesQuery.refetch()).catch(error => {
      console.error("Failed to refresh account balances", error);
    });
  });
  onMount(async () => setShowSortingTip(!await sortingTipStorage.getValue()));

  function dismissSortingTip() {
    setShowSortingTip(false);
    sortingTipStorage.setValue(true);
  }

  return createComponent(SortableList, {
    get items() { return accounts(); },
    save: updateAccountsOrder,
    onDragStart() { if (showSortingTip()) dismissSortingTip(); },
    class: "space-y-2 pb-2",
    ref: element => { list = element; },
    children: (account, index) => createComponent(AccountRow, {
      account,
      get balance() { return balancesQuery.data?.balances[account.address]; },
      get showSortingTip() { return index() === 0 && showSortingTip() && !props.isPicker; },
      onDismissSortingTip: dismissSortingTip,
      get isPicker() { return props.isPicker; },
    }),
  });
}

export { AccountList, AddressTags, useCachedAccountBalances };
