import { batch, createEffect, createMemo, createSignal, onCleanup, onMount } from "./solid-reactivity.js";
import { createFeatureContext } from "./feature-context.js";
import { WalletRoute, validExpandedRoute } from "../wallet-routes.js";
import { canOpenWalletRoute, routeForWalletChange } from "../router/session-navigation.js";

export const walletStates = { CLEAN: "CLEAN", LOCKED: "LOCKED", UNLOCKED: "UNLOCKED" };

export function createWalletSession({
  client, useBack, useLocation, useNavigate, useSearchParams, useSettings, useSearchSettings, useMetrics,
  viewMode, openOnboarding, takeTickerIntent, isExtensionUrl,
}) {
  return createFeatureContext("Wallet", () => {
    const location = useLocation();
    const navigate = useNavigate();
    const back = useBack();
    const [search] = useSearchParams();
    const { updateUserSettings, refresh: refreshSettings, localSelectedAddress, setLocalSelectedAddress } = useSettings();
    const { refresh: refreshSearchSettings } = useSearchSettings();
    const { recordOpen } = useMetrics();
    const [isReady, setReady] = createSignal(false);
    const [accounts, setAccounts] = createSignal([]);
    const selectedAccount = createMemo(() => accounts().find(account => account.address === localSelectedAddress()));
    const selectedAddress = () => selectedAccount()?.address ?? "";
    const currentRoute = () => location.pathname + location.search;
    const [switching, setSwitching] = createSignal();
    const [returningTo, setReturningTo] = createSignal();
    const isSwitching = () => switching() !== undefined;
    let pickerOrigin;

    const restoredPage = createMemo(() => {
      const origin = returningTo();
      if (!origin) return;
      const changed = origin.account !== selectedAddress();
      const path = changed ? routeForWalletChange(origin.path, selectedAddress()) : origin.path;
      if (currentRoute() !== origin.path && currentRoute() !== path) return;
      const state = changed ? undefined : origin.state;
      return { path, state, arrived: currentRoute() === path && location.state === state };
    });

    function isRestoringAccountPage() {
      const page = restoredPage();
      return !!page && (switching() === "saving" || !page.arrived);
    }

    createEffect(() => {
      const path = currentRoute();
      if (location.pathname === WalletRoute.ACCOUNTS) {
        if (pickerOrigin?.picker === path) setReturningTo(pickerOrigin);
        return;
      }
      if (switching() === "returning") setSwitching(undefined);
      const origin = returningTo();
      if (origin) {
        const page = restoredPage();
        if (!page || switching() === "saving") return;
        if (!page.arrived) {
          navigate(page.path, { replace: true, state: page.state });
          return;
        }
      } else if (!pickerOrigin || location.pathname !== pickerOrigin.path.split("?")[0]) {
        return;
      }
      pickerOrigin = { ...(origin ?? pickerOrigin), path, state: location.state, account: selectedAddress() };
      setReturningTo(undefined);
    });

    let afterUnlock = null;
    let refreshId = 0;
    let useRemoteSelection = false;
    let latestRefresh;
    let unlocking = false;

    function refresh(preferRemoteSelection = false) {
      latestRefresh = loadWallet(preferRemoteSelection);
      return latestRefresh;
    }

    async function loadWallet(preferRemoteSelection) {
      const id = ++refreshId;
      useRemoteSelection ||= preferRemoteSelection;
      const previousAddress = localSelectedAddress();
      const [{ accounts: updatedAccounts, selectedAddress: remoteAddress }, { state }] = await Promise.all([
        client.getAccounts(), client.getWalletState(),
      ]);
      if (id !== refreshId) return latestRefresh.catch(() => state);
      const followRemote = useRemoteSelection && localSelectedAddress() === previousAddress;
      useRemoteSelection = false;
      batch(() => {
        setAccounts(updatedAccounts);
        if (followRemote || !updatedAccounts.some(account => account.address === localSelectedAddress())) {
          setLocalSelectedAddress(remoteAddress);
        }
        if (!isReady() || state !== walletStates.LOCKED || location.pathname === WalletRoute.UNLOCK) return;
        if (location.pathname.startsWith("/approve/")) {
          const path = location.pathname === WalletRoute.APPROVE_CONNECT_ACCOUNTS ? WalletRoute.APPROVE_CONNECT : location.pathname;
          afterUnlock = path + location.search;
          navigate(WalletRoute.UNLOCK + "?approval");
        } else {
          navigate(WalletRoute.UNLOCK);
        }
      });
      return state;
    }

    const onFocus = () => refresh();
    window.addEventListener("focus", onFocus);
    const refreshTimer = setInterval(() => refresh(), 60_000);
    onCleanup(() => {
      window.removeEventListener("focus", onFocus);
      clearInterval(refreshTimer);
    });

    let connectionRequest;
    let followAfterApproval = false;
    createEffect(() => {
      if (location.pathname === WalletRoute.APPROVE_CONNECT && search.id && search.id !== connectionRequest) {
        connectionRequest = search.id;
        if (typeof search.account === "string") setLocalSelectedAddress(search.account);
      }
      if (followAfterApproval && !location.pathname.startsWith("/approve/") && location.pathname !== WalletRoute.UNLOCK) {
        followAfterApproval = false;
        void refresh(true).catch(error => console.error("Failed to follow the wallet after approval", error));
      }
    });
    client.onAccountListChanged(async followAddress => {
      try {
        const inApproval = location.pathname.startsWith("/approve/") || !!afterUnlock;
        if (followAddress && inApproval) followAfterApproval = true;
        await refresh(!!followAddress && !inApproval);
      } catch (error) {
        console.error("Failed to refresh after an account list change", error);
      }
    });
    client.onWalletLockStateChanged(async () => {
      try {
        if (await refresh() === walletStates.UNLOCKED && location.pathname === WalletRoute.UNLOCK && !unlocking && search.id === undefined) {
          await finishUnlock();
        }
      } catch (error) {
        console.error("Failed to follow a lock state change", error);
      }
    });
    client.onApprovalCompleted(id => {
      if (new URLSearchParams(afterUnlock?.split("?")[1]).get("id") === id) afterUnlock = null;
    });

    async function finishUnlock() {
      const [, , state] = await Promise.all([refreshSettings(), refreshSearchSettings(), refresh()]);
      if (await latestRefresh.catch(() => state) !== walletStates.UNLOCKED) return;
      const destination = afterUnlock;
      afterUnlock = null;
      if (location.pathname !== WalletRoute.UNLOCK) return;
      goHome(destination);
    }

    function goHome(then) {
      navigate(WalletRoute.HOME, { replace: true });
      if (then) requestAnimationFrame(() => navigate(then));
    }

    async function unlock(request, beforeRedirect) {
      unlocking = true;
      try {
        await client.unlock(request);
        try {
          await beforeRedirect?.();
        } catch (error) {
          console.error("Pre-redirect step after unlock failed", error);
        }
        await finishUnlock();
      } finally {
        unlocking = false;
      }
    }

    async function unlockWithPasskey(request) {
      unlocking = true;
      try {
        await client.unlockWithPasskey(request);
        await finishUnlock();
      } finally {
        unlocking = false;
      }
    }

    async function lock() {
      await client.lock();
      await refresh();
    }

    async function importWallet(request) {
      const imported = await client.import(request);
      await refresh();
      return imported;
    }

    async function updateAccountsOrder(addresses) {
      try {
        await updateUserSettings({ type: "setAccountsOrder", addresses });
      } catch (error) {
        console.error("Failed to reorder wallets", addresses, error);
      }
      await refresh();
    }

    function openAccountPicker() {
      setReturningTo(undefined);
      pickerOrigin = undefined;
      if (location.pathname === WalletRoute.APPROVE_CONNECT) {
        navigate(WalletRoute.APPROVE_CONNECT_ACCOUNTS + location.search);
        return;
      }
      const path = currentRoute();
      const account = selectedAddress();
      const picker = WalletRoute.ACCOUNTS + "?" + new URLSearchParams({ from: path, fromAccount: account });
      pickerOrigin = { picker, path, state: location.state, account };
      navigate(picker);
    }

    function leaveAccountPicker(address) {
      if (location.pathname === WalletRoute.APPROVE_CONNECT_ACCOUNTS) {
        back();
        return;
      }
      if (pickerOrigin?.picker === currentRoute()) {
        setSwitching("returning");
        navigate(-1);
        return;
      }
      const from = search.from ?? WalletRoute.HOME;
      const account = address ?? selectedAddress();
      const changed = address !== undefined || !!search.fromAccount && search.fromAccount !== account;
      navigate(changed ? routeForWalletChange(from, account) : from, { replace: true });
    }

    async function saveSelection(address, approvalId) {
      setSwitching("saving");
      try {
        await updateUserSettings({ type: "setSelectedAccount", address, approvalId });
      } finally {
        setSwitching(undefined);
      }
    }

    async function selectPortfolioAccount(address) {
      if (isSwitching() || location.pathname !== WalletRoute.HOME || address === selectedAddress()) return;
      await saveSelection(address);
    }

    async function switchAccount(address) {
      if (isSwitching() || ![WalletRoute.ACCOUNTS, WalletRoute.APPROVE_CONNECT_ACCOUNTS].includes(location.pathname)) return;
      const path = currentRoute();
      await saveSelection(address, location.pathname === WalletRoute.APPROVE_CONNECT_ACCOUNTS ? search.id : undefined);
      if (currentRoute() === path) leaveAccountPicker(address);
    }

    function reportOpen(mode, intent) {
      const origin = new URLSearchParams(location.search).get("origin");
      if (origin) {
        if (!isExtensionUrl(origin)) recordOpen("dapp");
      } else {
        recordOpen(intent !== null ? "ticker" : mode.context === "window" ? "other" : "toolbar");
      }
    }

    function startLocked(mode, intent) {
      if (location.pathname === WalletRoute.UNLOCK) return;
      if (mode.expanded) {
        afterUnlock = validExpandedRoute(location.pathname) ? currentRoute() : WalletRoute.HOME;
        navigate(WalletRoute.UNLOCK + "?fresh", { replace: true });
      } else {
        afterUnlock = intent || (location.pathname === WalletRoute.ROOT ? WalletRoute.HOME : currentRoute());
        const query = location.pathname.startsWith("/approve/") ? "?fresh&approval" : "?fresh";
        navigate(WalletRoute.UNLOCK + query, { replace: true });
      }
    }

    onMount(async () => {
      const mode = viewMode();
      const intent = mode.popup ? await takeTickerIntent() : null;
      reportOpen(mode, intent);
      const { state } = await client.getWalletState();
      if (state === walletStates.CLEAN && location.pathname !== WalletRoute.ONBOARD) {
        if (mode.expanded) navigate(WalletRoute.ONBOARD, { replace: true });
        else await openOnboarding();
      } else if (state === walletStates.LOCKED) {
        startLocked(mode, intent);
      } else if (state === walletStates.UNLOCKED) {
        await Promise.all([refreshSettings(), refreshSearchSettings(), refresh()]);
        if (mode.expanded) {
          if (!validExpandedRoute(location.pathname)) goHome();
        } else if (intent || !canOpenWalletRoute(location.pathname)) goHome(intent);
      }

      if (mode.sidePanel) {
        client.onTickerNavigationIntentReady(async path => {
          const { state } = await client.getWalletState();
          if (state === walletStates.UNLOCKED) goHome(path);
          else afterUnlock = path;
        });
      }

      requestAnimationFrame(() => {
        setReady(true);
        refresh();
      });
    });

    return {
      isReady, refresh, importWallet, unlock, unlockWithPasskey, lock, accounts, updateAccountsOrder, selectedAccount, openAccountPicker,
      dismissAccountPicker: () => { if (!isSwitching()) leaveAccountPicker(); },
      switchAccount, selectPortfolioAccount, isSwitching, isRestoringAccountPage,
    };
  });
}
