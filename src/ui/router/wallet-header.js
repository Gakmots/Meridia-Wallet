import { isOpera } from "../../shared/browser-environment.js";
import { desktopElement } from "../desktop-portfolio.js";
import { dropdown, menuItem } from "../components/dropdown.js";
import { isScreenedRoute } from "../accounts/address-screening.js";
import { BlockedAddressNotice } from "../accounts/blocked-address-notice.js";
import { AddressTags } from "../accounts/wallet-account-list.js";
import { createPageHeader } from "../components/page-header.js";
import { ShortAddress } from "../components/short-address.js";
import { html, nothing } from "../vendor/lit-html.js";
import { renderView, resolveView } from "../runtime/render-view.js";
import { Avatar } from "../components/wallet-avatar.js";
import { createComponent, createMemo, For, Show } from "../runtime/solid-reactivity.js";
import { useViewModeSwitcher } from "../runtime/view-mode-switcher.js";
import { BrandMark, ChangelogPrompt, isExpandedWallet, useBack, useScreening, useSettings, useWallet } from "../runtime/wallet-environment.js";
import { useLocation, useNavigate } from "../vendor/router.js";
import { WalletRoute } from "../wallet-routes.js";
import { WalletLoadingScreen } from "./wallet-loading-screen.js";
import { createWalletScreenBoundary } from "./wallet-screen-boundary.js";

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
  const visibleAccount = createMemo(() => routesWithoutAccount.includes(location.pathname) ? undefined : selectedAccount());
  const showHeaderActions = createMemo(() => routesWithHeaderActions.includes(location.pathname)
    || sectionsWithHeaderActions.some(prefix => location.pathname.startsWith(prefix)));
  const canOpenAccounts = createMemo(() => showHeaderActions() || location.pathname.startsWith(WalletRoute.APPROVE_CONNECT));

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
  function actions() {
    return dropdown({
      trigger: {
        label: "Wallet menu",
        class: "transition-100 h-full shrink-0 cursor-pointer px-3 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-50",
        get disabled() { return !showHeaderActions(); },
        get classList() { return { hidden: !showHeaderActions() }; },
        get children() { return desktopElement("span", "i-tabler:dots-vertical size-5"); },
      },
      get items() {
        return createComponent(For, {
          get each() { return menuItems(); },
          children: ({ title, icon, onClick }) => menuItem({
            class: "flex w-full cursor-pointer items-center gap-3 rounded p-3 hover:bg-zinc-800",
            onSelect: onClick,
            children: [desktopElement("span", `${icon} size-5`), title],
          }),
        });
      },
    });
  }

  function accountControls(account) {
    const avatar = createComponent(Avatar, { get id() { return account().address; }, class: "size-6.5 shrink-0" });
    const copy = createComponent(ShortAddress, {
      get address() { return account().address; },
      iconOnly: true, copyOnTriggerClick: true, class: "ml-1 text-zinc-400",
    });
    const tags = createComponent(AddressTags, {
      get address() { return account().address; }, class: "mr--1 shrink-0",
    });
    const controls = document.createElement("div");
    controls.className = "flex h-full min-w-0 items-center pr-3" + (isExpandedWallet ? " desktop-nav-account" : "");
    return renderView(controls, () => {
      controls.hidden = isExpandedWallet && location.pathname === WalletRoute.HOME;
      return html`<button type="button" class="group flex h-full min-w-0 items-center pl-4"
          ?disabled=${!canOpenAccounts()} @click=${toggleAccountPicker}>
        ${resolveView(avatar)}<span class="truncate pl-3 font-semibold">${account().label}</span>
        ${canOpenAccounts() ? isSwitching()
          ? html`<wa-spinner label="Switching"></wa-spinner>`
          : html`<span class="i-tabler:chevron-down ml-1.5 size-5 shrink-0 text-zinc-500"></span>` : nothing}
      </button>${resolveView(copy)}${resolveView(tags)}`;
    });
  }

  const menu = actions();
  const account = createComponent(Show, {
    get when() { return visibleAccount(); },
    children: accountControls,
  });
  const header = document.createElement("nav");
  header.className = "ring-0.5 flex h-[3.25rem] items-center bg-zinc-900 ring-zinc-700" +
    (isExpandedWallet ? " meridia-desktop-nav" : "");
  return renderView(header, () => {
    header.inert = isSwitching();
    const portfolio = isExpandedWallet ? html`<button type="button" class="desktop-portfolio-link"
      aria-current=${location.pathname === WalletRoute.HOME ? "page" : nothing}
      @click=${() => navigate(WalletRoute.HOME)}>Portfolio</button>` : nothing;
    if (!visibleAccount()) return html`${portfolio}<div class="flex items-center gap-2">
      ${resolveView(createComponent(BrandMark, { class: "size-7" }))}<div class="font-semibold">Meridia Wallet</div>
    </div>`;
    return html`${portfolio}${resolveView(account)}<div class="flex-1"></div>
      <button type="button" aria-label="Search wallet" ?hidden=${!showHeaderActions()}
        class="transition-100 h-full shrink-0 cursor-pointer px-3 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-50"
        @click=${() => location.pathname === WalletRoute.SEARCH ? goBack() : navigate(WalletRoute.SEARCH)}>
        <div class="i-tabler:search size-5"></div>
      </button>${menu}`;
  });
};

const ScreenBoundary = createWalletScreenBoundary({
  useLocation, useWallet, useScreening, isScreenedRoute, expanded: isExpandedWallet,
  Loading: WalletLoadingScreen, Header: WalletHeader, BlockedAddress: BlockedAddressNotice, GlobalDialogs: ChangelogPrompt,
});

const PageHeader = createPageHeader(useBack);

export { PageHeader, ScreenBoundary };
