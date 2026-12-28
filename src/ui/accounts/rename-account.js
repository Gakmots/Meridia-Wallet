import { t } from "../i18n/index.js";
import { html } from "../vendor/lit-html.js";
import { createComponent, createMemo, createSignal, onMount } from "../runtime/solid-reactivity.js";
import { renderView, resolveView } from "../runtime/render-view.js";
import { ApprovalButtons } from "../approvals/approval-controls.js";
import { maxWalletNameGraphemes } from "../../shared/wallet-labels.js";
import { LabelField, walletNameError } from "../components/label-field.js";

const nameField = "wallet-name-input";

export function createRenameAccountScreen({ PageHeader, ShortAddress, useBack, useParams, useSettings, useWallet }) {
  return function RenameAccountScreen() {
    const params = useParams();
    const back = useBack();
    const { updateUserSettings } = useSettings();
    const { accounts, refresh } = useWallet();
    const account = createMemo(() => accounts().find(candidate => candidate.address === params.address));
    const [label, setLabel] = createSignal();
    const error = createMemo(() => label() === undefined ? undefined : walletNameError(label()));

    const page = document.createElement("div");
    page.className = "space-y-4 p-4";
    const header = PageHeader({ title: t("Rename Wallet") });
    const address = createComponent(ShortAddress, {
      get address() { return account()?.address ?? ""; },
    });
    const nameInput = LabelField({
      class: "transition-100 w-full rounded-xl bg-zinc-900 px-4 py-3 text-zinc-50 ring-1 ring-zinc-700 outline-none",
      placeholder: t("eg. Trading, Savings, Investments"),
      id: nameField, name: nameField, maxGraphemes: maxWalletNameGraphemes,
      setInput: setLabel,
      get input() { return label(); },
      get error() { return error(); },
    });
    const buttons = ApprovalButtons({ onCancelClick: back, onApproveClick: () => {}, approveTitle: t("Rename") });

    async function rename(event) {
      event.preventDefault();
      const proposedName = new FormData(event.currentTarget).get(nameField)?.toString() ?? "";
      const accountAddress = account()?.address;
      setLabel(proposedName);
      if (error() || !accountAddress) return;
      await updateUserSettings({ type: "setAccountLabel", address: accountAddress, label: proposedName.trim() });
      await refresh();
      back();
    }

    onMount(() => page.querySelector(`#${nameField}`)?.focus());
    return renderView(page, () => html`
      <div class="flex items-center gap-2">${header}<div class="flex h-6 items-center rounded-md bg-zinc-900 px-1.5 text-sm text-zinc-400">${resolveView(address)}</div></div>
      <div class="space-y-3 rounded">
        <div class="text-zinc-400"><label>${t("Current Name")}</label>
          <div class="cursor-not-allowed rounded-xl bg-zinc-900/80 px-4 py-3 break-words">${account()?.label}</div>
        </div>
        <form @submit=${rename}>
          <div class="flex flex-col text-zinc-400"><label for=${nameField}>${t("New Name")}</label>${nameInput}</div>
          ${buttons}
        </form>
      </div>`);
  };
}
