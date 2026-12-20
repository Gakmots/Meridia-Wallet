import { html, nothing } from "../vendor/lit-html.js";
import { createComponent, createEffect, createMemo, createSignal, For, onCleanup, onMount } from "../runtime/solid-reactivity.js";
import { legacyView } from "../runtime/legacy-view.js";
import { renderView } from "../runtime/render-view.js";
import { WalletRoute } from "../wallet-routes.js";
import { createSearchResultSections, groupSearchResults } from "./search-results.js";

const searchInput = "search-input";
const initialResultCount = 3;
const trendingLimit = 20;
const queryDelayMs = 350;

function spinner() {
  return html`<div class="flex items-center justify-center py-10"><div class="i-tabler:loader-2 size-8 animate-spin text-zinc-500"></div></div>`;
}

export function createSearchScreen({
  PageHeader, History, LinkResult, TokenResult, VerifiedSwitch, WalletClient, submitMetric,
  fetchTrending, searchAssets, buildResultUrl, useAmounts, useBack, useMetrics, useNavigate, useQuery, useSearchSettings,
}) {
  return function SearchScreen() {
    const navigate = useNavigate();
    const back = useBack();
    const { formatLargeNumbers } = useAmounts();
    const { sendEvent } = useMetrics();
    const { search: settings, setVerifiedOnly } = useSearchSettings();
    const [input, setInput] = createSignal("");
    const [query, setQuery] = createSignal("");
    const [expanded, setExpanded] = createSignal(false);
    const hasQuery = () => !!input().trim();
    createEffect(() => {
      const value = input();
      setExpanded(false);
      const timer = setTimeout(() => setQuery(value), queryDelayMs);
      onCleanup(() => clearTimeout(timer));
    });
    onMount(() => {
      document.getElementById(searchInput)?.focus();
      const escape = event => { if (event.key === "Escape") back(); };
      document.addEventListener("keydown", escape);
      onCleanup(() => document.removeEventListener("keydown", escape));
    });

    const history = useQuery(() => ({
      queryKey: ["global_search_history"],
      queryFn: async () => (await WalletClient.listGlobalSearchHistory()).items,
    }));
    const trending = useQuery(() => ({ queryKey: ["trending_tokens"], queryFn: fetchTrending }));
    const results = useQuery(() => ({
      queryKey: ["global_search", query()],
      queryFn: () => searchAssets({ query: query().trim(), tokenExactCaseInsensitive: "false" }),
      enabled: !!query().trim(),
    }));
    const groups = createMemo(() => groupSearchResults(results.data));
    const verified = tokens => settings.verifiedOnly ? tokens.filter(token => token.isVerified) : tokens;
    const found = createMemo(() => settings.verifiedOnly ? groups().tokens.filter(item => item.token.isVerified) : groups().tokens);
    const shown = createMemo(() => expanded() ? found() : found().slice(0, initialResultCount));
    const trendingItems = createMemo(() => verified(trending.data ?? []).slice(0, trendingLimit));
    const waiting = () => results.isLoading || query() !== input();
    const anythingFound = () => !!found().length || Object.entries(groups()).some(([key, rows]) => key !== "tokens" && rows.length > 0);

    async function recordChoice(item) {
      await WalletClient.upsertGlobalSearchHistory(item);
      await history.refetch();
    }

    function select(item, url) {
      sendEvent(submitMetric, { query_length: input().trim().length, result_type: item.type });
      void recordChoice(item);
      if (!url) {
        navigate(WalletRoute.ASSETS(item.id));
        return;
      }
      const target = buildResultUrl(url, "search_result");
      if (target) window.open(target, "_blank", "noopener");
    }
    function tokenRow(token) {
      return createComponent(TokenResult, {
        token,
        onClick: () => select({ id: token.id, symbol: token.symbol, icon: token.icon, type: "token", category: "Spot" }),
      });
    }
    const trendRows = createComponent(For, { get each() { return trendingItems(); }, children: tokenRow });
    const resultRows = createComponent(For, { get each() { return shown(); }, children: item => tokenRow(item.token) });
    const otherResults = createSearchResultSections({ LinkResult, formatCurrency: formatLargeNumbers })(groups, select);
    const switchView = createComponent(VerifiedSwitch, { get checked() { return settings.verifiedOnly; }, onChange: setVerifiedOnly });
    const historyView = createComponent(History, {
      get items() { return history.data ?? []; },
      refetchSearchHistory: () => history.refetch(),
    });
    const header = PageHeader({ title: "Search" });
    const home = document.createElement("div");
    home.className = "flex flex-1 flex-col";

    function sectionLabel(title) {
      return html`<div class="mb-2 flex h-5 items-center justify-between px-4">
        <span class="text-xs font-semibold text-zinc-400">${title}</span>${legacyView(switchView)}</div>`;
    }
    function content() {
      if (!hasQuery()) return html`${sectionLabel("Trending")}${trending.isLoading ? spinner() : legacyView(trendRows)}`;
      if (waiting()) return spinner();
      return html`
        ${groups().tokens.length ? html`${sectionLabel("Tokens")}${legacyView(resultRows)}
          ${found().length > initialResultCount ? html`<button class="flex w-full cursor-pointer items-center justify-center gap-2 py-2 text-xs text-zinc-400 hover:text-zinc-100"
            @click=${() => setExpanded(!expanded())}><div class="flex-1 border-b border-dashed border-zinc-800"></div>
            <span class="flex items-center gap-1">${expanded() ? "See Less" : "See More"}
              <div class="i-tabler:chevron-down size-3 transition-transform${expanded() ? " rotate-180" : ""}"></div>
            </span><div class="flex-1 border-b border-dashed border-zinc-800"></div></button>` : nothing}` : nothing}
        ${otherResults}
        ${!anythingFound() ? html`<div class="border-t border-zinc-800 p-3 text-center text-zinc-500">No results found</div>` : nothing}`;
    }

    return renderView(home, () => html`
      <div class="mb-4 border-b border-zinc-700 pb-2">
        <div class="space-y-4 px-4 pt-4 pb-2">${header}
          <div class="focus-within:ring-primary-200 transition-100 flex items-center rounded-xl bg-zinc-900 ring-1 ring-zinc-800">
            <div class="flex items-center justify-center pr-2.5 pl-3.5"><div class="i-tabler:search size-5.5 text-zinc-500"></div></div>
            <input class="w-full py-3 pr-3 outline-none [&amp;::-webkit-search-cancel-button]:appearance-none"
              placeholder="Search token, wallet, or feature" type="search" id=${searchInput} maxlength="50"
              autocomplete="off" autocorrect="off" spellcheck="false" .value=${input()}
              @input=${event => setInput(event.currentTarget.value)}>
            ${input() ? html`<button aria-label="Clear search" class="i-tabler:x transition-100 mr-3 size-4 flex-none cursor-pointer text-zinc-500 hover:text-zinc-50"
              @mousedown=${event => event.preventDefault()}
              @click=${() => { setInput(""); document.getElementById(searchInput)?.focus(); }}></button>` : nothing}
          </div>
        </div>${legacyView(historyView)}
      </div><div class="flex-1 overflow-auto">${content()}</div>`);
  };
}
