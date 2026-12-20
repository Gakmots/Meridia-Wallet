import { html, nothing } from "../vendor/lit-html.js";
import { createComponent, createMemo, createSignal } from "../runtime/solid-reactivity.js";
import { legacyView } from "../runtime/legacy-view.js";
import { renderView } from "../runtime/render-view.js";

const derivationInputClass = "focus:ring-primary-200 transition-100 -mt-1.5 w-full rounded-xl bg-zinc-950 p-3 ring-1 ring-zinc-800 outline-none";

function useDerivationInput(validate, alert) {
  const [expanded, setExpanded] = createSignal(false);
  const [input, setInput] = createSignal("");
  return {
    confirm(select) {
      const path = expanded() ? input().trim() || undefined : undefined;
      if (path && !validate(path)) {
        alert({ title: "Invalid Derivation Path", content: "The custom derivation path you have entered is not valid." });
      } else {
        select(path);
      }
    },
    view(hardware = false) {
      return html`<button type="button" class="transition-100 flex cursor-pointer items-center gap-1 hover:text-zinc-200 ${expanded() ? "text-zinc-300" : "text-zinc-400"}"
        aria-expanded=${String(expanded())} @click=${() => setExpanded(!expanded())}>
        <div class="i-tabler:caret-right-filled transition-100 -ml-1 size-5${expanded() ? " rotate-90" : ""}"></div>
        <div>Use a custom derivation path</div></button>
        ${expanded() ? html`<input class="${derivationInputClass}${hardware ? " resize-none" : ""}" type="text"
          placeholder="eg. m/44'/501'/0'/0'" .value=${input()} @input=${event => setInput(event.currentTarget.value)}>` : nothing}`;
    },
  };
}

export function createImportSourceScreens({
  Avatar, Heading, ScrollArea, devices, steps, types, isSlip10Path, isDerivationPath, useModal, useOnboarding, useWallet,
}) {
  function ChooseExistingSeedPhrase() {
    const { updateImportForm, setStep } = useOnboarding();
    const { accounts } = useWallet();
    const { alert } = useModal();
    const derivation = useDerivationInput(isSlip10Path, alert);
    const groups = createMemo(() => {
      const byFingerprint = new Map();
      for (const account of accounts()) {
        if (account.type !== "mnemonic" || account.requiresPassphrase) continue;
        const key = account.mfp;
        if (!byFingerprint.has(key)) byFingerprint.set(key, []);
        byFingerprint.get(key).push({
          label: account.label,
          avatar: createComponent(Avatar, { id: account.address, class: "size-4" }),
        });
      }
      return [...byFingerprint];
    });

    function select(fingerprint) {
      derivation.confirm(customDerivationPath => {
        updateImportForm({ type: types.EXISTING_SEED_PHRASE, mfp: fingerprint, customDerivationPath });
        setStep(steps.SHARED_LABEL_WALLET);
      });
    }

    const header = Heading({ title: "Choose Seed Phrase", previousStep: steps.CREATE_TYPE });
    const list = renderView(document.createElement("div"), () => groups().map(([fingerprint, accounts], index) => html`
      <button class="hover:ring-primary-200 transition-100 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-zinc-800 px-4 py-3 ring-1 ring-zinc-800"
        @click=${() => select(fingerprint)}>
        <div class="flex w-full flex-col gap-0.5 overflow-x-auto text-left">
          <h3 class="font-medium">Seed Phrase #${index + 1}</h3>
          <div class="relative flex gap-1">
            ${accounts.map(({ label, avatar }) => html`<div class="flex items-center gap-1 rounded-full bg-zinc-900 px-1 pr-2">
              ${legacyView(avatar)}<div class="whitespace-nowrap text-zinc-400">${label}</div></div>`)}
            <div class="absolute right-0 bottom-0 h-6 w-4 bg-linear-to-r from-zinc-800/0 to-zinc-800"></div>
          </div>
        </div><div class="flex-1"></div><div class="i-tabler:chevron-right size-5 flex-none text-zinc-400"></div>
      </button>`));
    list.className = "contents";
    const scroll = createComponent(ScrollArea, { class: "max-h-50vh p-0.3 space-y-3", children: list });
    const panel = document.createElement("div");
    panel.className = "w-full space-y-3 rounded-xl bg-zinc-900 p-6";
    return renderView(panel, () => html`${legacyView(header)}${legacyView(scroll)}${derivation.view()}`);
  }

  function SelectHardwareWallet() {
    const { setStep, updateImportForm } = useOnboarding();
    const { alert } = useModal();
    const derivation = useDerivationInput(isDerivationPath, alert);
    function select(step) {
      derivation.confirm(customDerivationPath => {
        updateImportForm({ customDerivationPath });
        setStep(step);
      });
    }

    const header = Heading({ title: "Import Hardware Wallet", previousStep: steps.IMPORT_TYPE });
    const options = devices.map(({ label, Icon, step, className }) => ({
      label, step, icon: createComponent(Icon, { class: className }),
    }));
    const panel = document.createElement("div");
    panel.className = "w-full space-y-3 rounded-xl bg-zinc-900 p-6";
    return renderView(panel, () => html`${legacyView(header)}
      ${options.map(({ label, icon, step }) => html`
        <button class="hover:ring-primary-200 transition-100 flex w-full cursor-pointer items-center justify-center gap-3 rounded-xl bg-zinc-800 p-3 ring-1 ring-zinc-800"
          @click=${() => select(step)}>
          <div class="flex size-9 items-center justify-center">${legacyView(icon)}</div><div class="flex flex-1 flex-col text-left"><h3 class="font-medium">${label}</h3></div>
        </button>`)}
      ${derivation.view(true)}`);
  }

  return { ChooseExistingSeedPhrase, SelectHardwareWallet };
}
