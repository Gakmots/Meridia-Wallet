import { dateLocale, t } from "../i18n/index.js";
import { html, nothing } from "../vendor/lit-html.js";
import { createComponent, createEffect, createMemo, createSignal, For, on, Show } from "../runtime/solid-reactivity.js";
import { renderView, resolveView } from "../runtime/render-view.js";
import { WalletRoute } from "../wallet-routes.js";

const scrollKey = "jup_nft_tab_scroll";
const nftPageSize = 30;
const footerClass = "flex items-center justify-center gap-2 border-t border-zinc-800 p-3 text-zinc-500";
const grid = "grid grid-cols-2 gap-3 p-3";

function pagination(query, end) {
  if (query.isFetching) {
    return html`<div class=${footerClass}><wa-spinner label=${t("Loading")} class="size-5"></wa-spinner><div>${t("Loading more...")}</div></div>`;
  }
  if (!query.hasNextPage) return html`<div class=${footerClass}><div>${end}</div></div>`;
  return html`<button class="flex w-full cursor-pointer items-center justify-center gap-2 border-t border-zinc-800 bg-zinc-800 p-3 font-medium active:bg-zinc-800/75"
    @click=${() => query.fetchNextPage()}><div>${t("Load more")}</div></button>`;
}

function useScrollPagination(useScroll, isVisible, query) {
  const scroll = useScroll();
  createEffect(on(() => scroll.y, top => {
    const nearEnd = top + window.innerHeight + 369 >= document.body.scrollHeight;
    if (nearEnd && isVisible() && !query.isFetching) void query.fetchNextPage();
  }));
}

function byDay(transactions) {
  const days = new Map();
  for (const transaction of transactions) {
    const day = new Date(transaction.timestamp).toLocaleDateString(dateLocale, { day: "numeric", month: "long", year: "numeric" });
    if (!days.has(day)) days.set(day, []);
    days.get(day).push(transaction);
  }
  return [...days];
}

function renderTab(props, view) {
  const tab = document.createElement("div");
  return renderView(tab, () => {
    tab.classList.toggle("hidden", !props.isVisible);
    return view();
  });
}

export function createActivityTab({ Image, Amount, Empty, TransactionDetails, usePortfolioActivity, useScroll, dash }) {
  function row(transaction, open) {
    const node = document.createElement("div");
    node.className = "flex h-15 cursor-pointer items-center gap-3 px-4 hover:bg-zinc-900";
    node.addEventListener("click", () => open(transaction));
    const image = createComponent(Image, { get src() { return transaction.platformImage; } });
    const changes = createComponent(For, {
      get each() { return transaction.balanceChanges.slice(0, 2); },
      children: (change, index) => {
        const item = document.createElement("div");
        item.className = "flex items-center justify-end";
        const amount = createComponent(Amount, {
          class: "truncate pb-0.5 text-sm leading-none", type: "long",
          get value() { return change.amount; },
          get prefix() { return change.amount > 0 ? "+" : dash; },
          get suffix() { return ` ${change.symbol || change.id.slice(0, 4)}`; },
          get classList() { return { "text-green-400": change.amount > 0, "text-red-400": change.amount < 0 }; },
        });
        return renderView(item, () => html`${resolveView(amount)}
          ${index() === 1 && transaction.balanceChanges.length > 2
            ? html`<span class="ml-1 rounded bg-zinc-800 p-0.75 text-xs leading-none text-zinc-400">+${transaction.balanceChanges.length - 2}</span>` : nothing}`);
      },
    });
    return renderView(node, () => {
      const success = transaction.status === "success";
      const reverted = transaction.status === "revert";
      return html`<div class="relative shrink-0">${resolveView(image)}
        <div class="bottom--0.5 right--1 absolute flex size-4 items-center justify-center rounded-full p-0.5 ${success ? "bg-green-950" : reverted ? "bg-red-950" : ""}">
          <div class=${success ? "i-tabler:check text-green-400" : reverted ? "i-tabler:x text-red-400" : ""}></div>
        </div></div>
        <div class="space-y-0.5"><div class="leading-none font-medium">${transaction.type}</div><div class="text-sm leading-none text-zinc-400">${transaction.platform}</div></div>
        <div class="flex-1"></div><div class="flex min-w-0 flex-col gap-0.5">${resolveView(changes())}</div>`;
    });
  }

  return function ActivityTab(props) {
    const query = usePortfolioActivity(() => props.isVisible);
    useScrollPagination(useScroll, () => props.isVisible, query);
    const [selected, setSelected] = createSignal(null);
    const detail = createComponent(TransactionDetails, {
      get transaction() { return selected(); }, onClose: () => setSelected(null), tokenRowClickSource: "activity_tab",
    });
    const transactions = createMemo(() => query.data?.pages.flatMap(page => page.transactions) ?? []);
    const groups = createMemo(() => byDay(transactions()));
    const days = createComponent(For, {
      get each() { return groups(); },
      children: ([day, entries]) => {
        const section = document.createElement("div");
        const rows = entries.map(entry => row(entry, setSelected));
        return renderView(section, () => html`
          <div class="sticky top-12 z-9 flex h-12 items-center bg-zinc-950 px-4"><div class="text-zinc-400">${day}</div></div>
          ${rows}`);
      },
    });
    const empty = createComponent(Show, {
      get when() { return query.data && transactions().length === 0; },
      get children() { return createComponent(Empty, { type: "activity" }); },
    });
    function list() {
      if (query.isError && !query.data) return html`<div class="space-y-3 p-4 text-center text-sm text-zinc-400">
        <div>${t("Unable to load activity. Please try again.")}</div>
        <button class="text-primary-200 hover:text-primary-100 transition-100 cursor-pointer font-medium" @click=${() => query.refetch()}>${t("Try again")}</button></div>`;
      if (!query.data) return html`<div class="flex h-12 items-center px-4"><wa-skeleton effect="sheen" class="h-5 w-32 rounded bg-zinc-900"></wa-skeleton></div>
        ${Array.from({ length: 10 }, () => html`<div class="flex h-15 items-center gap-3 px-4">
          <wa-skeleton effect="sheen" class="size-8 rounded-full bg-zinc-900 ring-1 ring-zinc-800"></wa-skeleton>
          <div class="space-y-1"><wa-skeleton effect="sheen" class="h-4 w-24 rounded bg-zinc-900"></wa-skeleton>
            <wa-skeleton effect="sheen" class="h-3 w-16 rounded bg-zinc-900"></wa-skeleton></div>
          <div class="flex-1"></div><wa-skeleton effect="sheen" class="h-4 w-24 rounded bg-zinc-900"></wa-skeleton>
        </div>`)}`;
      if (transactions().length === 0) return resolveView(empty());
      return html`<div class="divide-y divide-zinc-800">${resolveView(days())}</div>${pagination(query, t("No more activity"))}`;
    }
    return renderTab(props, () => html`${resolveView(detail)}${list()}`);
  };
}

export function useNftAsset({ mint, useQuery, fetchAsset, isAddress }) {
  return { query: useQuery(() => ({
    queryKey: ["nft-asset", mint()], queryFn: () => fetchAsset(mint()),
    enabled: isAddress(mint()), staleTime: 300_000,
  })) };
}

export function createCollectiblesTab({ Image, Empty, useWallet, useInfiniteQuery, fetchNfts, useScroll, useNavigate }) {
  return function CollectiblesTab(props) {
    const { selectedAccount } = useWallet();
    const navigate = useNavigate();
    const query = useInfiniteQuery(() => ({
      queryKey: ["nfts", selectedAccount()?.address],
      queryFn: ({ pageParam }) => fetchNfts({ address: selectedAccount().address, page: pageParam, limit: nftPageSize }),
      initialPageParam: 1, getNextPageParam: page => page.items.length === nftPageSize ? page.page + 1 : undefined,
      enabled: !!selectedAccount()?.address,
    }));
    useScrollPagination(useScroll, () => props.isVisible, query);
    createEffect(() => {
      if (!props.isVisible) return;
      const offset = sessionStorage.getItem(scrollKey);
      if (offset === null) return;
      sessionStorage.removeItem(scrollKey);
      requestAnimationFrame(() => window.scrollTo(0, Number(offset)));
    });

    const tiles = createComponent(For, {
      get each() { return query.data?.pages.flatMap(page => page.items); },
      children: nft => {
        const image = createComponent(Image, {
          get src() { return nft.image; }, class: "aspect-square size-full rounded-xl object-cover", hd: true,
          get fallback() {
            const node = document.createElement("div");
            node.className = "flex aspect-square size-full items-center justify-center rounded-xl bg-zinc-800";
            return renderView(node, () => html`<div class="i-tabler:question-mark size-24 text-zinc-400"></div>`);
          },
        });
        const button = document.createElement("button");
        button.className = "transition-100 relative cursor-pointer rounded-xl bg-zinc-800 hover:scale-103";
        button.addEventListener("click", () => {
          sessionStorage.setItem(scrollKey, String(window.scrollY));
          navigate(WalletRoute.NFT_DETAIL(nft.id), { state: { nft } });
        });
        return renderView(button, () => html`${resolveView(image)}
          <div class="absolute bottom-1 left-1 max-w-[calc(100%-0.5rem)] truncate rounded-lg bg-zinc-950/50 px-2 py-1 text-sm font-semibold whitespace-nowrap backdrop-blur">${nft.name}</div>`);
      },
    });
    const empty = createComponent(Show, {
      get when() { return !query.isLoading && !query.data?.pages.at(0)?.items.length; },
      get children() { return createComponent(Empty, { type: "nft" }); },
    });
    return renderTab(props, () => {
      if (query.isLoading) return html`<div class=${grid}>${Array.from({ length: 6 }, () => html`<wa-skeleton effect="sheen" class="aspect-square rounded-xl bg-zinc-900"></wa-skeleton>`)}</div>`;
      if (!query.data?.pages.at(0)?.items.length) return resolveView(empty());
      return html`<div class=${grid}>${resolveView(tiles())}</div>${pagination(query, t("No more NFTs"))}`;
    });
  };
}
