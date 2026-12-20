import { MNEMONIC_WORD_COUNTS } from "../../shared/bip39.js";
import { createPassphraseField } from "../passphrase-field.js";

const NEXT_CLASS = "cursor-pointer active:bg-primary-200/80 bg-primary-200 text-zinc-950";
const LOADING_CLASS = "cursor-wait bg-zinc-700 text-zinc-400";
const SEED_PHRASE_FIELD = "textarea-input";

const SEED_PHRASE_FORM = `
  <p class="leading-tight text-zinc-400">
    Enter a seed phrase of ${MNEMONIC_WORD_COUNTS.slice(0, -1).join(", ")}, or ${MNEMONIC_WORD_COUNTS.at(-1)} words.
  </p>
  <form>
    <textarea class="focus:ring-primary-200 transition-100 min-h-64 w-full resize-none rounded-xl bg-zinc-950 p-3 ring-1 ring-zinc-800 outline-none"
      name="${SEED_PHRASE_FIELD}" placeholder="Enter your seed phrase here" spellcheck="false"></textarea>
    <button type="button" aria-expanded="false"
      class="transition-100 mt-1 mb-3 flex cursor-pointer items-center gap-1 hover:text-zinc-200 text-zinc-400">
      <div class="i-tabler:caret-right-filled transition-100 -ml-1 size-5"></div>
      <div>Use a custom derivation path</div>
    </button>
    <button class="transition-100 w-full rounded-xl p-2.5 font-semibold ${NEXT_CLASS}">Next</button>
  </form>
`;

export function renderSeedPhraseImport({ heading, preview, onPreview, showError }) {
  const panel = document.createElement("div");
  panel.className = "w-full space-y-3 rounded-xl bg-zinc-900 p-6";
  panel.innerHTML = SEED_PHRASE_FORM;
  panel.prepend(heading);

  const form = panel.querySelector("form");
  const toggle = form.querySelector('button[type="button"]');
  const arrow = toggle.querySelector(".i-tabler\\:caret-right-filled");
  const nextButton = form.querySelector("button:not([type])");
  const { field, input: passphraseInput } = createPassphraseField({
    label: "BIP-39 passphrase (optional)",
    description: "Enter the exact passphrase used to create this wallet. Spaces and capitalization matter.",
  });
  toggle.before(field);

  const pathInput = document.createElement("input");
  pathInput.type = "text";
  pathInput.placeholder = "eg. m/44'/501'/0'/0'";
  pathInput.className = "focus:ring-primary-200 transition-100 mt--1 mb-2 w-full rounded-xl bg-zinc-950 p-3 ring-1 ring-zinc-800 outline-none";

  toggle.addEventListener("click", () => {
    const showPath = pathInput.parentElement !== form;
    if (showPath) nextButton.before(pathInput);
    else pathInput.remove();
    toggle.setAttribute("aria-expanded", String(showPath));
    toggle.classList.toggle("text-zinc-300", showPath);
    toggle.classList.toggle("text-zinc-400", !showPath);
    arrow.classList.toggle("rotate-90", showPath);
  });

  function setLoading(loading) {
    nextButton.disabled = loading;
    nextButton.textContent = loading ? "Loading..." : "Next";
    nextButton.classList.remove(...(loading ? NEXT_CLASS : LOADING_CLASS).split(" "));
    nextButton.classList.add(...(loading ? LOADING_CLASS : NEXT_CLASS).split(" "));
  }

  form.addEventListener("submit", async event => {
    event.preventDefault();
    if (nextButton.disabled) return;

    const mnemonic = new FormData(form).get(SEED_PHRASE_FIELD)?.toString().trim() ?? "";
    const passphrase = passphraseInput.value;
    const path = pathInput.parentElement === form ? pathInput.value.trim() : undefined;
    setLoading(true);
    passphraseInput.value = "";

    try {
      const { accounts } = await preview({ mnemonic, passphrase, path });
      onPreview({ mnemonic, path, accounts, requiresPassphrase: passphrase.length > 0 });
    } catch (error) {
      showError({ title: "Could not preview wallet", content: error.message });
    } finally {
      setLoading(false);
    }
  });

  return panel;
}
