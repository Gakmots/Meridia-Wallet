import { t } from "../i18n/index.js";
import { setupCard } from "./setup-card.js";
import { html } from "../vendor/lit-html.js";
import { batch, createComponent, createMemo, createSignal } from "../runtime/solid-reactivity.js";
import { resolveView } from "../runtime/render-view.js";

const textareaClass = "focus:ring-primary-200 transition-100 min-h-48 w-full resize-none rounded-xl bg-zinc-950 p-3 ring-1 ring-zinc-800 outline-none";
const keyInput = "textarea-input";

function importPage(Heading, title, previousStep, view) {
  const heading = Heading({ title, previousStep });
  return setupCard(() => view(resolveView(heading)));
}

export function createAccountImportScreens({
  Heading, ShortAddress, steps, types, validatePrivateKey, isSolanaAddress, useDomainResolution, useModal, useOnboarding,
}) {
  function ImportPrivateKey() {
    const { alert } = useModal();
    const { setStep, updateImportForm } = useOnboarding();

    function submit(event) {
      event.preventDefault();
      const form = event.currentTarget;
      const value = new FormData(form).get(keyInput)?.toString().trim() ?? "";
      const privateKey = validatePrivateKey(value);
      if (!privateKey) {
        alert({ title: t("Invalid Private Key"), content: t("Please enter a valid private key to continue.") });
        return;
      }
      form.reset();
      batch(() => {
        updateImportForm({ type: types.PRIVATE_KEY, privateKey });
        setStep(steps.SHARED_CHOOSE_ADDRESSES);
      });
    }

    return importPage(Heading, t("Import Private Key"), steps.IMPORT_TYPE, heading => html`${heading}
      <p class="leading-tight text-zinc-400">${t("Enter your private key below (accepts hex, base58, or base64 encoding):")}</p>
      <form @submit=${submit}>
        <textarea class=${textareaClass} placeholder=${t("Enter your private key here")} name=${keyInput}
          spellcheck="false" autocomplete="off"></textarea>
        <button class="wa-brand mt-3 w-full">${t("Next")}</button>
      </form>`);
  }

  function ImportWatchAddress() {
    const { alert } = useModal();
    const { setStep, updateImportForm } = useOnboarding();
    const [input, setInput] = createSignal("");
    const { query } = useDomainResolution(input);
    const result = createMemo(() => query.data ? createComponent(ShortAddress, {
      get address() { return query.data; },
    }) : undefined);

    function submit(event) {
      event.preventDefault();
      if (query.isLoading || query.isError) return;
      const address = query.data ?? input().trim();
      if (!isSolanaAddress(address)) {
        alert({
          title: t("Invalid Address"),
          content: t("Please enter a valid Solana address or domain (.sns, .skr) to continue."),
        });
        return;
      }
      batch(() => {
        updateImportForm({ type: types.READONLY, address });
        setStep(steps.SHARED_LABEL_WALLET);
      });
    }

    return importPage(Heading, t("Watch Address"), steps.IMPORT_TYPE, heading => {
      const disabled = query.isLoading || query.isError;
      const status = query.isLoading ? html`<wa-spinner label=${t("Loading")} class="size-5"></wa-spinner>`
        : query.isError ? html`<span>${t("Invalid Domain")}</span>`
          : result() ? html`<div class="flex gap-1">${t("Watch")} ${resolveView(result())}</div>` : t("Next");
      return html`${heading}
        <p class="leading-tight text-zinc-400">${t("Enter a valid Solana address or domain (.sns, .skr) to watch:")}</p>
        <form @submit=${submit}>
          <textarea class=${textareaClass} placeholder=${t("Enter an address or domain (.sns, .skr)")}
            .value=${input()} @input=${event => setInput(event.currentTarget.value)}></textarea>
          <button type="submit" class="wa-brand mt-3 w-full"
            ?disabled=${disabled}>${status}</button>
        </form>`;
    });
  }

  return { ImportPrivateKey, ImportWatchAddress };
}
