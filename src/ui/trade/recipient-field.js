import { t } from "../i18n/index.js";
import { html, nothing } from "../vendor/lit-html.js";
import { createComponent, createMemo, createSignal, createUniqueId } from "../runtime/solid-reactivity.js";
import { renderView, resolveView } from "../runtime/render-view.js";
import { contactEditorRoute } from "../address-book/contact-row.js";

const bookButton = "transition-100 flex size-10 cursor-pointer items-center justify-center rounded-lg bg-zinc-700/60 text-zinc-300 hover:bg-zinc-700 hover:text-zinc-50 disabled:cursor-not-allowed disabled:opacity-50";

export function createRecipientField({
  AddressTags, ResolvedAddress, Suggestions, Tooltip, isValidRecipient, recipientError, useNavigate, useSuggestions,
}) {
  return function RecipientField(props) {
    const navigate = useNavigate();
    const suggestions = useSuggestions(() => props.recipient, value => props.setRecipient(value));
    const [touched, setTouched] = createSignal(false);
    const id = createUniqueId();
    const validation = createMemo(() => recipientError({
      recipient: props.recipient, address: props.recipientAddress, isDomainLoading: props.isDomainLoading,
      isDomainError: props.isDomainError, isToken: props.isRecipientToken, isTouched: touched() && !suggestions.groups().length,
    }));
    const canSave = () => !props.recipientLabel && isValidRecipient({
      address: props.recipientAddress, isDomainError: props.isDomainError, isToken: props.isRecipientToken,
    });
    const tags = createMemo(() => props.recipientLabel ? createComponent(AddressTags, {
      get address() { return props.recipientAddress; },
      class: "ml-0 size-4 shrink-0",
    }) : undefined);
    const resolved = createMemo(() => props.resolvedAddress ? createComponent(ResolvedAddress, {
      get address() { return props.resolvedAddress; }, class: "mt-2",
    }) : undefined);
    const list = createComponent(Suggestions, { suggestions });
    const contactButton = Tooltip({
      onTriggerClick: () => { if (!props.disabled) props.onAddressBookClick(); },
      triggerClass: bookButton, triggerLabel: t("Address Book"),
      get triggerDisabled() { return props.disabled; },
      get trigger() {
        const icon = document.createElement("div");
        icon.className = "i-tabler:address-book size-6";
        return icon;
      },
      get content() {
        const text = document.createElement("div");
        text.className = "mt-1 max-w-[calc(100vw-2rem)] cursor-pointer rounded bg-zinc-700/50 px-1.5 py-1 text-sm break-all ring-1 ring-zinc-700 backdrop-blur";
        text.textContent = t("Address Book");
        return text;
      },
    });

    const field = document.createElement("div");
    field.className = "w-full";
    return renderView(field, () => html`
      <div class="mb-1 flex items-center gap-2">
        <label class="text-zinc-400" for=${id}>${t("Recipient")}</label>
        ${props.recipientLabel ? html`<span class="flex items-center gap-1 rounded bg-zinc-800 px-1.5 py-0.5 text-xs text-zinc-300">${props.recipientLabel}${resolveView(tags())}</span>` : nothing}
        ${canSave() ? html`<button class="bg-primary-200/7 text-primary-200 hover:ring-primary-200 ring-primary-200/40 transition-100 py-0.1 group flex cursor-pointer items-end rounded px-0.75 text-xs leading-none font-medium ring-1 disabled:cursor-not-allowed disabled:opacity-50"
          ?disabled=${props.disabled} @click=${() => navigate(contactEditorRoute(props.recipient))}>
          <div>${t("Save")}</div><div class="i-tabler:bookmark-plus text-primary-200/75 group-hover:text-primary-200 transition-100 ml-1 size-3.5"></div></button>` : nothing}
      </div>
      <div class="relative">
        <textarea id=${id} class="transition-100 block w-full resize-none rounded-xl bg-zinc-900 py-3 pr-18 pl-4 ring-1 outline-none disabled:cursor-not-allowed disabled:opacity-50 ${validation() ? "ring-red-400" : "ring-zinc-800 focus:ring-primary-200"}"
          placeholder=${t("Enter recipient address or domain (.sns, .skr)")} rows="2" .value=${props.recipient} ?disabled=${props.disabled}
          @blur=${() => { setTouched(true); suggestions.onBlur(); }} @focus=${suggestions.onFocus}
          @keydown=${suggestions.onKeyDown} @input=${suggestions.onInput}></textarea>
        <div class="absolute top-4 right-4">${resolveView(contactButton)}</div>
        <p class="absolute inset-x-0 top-full mt-0.75 text-xs leading-3 text-red-400">${validation()}</p>
        ${resolveView(list)}
      </div>${resolveView(resolved())}`);
  };
}
