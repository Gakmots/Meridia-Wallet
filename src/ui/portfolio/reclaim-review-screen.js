import { t } from "../i18n/index.js";
import { html, nothing } from "../vendor/lit-html.js";
import { renderView, resolveView } from "../runtime/render-view.js";
import { ApprovalButtons } from "../approvals/approval-controls.js";
import { BalanceAmount } from "../components/amount-display.js";
import { CompactNumber } from "../components/compact-number.js";
import { ShortAddress } from "../components/short-address.js";
import { batch, createComponent, createMemo, createSignal, onMount } from "../runtime/solid-reactivity.js";
import { startOwnedTimer } from "../runtime/owned-browser-effects.js";
import { useBlockExplorer, useMetrics, useWallet, WalletClient, walletEventTypes } from "../runtime/wallet-environment.js";
import { useNavigate } from "../vendor/router.js";
import { WalletRoute } from "../wallet-routes.js";
import { useInvalidatePortfolio } from "./invalidate-portfolio.js";
import { executeReclaim } from "./reclaim-api.js";
import { useReclaim, useReviewPrompt } from "./reclaim-context.js";
import { useReclaimQuote } from "./reclaim-quote.js";
import { reclaimViews } from "./reclaim-selection.js";
import { reclaimChangedMints, signHardwareReclaims } from "./reclaim-signing.js";

function sol(value, minimumFractionDigits = 6) {
  return resolveView(createComponent(BalanceAmount, {
    value, suffix: " SOL", showZero: true,
    override: { minimumFractionDigits, maximumFractionDigits: 6 },
  }));
}

function usd(value) {
  return resolveView(createComponent(CompactNumber, { value, type: "compact", prefix: "$" }));
}

function summaryRow(title, value) {
  return html`<div class="flex h-13 items-center justify-between px-4">
    <span class="text-zinc-400">${title}</span><div class="font-medium">${value}</div>
  </div>`;
}

function reclaimDetails(quote, tokens, counts) {
  const symbols = new Map(tokens.map(token => [token.id, token.symbol]));
  return html`<div class="mb-4 space-y-3">
    <wa-details class="overflow-hidden rounded-xl bg-zinc-900">
      <div slot="summary" class="flex h-13 w-full cursor-pointer items-center justify-between gap-3 px-4 text-left">
        <div class="space-y-0.5"><div class="text-sm font-medium">${t("Accounts to reclaim")}</div>
          <div class="text-xs text-zinc-400">${counts.partial} ${t("partial ·")} ${counts.close} ${t("close")}</div>
        </div>
        <div class="flex items-center gap-2">${quote.accounts.length}
          <span class="i-tabler:chevron-down disclosure-icon size-4 text-zinc-400"></span>
        </div>
      </div>
      <div class="divide-y divide-zinc-800 border-t border-zinc-800">
        ${quote.accounts.map(({ account, mint, action }) => html`
          <div class="flex h-13 items-center justify-between gap-3 px-4 text-sm">
            <div class="min-w-0"><div class="truncate font-medium">${symbols.get(mint) || mint.slice(0, 4)}</div>
              <div class="text-zinc-400">${resolveView(createComponent(ShortAddress, { address: account }))}</div>
            </div>
            <div class="shrink-0 space-y-1 text-right">
              <wa-badge appearance="filled" variant=${action === "excess" ? "brand" : "neutral"}>
                ${action === "close" ? t("Close account") : t("Partial reclaim")}
              </wa-badge>
              ${action === "excess" ? html`<div class="text-xs text-zinc-400">${t("Account stays open")}</div>` : nothing}
            </div>
          </div>`)}
      </div>
    </wa-details>
    ${quote.skippedMints?.length ? html`<div class="text-sm text-zinc-400">${t("Some selected accounts were skipped. Only the accounts in this list are included.")}</div>` : nothing}
  </div>`;
}

export function ReclaimReview() {
  const { setView, selectedTokens, solPrice } = useReclaim();
  const { selectedAccount } = useWallet();
  const { openExplorer } = useBlockExplorer();
  const { sendEvent } = useMetrics();
  const { showRatePrompt } = useReviewPrompt();
  const owner = createMemo(() => selectedAccount()?.address);
  const usesHardware = createMemo(() => ["ledger", "keystone", "trezor"].includes(selectedAccount()?.type ?? ""));
  const navigate = useNavigate();
  const invalidatePortfolio = useInvalidatePortfolio();
  const [executionState, setExecutionState] = createSignal(null);
  const [signatures, setSignatures] = createSignal([]);
  const [executionError, setExecutionError] = createSignal(null);
  const [completedAccounts, setCompletedAccounts] = createSignal(null);
  const { quote, isRefreshing, error: quoteError, canApprove, cacheDeadline, approve, refresh: refreshQuote } = useReclaimQuote({
    owner,
    mints: () => selectedTokens().map(token => token.id),
    hardware: usesHardware
  });
  const isPartial = createMemo(() => {
    const count = completedAccounts();
    return count !== null && count < (quote()?.accounts.length ?? 0);
  });
  const stage = createMemo(() => {
    if (executionState()) return executionState();
    if (quoteError()) return "simulation_error";
    return quote() ? "simulation_success" : "idle";
  });
  const error = createMemo(() => executionError() ?? quoteError());
  const [submittedTokens, setSubmittedTokens] = createSignal(null);
  const displayedTokens = createMemo(() => submittedTokens() ?? selectedTokens());
  const totalSol = createMemo(() => Number(quote()?.netLamportsReclaimed ?? 0) / 1e9);
  const actionCounts = createMemo(() => {
    const accounts = quote()?.accounts ?? [];
    return {
      partial: accounts.filter(account => account.action === "excess").length,
      close: accounts.filter(account => account.action === "close").length
    };
  });
  startOwnedTimer(() => {
    if (stage() === "simulation_success") refreshQuote();
  }, 10_000, setInterval);
  onMount(refreshQuote);

  async function submitReclaim() {
    if (stage() !== "simulation_success") return;
    if (usesHardware()) setCompletedAccounts(0);
    const approvedQuote = approve();
    if (!approvedQuote) {
      setExecutionState("tx_error");
      return;
    }
    setExecutionState("tx_sending");
    sendEvent(walletEventTypes.RECLAIM_INITIATED, {
      n_accounts: approvedQuote.accounts.length,
      total_value_sol: totalSol()
    });
    setSubmittedTokens(selectedTokens());
    const signerAddress = owner();
    const changedMints = reclaimChangedMints(approvedQuote.accounts, selectedTokens());
    const signingOptions = {
      origin: window.location.origin,
      signerAddress,
      skipApproval: true,
      forcePopup: true
    };
    const addSignature = signature => setSignatures(previous => [...previous, signature]);
    let shouldInvalidate = false;
    try {
      if (usesHardware()) {
        await signHardwareReclaims({
          quote: approvedQuote,
          cacheDeadline: cacheDeadline(),
          async sign(preparedTransaction, devicePrepared) {
            const { signedTransactions, lastValidBlockHeight } = await WalletClient.signTransactions({
              ...signingOptions,
              transactions: [preparedTransaction.transaction],
              refreshBlockhash: true,
              devicePrepared
            });
            shouldInvalidate = true;
            const [signedTransaction] = signedTransactions;
            if (!signedTransaction || !lastValidBlockHeight) {
              throw new Error("Unable to refresh the reclaim transaction. Please try again.");
            }
            return { signedTransaction, lastValidBlockHeight };
          },
          execute: executeReclaim,
          onSignature: addSignature,
          onProgress: setCompletedAccounts
        });
      } else {
        const { signedTransactions } = await WalletClient.signTransactions({
          ...signingOptions,
          transactions: approvedQuote.transactions.map(entry => entry.transaction)
        });
        shouldInvalidate = true;
        for (const [index, { requestId }] of approvedQuote.transactions.entries()) {
          const result = await executeReclaim({
            requestId,
            signedTransaction: signedTransactions[index]
          });
          if (result.signature) addSignature(result.signature);
          if (result.code !== 0) throw new Error(result.error ?? t("Transaction failed"));
        }
      }
      sendEvent(walletEventTypes.RECLAIM_COMPLETED, {
        n_accounts: approvedQuote.accounts.length,
        value_reclaimed_sol: totalSol(),
        outcome: "success"
      });
      setExecutionState("tx_success");
      showRatePrompt();
    } catch (failure) {
      console.error(failure);
      const completed = completedAccounts();
      if (completed) {
        sendEvent(walletEventTypes.RECLAIM_COMPLETED, {
          n_accounts: completed,
          value_reclaimed_sol: undefined,
          outcome: "partial"
        });
      }
      batch(() => {
        setExecutionState("tx_error");
        setExecutionError(failure instanceof Error ? failure.message : t("Transaction failed"));
      });
    } finally {
      if (shouldInvalidate) invalidatePortfolio(signerAddress, { mints: changedMints });
    }
  }

  function totals(activeQuote, partialFailure) {
    const count = activeQuote?.accounts.length;
    const accounts = isPartial() ? t`${completedAccounts()} of ${count} reclaimed` : count ?? "—";
    const amount = (primary, secondary) => {
      if (partialFailure) return "—";
      if (!activeQuote) return html`<wa-skeleton effect="sheen" class="h-6 w-24"></wa-skeleton>`;
      return html`<div class="text-right">${primary()}<div class="text-sm font-normal text-zinc-400">${secondary()}</div></div>`;
    };
    const gas = Number(activeQuote?.gasCostLamports ?? 0) / 1e9;
    return html`
      ${summaryRow(t("Accounts"), accounts)}
      ${summaryRow(t("Net Reclaim"), amount(() => sol(totalSol()), () => usd(activeQuote.netReclaimedUsdAmount ?? totalSol() * solPrice())))}
      ${summaryRow(t("Network Fee"), amount(() => usd(activeQuote.gasCostUsdAmount ?? gas * solPrice()), () => sol(gas, 2)))}
      ${signatures().map((signature, index) => summaryRow(
        signatures().length > 1 ? t`Transaction ${index + 1}` : t("Transaction"),
        html`<div class="flex items-center text-primary-200">
          <button type="button" aria-label=${t("Open transaction")} class="i-tabler:external-link mr-1 size-4.5"
            @click=${() => openExplorer({ type: "tx", value: signature })}></button>
          ${resolveView(createComponent(ShortAddress, {
            address: signature, class: "border-b border-dashed",
            onClick: () => openExplorer({ type: "tx", value: signature }),
          }))}
        </div>`))}
    `;
  }

  const buttons = createComponent(ApprovalButtons, {
    get onCancelClick() {
      return stage() === "tx_success" ? () => navigate(WalletRoute.HOME) : () => setView(reclaimViews.SELECT);
    },
    onApproveClick: submitReclaim,
    get cancelTitle() { return stage() === "tx_success" ? t("Close") : t("Back"); },
    approveTitle: t("Reclaim SOL"),
    get isApproveDisabled() { return stage() !== "simulation_success" || !canApprove(); },
    get isApproveLoading() { return isRefreshing() && !canApprove(); },
  });
  const screen = document.createElement("div");
  screen.className = "flex flex-1 flex-col p-4 pb-8";
  return renderView(screen, () => {
    const current = stage();
    const activeQuote = quote();
    const failed = current === "tx_error" || current === "simulation_error";
    const done = current === "tx_success";
    const partial = current === "tx_error" && (completedAccounts() ?? 0) > 0;
    const title = partial ? t("Partially Reclaimed SOL") : failed ? t("Failed to Reclaim SOL")
      : done ? t("SOL Reclaimed") : current === "tx_sending" ? t("Reclaiming...") : t("Reclaim SOL");
    const icon = failed ? "i-tabler:x text-red-400" : done ? "i-tabler:check text-green-400" : "i-tabler:recycle text-primary-200";
    const count = activeQuote?.accounts.length;
    return html`
      <div class="mb-5 flex flex-col items-center justify-center">
        <div class="my-6">${current === "tx_sending" ? html`<wa-spinner label=${t("Reclaiming")}></wa-spinner>`
          : html`<div class="size-10 ${icon}"></div>`}</div>
        <div class="text-2xl font-semibold">${title}</div>
        <div class="mt-2 font-medium text-zinc-400">${failed ? error() ?? t("An error occurred")
          : activeQuote ? html`${count} ${count === 1 ? t("account") : t("accounts")} · ${sol(totalSol())}` : t("Preparing reclaim...")}</div>
      </div>
      <div class="mb-4 divide-y divide-zinc-800 overflow-hidden rounded-xl bg-zinc-900">
        ${totals(activeQuote, current === "tx_error" && isPartial())}
      </div>
      ${activeQuote ? reclaimDetails(activeQuote, displayedTokens(), actionCounts()) : nothing}
      <div class="flex-1"></div>
      ${done || current === "tx_error" ? nothing : html`<wa-callout variant="warning">${t("This action cannot be reversed, please check the details carefully before proceeding.")}</wa-callout>`}
      ${resolveView(buttons)}`;
  });
}
