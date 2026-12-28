import { t } from "../i18n/index.js";
import { html } from "../vendor/lit-html.js";
import { createComponent, createMemo } from "../runtime/solid-reactivity.js";
import { renderView, resolveView } from "../runtime/render-view.js";

import { useDerivationInput } from "./derivation-input.js";
import { setupCard } from "./setup-card.js";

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

    const header = Heading({ title: t("Choose Seed Phrase"), previousStep: steps.CREATE_TYPE });
    const list = renderView(document.createElement("div"), () => groups().map(([fingerprint, accounts], index) => html`
      <wa-button class="settings-row" appearance="filled"
        @click=${() => select(fingerprint)}>
        <div class="flex w-full flex-col gap-0.5 overflow-x-auto text-left">
          <h3 class="font-medium">${t("Seed Phrase #")}${index + 1}</h3>
          <div class="relative flex gap-1">
            ${accounts.map(({ label, avatar }) => html`<div class="flex items-center gap-1 rounded-full bg-zinc-900 px-1 pr-2">
              ${resolveView(avatar)}<div class="whitespace-nowrap text-zinc-400">${label}</div></div>`)}
            <div class="absolute right-0 bottom-0 h-6 w-4 bg-linear-to-r from-zinc-800/0 to-zinc-800"></div>
          </div>
        </div><div class="flex-1"></div><div class="i-tabler:chevron-right size-5 flex-none text-zinc-400"></div>
      </wa-button>`));
    list.className = "contents";
    const scroll = createComponent(ScrollArea, { class: "max-h-50vh p-0.3 space-y-3", children: list });
    return setupCard(() => html`${resolveView(header)}${resolveView(scroll)}${derivation.view()}`);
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

    const header = Heading({ title: t("Import Hardware Wallet"), previousStep: steps.IMPORT_TYPE });
    const options = devices.map(({ label, Icon, step, className }) => ({
      label, step, icon: createComponent(Icon, { class: className }),
    }));
    return setupCard(() => html`${resolveView(header)}
      ${options.map(({ label, icon, step }) => html`
        <wa-button class="settings-row" appearance="filled"
          @click=${() => select(step)}>
          <div class="flex size-9 items-center justify-center">${resolveView(icon)}</div><div class="flex flex-1 flex-col text-left"><h3 class="font-medium">${label}</h3></div>
        </wa-button>`)}
      ${derivation.view()}`);
  }

  return { ChooseExistingSeedPhrase, SelectHardwareWallet };
}
