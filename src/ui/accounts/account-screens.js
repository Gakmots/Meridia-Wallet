import { t } from "../i18n/index.js";
import { html, nothing } from "../vendor/lit-html.js";
import { createComponent, createMemo, createSignal } from "../runtime/solid-reactivity.js";
import { renderView, resolveView } from "../runtime/render-view.js";
import { WalletRoute } from "../wallet-routes.js";

export function createManageWalletsScreen({ PageHeader, AccountList, ScrollArea, useLocation, useWallet }) {
  return function WalletAccountsScreen() {
    const route = useLocation();
    const { dismissAccountPicker } = useWallet();
    const picking = () => route.pathname === WalletRoute.APPROVE_CONNECT_ACCOUNTS;
    const [followNew, setFollowNew] = createSignal(false);
    const stopFollowing = () => setFollowNew(false);
    function addWallet() {
      setFollowNew(true);
      window.open(`/popup.html#${WalletRoute.ONBOARD}`, "_blank");
    }

    const header = PageHeader({ title: t("Manage Wallets"), onBack: dismissAccountPicker });
    const list = createComponent(AccountList, {
      get isPicker() { return picking(); },
      get scrollToNewAccounts() { return followNew(); },
      onFollowed: stopFollowing,
    });
    const area = createComponent(ScrollArea, {
      get class() {
        return `pt-0.3 overflow-auto px-4 ${picking() ? "h-[calc(100vh-6.8rem)]" : "h-[calc(100vh-11.3rem)]"}`;
      },
      gradientClass: "from-zinc-950/0 to-zinc-950",
      get children() { return list; },
    });
    const page = document.createElement("div");
    page.className = "relative flex flex-1 flex-col";
    for (const event of ["keydown", "pointerdown", "wheel"]) page.addEventListener(event, stopFollowing);

    return renderView(page, () => html`<div class="p-4">${header}</div>${resolveView(area)}
      ${picking() ? nothing : html`
        <div class="absolute bottom-0 left-0 w-full border-t border-zinc-700 bg-zinc-950 p-4">
          <wa-button appearance="filled" class="group relative w-full"
            @click=${addWallet}><div>${t("Add New Wallet")}</div><div class="absolute top-0 right-3 flex h-full items-center justify-center"><div class="i-tabler:plus transition-200 size-5.5 group-hover:rotate-90"></div></div></wa-button>
        </div>`}`);
  };
}

function exportField(label, value) {
  return html`<div><div class="text-zinc-400">${label}</div>
    <div class="rounded-xl bg-zinc-900 px-4 py-3 break-all whitespace-pre-wrap select-all">${value}</div></div>`;
}

export function createAccountKeyScreen({ PageHeader, ConfirmExport, toBase58, useBack, useParams, useWallet }) {
  return function AccountKeyScreen() {
    const params = useParams();
    const back = useBack();
    const { accounts } = useWallet();
    const account = createMemo(() => accounts().find(candidate => candidate.address === params.address));
    const [record, setRecord] = createSignal();
    const address = () => account()?.address;
    const exportedKey = createMemo(() => {
      const result = record();
      return result?.address === address() ? result?.data : undefined;
    });
    const base58 = createMemo(() => {
      const data = exportedKey();
      return data ? toBase58(data.privateKey) : undefined;
    });

    const dialog = createComponent(ConfirmExport, {
      title: t("Export Key/Seed"),
      get address() { return address(); },
      onConfirm: (data, authorizedAddress) => setRecord({ address: authorizedAddress, data }),
      onExit: back,
    });
    const header = PageHeader({ title: t("Export Key/Seed") });
    const page = document.createElement("div");
    page.className = "space-y-4 p-4";
    renderView(page, () => {
      const data = exportedKey();
      return html`
        <div class="flex items-center gap-2">${header}<div class="flex h-6 items-center rounded-md bg-zinc-900 px-1.5 text-sm text-zinc-400">${account()?.label}</div></div>
        ${data ? html`<div class="space-y-3">
          ${exportField(t("Address"), address())}
          ${exportField(t("Private Key (Base 58)"), base58())}
          ${exportField(t("Private Key (Base 64)"), data.privateKey)}
          ${data.type === "mnemonic" ? html`<div>
            <div class="flex items-center justify-between"><div class="text-zinc-400">${t("Seed Phrase")}</div><div class="text-sm text-zinc-400">${data.path}</div></div>
            <div class="rounded-xl bg-zinc-900 p-3 whitespace-pre-wrap select-all">${data.mnemonic}</div>
          </div>` : nothing}
        </div>` : html`<div class="h-48 rounded-xl bg-zinc-900 p-3"></div>`}`;
    });
    return [dialog, page];
  };
}
