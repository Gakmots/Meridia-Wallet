import { t } from "../i18n/index.js";
import { html, nothing } from "../vendor/lit-html.js";
import { createSignal } from "../runtime/solid-reactivity.js";

const derivationInputClass = "focus:ring-primary-200 transition-100 -mt-1.5 w-full rounded-xl bg-zinc-950 p-3 ring-1 ring-zinc-800 outline-none";

export function useDerivationInput(validate, alert) {
  const [expanded, setExpanded] = createSignal(false);
  const [input, setInput] = createSignal("");
  const readPath = () => expanded() ? input().trim() : undefined;
  return {
    path: readPath,
    confirm(select) {
      const path = readPath() || undefined;
      if (path && !validate(path)) {
        alert({ title: t("Invalid Derivation Path"), content: t("The custom derivation path you have entered is not valid.") });
      } else {
        select(path);
      }
    },
    view() {
      return html`<button type="button" class="wa-neutral wa-plain"
        aria-expanded=${String(expanded())} @click=${() => setExpanded(!expanded())}>
        <div class="i-tabler:caret-right-filled transition-100 -ml-1 size-5${expanded() ? " rotate-90" : ""}"></div>
        <div>${t("Use a custom derivation path")}</div></button>
        ${expanded() ? html`<input class="${derivationInputClass}" type="text"
          placeholder=${t("eg. m/44'/501'/0'/0'")} .value=${input()} @input=${event => setInput(event.currentTarget.value)}>` : nothing}`;
    },
  };
}

