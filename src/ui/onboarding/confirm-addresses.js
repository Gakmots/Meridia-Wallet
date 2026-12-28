import { t } from "../i18n/index.js";
import { searchField } from "../components/search-field.js";
import { setupCard } from "./setup-card.js";
import { html, nothing } from "../vendor/lit-html.js";
import { createComponent, createMemo, createSignal, For, onCleanup, onMount } from "../runtime/solid-reactivity.js";
import { renderView, resolveView } from "../runtime/render-view.js";
import { Encoding } from "../runtime/codecs.js";
import { addressFromPrivateKey } from "./wallet-keys.js";

const searchId = "address-search-input";

function prepareCandidates(candidates, balances, type, isMnemonic) {
  const balancesByAddress = new Map(balances.map(entry => [entry.address, entry]));
  const rows = candidates.map((account, index) => {
    const balance = balancesByAddress.get(account.address);
    const isActive = !!balance || (balances.length === 0 && index === 0);
    return {
      type, address: account.address, balance: balance?.sol || 0, isActive, path: account.path,
      ...(isMnemonic ? { privateKey: account.privateKey, derivationType: account.derivationType } : { mfp: account.mfp }),
    };
  });
  const root = rows.findIndex(row => row.isActive && row.path.endsWith("44'/501'"));
  if (root > 0) rows.unshift(...rows.splice(root, 1));
  return rows;
}

export function createConfirmAddresses({
  Heading, ScrollArea, Avatar, ShortAddress, Amount, steps, types, useOnboarding, useModal,
  getAccounts, getAddressesExistence, screenAddresses, prefetchScreening, notifyFlagged,
}) {
  const hardwareTypes = new Set([types.LEDGER, types.KEYSTONE, types.TREZOR]);
  const backSteps = new Map([
    [types.PRIVATE_KEY, steps.IMPORT_PRIVATE_KEY], [types.SEED_PHRASE, steps.IMPORT_SEED_PHRASE],
    [types.LEDGER, steps.IMPORT_LEDGER], [types.KEYSTONE, steps.IMPORT_KEYSTONE], [types.TREZOR, steps.IMPORT_TREZOR],
  ]);

  return function ConfirmAddresses() {
    const { alert } = useModal();
    const { importForm, updateImportForm, setStep } = useOnboarding();
    const [balanceUnavailable, setBalanceUnavailable] = createSignal(false);
    const [rows, setRows] = createSignal([]);
    const [selected, setSelected] = createSignal(new Set());
    const [showInactive, setShowInactive] = createSignal(false);
    const [search, setSearch] = createSignal("");
    const [submitting, setSubmitting] = createSignal(false);
    const needle = createMemo(() => search().trim().toLowerCase());
    const matches = address => address.toLowerCase().includes(needle());
    const inactiveCount = createMemo(() => rows().filter(row => !row.isActive).length);
    let existingCandidates = [];
    let activeAddresses = new Set();
    let disposed = false;
    onCleanup(() => { disposed = true; });

    async function loadBalances(addresses) {
      try {
        const { data } = await getAddressesExistence(addresses);
        if (!Array.isArray(data)) throw new Error("Invalid balance response");
        return data;
      } catch {
        if (!disposed) setBalanceUnavailable(true);
        return [];
      }
    }

    function screeningAddresses() {
      return [
        ...rows().flatMap(row => selected().has(row) || activeAddresses.has(row.address) ? [row.address] : []),
        ...existingCandidates,
      ];
    }

    onMount(async () => {
      const form = importForm();
      const isMnemonic = form.type === types.SEED_PHRASE;
      if (form.type === "__empty__") return;
      if (form.type === types.PRIVATE_KEY && form.privateKey) {
        const address = addressFromPrivateKey(Encoding.unmarshalBase64(form.privateKey));
        const data = await loadBalances([address]);
        if (disposed) return;
        const row = { address, type: form.type, balance: data.at(0)?.sol || 0, isActive: true };
        setSelected(new Set([row]));
        setRows([row]);
      }
      if ((isMnemonic && form.mnemonic && form.accounts) || (hardwareTypes.has(form.type) && form.accounts?.length)) {
        const { accounts } = await getAccounts();
        const savedAddresses = new Set(accounts.map(account => account.address));
        existingCandidates = form.accounts.flatMap(({ address }) => savedAddresses.has(address) ? [address] : []);
        const candidates = form.accounts.filter(({ address }) => !savedAddresses.has(address));
        if (candidates.length === 0) {
          alert({ title: t("No New Addresses"), content: t("Please choose at least one address to import.") });
          return;
        }
        const data = await loadBalances(candidates.map(({ address }) => address));
        if (disposed) return;
        activeAddresses = new Set(data.map(({ address }) => address));
        const entries = prepareCandidates(candidates, data, form.type, isMnemonic);
        setSelected(new Set(entries.filter(row => row.isActive)));
        setRows(entries);
      }
      prefetchScreening(screeningAddresses());
    });

    async function confirm() {
      if (!selected().size || submitting()) return;
      setSubmitting(true);
      try {
        const { accounts } = await getAccounts();
        if (rows().some(row => selected().has(row) && accounts.some(account => account.address === row.address))) {
          alert({ title: t("Address Already Exists"), content: t("Please choose another address to continue.") });
          return;
        }
        const flagged = await screenAddresses(screeningAddresses());
        if (disposed) return;
        if (flagged) {
          notifyFlagged(flagged);
          return;
        }
        const { type } = importForm();
        const chosen = rows().filter(row => row.type === type && selected().has(row));
        if (type === types.SEED_PHRASE) {
          updateImportForm({ accounts: chosen.map(({ address, path, privateKey, derivationType }) => ({ address, path, privateKey, derivationType })) });
        } else if (hardwareTypes.has(type)) {
          updateImportForm({ accounts: chosen.map(({ address, path, mfp }) => ({ address, path, mfp })) });
        }
        setStep(steps.SHARED_LABEL_WALLET);
      } finally {
        setSubmitting(false);
      }
    }

    function toggle(row) {
      const next = new Set(selected());
      if (next.has(row)) next.delete(row);
      else next.add(row);
      setSelected(next);
    }

    const heading = createComponent(Heading, {
      title: t("Confirm Addresses"),
      get previousStep() { return backSteps.get(importForm().type) ?? steps.IMPORT_TYPE; },
    });
    const list = createAddressList();
    function createAddressList() {
      const rowNodes = createComponent(For, {
        get each() { return rows(); },
        children: row => {
          const button = document.createElement("button");
          const avatar = createComponent(Avatar, { id: row.address, class: "size-9" });
          const address = createComponent(ShortAddress, { address: row.address });
          const amount = createComponent(Amount, {
            class: "font-normal text-zinc-400", value: row.balance, suffix: " SOL", showZero: true,
          });
          button.addEventListener("click", () => toggle(row));
          return renderView(button, () => {
            button.disabled = rows().length === 1 || submitting();
            button.className = [
              "flex h-16 w-full items-center gap-3 rounded-xl bg-zinc-800 px-4 font-medium",
              !button.disabled && "cursor-pointer hover:bg-zinc-700/60",
              (!matches(row.address) || (!showInactive() && !row.isActive)) && "hidden",
            ].filter(Boolean).join(" ");
            return html`${resolveView(avatar)}
              <div class="space-y--0.5 flex flex-col items-start">${resolveView(address)}${resolveView(amount)}</div>
              <div class="flex-1"></div>
              <div class="size-6 ${selected().has(row) ? "i-tabler:square-check-filled bg-primary-200" : "i-tabler:square bg-zinc-600"}"></div>`;
          });
        },
      });
      return createComponent(ScrollArea, { class: "max-h-45vh space-y-2", get children() { return rowNodes(); } });
    }

    return setupCard(() => html`
      ${resolveView(heading)}
      <p class="leading-tight text-zinc-400">${t("The following addresses will be added:")}</p>
      ${balanceUnavailable() ? html`<p class="leading-tight text-yellow-400">${t("Could not check balances. Review the addresses before importing.")}</p>` : nothing}
      ${rows().length > 1 ? searchField(search(), value => {
        setSearch(value);
        if (value) setShowInactive(true);
      }, { id: searchId, placeholder: t("Search address") }) : nothing}
      <div class="rounded bg-zinc-900">
        ${rows().length ? resolveView(list) : html`<div class="flex h-16 items-center justify-center rounded-xl bg-zinc-800">
          <wa-spinner label=${t("Loading")} class="size-6  text-zinc-400"></wa-spinner></div>`}
        ${needle() && !rows().some(({ address }) => matches(address)) ? html`<div class="p-3 text-center break-all text-zinc-500">No addresses match "${search().trim()}"</div>` : nothing}
        ${inactiveCount() && !showInactive() ? html`<button
          class="transition-100 mt-2 flex w-full cursor-pointer items-center justify-center gap-1 text-center font-medium text-zinc-400 hover:text-zinc-100"
          @click=${() => setShowInactive(true)}><div>${t("View")} ${inactiveCount()} ${t("More")}</div><div class="i-tabler:chevron-down size-5.5"></div></button>` : nothing}
        <wa-button class="mt-4 w-full" variant="brand" ?disabled=${!selected().size || submitting()}
          @click=${confirm}>${submitting() ? t("Loading...") : t("Confirm")}</wa-button>
      </div>`);
  };
}
