import { dropdown, menuItem } from "../components/dropdown.js";
import { balanceMask } from "../components/amount-display.js";
import { CompactNumber } from "../components/compact-number.js";
import { ShortAddress } from "../components/short-address.js";
import { Avatar } from "../components/wallet-avatar.js";
import { createComponent, createEffect, createMemo, createRenderEffect, createSignal, For, mergeProps, on as onDependencies, onMount, Show } from "../runtime/solid-reactivity.js";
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
  useWallet, LedgerIcon: props => LedgerIcon(props), KeystoneIcon: props => KeystoneIcon(props), classes: mergeClasses,
});

const useCachedAccountBalances = () => ({
    query: useQuery(() => ({
      queryKey: ["account-balances"],
      queryFn: async () => WalletClient.getCachedAccountBalances(),
      refetchInterval: 3e4
    }))
  });

function iconElement(name) {
  const icon = document.createElement("span");
  icon.className = `${name} size-5`;
  return icon;
}

const AccountMenu = props => {
  const navigate = useNavigate(),
    {
      updateUserSettings
    } = useSettings(),
    {
      accounts,
      refresh
    } = useWallet(),
    {
      openExplorer
    } = useBlockExplorer(),
    modal = useModal(),
    menuItems = createMemo(() => [{
      title: "Rename Wallet",
      icon: "i-tabler:edit",
      onClick: () => {
        navigate(WalletRoute.ACCOUNTS_RENAME(props.account.address));
      }
    }, {
      title: "Export Key/Seed",
      icon: "i-tabler:key",
      onClick: () => {
        navigate(WalletRoute.ACCOUNTS_KEY(props.account.address));
      },
      isHidden: props.account.type !== "standalone" && props.account.type !== "mnemonic"
    }, {
      title: "View on Explorer",
      icon: "i-tabler:external-link",
      onClick: () => {
        openExplorer({
          type: "address",
          value: props.account.address
        });
      }
    }, {
      title: "Delete Wallet",
      icon: "i-tabler:trash-x",
      onClick: () => {
        modal.confirm({
          title: "Confirm Delete Wallet",
          content: "Are you sure you want to delete this wallet? This action cannot be undone. Make sure you have a suitable backup of your seed phrase or private key before proceeding!",
          confirmText: "Delete",
          confirmStyle: "danger",
          onConfirm: async () => {
            await updateUserSettings({
              type: "deleteAccount",
              address: props.account.address
            });
            await refresh();
          }
        });
      },
      isHidden: accounts().length === 1
    }]);
  return dropdown({
    trigger: {
      label: "Wallet actions",
      class: "transition-100 h-full cursor-pointer px-4 text-zinc-500 hover:text-zinc-100",
      get children() {
        return iconElement("i-tabler:dots-vertical");
      }
    },
    get items() {
      return createComponent(For, {
        get each() {
          return menuItems();
        },
        children: ({
          title,
          icon,
          onClick,
          isHidden
        }) => createComponent(Show, {
          when: !isHidden,
          get children() {
            return menuItem({
              class: "flex w-full cursor-pointer items-center gap-3 rounded p-3 hover:bg-zinc-800",
              classList: {
                "text-red-500": title === "Delete Wallet"
              },
              onSelect: onClick,
              children: [iconElement(icon), title],
            });
          }
        })
      });
    },
  });
};

function accountHandle(dragItem, avatar) {
  const handle = document.createElement("button");
  handle.type = "button";
  handle.setAttribute("aria-label", "Reorder wallet");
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
      Drag the wallet icon to reorder the wallet
      <button type="button" aria-label="Dismiss" class="i-tabler:x size-4" @click=${props.onDismissSortingTip}></button>
    </wa-callout>` : nothing}`);
}

const sortingTipStorage = walletStorage.defineItem("local:sorting_tip_dismissed", {
    fallback: false
  });

const AccountList = props => {
    const {
        accounts,
        selectedAccount,
        updateAccountsOrder
      } = useWallet(),
      accountAddresses = createMemo(() => accounts().map(account => account.address)),
      [showSortingTip, setShowSortingTip] = createSignal(false),
      {
        query: balancesQuery
      } = useCachedAccountBalances();
    let list;
    createEffect(onDependencies(accountAddresses, (addresses, previousAddresses) => {
      const isInitialList = !previousAddresses?.length,
        scrollToAddress = isInitialList ? selectedAccount()?.address : props.scrollToNewAccounts && addresses.findLast(address => !previousAddresses.includes(address));
      scrollToAddress && (list.querySelector(`[data-address="${scrollToAddress}"]`)?.scrollIntoView({
        block: "center",
        behavior: isInitialList ? "instant" : "smooth"
      }), isInitialList || props.onFollowed());
    }));
    onMount(() => {
      WalletClient.refreshAccountBalances().then(() => balancesQuery.refetch()).catch(error => {
        console.error("Failed to refresh account balances", error);
      });
    });
    onMount(async () => {
      const hasDismissedTip = await sortingTipStorage.getValue();
      setShowSortingTip(!hasDismissedTip);
    });
    function dismissSortingTip() {
      setShowSortingTip(false);
      sortingTipStorage.setValue(true);
    }
    return createComponent(SortableList, {
      get items() {
        return accounts();
      },
      save: updateAccountsOrder,
      onDragStart: () => {
        showSortingTip() && dismissSortingTip();
      },
      class: "space-y-2 pb-2",
      ref: listElement => list = listElement,
      children: (account, index) => createComponent(AccountRow, {
        account,
        get balance() {
          return balancesQuery.data?.balances[account.address];
        },
        get showSortingTip() {
          return index() === 0 && showSortingTip() && !props.isPicker;
        },
        onDismissSortingTip: () => dismissSortingTip(),
        get isPicker() {
          return props.isPicker;
        }
      })
    });
  };

export { AccountList, AddressTags, useCachedAccountBalances };
