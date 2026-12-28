import { t } from "../i18n/index.js";
import { searchField } from "../components/search-field.js";
import { assetRow } from "./asset-row.js";
import { html, nothing } from "../vendor/lit-html.js";
import { batch, createComponent, createEffect, createMemo, createSignal, For, onCleanup, onMount, Show } from "../runtime/solid-reactivity.js";
import { renderView, resolveView } from "../runtime/render-view.js";
import { swapViews } from "./swap-state.js";
import { isFrozenIssue, tokenAccountIssue } from "./token-account.js";

const resultLimit = 15;

export function createSwapAssetPicker({ PageHeader, Image, NumberDisplay, Amount, Percentage, useSwap,
  useTokenPortfolio, useQuery, searchTokens, scaledUiMultiplier, nativeMint }) {
  return function SwapAssetPicker() {
    const swap = useSwap();
    const portfolio = useTokenPortfolio();
    const buys = () => swap.view() === swapViews.BUY_ASSET;
    const [query, setQuery] = createSignal("");
    const [debounced, setDebounced] = createSignal("");
    onMount(() => document.getElementById("asset-input")?.focus());
    createEffect(() => {
      const text = query();
      const timer = setTimeout(() => setDebounced(text), 369);
      onCleanup(() => clearTimeout(timer));
    });

    const balances = createMemo(() => new Map((portfolio.data?.tokens ?? []).map(token => [
      token.id, buys() ? token.aggregateBalance?.amount ?? token.amount : token.amount,
    ])));
    const frozen = createMemo(() => new Set(portfolio.data?.tokens
      .filter(token => isFrozenIssue(tokenAccountIssue(token, buys() ? "buy" : "spend", nativeMint)))
      .map(token => token.id)));
    const results = useQuery(() => ({
      queryKey: ["asset_search", debounced()],
      async queryFn() {
        const assets = await searchTokens({ query: debounced().trim(), limit: String(resultLimit) });
        return assets.map(token => ({
          id: token.id, symbol: token.symbol, icon: token.icon, decimals: token.decimals, price: token.usdPrice ?? 0,
          priceChange: token.stats24h?.priceChange ?? 0, isVerified: token.isVerified,
          tags: token.tags?.includes("jup-lend-earn") ? ["jup-lend-earn"] : undefined,
          scaledUiMultiplier: scaledUiMultiplier(token.scaledUiConfig),
        }));
      },
    }));
    const tokens = createMemo(() => {
      const external = results.data ?? [];
      if (buys()) return external;
      const needle = debounced().trim().toLowerCase();
      const owned = (portfolio.data?.tokens ?? []).filter(token => token.amount > 0
        && ((token.symbol ?? "").toLowerCase().includes(needle) || token.id.toLowerCase().includes(needle)));
      const found = new Set(owned.map(token => token.id));
      const matching = [...owned];
      for (const token of external) {
        if (matching.length >= resultLimit) break;
        if (!found.has(token.id)) matching.push(token);
      }
      return matching;
    });

    function back() { swap.setView(swapViews.FORM); }

    function select(token) {
      const { id, symbol, icon, decimals, price, priceChange, isVerified, tags, scaledUiMultiplier } = token;
      const asset = { id, symbol, icon, decimals, price, priceChange, isVerified, tags, scaledUiMultiplier };
      batch(() => {
        const other = buys() ? swap.sellAsset() : swap.buyAsset();
        if (other?.id === id) swap.swapAssetPair();
        else if (buys()) swap.setBuyAsset(asset);
        else swap.setSellAsset(asset);
        back();
      });
    }

    const header = createComponent(PageHeader, {
      get title() { return buys() ? t("Select Buy Asset") : t("Select Sell Asset"); }, onBack: back,
    });
    const rows = createComponent(For, {
      get each() { return tokens(); },
      children: token => {
        const icon = createComponent(Image, { src: token.icon });
        const price = createComponent(NumberDisplay, { value: token.price, prefix: "$", type: "long" });
        const change = createComponent(Percentage, { value: token.priceChange });
        const holdingAmount = () => {
          const amount = balances().get(token.id);
          return Number.isFinite(amount) ? amount : 0;
        };
        const holding = createComponent(Show, {
          get when() { return holdingAmount() !== 0; },
          get children() {
            const balanceValue = createComponent(NumberDisplay, {
              get value() { return holdingAmount() * token.price; }, prefix: "$", type: "long",
            });
            const balance = createComponent(Amount, { get value() { return holdingAmount(); }, showZero: true });
            const column = document.createElement("div");
            column.className = "space-y-0.5 text-right";
            return renderView(column, () => html`
              <div class="leading-none font-medium">${resolveView(balanceValue)}</div>
              <div class="text-sm leading-none text-zinc-400">${resolveView(balance)}</div>`);
          },
        });
        return assetRow({
          token, select, icon, price, change, holding,
          selected: () => (buys() ? swap.buyAsset() : swap.sellAsset())?.id === token.id,
          frozen: () => frozen().has(token.id),
        });
      },
    });
    const view = document.createElement("div");
    return renderView(view, () => html`<div class="px-4 pt-4">${resolveView(header)}</div>
      <div class="p-4">${searchField(query(), setQuery)}</div>
      <div>${results.isLoading || debounced() !== query() ? Array.from({ length: 20 }, () => html`<div class="flex h-15 items-center gap-4 px-4">
        <wa-skeleton effect="sheen" class="size-8 rounded-full bg-zinc-900 ring-1 ring-zinc-800"></wa-skeleton>
        <div class="flex flex-col items-start gap-1"><wa-skeleton effect="sheen" class="h-4 w-12 rounded bg-zinc-900"></wa-skeleton><wa-skeleton effect="sheen" class="h-3 w-24 rounded bg-zinc-900"></wa-skeleton></div>
        <div class="flex-1"></div><div class="flex flex-col items-end gap-1"><wa-skeleton effect="sheen" class="h-4 w-20 rounded bg-zinc-900"></wa-skeleton><wa-skeleton effect="sheen" class="h-3 w-12 rounded bg-zinc-900"></wa-skeleton></div>
      </div>`) : html`${resolveView(rows())}${results.isError ? html`<div class="space-y-1 p-3 text-center text-zinc-400">
        <p>${t("Could not load token search results.")}</p>
        <button class="cursor-pointer text-primary-200" type="button" @click=${() => results.refetch()}>${t("Retry")}</button>
      </div>` : portfolio.data ? html`<div class="border-t border-zinc-800 p-3 text-center text-zinc-600">${t("No more tokens")}</div>` : nothing}`}</div>`);
  };
}
