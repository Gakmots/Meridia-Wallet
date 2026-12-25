import { html, nothing } from "../vendor/lit-html.js";
import { batch, createComponent, createEffect, createMemo, createSignal, For, onCleanup, onMount, Show } from "../runtime/solid-reactivity.js";
import { legacyView } from "../runtime/legacy-view.js";
import { renderView } from "../runtime/render-view.js";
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
    const [focused, setFocused] = createSignal(false);
    const focus = () => document.getElementById("asset-input")?.focus();
    onMount(focus);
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
        && (token.symbol.toLowerCase().includes(needle) || token.id.toLowerCase().includes(needle)));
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
      get title() { return buys() ? "Select Buy Asset" : "Select Sell Asset"; }, onBack: back,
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
              <div class="leading-none font-medium">${legacyView(balanceValue)}</div>
              <div class="text-sm leading-none text-zinc-400">${legacyView(balance)}</div>`);
          },
        });
        const row = document.createElement("button");
        row.addEventListener("click", () => select(token));
        return renderView(row, () => {
          const selected = (buys() ? swap.buyAsset() : swap.sellAsset())?.id === token.id;
          row.className = `flex h-15 w-full cursor-pointer items-center gap-4 px-4 text-left hover:bg-zinc-900 ${selected ? "bg-zinc-900/75" : ""}`;
          return html`${legacyView(icon)}<div class="min-w-0 space-y-0.5"><div class="flex items-center gap-1">
            <div class="truncate pb-0.5 leading-none font-semibold">${token.symbol || token.id.slice(0, 4)}</div>
            ${token.isVerified ? html`<div class="i-tabler:rosette-discount-check text-primary-200 size-4 shrink-0"></div>` : nothing}
            ${frozen().has(token.id) ? html`<span class="shrink-0 rounded bg-yellow-900/15 px-1 py-0.5 text-xs leading-none text-yellow-400">Frozen</span>` : nothing}
          </div><div class="flex gap-1"><div class="text-sm leading-none text-zinc-400">${legacyView(price)}</div>
            <div class="text-sm leading-none text-zinc-400 ${token.priceChange ? "" : "hidden"}">${legacyView(change)}</div></div></div>
            <div class="flex-1"></div>${legacyView(holding)}`;
        });
      },
    });
    const view = document.createElement("div");
    return renderView(view, () => html`<div class="px-4 pt-4">${legacyView(header)}</div>
      <div class="p-4"><div class="transition-100 flex items-center rounded-xl bg-zinc-900 ring-1 ${focused() ? "ring-primary-200" : "ring-zinc-800"}">
        <div class="flex items-center justify-center pr-2.5 pl-3.5"><div class="i-tabler:search size-5.5 text-zinc-500"></div></div>
        <input class="w-full py-3 pr-3 outline-none [&::-webkit-search-cancel-button]:appearance-none"
          placeholder="Search token name / symbol / address" type="search" id="asset-input" autocomplete="off" autocorrect="off" spellcheck="false"
          .value=${query()} @input=${event => setQuery(event.currentTarget.value)} @focusin=${() => setFocused(true)} @focusout=${() => setFocused(false)}>
        ${query() ? html`<button class="i-tabler:x transition-100 mr-3 size-4 flex-none cursor-pointer text-zinc-500 hover:text-zinc-50"
          @mousedown=${event => event.preventDefault()} @click=${() => { setQuery(""); focus(); }}></button>` : nothing}
        </div></div>
      <div>${results.isLoading || debounced() !== query() ? Array.from({ length: 20 }, () => html`<div class="flex h-15 items-center gap-4 px-4">
        <wa-skeleton effect="sheen" class="size-8 rounded-full bg-zinc-900 ring-1 ring-zinc-800"></wa-skeleton>
        <div class="flex flex-col items-start gap-1"><wa-skeleton effect="sheen" class="h-4 w-12 rounded bg-zinc-900"></wa-skeleton><wa-skeleton effect="sheen" class="h-3 w-24 rounded bg-zinc-900"></wa-skeleton></div>
        <div class="flex-1"></div><div class="flex flex-col items-end gap-1"><wa-skeleton effect="sheen" class="h-4 w-20 rounded bg-zinc-900"></wa-skeleton><wa-skeleton effect="sheen" class="h-3 w-12 rounded bg-zinc-900"></wa-skeleton></div>
      </div>`) : html`${legacyView(rows())}${results.isError ? html`<div class="space-y-1 p-3 text-center text-zinc-400">
        <p>Could not load token search results.</p>
        <button class="cursor-pointer text-primary-200" type="button" @click=${() => results.refetch()}>Retry</button>
      </div>` : portfolio.data ? html`<div class="border-t border-zinc-800 p-3 text-center text-zinc-600">No more tokens</div>` : nothing}`}</div>`);
  };
}
