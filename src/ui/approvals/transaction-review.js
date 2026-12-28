import { t } from "../i18n/index.js";
import { validBalanceChanges } from "../../shared/simulation-data.js";
import { scanFeedback } from "./scan-feedback.js";
import { ledgerSigningControl } from "../hardware/clear-signing.js";
import { disclosure } from "../components/disclosure.js";
import { html, nothing } from "../vendor/lit-html.js";
import { For, createComponent, createMemo, untrack } from "../runtime/solid-reactivity.js";
import { renderView, resolveView } from "../runtime/render-view.js";
import { hostnameFromOrigin } from "./connection-approval.js";

const WARNING_CLASS = "rounded-xl bg-yellow-900/15 px-4 py-3 text-sm text-yellow-400 ring-1 ring-yellow-800";
const FAILURE_CLASS = "rounded-xl bg-red-900/15 px-4 py-3 text-red-400 ring-1 ring-red-800";
const BALANCE_PLACEHOLDER = html`
  <div class="flex items-center gap-3">
    <wa-skeleton effect="sheen" class="size-8 rounded-full bg-zinc-800"></wa-skeleton>
    <wa-skeleton effect="sheen" class="h-5 w-12 rounded bg-zinc-800"></wa-skeleton>
    <div class="flex-1"></div>
    <div class="flex flex-col items-end gap-1">
      <wa-skeleton effect="sheen" class="h-5 w-26 rounded bg-zinc-800"></wa-skeleton>
      <wa-skeleton effect="sheen" class="h-3 w-12 rounded bg-zinc-800"></wa-skeleton>
    </div>
  </div>
`;

export function createTransactionReview({
  AddressLabel, ApprovalButtons, CompactAmount, FixedAmount, FlexibleAmount,
  RiskWarning, RiskAdvisory, TokenIcon, WalletApi, WalletClient,
  isAutoApproveHost, isDurableNonce, isExtensionUrl,
  summarizeSimulation, summarizeTransactionChanges, useModal, useQuery, useSearchParams, useSiteScan,
}) {
  function balanceChangeRow(change, tokenFindings) {
    const risk = () => tokenFindings().get(change.id);
    const icon = createComponent(TokenIcon, { src: change.icon });
    const address = change.name ? createComponent(AddressLabel, {
      address: change.id, class: "text-sm leading-none text-zinc-400",
    }) : nothing;
    const amount = createComponent(FlexibleAmount, {
      value: change.amount, override: { minimumFractionDigits: 2, maximumFractionDigits: 9 },
    });
    const value = createComponent(FixedAmount, {
      value: change.value, prefix: "$", override: { minimumFractionDigits: 2, maximumFractionDigits: 2 },
    });
    const amountColor = change.amount < 0 ? "text-red-400" : change.amount > 0 ? "text-green-400" : "";
    return () => html`
      <div class="flex items-center gap-3 py-0.5">
        ${resolveView(icon)}
        ${change.name ? html`
          <div class="flex min-w-0 flex-col gap-0.5">
            <div class="truncate leading-none font-semibold">${change.name}</div>
            ${resolveView(address)}
          </div>` : html`<div class="min-w-0 truncate font-semibold">${change.symbol}</div>`}
        ${risk() ? html`<span class="shrink-0 rounded bg-yellow-900/15 px-1 py-0.5 text-xs leading-none ${risk() === "MALICIOUS"
          ? "text-red-400" : "text-yellow-400"}" title=${risk() === "MALICIOUS" ? t("Flagged as malicious") : t("Token risk warning")}>${t("Flagged")}</span>` : nothing}
        <div class="flex-1"></div>
        <div class="flex flex-col items-end gap-0.5">
          <div class="leading-none font-medium ${amountColor}">${resolveView(amount)}</div>
          <div class="text-sm leading-none text-zinc-400">${resolveView(value)}</div>
        </div>
      </div>
    `;
  }

  function balanceRows(changes, tokenFindings) {
    return createComponent(For, {
      get each() { return changes(); },
      children: change => balanceChangeRow(change, tokenFindings),
    });
  }

  function perTransactionChanges(transactions, defaultOpen, tokenFindings) {
    return disclosure({
      defaultOpen,
      class: "rounded-xl bg-zinc-900 px-4 py-3",
      summaryClass: "group flex w-full cursor-pointer items-center gap-2",
      summary() {
        const title = document.createElement("div");
        title.className = "text-zinc-400";
        title.textContent = t("Changes per transaction");
        const spacer = document.createElement("div");
        spacer.className = "flex-1";
        const icon = document.createElement("div");
        icon.className = "i-tabler:chevron-down transition-100 disclosure-icon size-5 flex-none text-zinc-500 group-hover:text-zinc-50";
        return [title, spacer, icon];
      },
      body() {
        const list = document.createElement("div");
        list.className = "space-y-3 pt-3";
        const rows = createComponent(For, {
          get each() { return transactions(); },
          children(transaction) {
            const net = transaction.net === undefined ? "—" : createComponent(FlexibleAmount, {
              class: "font-normal", value: transaction.net, prefix: "$",
            });
            const changes = balanceRows(() => transaction.changes, tokenFindings);
            return () => html`
              <div>
                <div class="flex items-center justify-between px-0.5 text-xs font-semibold tracking-wider text-zinc-500 uppercase">
                  <span>${t("Transaction")} ${transaction.index + 1}</span>
                  ${resolveView(net)}
                </div>
                ${resolveView(changes)}
              </div>
            `;
          },
        });
        return renderView(list, () => resolveView(rows));
      },
    });
  }

  return function TransactionReview(props) {
    const [query] = useSearchParams();
    const origin = createMemo(() => typeof query.origin === "string" ? query.origin : "");
    const { scan, report } = useSiteScan(() => ({
      site: origin(), tx: props.pendingTx.transactions, account: props.pendingTx.signerAddress, scanTrustedSites: true,
    }));
    const malicious = createMemo(() => scan.data?.verdict === "MALICIOUS" || scan.data?.result === "MALICIOUS");
    const findings = createMemo(() => Array.isArray(scan.data?.findings) ? scan.data.findings.filter(Boolean) : []);
    const warningLines = createMemo(() => {
      const messages = Array.isArray(scan.data?.warnings) ? scan.data.warnings : [];
      const descriptions = findings().map(finding => finding.description);
      return [...new Set([...messages, ...descriptions].filter(line => typeof line === "string" && line.trim()))];
    });
    const tokenFindings = createMemo(() => {
      const byAddress = new Map();
      for (const { address, severity } of findings()) {
        if (typeof address !== "string" || !["MALICIOUS", "WARNING"].includes(severity)) continue;
        if (byAddress.get(address) !== "MALICIOUS") byAddress.set(address, severity);
      }
      return byAddress;
    });
    const usesDurableNonce = createMemo(() => props.pendingTx.transactions.some(transaction => isDurableNonce(transaction)));
    const simulation = useQuery(() => ({
      queryKey: ["simulate-txs", props.pendingTx.id],
      queryFn: async () => WalletApi.simulateTransaction(props.pendingTx.transactions.length === 1
        ? { tx: props.pendingTx.transactions[0], accounts: props.pendingTx.signerAddress }
        : { bundle: props.pendingTx.transactions, accounts: props.pendingTx.signerAddress }),
      enabled: props.pendingTx.transactions.length >= 1,
      refetchInterval: 5000,
    }));
    const summary = createMemo(() => summarizeSimulation(simulation.data, props.pendingTx.signerAddress));
    const rfqBalanceChanges = createMemo(() => {
      const reply = simulation.data;
      if (reply?.status !== "revert" || !validBalanceChanges(reply.rfqEstimate?.balanceChanges)) return;
      const changes = reply.rfqEstimate.balanceChanges[props.pendingTx.signerAddress];
      return changes?.length ? changes : undefined;
    });
    const balanceChanges = createMemo(() => summary()?.balanceChanges ?? rfqBalanceChanges());
    const transactionChanges = createMemo(() => summarizeTransactionChanges(simulation.data, props.pendingTx.signerAddress));
    const trustedOrigin = createMemo(() => isExtensionUrl(origin()) || isAutoApproveHost(origin()));
    const host = createMemo(() => hostnameFromOrigin(origin()));
    const modal = useModal();
    const { alert } = modal;
    const ledgerControl = props.ledgerSigning
      ? ledgerSigningControl({ ...props.ledgerSigning, temporary: true, modal }) : nothing;

    async function answer(isApproved) {
      const request = props.pendingTx;
      if (!isApproved) return WalletClient.approve({ id: request.id, isApproved: false });
      if (["standalone", "mnemonic", "privy", "readonly"].includes(request.type)) {
        return WalletClient.approveReviewedSignature(request.id, alert);
      }
      props.setView(request.type);
    }

    const signer = createComponent(AddressLabel, {
      get address() { return props.pendingTx.signerAddress; },
    });
    const buttons = ApprovalButtons({
      onCancelClick: () => answer(false),
      onApproveClick: () => answer(true),
      approveTitle: t("Confirm"),
      get isApproveDisabled() { return props.pendingTx.type === "readonly"; },
    });
    const threat = createMemo(() => malicious() ? RiskWarning({
      subject: t("transaction"), action: t("approve this transaction"),
      get warnings() { return warningLines(); },
      get reason() { return scan.data?.reason; },
    }) : nothing);
    const hasWarnings = createMemo(() => !malicious() && (warningLines().length > 0 || scan.data?.verdict === "WARNING" || scan.data?.result === "WARNING"));
    const feedback = scanFeedback(() => malicious() || hasWarnings() ? scan.data?.reportId : null, report);
    const advisory = createMemo(() => hasWarnings() ? RiskAdvisory({
      get warnings() { return warningLines(); },
      get reason() { return scan.data?.reason; },
    }) : nothing);

    const totalRows = balanceRows(balanceChanges, tokenFindings);
    const hasTransactionChanges = createMemo(() => Boolean(transactionChanges()));
    const individualChanges = createMemo(() => hasTransactionChanges()
      ? perTransactionChanges(transactionChanges, !untrack(balanceChanges), tokenFindings) : nothing);

    const fee = createMemo(() => summary()?.networkFee);
    const hasNetworkFee = createMemo(() => !summary()?.isGasless && Boolean(fee()));
    const networkFee = createMemo(() => hasNetworkFee() ? [
      createComponent(CompactAmount, {
        class: "leading-4 font-medium text-zinc-50", type: "compact", prefix: "$",
        get value() { return fee()?.value; },
      }),
      createComponent(FixedAmount, {
        class: "text-sm font-normal text-zinc-400", suffix: " SOL",
        get value() { return fee()?.amount; },
        override: { minimumFractionDigits: 2, maximumFractionDigits: 6 }, showZero: true,
      }),
    ] : null);

    function simulationPreview() {
      if (simulation.isPending) return [BALANCE_PLACEHOLDER, BALANCE_PLACEHOLDER];
      const isReverted = simulation.data?.status === "revert";
      if (isReverted && !rfqBalanceChanges()) {
        return html`<div class=${FAILURE_CLASS}>${t("Simulation failed. This transaction will likely fail even if submitted on-chain.")}</div>`;
      }
      if (balanceChanges()) return resolveView(totalRows);
      if (hasTransactionChanges()) {
        return html`<div class=${WARNING_CLASS}>${t("These transactions cancel each other out in total. Check each one below.")}</div>`;
      }
      return html`<div class=${WARNING_CLASS}>${t("Unable to estimate balance changes.")}</div>`;
    }

    function feeSummary() {
      if (summary()?.isGasless) return html`
        <div class="flex items-center gap-1 text-zinc-400">
          <div class="i-tabler:gas-station-off size-5"></div><div class="font-medium">${t("Gasless")}</div>
        </div>`;
      const amounts = networkFee();
      return amounts
        ? html`<div class="flex flex-col items-end">${resolveView(amounts)}</div>`
        : html`<div class="font-medium text-zinc-500">–</div>`;
    }

    return () => {
      const transactionCount = props.pendingTx.transactions.length;
      return html`
        ${threat()}
        ${advisory()}
        ${resolveView(feedback())}
        <div class="leading-5 text-zinc-400">${t("Balance changes are estimated. Amounts shown are not guaranteed on execution.")}</div>
        <div class="space-y-3 rounded-xl bg-zinc-900 px-4 py-3">
          <div class="text-zinc-400">${t("Balance Changes")}</div>
          ${rfqBalanceChanges() ? html`
            <div class=${FAILURE_CLASS}>${t("Simulation failed. The RFQ amounts below come from the transaction and are not verified on-chain.")}</div>`
            : nothing}
          ${simulationPreview()}
        </div>
        ${transactionCount > 1 && !trustedOrigin() ? html`
          <div class=${WARNING_CLASS}>
            ${t("Signs")} ${transactionCount} ${t("transactions. Ensure you trust the dapp at")} <span class="font-semibold">${host()}</span> ${t("as it may not submit all transactions.")}
          </div>` : nothing}
        ${resolveView(individualChanges())}
        ${ledgerControl}
        <div class="divide-y divide-zinc-800 rounded-xl bg-zinc-900">
          <div class="flex h-13 items-center justify-between px-4">
            <div class="text-zinc-400">${t("Signer")}</div>
            <div class="font-medium">${resolveView(signer)}</div>
          </div>
          <div class="flex h-13 items-center justify-between px-4">
            <div class="text-zinc-400">${t("Network Fee")}</div>
            ${feeSummary()}
          </div>
        </div>
        <div class="flex flex-1 flex-col justify-end gap-3">
          ${props.pendingTx.autoApproveSessionMinutes ? html`
            <div class=${WARNING_CLASS}>${t`Confirming starts a ${props.pendingTx.autoApproveSessionMinutes}-minute Auto Approve session for ${host()} and this wallet. Your spending limits apply.`}</div>` : nothing}
          ${usesDurableNonce() ? html`
            <div class=${WARNING_CLASS}>${t("This transaction uses a durable nonce. Ensure you trust the dApp and understand the transaction details, as it may be a potential vector for threats.")}</div>`
            : nothing}
          ${props.pendingTx.type === "readonly" ? html`
            <div class=${WARNING_CLASS}>${t("This wallet is read-only and cannot perform any actions.")}</div>` : nothing}
        </div>
        ${buttons}
      `;
    };
  };
}
