import { html } from "../vendor/lit-html.js";
import { batch, createComponent, createMemo, createSignal } from "../runtime/solid-reactivity.js";
import { legacyView } from "../runtime/legacy-view.js";
import { renderView } from "../runtime/render-view.js";

const textareaClass = "focus:ring-primary-200 transition-100 min-h-48 w-full resize-none rounded-xl bg-zinc-950 p-3 ring-1 ring-zinc-800 outline-none";
const enabledButton = "cursor-pointer bg-primary-200 active:bg-primary-200/80 text-zinc-950";
const disabledButton = "cursor-not-allowed bg-zinc-700 text-zinc-300";
const keyInput = "textarea-input";

function importPage(Heading, title, previousStep, view) {
  const panel = document.createElement("div");
  panel.className = "w-full space-y-3 rounded-xl bg-zinc-900 p-6";
  const heading = Heading({ title, previousStep });
  return renderView(panel, () => view(legacyView(heading)));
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
        alert({ title: "Invalid Private Key", content: "Please enter a valid private key to continue." });
        return;
      }
      form.reset();
      batch(() => {
        updateImportForm({ type: types.PRIVATE_KEY, privateKey });
        setStep(steps.SHARED_CHOOSE_ADDRESSES);
      });
    }

    return importPage(Heading, "Import Private Key", steps.IMPORT_TYPE, heading => html`${heading}
      <p class="leading-tight text-zinc-400">Enter your private key below (accepts hex, base58, or base64 encoding):</p>
      <form @submit=${submit}>
        <textarea class=${textareaClass} placeholder="Enter your private key here" name=${keyInput}
          spellcheck="false" autocomplete="off"></textarea>
        <button class="bg-primary-200 active:bg-primary-200/80 transition-100 mt-3 w-full cursor-pointer rounded-xl p-2.5 font-semibold text-zinc-950">Next</button>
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
          title: "Invalid Address",
          content: "Please enter a valid Solana address or domain (.sns, .skr) to continue.",
        });
        return;
      }
      batch(() => {
        updateImportForm({ type: types.READONLY, address });
        setStep(steps.SHARED_LABEL_WALLET);
      });
    }

    return importPage(Heading, "Watch Address", steps.IMPORT_TYPE, heading => {
      const disabled = query.isLoading || query.isError;
      const status = query.isLoading ? html`<div class="i-tabler:loader-2 size-5 animate-spin"></div>`
        : query.isError ? html`<span>Invalid Domain</span>`
          : result() ? html`<div class="flex gap-1">Watch ${legacyView(result())}</div>` : "Next";
      return html`${heading}
        <p class="leading-tight text-zinc-400">Enter a valid Solana address or domain (.sns, .skr) to watch:</p>
        <form @submit=${submit}>
          <textarea class=${textareaClass} placeholder="Enter an address or domain (.sns, .skr)"
            .value=${input()} @input=${event => setInput(event.currentTarget.value)}></textarea>
          <button class="transition-100 mt-3 flex h-11 w-full items-center justify-center gap-2 rounded-xl font-semibold ${disabled ? disabledButton : enabledButton}"
            ?disabled=${disabled}>${status}</button>
        </form>`;
    });
  }

  return { ImportPrivateKey, ImportWatchAddress };
}
