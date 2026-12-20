import { ScrollArea } from "../components/scroll-area.js";
import { ShortAddress } from "../components/short-address.js";
import { Avatar } from "../components/wallet-avatar.js";
import { For, Show, createComponent, createRenderEffect } from "../runtime/solid-reactivity.js";
import { delegateEvents, insert, template } from "../runtime/wallet-dom.js";
import { transactionTools, transactionValidator } from "../runtime/wallet-data.js";
import { AddressFlaggedError, prefetchScreening, screenAddresses, useModal, useSettings, useWallet, WalletClient } from "../runtime/wallet-environment.js";
import { OnboardingHeading, useOnboarding } from "./onboarding-context.js";
import { OnboardingStep } from "./setup-state.js";
import { useSyncImportState } from "./sync-import-state.js";
import { SyncQr } from "./sync-qr.js";
import { createSyncSigningKeyFactory } from "./sync-signing-key.js";

const createSyncSigningKey = createSyncSigningKeyFactory({ transactionValidator, transactionTools });
const card = template('<div class="w-full space-y-3 rounded-xl bg-zinc-900 p-6"></div>');
const passwordForm = template('<form class="space-y-3"><p class="leading-tight text-zinc-400">Secure your wallet before connecting to Jupiter Mobile.</p><div><label class="text-xs font-medium text-zinc-400 uppercase">Enter Password</label><input class="focus:ring-primary-200 transition-100 w-full rounded-xl bg-zinc-950 p-3 ring-1 ring-zinc-800 outline-none" type="password" name="password-input" placeholder="At least 6 characters" minlength="6"></div><div><label class="text-xs font-medium text-zinc-400 uppercase">Confirm Password</label><input class="focus:ring-primary-200 transition-100 w-full rounded-xl bg-zinc-950 p-3 ring-1 ring-zinc-800 outline-none" type="password" name="confirm-password-input" placeholder="Re-enter your password" minlength="6"></div><button class="transition-100 bg-primary-200 active:bg-primary-200/80 w-full cursor-pointer rounded-xl p-2.5 font-semibold text-zinc-950">Continue</button></form>');
const rejectedList = template('<div class="space-y-2 rounded-xl bg-zinc-800 p-3 text-sm text-zinc-300"><p></p><ul class="list-inside list-disc"></ul></div>');
const reviewForm = template('<form class="space-y-3"><p class="leading-tight text-zinc-400"></p></form>');
const retryButton = template('<button type="button" class="transition-100 bg-primary-200 active:bg-primary-200/80 h-10.5 w-full cursor-pointer rounded-xl font-semibold text-zinc-950">Start a new sync</button>');
const submitButton = template('<button class="transition-100 w-full rounded-xl p-2.5 font-semibold disabled:cursor-not-allowed disabled:opacity-50"></button>');
const walletRow = template('<div class="flex h-16 items-center gap-3 rounded-xl bg-zinc-800 px-4"><div class="space-y--0.5 flex min-w-0 flex-col"><div class="truncate font-semibold"></div></div></div>');

function showWallet(account) {
  const row = walletRow();
  const details = row.firstElementChild;
  insert(row, createComponent(Avatar, { get id() { return account.address; }, class: "size-9 shrink-0" }), details);
  insert(details.firstElementChild, () => account.label);
  insert(details, createComponent(ShortAddress, {
    class: "font-normal text-zinc-400", get address() { return account.address; },
  }), null);
  return row;
}

export function JupiterSyncImport() {
  const { goBack, qrPayload, reviewedAccounts, importing, rejections, disconnected, hasPassword, saveAccounts, confirmPassword } = useSyncImportState({
    WalletClient, AddressFlaggedError, createSyncSigningKey, screenAddresses, prefetchScreening,
    useOnboarding, useWallet, useSettings, useModal,
  });
  delegateEvents(["click"]);

  function disconnectionNotice() {
    const notice = document.createElement("p");
    notice.className = "rounded-xl bg-zinc-800 p-3 text-sm text-zinc-300";
    insert(notice, () => {
      const canImport = (reviewedAccounts()?.length ?? 0) > 0;
      return "The connection closed. " + (canImport ? "You can still import the wallets listed below. " : "")
        + "To sync again, go back and scan a new QR code.";
    });
    return notice;
  }

  function rejectionNotice(accounts) {
    const panel = rejectedList();
    const [summary, list] = panel.children;
    insert(summary, () => {
      const count = rejections().length;
      const valid = accounts().length > 0 ? "Only the valid wallets listed below will be saved. " : "";
      return `${count} ${count > 1 ? "wallets" : "wallet"} cannot be imported. ${valid}Correct the issues on your phone and sync again.`;
    });
    insert(list, createComponent(For, {
      get each() { return rejections(); },
      children(rejection) {
        const item = document.createElement("li");
        insert(item, () => `Wallet ${rejection.index + 1}: ${rejection.reason}`);
        return item;
      },
    }));
    return panel;
  }

  function reviewAccounts(accounts) {
    const form = reviewForm();
    form.addEventListener("submit", saveAccounts);
    insert(form.firstElementChild, () => accounts().length > 0
      ? "Review the wallets received from your phone before importing them."
      : "No new wallets can be imported from this sync.");
    insert(form, createComponent(Show, {
      get when() { return rejections().length > 0; },
      get children() { return rejectionNotice(accounts); },
    }), null);
    insert(form, createComponent(Show, {
      get when() { return accounts().length > 0; },
      get fallback() {
        const button = retryButton();
        button.$$click = () => goBack();
        return button;
      },
      get children() {
        const list = createComponent(ScrollArea, {
          class: "max-h-40vh space-y-2",
          get children() { return createComponent(For, { get each() { return accounts(); }, children: showWallet }); },
        });
        const button = submitButton();
        const buttonClass = button.className;
        insert(button, () => {
          if (importing()) return "Importing...";
          const count = accounts().length;
          return `Import ${count} ${rejections().length > 0 ? "valid " : ""}${count === 1 ? "wallet" : "wallets"}`;
        });
        createRenderEffect(() => {
          const saving = importing();
          button.className = buttonClass + " " + (saving ? "cursor-wait bg-zinc-700" : "cursor-pointer active:bg-primary-200/80 bg-primary-200 text-zinc-950");
          button.disabled = saving;
        });
        return [list, button];
      },
    }), null);
    return form;
  }

  const container = card();
  insert(container, createComponent(OnboardingHeading, {
    get title() { return hasPassword() ? "Mobile to Desktop" : "Secure Your Wallet"; },
    previousStep: OnboardingStep.JUPITER_SYNC_TYPE,
    get disabled() { return importing(); },
  }), null);
  insert(container, createComponent(Show, {
    get when() { return disconnected(); },
    get children() { return disconnectionNotice(); },
  }), null);
  insert(container, createComponent(Show, {
    get when() { return hasPassword(); },
    get fallback() {
      const form = passwordForm();
      form.addEventListener("submit", confirmPassword);
      return form;
    },
    get children() {
      return createComponent(Show, {
        get when() { return reviewedAccounts(); },
        get fallback() {
          return createComponent(Show, {
            get when() { return !disconnected(); },
            get children() { return SyncQr({ readPayload: qrPayload, direction: "Mobile to Desktop" }); },
          });
        },
        children: reviewAccounts,
      });
    },
  }), null);
  return container;
}
