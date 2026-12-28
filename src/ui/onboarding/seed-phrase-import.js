import { t } from "../i18n/index.js";
import { MNEMONIC_WORD_COUNTS } from "../../shared/bip39.js";
import { html } from "../vendor/lit-html.js";
import { createSignal } from "../runtime/solid-reactivity.js";
import { createPassphraseField } from "../passphrase-field.js";
import { useDerivationInput } from "./derivation-input.js";
import { setupCard } from "./setup-card.js";

export function renderSeedPhraseImport({ heading, preview, onPreview, showError }) {
  const [loading, setLoading] = createSignal(false);
  const derivation = useDerivationInput();
  const { field, input: passphraseInput } = createPassphraseField({
    label: t("BIP-39 passphrase (optional)"),
    description: t("Enter the exact passphrase used to create this wallet. Spaces and capitalization matter."),
  });

  async function submit(event) {
    event.preventDefault();
    if (loading()) return;
    const mnemonic = event.currentTarget.elements.namedItem("textarea-input").value.trim();
    const passphrase = passphraseInput.value;
    const path = derivation.path();
    setLoading(true);
    passphraseInput.value = "";
    try {
      const { accounts } = await preview({ mnemonic, passphrase, path });
      onPreview({ mnemonic, path, accounts, requiresPassphrase: passphrase.length > 0 });
    } catch (error) {
      showError({ title: t("Could not preview wallet"), content: error.message });
    } finally {
      setLoading(false);
    }
  }

  return setupCard(() => html`
    ${heading}
    <p class="leading-tight text-zinc-400">
      ${t("Enter a seed phrase of")} ${MNEMONIC_WORD_COUNTS.slice(0, -1).join(", ")}${t(", or")} ${MNEMONIC_WORD_COUNTS.at(-1)} ${t("words.")}
    </p>
    <form class="space-y-3" @submit=${submit}>
      <textarea class="min-h-64 w-full resize-none rounded-xl bg-zinc-950 p-3"
        name="textarea-input" placeholder=${t("Enter your seed phrase here")} spellcheck="false" autocomplete="off"></textarea>
      ${field}
      ${derivation.view()}
      <button type="submit" class="wa-brand w-full" ?disabled=${loading()}>${loading() ? t("Loading...") : t("Next")}</button>
    </form>
  `);
}
