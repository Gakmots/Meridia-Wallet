import { t } from "../i18n/index.js";
import { searchField } from "../components/search-field.js";
import { html, nothing } from "../vendor/lit-html.js";
import { createComponent, createEffect, createMemo, createSignal, For, onCleanup, onMount } from "../runtime/solid-reactivity.js";
import { renderView, resolveView } from "../runtime/render-view.js";
import { WalletRoute } from "../wallet-routes.js";
import { createSearchResultSections, groupSearchResults } from "./search-results.js";

const searchInput = "search-input";
const initialResultCount = 3;
const trendingLimit = 20;
const queryDelayMs = 350;

function spinner() {
  return html`<div class="flex items-center justify-center py-10"><wa-spinner label=${t("Loading")} class="size-8  text-zinc-500"></wa-spinner></div>`;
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
    const header = PageHeader({ title: t("Search") });
    const home = document.createElement("div");
    home.className = "flex flex-1 flex-col";

    function sectionLabel(title) {
      return html`<div class="mb-2 flex h-5 items-center justify-between px-4">
        <span class="text-xs font-semibold text-zinc-400">${title}</span>${resolveView(switchView)}</div>`;
    }
    function content() {
      if (!hasQuery()) return html`${sectionLabel(t("Trending"))}${trending.isLoading ? spinner() : resolveView(trendRows)}`;
      if (waiting()) return spinner();
      return html`
        ${groups().tokens.length ? html`${sectionLabel(t("Tokens"))}${resolveView(resultRows)}
          ${found().length > initialResultCount ? html`<button class="flex w-full cursor-pointer items-center justify-center gap-2 py-2 text-xs text-zinc-400 hover:text-zinc-100"
            @click=${() => setExpanded(!expanded())}><div class="flex-1 border-b border-dashed border-zinc-800"></div>
            <span class="flex items-center gap-1">${expanded() ? t("See Less") : t("See More")}
              <div class="i-tabler:chevron-down size-3 transition-transform${expanded() ? " rotate-180" : ""}"></div>
            </span><div class="flex-1 border-b border-dashed border-zinc-800"></div></button>` : nothing}` : nothing}
        ${otherResults}
        ${!anythingFound() ? html`<div class="border-t border-zinc-800 p-3 text-center text-zinc-500">${t("No results found")}</div>` : nothing}`;
    }

    return renderView(home, () => html`
      <div class="mb-4 border-b border-zinc-700 pb-2">
        <div class="space-y-4 px-4 pt-4 pb-2">${header}
          ${searchField(input(), setInput, { id: searchInput, placeholder: t("Search token, wallet, or feature"), maxLength: 50 })}
        </div>${resolveView(historyView)}
      </div><div class="flex-1 overflow-auto">${content()}</div>`);
  };
}
