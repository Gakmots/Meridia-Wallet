import { t } from "../i18n/index.js";
import { searchField } from "../components/search-field.js";
import { assetRow } from "./asset-row.js";
import { BalanceAmount, Percentage } from "../components/amount-display.js";
import { CompactNumber } from "../components/compact-number.js";
import { TokenImage } from "../components/token-image.js";
import { batch, createComponent, createMemo, createSignal, For, onMount } from "../runtime/solid-reactivity.js";
import { html, nothing } from "../vendor/lit-html.js";
import { renderView, resolveView } from "../runtime/render-view.js";
import { wellKnownTokens } from "../portfolio/token-constants.js";
import { PageHeader } from "../router/wallet-header.js";
import { useTokenPortfolio } from "../runtime/wallet-data.js";
import { useSend } from "./send-route-context.js";
import { sendViews } from "./send-state.js";
import { isFrozenIssue, tokenAccountIssue } from "./token-account.js";

export function SendAssetPicker() {
  const { selectedAsset, setMint, setView } = useSend();
  const portfolio = useTokenPortfolio();
  const [query, setQuery] = createSignal("");
  const filtered = createMemo(() => {
    const keyword = query().trim().toLowerCase();
    return (portfolio.data?.tokens ?? []).filter(token => token.amount > 0 &&
      (token.symbol.toLowerCase().includes(keyword) || token.id.toLowerCase().includes(keyword)));
  });
  const back = () => setView(sendViews.FORM);
  function select(token) {
    batch(() => { setMint(token.id); back(); });
  }

  onMount(() => document.getElementById("asset-input")?.focus());
  const header = createComponent(PageHeader, { title: t("Select Asset"), onBack: back });
  const rows = createComponent(For, {
    get each() { return filtered(); },
    children: token => {
      const fiat = createComponent(BalanceAmount, {
        value: token.value, prefix: "$", override: { minimumFractionDigits: 2, maximumFractionDigits: 2 },
      });
      const balance = createComponent(BalanceAmount, { value: token.amount, showZero: true });
      return assetRow({
        token, select,
        selected: () => selectedAsset()?.id === token.id,
        frozen: () => isFrozenIssue(tokenAccountIssue(token, "spend", wellKnownTokens.SOL.id)),
        icon: createComponent(TokenImage, { src: token.icon }),
        price: createComponent(CompactNumber, { value: token.price, prefix: "$", type: "long" }),
        change: createComponent(Percentage, { value: token.priceChange }),
        holding: html`<div class="space-y-0.5 text-right">
          <div class="leading-none font-medium">${resolveView(fiat)}</div>
          <div class="text-sm leading-none text-zinc-400">${resolveView(balance)}</div>
        </div>`,
      });
    },
  });
  return renderView(document.createElement("div"), () => html`
    <div class="px-4 pt-4">${resolveView(header)}</div>
    <div class="p-4">${searchField(query(), setQuery)}</div>
    <div>${resolveView(rows)}
      ${portfolio.data ? html`<div class="border-t border-zinc-800 p-3 text-center text-zinc-600">${t("No more tokens")}</div>` : nothing}
    </div>`);
}
