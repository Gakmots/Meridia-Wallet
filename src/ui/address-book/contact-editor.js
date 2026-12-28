import { t } from "../i18n/index.js";
import { html, nothing } from "../vendor/lit-html.js";
import { createComponent, createMemo, createSignal } from "../runtime/solid-reactivity.js";
import { renderView, resolveView } from "../runtime/render-view.js";
import { ApprovalButtons } from "../approvals/approval-controls.js";
import { addressLabelError, LabelField } from "../components/label-field.js";
import { maxAddressLabelGraphemes } from "../../shared/wallet-labels.js";

const labelField = "label-input";

export function createContactEditor({
  PageHeader, ResolvedAddress, WalletClient, isValidRecipient, recipientError, useAddressCurve,
  useBack, useDomainResolution, useSearchParams, useTokenPortfolio,
}) {
  return function SaveAddressBookEntryScreen() {
    const [search, setSearch] = useSearchParams();
    const back = useBack();
    const portfolio = useTokenPortfolio();
    const { isOnCurve } = useAddressCurve();
    const [touched, setTouched] = createSignal(false);
    const [name, setName] = createSignal();
    const [saving, setSaving] = createSignal(false);
    const inputAddress = () => typeof search.address === "string" ? search.address : "";
    const { query: domain } = useDomainResolution(inputAddress);
    const address = createMemo(() => domain.data ?? inputAddress().trim());
    const token = createMemo(() => portfolio.data?.tokens?.some(item => item.id === address()) ?? false);
    const validAddress = createMemo(() => !domain.isLoading && isValidRecipient({
      address: address(), isDomainError: domain.isError, isToken: token(),
    }));
    const validation = createMemo(() => recipientError({
      recipient: inputAddress(), address: address(), isDomainLoading: domain.isLoading,
      isDomainError: domain.isError, isToken: false, isTouched: touched(),
    }) ?? (token() ? t("This is a token address, saving it is blocked.") : undefined));
    const editing = () => search.type === "edit";
    const newContact = () => search.type === "new";
    const title = () => newContact() ? t("Save Address") : t("Edit Address");
    const resolved = createMemo(() => validAddress() && domain.data ? createComponent(ResolvedAddress, {
      get address() { return domain.data; },
      class: "mt-6.75",
    }) : undefined);

    const header = PageHeader({ get title() { return title(); } });
    const label = LabelField({
      class: "transition-100 w-full rounded-xl bg-zinc-900 p-3 ring-1 ring-zinc-800 outline-none",
      placeholder: t("Enter a label for this address"),
      id: labelField, name: labelField, type: "text", minLength: 1, required: true,
      maxGraphemes: maxAddressLabelGraphemes,
      setInput: setName,
      get input() { return name(); },
      get error() { return name() === undefined ? undefined : addressLabelError(name()); },
    });
    const buttons = ApprovalButtons({
      onCancelClick: back, onApproveClick: () => {},
      get approveTitle() { return newContact() ? t("Save") : t("Update"); },
      get isApproveDisabled() { return !validAddress() || !!addressLabelError(name()); },
      get isApproveLoading() { return domain.isLoading || saving(); },
    });

    async function save(event) {
      event.preventDefault();
      const contactLabel = new FormData(event.currentTarget).get(labelField)?.toString().trim() ?? "";
      if (saving() || !validAddress() || addressLabelError(contactLabel)) return;
      setSaving(true);
      try {
        await WalletClient.upsertSavedContact({ address: address(), label: contactLabel });
        back();
      } finally {
        setSaving(false);
      }
    }

    const page = document.createElement("div");
    page.className = "flex flex-1 flex-col bg-zinc-950";
    return renderView(page, () => {
      const error = validation();
      const ring = error ? "ring-red-400" : "ring-zinc-800 focus:ring-primary-200";
      const state = editing() ? "text-zinc-400 cursor-not-allowed" : "ring-1";
      return html`<div class="space-y-4 p-4">${header}</div>
        <form class="flex flex-1 flex-col space-y-3 px-4 pb-4" @submit=${save}>
          <div class="flex flex-col">
            <label class="text-zinc-400" for="address-input">${t("Address")}</label>
            <div class="relative">
              <textarea id="address-input" name="address-input" rows="2" required
                class="block w-full outline-none rounded-xl p-3 bg-zinc-900 transition-100 resize-none ${ring} ${state}"
                placeholder=${t("Enter a valid Solana address or domain (.sns, .skr)")}
                .value=${inputAddress()} ?disabled=${editing()}
                @blur=${() => setTouched(true)}
                @input=${event => setSearch({ address: event.currentTarget.value }, { replace: true })}></textarea>
              <p class="absolute inset-x-0 top-full mt-0.75 text-xs leading-3 text-red-400">${error}</p>
            </div>
          </div>
          ${editing() ? html`
            <div class="flex flex-col"><label class="text-zinc-400">${t("Current Label")}</label>
              <div class="w-full outline-none rounded-xl p-3 bg-zinc-900 text-zinc-400 cursor-not-allowed">${search.label ?? t("Unknown")}</div>
            </div>` : nothing}
          <div class="flex flex-col">
            <label class="text-zinc-400" for=${labelField}>${editing() ? t("New Label") : t("Label")}</label>
            ${label}${resolveView(resolved())}
          </div>
          <div class="flex-1"></div>
          ${validAddress() && !isOnCurve(address()) ? html`
            <div class="rounded-xl bg-yellow-900/15 px-4 py-3 text-sm text-yellow-400 ring-1 ring-yellow-800">
              ${t("Recipient address is not a standard user wallet, please double check the address before saving.")}
            </div>` : nothing}
          ${buttons}
        </form>`;
    });
  };
}
