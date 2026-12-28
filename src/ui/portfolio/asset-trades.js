import { t } from "../i18n/index.js";
import { html } from "../vendor/lit-html.js";
import { createComponent, For } from "../runtime/solid-reactivity.js";
import { renderView, resolveView } from "../runtime/render-view.js";

const columns = [
  [t("Age"), "flex items-center justify-start gap-0.5 px-4 py-2"],
  [t("Price"), "py-2 pr-4 text-right"],
  [t("Volume"), "py-2 text-right"],
  [t("Tx"), "flex items-center justify-end gap-0.5 px-4 py-2"],
];

export function createAssetTrades({ Amount, RelativeTime, ShortAddress, useQuery, fetchTrades, useWallet, useBlockExplorer }) {
  return function AssetTrades(props) {
    const { selectedAccount } = useWallet();
    const { openExplorer } = useBlockExplorer();
    const query = useQuery(() => ({
      queryKey: ["pnl-activity", selectedAccount()?.address, props.mint],
      queryFn: () => selectedAccount()?.address ? fetchTrades(selectedAccount().address, props.mint) : null,
      enabled: !!selectedAccount()?.address,
    }));

    const rows = createComponent(For, {
      get each() { return query.data?.activity; },
      children: trade => {
        const row = document.createElement("tr");
        const date = createComponent(RelativeTime, { get date() { return new Date(trade.timestamp); }, withoutSuffix: true });
        const price = createComponent(Amount, { type: "compact", get value() { return trade.price; }, prefix: "$" });
        const volume = createComponent(Amount, { type: "long", get value() { return trade.volume; }, prefix: "$" });
        const amount = createComponent(Amount, { type: "long", get value() { return trade.amount; } });
        const signature = createComponent(ShortAddress, {
          get address() { return trade.signature; }, iconOnly: true, copyOnTriggerClick: true,
          class: "hover:text-primary-200 transition-100 py-4 pr-1 pl-4 text-zinc-500",
        });
        return renderView(row, () => {
          const color = trade.type === "buy" ? "text-green-400" : trade.type === "sell" ? "text-red-400" : "";
          const background = trade.type === "buy" ? "bg-green-900/15" : trade.type === "sell" ? "bg-red-900/15" : "";
          return html`<td class="flex h-15 items-center gap-1 px-4"><div class="rounded px-1.5 py-0.5 text-sm font-medium capitalize ${color} ${background}">${trade.type}</div>
            <div class="text-sm ${color}">${resolveView(date)}</div></td>
            <td class="h-15 pr-4 text-right text-sm">${resolveView(price)}</td>
            <td class="space-y--0.25 h-15 text-right text-sm"><div>${resolveView(volume)}</div><div class="text-xs text-zinc-400">${resolveView(amount)}</div></td>
            <td class="h-15"><div class="flex items-center justify-end">${resolveView(signature)}
              <button class="hover:text-primary-200 transition-100 cursor-pointer py-4 pr-4 pl-1 text-zinc-500"
                @click=${() => openExplorer({ type: "tx", value: trade.signature })}><div class="i-tabler:external-link"></div></button></div></td>`;
        });
      },
    });
    const node = document.createElement("div");
    return renderView(node, () => html`<h3 class="decoration-primary-200 p-4 font-medium underline underline-offset-8">${t("Your Trades")}</h3>
      <table class="w-full"><thead><tr class="border-b border-zinc-800">${columns.map(([label, style]) =>
        html`<th class="${style} text-sm font-normal text-zinc-400">${label}</th>`)}</tr></thead>
        <tbody class="divide-y divide-zinc-900 border-b border-zinc-800">
          ${query.isLoading ? Array.from({ length: 5 }, () => html`<tr>
            <td class="h-15 px-4"><wa-skeleton effect="sheen" class="h-4 w-16"></wa-skeleton></td>
            <td class="h-15 pr-4"><div class="flex justify-end"><wa-skeleton effect="sheen" class="h-4 w-16"></wa-skeleton></div></td>
            <td class="h-15"><div class="flex flex-col items-end space-y-1"><wa-skeleton effect="sheen" class="h-4 w-16"></wa-skeleton><wa-skeleton effect="sheen" class="h-3 w-12 rounded bg-zinc-800"></wa-skeleton></div></td>
            <td class="h-15 px-4"><div class="flex justify-end"><wa-skeleton effect="sheen" class="size-4 rounded bg-zinc-800"></wa-skeleton></div></td>
          </tr>`) : query.data?.activity.length === 0
            ? html`<tr><td class="h-45 w-full text-center text-sm font-semibold tracking-wider text-zinc-500" colspan="4">${t("NO TRADES YET")}</td></tr>`
            : resolveView(rows())}
        </tbody></table>`);
  };
}
