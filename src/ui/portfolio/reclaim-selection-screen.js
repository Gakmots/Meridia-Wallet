import { t } from "../i18n/index.js";
import { html, nothing } from "../vendor/lit-html.js";
import { createComponent, For, onMount } from "../runtime/solid-reactivity.js";
import { renderView, resolveView } from "../runtime/render-view.js";
import { ApprovalButtons } from "../approvals/approval-controls.js";
import { BalanceAmount } from "../components/amount-display.js";
import { CompactNumber } from "../components/compact-number.js";
import { ShortAddress } from "../components/short-address.js";
import { TokenImage } from "../components/token-image.js";
import { PageHeader } from "../router/wallet-header.js";
import { useBack } from "../runtime/wallet-environment.js";
import { useReclaim } from "./reclaim-context.js";
import { reclaimViews } from "./reclaim-selection.js";

function sol(value) {
  return resolveView(createComponent(BalanceAmount, {
    value, suffix: " SOL", showZero: true,
    override: { minimumFractionDigits: 3, maximumFractionDigits: 3 },
  }));
}

function tokenRow(token, selection) {
  const { id, symbol, icon, isVerified, reclaimableLamports } = token;
  const image = createComponent(TokenImage, { src: icon, class: "size-6" });
  const address = createComponent(ShortAddress, { address: id });
  const row = document.createElement("div");
  row.className = "reclaim-row flex h-12 cursor-pointer items-center gap-3 pr-4 pl-8 hover:bg-zinc-900";
  row.addEventListener("click", event => {
    if (!event.target.closest("wa-checkbox, .reclaim-address")) selection.toggleToken(id);
  });
  return renderView(row, () => {
    const selected = selection.isSelected(id);
    return html`
      <wa-checkbox aria-label=${symbol || id} .checked=${selected} @change=${() => selection.toggleToken(id)}></wa-checkbox>
      ${resolveView(image)}
      <div class="min-w-0 flex-1">
        <div class="flex items-center gap-1">
          <span class="truncate">${symbol || id.slice(0, 4)}</span>
          ${isVerified ? html`<span class="i-tabler:rosette-discount-check text-primary-200 size-3.5"></span>` : nothing}
        </div>
        <div class="reclaim-address text-xs text-zinc-400">${resolveView(address)}</div>
      </div>
      <span class="text-sm font-medium text-zinc-400">${sol(Number(reclaimableLamports ?? 0) / 1e9)}</span>
    `;
  });
}

function opportunities(selection) {
  const { holdings, reclaimableTokens, isAllSelected } = selection;
  const rows = createComponent(For, {
    get each() { return reclaimableTokens(); },
    children: token => tokenRow(token, selection),
  });
  function toggleAll() {
    if (isAllSelected()) selection.deselectAll();
    else selection.selectAll();
  }
  return renderView(document.createElement("div"), () => {
    if (holdings.isError || holdings.data?.reclaimError) {
      return html`<wa-callout variant="danger">
        ${holdings.data?.reclaimError ?? t("Unable to load reclaim opportunities. Please try again.")}
        <wa-button appearance="plain" @click=${() => holdings.refetch()}>${t("Try again")}</wa-button>
      </wa-callout>`;
    }
    if (!holdings.data) return html`<div class="p-8 text-center"><wa-spinner label=${t("Loading")}></wa-spinner></div>`;
    const tokens = reclaimableTokens();
    if (!tokens.length) return html`<div class="p-3 text-center">
      <div class="i-tabler:recycle mx-auto my-4 size-7 text-zinc-400"></div>
      <div class="mb-2 font-medium">${t("Your eligible token accounts will appear here!")}</div>
      <div class="text-sm text-zinc-400">${t("No SOL available to reclaim from your token accounts")}</div>
    </div>`;
    const total = tokens.reduce((sum, token) => sum + Number(token.reclaimableLamports ?? 0), 0);
    return html`<div class="reclaim-list">
      <wa-checkbox aria-label=${t("Select all eligible tokens")} .checked=${isAllSelected()} @change=${toggleAll}></wa-checkbox>
      <wa-details open>
        <div slot="summary" class="flex h-15 w-full items-center gap-3 pr-4 text-left">
          <div class="flex-1"><div class="text-sm font-semibold">${t("Eligible Tokens")}</div>
            <div class="text-sm leading-none text-zinc-400">${tokens.length === 1 ? t`${tokens.length} token with reclaimable SOL` : t`${tokens.length} tokens with reclaimable SOL`}</div>
          </div>
          <span class="text-sm font-semibold">${sol(total / 1e9)}</span>
          <span class="i-tabler:chevron-down disclosure-icon size-5 text-zinc-500"></span>
        </div>
        ${resolveView(rows)}
      </wa-details>
    </div>`;
  });
}

export function ReclaimSelection() {
  const goBack = useBack();
  const selection = useReclaim();
  const { holdings, selectedTokens, estimatedReclaimAmount, solPrice } = selection;
  onMount(() => selection.selectAll());
  const header = createComponent(PageHeader, { title: t("Reclaim SOL") });
  const list = opportunities(selection);
  const actions = createComponent(ApprovalButtons, {
    onCancelClick: () => goBack(),
    onApproveClick: () => selection.setView(reclaimViews.REVIEW),
    approveTitle: t("Review"),
    get isApproveDisabled() {
      return selectedTokens().length === 0 || holdings.isError || !!holdings.data?.reclaimError;
    },
  });
  const screen = document.createElement("div");
  screen.className = "relative flex-1 bg-zinc-950";
  return renderView(screen, () => {
    const count = selectedTokens().length;
    const usd = createComponent(CompactNumber, {
      class: "text-sm", type: "compact", value: estimatedReclaimAmount() * solPrice(), prefix: "$",
    });
    return html`<div class="absolute inset-0 flex flex-col">
      <div class="min-h-0 flex-1 overflow-y-auto">
        <div class="p-4">${resolveView(header)}</div>
        <div class="mb-4 px-4 text-sm leading-tight text-zinc-400">${t("Recover SOL by closing eligible empty token accounts or reclaiming excess SOL from accounts that stay open. Your tokens stay in your wallet.")}</div>
        ${list}
      </div>
      <div class="space-y-4 px-4 py-3">
        <div class="flex items-center justify-between">
          <div>${t("Estimated Reclaim")}<div class="text-sm text-zinc-400">${count === 1 ? t`${count} token selected` : t`${count} tokens selected`}</div></div>
          <div class="text-right"><div class="font-medium">${sol(estimatedReclaimAmount())}</div>
            <div class="text-zinc-400">${resolveView(usd)}</div></div>
        </div>
        ${resolveView(actions)}
      </div>
    </div>`;
  });
}
