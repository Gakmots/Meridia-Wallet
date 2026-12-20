import { html, nothing } from "../vendor/lit-html.js";
import { createComponent, For, Show } from "../runtime/solid-reactivity.js";
import { legacyView } from "../runtime/legacy-view.js";
import { renderView } from "../runtime/render-view.js";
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

function icon(name) {
  const node = document.createElement("div");
  node.className = name;
  return node;
}

export function createTransactionDetails({
  Dialog, Image, ShortAddress, ChangeAmount, ScrollArea, dash, tokenClickEvent, useBlockExplorer,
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
      return renderView(button, () => html`${legacyView(image)}
        <div class="min-w-0 truncate font-semibold">${change.symbol || change.id.slice(0, 4)}</div><div class="flex-1"></div>
        <div class="text-right font-medium ${change.amount < 0 ? "text-red-400" : change.amount > 0 ? "text-green-400" : ""}">${legacyView(amount)}</div>`);
    }

    function transactionBody(read) {
      const image = createComponent(Image, {
        get src() { return read().platformImage; }, class: "mt-8 mb-4 size-16 shrink-0", hd: true,
      });
      const close = createComponent(Dialog.CloseButton, {
        class: "transition-100 absolute top-0 right-0 m-2 cursor-pointer rounded-md p-2 text-zinc-500 hover:bg-zinc-800 hover:text-zinc-200",
        get children() { return icon("i-tabler:x size-5"); },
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
      view.className = "contents";
      const itemClass = "flex items-center justify-between px-4 py-3";
      return renderView(view, () => {
        const transaction = read();
        const success = transaction.status === "success";
        const repeat = !props.hideSwapAgain && repeatSwapRoute(transaction, search.source);
        return html`${legacyView(close)}${legacyView(image)}
          <div class="text-2xl font-semibold">${transaction.type}</div><div class="font-medium text-zinc-400">${transaction.platform}</div>
          <div class="mt-6 flex min-h-0 w-full flex-col divide-y divide-zinc-800 rounded-b-xl bg-zinc-950">
            <div class=${itemClass}><div class="text-zinc-400">Date</div><div class="font-medium">${new Date(transaction.timestamp).toLocaleString()}</div></div>
            <div class="flex min-h-0 flex-col"><div class="flex items-center justify-between px-4 pt-3 ${transaction.balanceChanges.length === 0 ? "pb-3" : ""}">
              <div class="text-zinc-400">Balance Changes</div><div class="text-zinc-400">${transaction.balanceChanges.length === 0 ? dash : ""}</div></div>
              ${legacyView(scroll)}</div>
            <div class=${itemClass}><div class="text-zinc-400">Status</div>
              <div class="font-medium ${success ? "text-green-400" : transaction.status === "revert" ? "text-red-400" : ""}">${success ? "Successful" : "Failed"}</div></div>
            <div class=${itemClass}><div class="text-zinc-400">Signature</div>${legacyView(signature)}</div>
            <div class="flex items-center gap-2 px-4 py-3">
              <button class="transition-100 flex h-10.5 flex-1 cursor-pointer items-center justify-center gap-1 rounded-xl bg-zinc-800 font-semibold text-zinc-100 hover:bg-zinc-700"
                @click=${() => openExplorer({ type: "tx", value: transaction.signature })}><div class="i-tabler:external-link size-5"></div>View Txn</button>
              ${repeat ? html`<button class="bg-primary-200 active:bg-primary-200/80 transition-100 h-10.5 flex-1 cursor-pointer rounded-xl font-semibold text-zinc-950"
                @click=${() => { props.onClose(); navigate(repeat); }}>Swap Again</button>` : nothing}
            </div>
          </div>`;
      });
    }

    return createComponent(Dialog, {
      get open() { return !!props.transaction; },
      onOpenChange(open) { if (!open) props.onClose(); },
      get children() {
        return createComponent(Dialog.Portal, {
          get children() {
            const overlay = createComponent(Dialog.Overlay, { class: "fixed inset-0 z-100 backdrop-blur" });
            const panel = document.createElement("div");
            panel.className = "fixed inset-0 z-101 flex items-center justify-center";
            const content = createComponent(Dialog.Content, {
              class: "max-w-95vw max-h-95vh flex w-md flex-col rounded-xl bg-zinc-900 ring-1 ring-zinc-700",
              get children() {
                return createComponent(Show, {
                  get when() { return props.transaction; },
                  children: transaction => createComponent(Dialog.Description, {
                    class: "relative flex min-h-0 flex-col items-center justify-center",
                    get children() { return transactionBody(transaction); },
                  }),
                });
              },
            });
            return [overlay, renderView(panel, () => legacyView(content))];
          },
        });
      },
    });
  };
}
