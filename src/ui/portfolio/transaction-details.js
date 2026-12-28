import { dateLocale, t } from "../i18n/index.js";
import { walletDialog } from "../components/dialog.js";
import { html, nothing } from "../vendor/lit-html.js";
import { createComponent, For } from "../runtime/solid-reactivity.js";
import { renderView, resolveView } from "../runtime/render-view.js";
import { WalletRoute } from "../wallet-routes.js";

export function repeatSwapRoute(transaction, source) {
  const type = transaction.type.trim().toLowerCase();
  const platform = transaction.platform.trim().toLowerCase();
  const isSwap = type.includes("swap") || type === "jupiterz" || (platform === "okx" && type === "aggregator v6");
  if (transaction.status !== "success" || !isSwap) return null;
  const debit = transaction.balanceChanges.find(change => change.amount < 0);
  const credit = transaction.balanceChanges.find(change => change.amount > 0);
  if (!debit || !credit || debit.id === credit.id) return null;
  const query = new URLSearchParams({ sell: debit.id, buy: credit.id });
  if (source) query.set("source", source);
  return `${WalletRoute.SWAP}?${query}`;
}

export function createTransactionDetails({
  Image, ShortAddress, ChangeAmount, ScrollArea, dash, tokenClickEvent, useBlockExplorer,
  useMetrics, useNavigate, useSearchParams,
}) {
  return function TransactionDetails(props) {
    const { openExplorer } = useBlockExplorer();
    const { sendEvent } = useMetrics();
    const navigate = useNavigate();
    const [search] = useSearchParams();

    function changeRow(change) {
      const image = createComponent(Image, { src: change.icon });
      const amount = createComponent(ChangeAmount, {
        value: change.amount, override: { minimumFractionDigits: 2, maximumFractionDigits: 9 },
      });
      const button = document.createElement("button");
      button.className = "transition-100 flex w-full cursor-pointer items-center gap-3 px-4 py-3 text-left hover:bg-zinc-800";
      button.addEventListener("click", () => {
        if (props.tokenRowClickSource) sendEvent(tokenClickEvent, {
          token_symbol: change.symbol, mint: change.id, source: props.tokenRowClickSource,
        });
        props.onClose();
        navigate(WalletRoute.ASSETS(change.id));
      });
      return renderView(button, () => html`${resolveView(image)}
        <div class="min-w-0 truncate font-semibold">${change.symbol || change.id.slice(0, 4)}</div><div class="flex-1"></div>
        <div class="text-right font-medium ${change.amount < 0 ? "text-red-400" : change.amount > 0 ? "text-green-400" : ""}">${resolveView(amount)}</div>`);
    }

    function transactionBody(read) {
      const image = createComponent(Image, {
        get src() { return read().platformImage; }, class: "mt-8 mb-4 size-16 shrink-0", hd: true,
      });
      const signature = createComponent(ShortAddress, {
        get address() { return read().signature; }, copyOnTriggerClick: true,
        class: "cursor-pointer border-b border-dashed border-zinc-500 font-medium",
      });
      const changes = createComponent(For, { get each() { return read().balanceChanges; }, children: changeRow });
      const scroll = createComponent(ScrollArea, {
        class: "min-h-0", gradientClass: "from-zinc-950/0 to-zinc-950", get children() { return changes(); },
      });
      const view = document.createElement("div");
      view.className = "flex min-h-0 flex-col items-center";
      const itemClass = "flex items-center justify-between px-4 py-3";
      return renderView(view, () => {
        const transaction = read();
        const success = transaction.status === "success";
        const repeat = !props.hideSwapAgain && repeatSwapRoute(transaction, search.source);
        return html`${resolveView(image)}
          <div class="font-medium text-zinc-400">${transaction.platform}</div>
          <div class="mt-6 flex min-h-0 w-full flex-col divide-y divide-zinc-800 rounded-b-xl bg-zinc-950">
            <div class=${itemClass}><div class="text-zinc-400">${t("Date")}</div><div class="font-medium">${new Date(transaction.timestamp).toLocaleString(dateLocale)}</div></div>
            <div class="flex min-h-0 flex-col"><div class="flex items-center justify-between px-4 pt-3 ${transaction.balanceChanges.length === 0 ? "pb-3" : ""}">
              <div class="text-zinc-400">${t("Balance Changes")}</div><div class="text-zinc-400">${transaction.balanceChanges.length === 0 ? dash : ""}</div></div>
              ${resolveView(scroll)}</div>
            <div class=${itemClass}><div class="text-zinc-400">${t("Status")}</div>
              <div class="font-medium ${success ? "text-green-400" : transaction.status === "revert" ? "text-red-400" : ""}">${success ? t("Successful") : t("Failed")}</div></div>
            <div class=${itemClass}><div class="text-zinc-400">${t("Signature")}</div>${resolveView(signature)}</div>
            <div class="flex items-center gap-2 px-4 py-3">
              <wa-button appearance="filled" class="flex-1"
                @click=${() => openExplorer({ type: "tx", value: transaction.signature })}><div class="i-tabler:external-link size-5"></div>${t("View Txn")}</wa-button>
              ${repeat ? html`<wa-button variant="brand" class="flex-1"
                @click=${() => { props.onClose(); navigate(repeat); }}>${t("Swap Again")}</wa-button>` : nothing}
            </div>
          </div>`;
      });
    }

    return walletDialog({
      when: () => props.transaction,
      title: transaction => transaction.type,
      body: transactionBody,
      close: props.onClose,
    });
  };
}
