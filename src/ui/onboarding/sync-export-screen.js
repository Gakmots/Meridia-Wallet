import { ScrollArea } from "../components/scroll-area.js";
import { ShortAddress } from "../components/short-address.js";
import { Avatar } from "../components/wallet-avatar.js";
import { For, Match, Show, Switch, createComponent, createRenderEffect } from "../runtime/solid-reactivity.js";
import { delegateEvents, insert, template } from "../runtime/wallet-dom.js";
import { useModal, useWallet, WalletClient } from "../runtime/wallet-environment.js";
import { OnboardingHeading, useOnboarding } from "./onboarding-context.js";
import { OnboardingStep } from "./setup-state.js";
import { syncExportViews, useSyncExportState } from "./sync-export-state.js";
import { SyncQr } from "./sync-qr.js";

const exportInstructions = template('<p class="leading-tight text-zinc-400">Choose which wallets to export (Hardware wallets cannot be synced):</p>');
const continueButton = template('<button class="transition-100 w-full rounded-xl p-2.5 font-semibold">Continue</button>');
const passwordForm = template('<form class="space-y-2"><input class="focus:ring-primary-200 transition-100 w-full rounded-xl bg-zinc-800 px-3.5 py-2.5 ring-1 ring-zinc-700 outline-none" placeholder="Confirm password to export" type="password" id="password-input" name="password-input"><button class="transition-100 w-full rounded-xl p-2.5 font-semibold" type="submit"></button></form>');
const card = template('<div class="w-full space-y-3 rounded-xl bg-zinc-900 p-6"></div>');
const noWallets = template('<div class="flex h-48 items-center justify-center rounded-xl bg-zinc-800 text-sm font-semibold tracking-wider text-zinc-400">NO VALID WALLETS FOUND</div>');
const walletRow = template('<button class="flex h-16 w-full cursor-pointer items-center gap-3 rounded-xl bg-zinc-800 px-4 font-medium hover:bg-zinc-700/60"><div class="space-y--0.5 min-w-0 flex-1 text-left"><div class="truncate font-semibold"></div></div><div class="size-6 shrink-0"></div></button>');
const primaryButton = "cursor-pointer bg-primary-200 active:bg-primary-200/80 text-zinc-950";

function walletChoice(account, toggle) {
  const row = walletRow();
  const [details, checkbox] = row.children;
  row.$$click = toggle;
  insert(row, createComponent(Avatar, { get id() { return account.address; }, class: "size-9 shrink-0" }), details);
  insert(details.firstElementChild, () => account.label);
  insert(details, createComponent(ShortAddress, {
    class: "font-normal text-zinc-400", get address() { return account.address; },
  }), null);
  createRenderEffect(() => {
    checkbox.className = "size-6 shrink-0 " + (account.isSelected
      ? "i-tabler:square-check-filled bg-primary-200" : "i-tabler:square bg-zinc-600");
  });
  return row;
}

export function JupiterSyncExport() {
  const { view, exportable, setExportable, selectedCount, qrPayload, start, confirm } = useSyncExportState({
    WalletClient, useWallet, useModal, useOnboarding,
  });
  delegateEvents(["click"]);

  function chooseWallets() {
    const list = createComponent(ScrollArea, {
      class: "max-h-40vh space-y-2",
      get children() {
        return createComponent(Show, {
          get when() { return exportable.length > 0; },
          get fallback() { return noWallets(); },
          get children() {
            return createComponent(For, {
              each: exportable,
              children: (account, index) => walletChoice(account, () => setExportable(index(), "isSelected", !account.isSelected)),
            });
          },
        });
      },
    });
    const button = continueButton();
    const buttonClass = button.className;
    button.$$click = () => start();
    createRenderEffect(() => {
      const count = selectedCount();
      button.className = buttonClass + " " + (count === 0 ? "cursor-not-allowed bg-zinc-700 text-zinc-400" : primaryButton);
      button.disabled = count === 0;
    });
    return [exportInstructions(), list, button];
  }

  function requestPassword() {
    const description = document.createElement("div");
    description.className = "leading-tight";
    insert(description, () => {
      const count = selectedCount();
      const noun = count > 1 ? "wallets" : "wallet";
      return `You are exporting ${count} ${noun} to Jupiter Mobile. Please confirm your password to complete the sync.`;
    });
    const form = passwordForm();
    const button = form.lastElementChild;
    const buttonClass = button.className;
    form.addEventListener("submit", confirm);
    insert(button, () => view() === syncExportViews.CONFIRMATION ? "Export" : "Exporting...");
    createRenderEffect(() => {
      const exporting = view() === syncExportViews.CONFIRMATION_EXPORTING;
      button.className = buttonClass + " " + (exporting ? "cursor-wait bg-zinc-700 text-zinc-400" : primaryButton);
      button.disabled = exporting;
    });
    return [description, form];
  }

  const container = card();
  insert(container, createComponent(OnboardingHeading, {
    title: "Desktop to Mobile", previousStep: OnboardingStep.JUPITER_SYNC_TYPE,
  }), null);
  insert(container, createComponent(Switch, {
    get children() {
      return [
        createComponent(Match, {
          get when() { return view() === syncExportViews.CHOOSE_WALLETS; },
          get children() { return chooseWallets(); },
        }),
        createComponent(Match, {
          get when() { return view() === syncExportViews.QR_CODE; },
          get children() { return SyncQr({ readPayload: qrPayload, direction: "Desktop to Mobile" }); },
        }),
        createComponent(Match, {
          get when() { return view() === syncExportViews.CONFIRMATION || view() === syncExportViews.CONFIRMATION_EXPORTING; },
          get children() { return requestPassword(); },
        }),
      ];
    },
  }), null);
  return container;
}
