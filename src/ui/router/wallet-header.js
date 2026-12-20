import { isScreenedRoute } from "../accounts/address-screening.js";
import { BlockedAddressNotice } from "../accounts/blocked-address-notice.js";
import { AddressTags } from "../accounts/wallet-account-list.js";
import { createPageHeader } from "../components/page-header.js";
import { Tooltip } from "../components/tooltip.js";
import { Avatar } from "../components/wallet-avatar.js";
import { desktopElement } from "../desktop-portfolio.js";
import { classList, className, createComponent, createMemo, createRenderEffect, createSignal, delegateEvents, For, insert, isOpera, setAttribute, Show, template } from "../extension-messenger.js";
import { useClipboardFeedback } from "../runtime/clipboard-feedback.js";
import { useViewModeSwitcher } from "../runtime/view-mode-switcher.js";
import { BrandMark, ChangelogPrompt, isExpandedWallet, useBack, useScreening, useSettings, useWallet } from "../runtime/wallet-environment.js";
import { mergeClasses } from "../vendor/classes.js";
import { Menu } from "../vendor/overlay-primitives.js";
import { useLocation, useNavigate } from "../vendor/router.js";
import { WalletRoute } from "../wallet-routes.js";
import { WalletLoadingScreen } from "./wallet-loading-screen.js";
import { createWalletScreenBoundary } from "./wallet-screen-boundary.js";

const headerLayout = template('<nav class="ring-0.5 flex h-[3.25rem] items-center bg-zinc-900 ring-zinc-700">');

const brandLabel = template("<div class=\"flex items-center gap-2\"><div class=font-semibold>Meridia Wallet");

const accountChevron = template('<div class="transition-100 ml-1.5 size-5 shrink-0 text-zinc-500 group-hover:text-zinc-300">');

const accountButton = template('<button class="transition-100 group flex h-full min-w-0 items-center pr-3 pl-4"><div class="truncate pl-3 font-semibold">');

const headerSpacer = template("<div class=flex-1>");

const searchButton = template('<button class="transition-100 h-full shrink-0 cursor-pointer px-3 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-50"><div class="i-tabler:search size-5">');

const menuIcon = template('<div class="i-tabler:dots-vertical size-5">');

const copyAddressButton = template('<button class="mt-1 inline-flex max-w-[calc(100vw-2rem)] cursor-pointer items-center gap-1 rounded bg-zinc-700/50 px-1.5 py-1 text-xs break-all ring-1 ring-zinc-700 backdrop-blur"><div class=text-left></div><div class="size-4 flex-none">');

const actionButton = template("<button>");

const menuItemIcon = template("<div>");

const routesWithHeaderActions = [
  WalletRoute.HOME, WalletRoute.RECEIVE, WalletRoute.SEND, WalletRoute.SWAP, WalletRoute.PNL,
  WalletRoute.SEARCH, WalletRoute.TOKEN_RECLAIM
];
const sectionsWithHeaderActions = [
  WalletRoute.ORDERS, WalletRoute.SETTINGS, WalletRoute.ADDRESS_BOOK, WalletRoute.ACCOUNTS,
  WalletRoute.ASSETS(""), WalletRoute.NFT_DETAIL("")
];
const routesWithoutAccount = [WalletRoute.ONBOARD, WalletRoute.ROOT, WalletRoute.UNLOCK];

const WalletHeader = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const goBack = useBack();
  const { settings } = useSettings();
  const { selectedAccount, lock, openAccountPicker, dismissAccountPicker, isSwitching } = useWallet();
  const { useStandaloneMode, useSidepanelMode, usePopupMode } = useViewModeSwitcher();
  const { copyToClipboard, showCheckmark } = useClipboardFeedback();
  const [isCopyTooltipOpen, setCopyTooltipOpen] = createSignal(false);
  const visibleAccount = createMemo(() => routesWithoutAccount.includes(location.pathname) ? undefined : selectedAccount());
  const showHeaderActions = createMemo(() => routesWithHeaderActions.includes(location.pathname)
    || sectionsWithHeaderActions.some(prefix => location.pathname.startsWith(prefix)));
  const canOpenAccounts = createMemo(() => showHeaderActions() || location.pathname.startsWith(WalletRoute.APPROVE_CONNECT));

  function copyAccountAddress(event) {
    event.stopImmediatePropagation();
    const account = visibleAccount();
    if (account) copyToClipboard(account.address);
  }

  function toggleAccountPicker() {
    if (!canOpenAccounts()) return;
    if (location.pathname === WalletRoute.ACCOUNTS || location.pathname === WalletRoute.APPROVE_CONNECT_ACCOUNTS) {
      dismissAccountPicker();
    } else if (location.pathname.startsWith(WalletRoute.ACCOUNTS)) {
      goBack();
    } else {
      openAccountPicker();
    }
  }

  const menuItems = createMemo(() => [{
      title: "Settings",
      icon: "i-tabler:settings",
      onClick: () => {
        navigate(WalletRoute.SETTINGS);
      }
    }, ...(isOpera() ? [] : [settings.uiMode === "popup" ? {
      title: "Side Panel Mode",
      icon: "i-tabler:layout-sidebar-right",
      onClick: () => useSidepanelMode()
    } : {
      title: "Popup Mode",
      icon: "i-tabler:picture-in-picture-top",
      onClick: () => usePopupMode()
    }]), ...(!isExpandedWallet ? [{
      title: "Expand View",
      icon: "i-tabler:arrows-diagonal",
      onClick: () => useStandaloneMode()
    }] : []), {
      title: "Jupiter Sync",
      icon: "i-tabler:device-mobile-bolt",
      onClick: () => {
        useStandaloneMode(`${WalletRoute.ONBOARD}?type=jupiter-sync`);
      }
    }, {
      title: "Lock Wallet",
      icon: "i-tabler:lock-password",
      onClick: () => {
        lock();
      }
    }]);
  return (() => {
    var header = headerLayout();
    if (isExpandedWallet) {
      header.classList.add("meridia-desktop-nav");
      const portfolio = desktopElement("button", "desktop-portfolio-link", "Portfolio");
      portfolio.type = "button";
      portfolio.addEventListener("click", () => navigate(WalletRoute.HOME));
      createRenderEffect(() => setAttribute(portfolio, "aria-current", location.pathname === WalletRoute.HOME ? "page" : null));
      header.append(portfolio);
    }
    insert(header, createComponent(Show, {
      get when() {
        return visibleAccount();
      },
      get fallback() {
        return (() => {
          var brand = brandLabel(),
            brandText = brand.firstChild;
          insert(brand, createComponent(BrandMark, {
            class: "size-7 rounded-full"
          }), brandText);
          return brand;
        })();
      },
      children: account => [(() => {
        var accountControl = accountButton(),
          accountLabel = accountControl.firstChild;
        if (isExpandedWallet) {
          accountControl.classList.add("desktop-nav-account");
          createRenderEffect(() => { accountControl.hidden = location.pathname === WalletRoute.HOME; });
        }
        accountControl.$$click = toggleAccountPicker;
        insert(accountControl, createComponent(Avatar, {
          get id() {
            return account().address;
          },
          class: "size-6.5 shrink-0"
        }), accountLabel);
        insert(accountLabel, () => account().label);
        insert(accountControl, createComponent(Tooltip, {
          get content() {
            return (() => {
              var copyButton = copyAddressButton(),
                addressLabel = copyButton.firstChild,
                copyIcon = addressLabel.nextSibling;
              copyButton.$$click = event => copyAccountAddress(event);
              insert(addressLabel, () => account().address);
              createRenderEffect(event => classList(copyIcon, {
                "i-tabler:copy-check-filled": showCheckmark(),
                "i-tabler:copy": !showCheckmark()
              }, event));
              return copyButton;
            })();
          },
          get trigger() {
            return (() => {
              var copyButton = actionButton();
              copyButton.$$click = event => copyAccountAddress(event);
              createRenderEffect(() => className(copyButton, mergeClasses("size-4 transition-100 cursor-pointer ml-1", {
                "text-zinc-50": isCopyTooltipOpen(),
                "text-zinc-400": !isCopyTooltipOpen(),
                "i-tabler:copy-check-filled": showCheckmark(),
                "i-tabler:copy": !showCheckmark()
              })));
              return copyButton;
            })();
          },
          onOpenChange: setCopyTooltipOpen
        }), null);
        insert(accountControl, createComponent(AddressTags, {
          get address() {
            return account().address;
          },
          class: "mr--1 shrink-0"
        }), null);
        insert(accountControl, createComponent(Show, {
          get when() {
            return canOpenAccounts();
          },
          get children() {
            var chevron = accountChevron();
            createRenderEffect(previousClasses => classList(chevron, {
              "i-tabler:chevron-down": !isSwitching(),
              "i-tabler:loader-2 animate-spin": isSwitching()
            }, previousClasses));
            return chevron;
          }
        }), null);
        createRenderEffect(previousClasses => classList(accountControl, {
          "cursor-pointer hover:bg-zinc-800 hover:text-zinc-100": canOpenAccounts()
        }, previousClasses));
        return accountControl;
      })(), headerSpacer(), (() => {
        var searchControl = searchButton();
        if (isExpandedWallet) searchControl.setAttribute("aria-label", "Search wallet");
        searchControl.$$click = () => location.pathname === WalletRoute.SEARCH ? goBack() : navigate(WalletRoute.SEARCH);
        createRenderEffect(() => searchControl.classList.toggle("hidden", !showHeaderActions()));
        return searchControl;
      })(), createComponent(Menu.Root, {
        get children() {
          return [createComponent(Menu.Trigger, {
            "aria-label": isExpandedWallet ? "Wallet menu" : undefined,
            class: "transition-100 h-full shrink-0 cursor-pointer px-3 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-50",
            get classList() {
              return {
                hidden: !showHeaderActions()
              };
            },
            get disabled() {
              return !showHeaderActions();
            },
            get children() {
              return menuIcon();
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
                      onClick
                    }) => createComponent(Menu.Item, {
                      as: "button",
                      class: "flex w-full cursor-pointer items-center gap-3 rounded p-3 hover:bg-zinc-800",
                      onClick,
                      get children() {
                        return [(() => {
                          var itemIcon = menuItemIcon();
                          createRenderEffect(() => className(itemIcon, mergeClasses(icon, "size-5")));
                          return itemIcon;
                        })(), (() => {
                          var itemLabel = menuItemIcon();
                          insert(itemLabel, title);
                          return itemLabel;
                        })()];
                      }
                    })
                  });
                }
              });
            }
          })];
        }
      })]
    }), null);
    createRenderEffect(() => { header.inert = isSwitching(); });
    return header;
  })();
};

delegateEvents(["click"]);

const ScreenBoundary = createWalletScreenBoundary({
  useLocation, useWallet, useScreening, isScreenedRoute, expanded: isExpandedWallet,
  Loading: WalletLoadingScreen, Header: WalletHeader, BlockedAddress: BlockedAddressNotice, GlobalDialogs: ChangelogPrompt,
});

const PageHeader = createPageHeader(useBack);

export { PageHeader, ScreenBoundary };
