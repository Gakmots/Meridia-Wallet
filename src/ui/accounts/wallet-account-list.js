import { balanceMask } from "../components/amount-display.js";
import { CompactNumber } from "../components/compact-number.js";
import { ShortAddress } from "../components/short-address.js";
import { Avatar } from "../components/wallet-avatar.js";
import { classList, className, createComponent, createEffect, createMemo, createRenderEffect, createSignal, delegateEvents, For, insert, mergeProps, onDependencies, onMount, use as runtimeUse, setAttribute, Show, spread, style, template } from "../extension-messenger.js";
import { KeystoneIcon, LedgerIcon } from "../hardware/device-icons.js";
import { useClipboardFeedback } from "../runtime/clipboard-feedback.js";
import { useBlockExplorer, useModal, useSettings, useWallet, WalletClient, walletStorage } from "../runtime/wallet-environment.js";
import { mergeClasses } from "../vendor/classes.js";
import { Menu } from "../vendor/overlay-primitives.js";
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

const accountMenuIcon = template('<div class="i-tabler:dots-vertical size-5">');

const menuRowIcon = template("<div>");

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
  return createComponent(Menu.Root, {
    get children() {
      return [createComponent(Menu.Trigger, {
        class: "transition-100 h-full cursor-pointer px-4 text-zinc-500 hover:text-zinc-100",
        onClick: event => {
          event.stopImmediatePropagation();
        },
        get children() {
          return accountMenuIcon();
        }
      }), createComponent(Menu.Portal, {
        get children() {
          return createComponent(Menu.Content, {
            class: "z-100 rounded bg-zinc-900 text-base ring-1 ring-zinc-700",
            get children() {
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
                    return createComponent(Menu.Item, {
                      as: "button",
                      class: "flex w-full cursor-pointer items-center gap-3 rounded p-3 hover:bg-zinc-800",
                      classList: {
                        "text-red-500": title === "Delete Wallet"
                      },
                      onClick: event => {
                        event.stopImmediatePropagation();
                        onClick();
                      },
                      get children() {
                        return [(() => {
                          var itemIcon = menuRowIcon();
                          createRenderEffect(() => className(itemIcon, mergeClasses(icon, "size-5")));
                          return itemIcon;
                        })(), (() => {
                          var itemLabel = menuRowIcon();
                          insert(itemLabel, title);
                          return itemLabel;
                        })()];
                      }
                    });
                  }
                })
              });
            }
          });
        }
      })];
    }
  });
};

const sortingTipNotice = template('<div class="absolute top-16 left-0 flex w-fit cursor-auto items-center gap-2 rounded-md bg-zinc-800 px-3 py-2 text-sm ring-1 ring-zinc-600"><div class="absolute -top-2.5 left-6 size-0 border-r-10 border-b-10 border-l-10 border-r-transparent border-b-zinc-600 border-l-transparent"></div><div class="absolute -top-2 left-6 size-0 border-r-10 border-b-10 border-l-10 border-r-transparent border-b-zinc-800 border-l-transparent"></div><span class=text-zinc-200>Drag the wallet icon to reorder the wallet</span><button type=button class="i-tabler:x transition-100 size-4 shrink-0 cursor-pointer text-zinc-500 hover:text-zinc-50">');

const SortingTip = props => (() => {
  var notice = sortingTipNotice(),
    icon = notice.firstChild,
    heading = icon.nextSibling,
    description = heading.nextSibling,
    dismissButton = description.nextSibling;
  dismissButton.$$click = event => {
    event.stopPropagation();
    props.onDismiss();
  };
  return notice;
})();

delegateEvents(["click"]);

const sortingTipLayout = template('<button class="group transition-100 relative flex h-full cursor-move items-center px-4 text-zinc-50"><div class="i-tabler:arrows-move transition-100 absolute top-1/2 left-1/2 size-6 -translate-x-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100">');

const balanceContainer = template("<div>");

const accountRowLayout = template('<div><div class="min-w-0 text-left"><div class="flex items-center"><div class="truncate font-semibold"></div></div><button class="transition-100 flex flex-1 cursor-pointer items-center justify-center gap-1 text-sm text-zinc-400 hover:text-zinc-100"><div class=size-4></div></button></div><div class=flex-1>');

const accountAvatarContainer = template('<div class="flex h-full items-center px-4">');

const balanceMaskContainer = template('<span class="text-sm text-zinc-500">');

const AccountRow = props => {
  const {
      settings
    } = useSettings(),
    {
      selectedAccount,
      switchAccount
    } = useWallet(),
    dragItem = useDragItem(props.account.address),
    [sortState] = useSortState() ?? [],
    {
      copyToClipboard,
      showCheckmark
    } = useClipboardFeedback(),
    totalBalance = createMemo(() => {
      const {
        tokens: tokenBalance,
        defi: defiBalance
      } = props.balance ?? {};
      return tokenBalance === undefined || defiBalance === undefined ? undefined : tokenBalance + defiBalance;
    });
  async function selectAccount(address) {
    !props.isPicker && selectedAccount()?.address === address || (await switchAccount(address));
  }
  function copyAddress(event, address) {
    event.stopImmediatePropagation();
    copyToClipboard(address);
  }
  return (() => {
    var row = accountRowLayout(),
      identity = row.firstChild,
      accountText = identity.firstChild,
      label = accountText.firstChild,
      addressLine = accountText.nextSibling,
      copyIcon = addressLine.firstChild;

    row.$$click = event => {
      props.isPicker && event.detail > 1 || selectAccount(props.account.address);
    };
    var dragRef = dragItem.ref;
    typeof dragRef == "function" ? runtimeUse(dragRef, row) : dragItem.ref = row;
    insert(row, createComponent(Show, {
      get when() {
        return !props.isPicker;
      },
      get fallback() {
        return (() => {
          var avatar = accountAvatarContainer();
          insert(avatar, createComponent(Avatar, {
            get id() {
              return props.account.address;
            },
            class: "size-9"
          }));
          return avatar;
        })();
      },
      get children() {
        var tipAnchor = sortingTipLayout(),
          tipButton = tipAnchor.firstChild;
        tipAnchor.$$click = event => {
          event.stopPropagation();
        };
        spread(tipAnchor, mergeProps(() => dragItem.dragActivators), false, true);
        insert(tipAnchor, createComponent(Avatar, {
          get id() {
            return props.account.address;
          },
          class: "transition-100 size-9 group-hover:opacity-25"
        }), tipButton);
        return tipAnchor;
      }
    }), identity);
    insert(label, () => props.account.label);
    insert(accountText, createComponent(AddressTags, {
      get address() {
        return props.account.address;
      },
      class: "shrink-0"
    }), null);
    addressLine.$$click = event => copyAddress(event, props.account.address);
    insert(addressLine, createComponent(ShortAddress, {
      get address() {
        return props.account.address;
      }
    }), copyIcon);
    insert(row, createComponent(Show, {
      get when() {
        return !settings.showBalances || totalBalance() !== undefined;
      },
      get children() {
        var balance = balanceContainer();
        insert(balance, createComponent(Show, {
          get when() {
            return settings.showBalances;
          },
          get fallback() {
            return (() => {
              var maskedBalance = balanceMaskContainer();
              insert(maskedBalance, balanceMask);
              return maskedBalance;
            })();
          },
          get children() {
            return createComponent(CompactNumber, {
              class: "font-medium text-zinc-50",
              get value() {
                return totalBalance();
              },
              type: "compact",
              prefix: "$",
              showZero: true
            });
          }
        }));
        createRenderEffect(() => className(balance, mergeClasses("text-right", props.isPicker ? "mr-4" : "mr-2")));
        return balance;
      }
    }), null);
    insert(row, createComponent(Show, {
      get when() {
        return !props.isPicker;
      },
      get children() {
        return createComponent(AccountMenu, {
          get account() {
            return props.account;
          }
        });
      }
    }), null);
    insert(row, createComponent(Show, {
      get when() {
        return props.showSortingTip;
      },
      get children() {
        return createComponent(SortingTip, {
          get onDismiss() {
            return props.onDismissSortingTip;
          }
        });
      }
    }), null);
    createRenderEffect(previous => {
      var classes = mergeClasses("group relative cursor-pointer w-full h-17 bg-zinc-900 rounded-xl flex items-center", {
          "ring-1 ring-primary-200": selectedAccount()?.address === props.account.address,
          "bg-zinc-800 duration-0 z-1": dragItem.isActiveDraggable,
          "transition-transform": !!sortState?.active.draggable,
          "transition-colors duration-100 hover:bg-zinc-800/75": !sortState?.active.draggable,
          "z-2": props.showSortingTip && !sortState?.active.draggable
        }),
        address = props.account.address,
        transform = getTransform(dragItem.transform),
        copyIconClasses = {
          "i-tabler:copy-check-filled": showCheckmark(),
          "i-tabler:copy": !showCheckmark()
        };
      classes !== previous.e && className(row, previous.e = classes);
      address !== previous.t && setAttribute(row, "data-address", previous.t = address);
      previous.a = style(row, transform, previous.a);
      previous.o = classList(copyIcon, copyIconClasses, previous.o);
      return previous;
    }, {
      e: undefined,
      t: undefined,
      a: undefined,
      o: undefined
    });
    return row;
  })();
};

delegateEvents(["click"]);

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
