import { t } from "../i18n/index.js";
import { html, nothing } from "../vendor/lit-html.js";
import { createComponent, createMemo, Show } from "../runtime/solid-reactivity.js";
import { renderView, resolveView } from "../runtime/render-view.js";
import { WalletRoute } from "../wallet-routes.js";
import { plainAssetDescription, stockIssuerId, stockReference } from "./asset-market-data.js";

const statGrid = "grid grid-cols-3 gap-4";
const loadingValue = () => html`<wa-skeleton effect="sheen" class="h-4 w-12 rounded bg-zinc-800"></wa-skeleton>`;

function fragment(view) {
  return renderView(document.createElement("div"), view);
}

function presentSymbol(symbol) {
  return symbol ? ` ($${symbol})` : "";
}

export function createAssetDetails({
  Image, ShortAddress, NumberDisplay, PrivateBalance, Percentage, StatLabel, PriceChart, Trades,
  useParams, useSearchParams, useNavigate, useBack, useWallet, useQuery, useTokenPortfolio, useTokenMarket,
  useStockIssuers, useStockRedemption, useAmounts, useClipboardFeedback, fetchDescription, fetchPosition,
  onRamp, nativeMint, stableMint, dash,
}) {
  function stat(label, value) {
    const balance = createComponent(PrivateBalance, { get children() { return value; } });
    return html`<div class="min-w-0"><div class="mb-0.5 truncate pb-0.5 text-sm leading-none text-zinc-400">${resolveView(label)}</div>
      <div class="truncate pb-0.5 leading-none font-medium">${resolveView(balance)}</div></div>`;
  }
  function number(read, prefix, type = "compact") {
    return createComponent(NumberDisplay, { type, prefix, get value() { return read(); } });
  }
  function whileLoading(loading, child) {
    return fragment(() => loading() ? loadingValue() : resolveView(child));
  }

  return function AssetDetails() {
    const route = useParams();
    const mint = () => route.address;
    const [search] = useSearchParams();
    const navigate = useNavigate();
    const back = useBack();
    const { selectedAccount } = useWallet();
    const { formatLargeNumbers } = useAmounts();
    const { copyToClipboard, showCheckmark } = useClipboardFeedback();
    const market = useTokenMarket(mint);
    const portfolio = useTokenPortfolio();
    const description = useQuery(() => ({ queryKey: ["asset_description", mint()], queryFn: () => fetchDescription(mint()) }));
    const position = useQuery(() => ({
      queryKey: ["pnl", selectedAccount()?.address, mint()], enabled: !!selectedAccount()?.address,
      queryFn: () => selectedAccount()?.address ? fetchPosition(selectedAccount().address, mint()) : undefined,
    }));

    const balance = createMemo(() => {
      const token = portfolio.data?.tokens.find(token => token.id === mint());
      if (!token) return;
      const { aggregateBalance, ...base } = token;
      return { ...base, ...aggregateBalance };
    });
    const { query: issuers } = useStockIssuers(() => !!market.data?.stockData?.id);
    const stock = createMemo(() => market.data && stockReference(market.data, issuers.data?.enabled));
    const { query: variants } = useStockRedemption(() => stock()?.underlyingSymbol);
    const issuer = () => stockIssuerId(market.data?.stockData?.id);
    const issuerLabel = () => stock() && issuer()
      ? [issuers.data?.info?.[issuer()]?.label || issuer(), variants.data?.get(market.data.id)?.redemption].filter(Boolean).join(" · ")
      : "";

    const symbol = () => market.data?.symbol || market.data?.id.slice(0, 4) || balance()?.symbol || balance()?.id.slice(0, 4);
    const displayedMint = () => market.data?.id || balance()?.id || "";
    const avatar = createComponent(Image, { get src() { return market.data?.icon || balance()?.icon; }, class: "size-9" });
    const shortAddress = createComponent(ShortAddress, { get address() { return displayedMint(); } });
    const price = createComponent(PrivateBalance, {
      class: "text-lg leading-5 font-medium", get children() { return number(() => market.data?.usdPrice ?? balance()?.price ?? 0, "$", "long"); },
    });
    const change = createComponent(PrivateBalance, {
      class: "text-sm leading-4 text-zinc-400", get children() { return createComponent(Percentage, {
        get value() { return market.data?.stats24h?.priceChange ?? balance()?.priceChange ?? 0; }, hideBackground: true,
      }); },
    });
    const chart = createComponent(PriceChart, {
      get mint() { return mint(); }, get symbol() { return symbol() ?? ""; }, get price() { return market.data?.usdPrice; },
    });
    const trades = createComponent(Trades, { get mint() { return mint(); } });

    function swap() {
      const address = mint();
      const issuerId = market.data?.stockData?.id;
      const sell = address.endsWith("ondo") || issuerId === "ondo" || address === nativeMint ? stableMint : nativeMint;
      const query = new URLSearchParams({ sell, buy: address });
      if (search.source) query.set("source", search.source);
      navigate(`${WalletRoute.SWAP}?${query}`);
    }
    const actions = [
      [t("Swap"), "i-tabler:arrows-left-right", swap],
      [t("Send"), "i-tabler:arrow-up-right", () => navigate(`${WalletRoute.SEND}?mint=${mint()}`)],
      [t("Receive"), "i-tabler:arrow-down-left", () => navigate(WalletRoute.RECEIVE)],
      [t("Buy"), "i-tabler:credit-card", () => window.open(onRamp("asset_buy"), "_blank")],
    ];

    function hint(label, tip) {
      return createComponent(StatLabel, { label, get tip() { return tip(); } });
    }
    function referenceSection(read) {
      const marks = [
        stat(hint(t("Stock MCap"), () => [t("Market cap of the underlying stock"), presentSymbol(read().underlyingSymbol)]),
          fragment(() => formatLargeNumbers(read().marketCap, "currency"))),
        stat(hint(t("Mark Price"), () => [
          fragment(() => html`<span class="font-medium text-zinc-50">${t("Mark Price:")}</span> ${t("Price of underlying asset")}${presentSymbol(read().underlyingSymbol)}`),
          fragment(() => html`<span class="font-medium text-zinc-50">${t("Price:")}</span> ${t("Last traded price of token on Solana")}`),
        ]), number(() => read().markPrice, "$", "long")),
        stat(hint(t("Discount"), () => [fragment(() => html`<span class="font-medium text-zinc-50">${t("Discount:")}</span>`), t(" Percentage discount compared to mark price")]),
          createComponent(Percentage, { get value() { return read().discountPct; }, hideBackground: true })),
      ];
      return fragment(() => html`<div class="border-b border-zinc-800 p-4">
        <div class="mb-3 flex items-baseline justify-between gap-2"><span class="text-xs tracking-wide text-zinc-500 uppercase">${t("Stock Reference")}</span>
          ${issuerLabel() ? html`<span class="truncate text-xs text-zinc-400">${issuerLabel()}</span>` : nothing}</div>
        <div class=${statGrid}>${read().marketCap ? marks[0] : nothing}${marks[1]}${marks[2]}</div></div>`);
    }
    const reference = createComponent(Show, { get when() { return stock(); }, children: referenceSection });
    const pnlStats = [
      stat(t("Balance"), whileLoading(() => portfolio.isLoading, number(() => balance()?.amount ?? 0))),
      stat(t("Value"), whileLoading(() => portfolio.isLoading, number(() => balance()?.value ?? 0, "$"))),
      stat(t("Avg Entry"), whileLoading(() => position.isLoading, number(() => position.data?.averageEntry ?? 0, "$"))),
      ...[[t("Total PnL"), "pnlTotal"], [t("Unrealised"), "pnlUnrealised"], [t("Realised"), "pnlRealised"]].map(([label, field]) =>
        stat(label, fragment(() => {
          if (position.isLoading) return loadingValue();
          const value = position.data?.[field] ?? 0;
          return html`<div class=${value >= 0.01 ? "text-green-400" : value <= -0.01 ? "text-red-400" : ""}>${formatLargeNumbers(value, "currency", true)}</div>`;
        }))),
    ];
    const marketFields = [
      [t("Market Cap"), asset => asset.mcap, "currency"], ["FDV", asset => asset.fdv, "currency"],
      [t("Liquidity"), asset => asset.liquidity, "currency"],
      [t("Volume (24H)"), asset => (asset.stats24h?.buyVolume ?? 0) + (asset.stats24h?.sellVolume ?? 0), "currency"],
      [t("Traders (24H)"), asset => asset.stats24h?.numTraders, "integer"], [t("Holders"), asset => asset.holderCount, "integer"],
    ];
    const marketStats = marketFields.map(([label, read, kind]) => stat(label, fragment(() => market.data
      ? formatLargeNumbers(read(market.data) ?? 0, kind) : nothing)));
    return fragment(() => html`
      <div class="flex items-center justify-between gap-2 bg-zinc-900 px-4 pt-4">
        <button class="transition-100 -m-1.5 flex cursor-pointer items-center justify-center gap-2 p-1.5 text-zinc-400 hover:text-zinc-100" @click=${back}>
          <div class="i-tabler:arrow-left size-5.5"></div>${resolveView(avatar)}</button>
        <div class="min-w-0 flex-1"><div class="flex min-w-0 items-center gap-1">
          <h1 class="truncate text-lg leading-5 font-semibold">${symbol()}</h1>
          ${market.data?.isVerified ? html`<div class="i-tabler:rosette-discount-check text-primary-200 size-5"></div>` : nothing}</div>
          <button class="transition-100 flex cursor-pointer items-center gap-1 text-sm leading-4 text-zinc-400 hover:text-zinc-100"
            @click=${event => { event.stopImmediatePropagation(); copyToClipboard(displayedMint()); }}>
            ${resolveView(shortAddress)}<div class="size-4 ${showCheckmark() ? "i-tabler:copy-check-filled" : "i-tabler:copy"}"></div></button></div>
        <div class="flex shrink-0 flex-col items-end">${resolveView(price)}${resolveView(change)}</div>
      </div>
      <div class="flex items-center justify-between bg-zinc-900 p-4">${actions.map(([label, icon, click]) => html`
        <button class="group flex cursor-pointer flex-col items-center justify-center gap-2" @click=${click}>
          <div class="group-hover:ring-primary-200 transition-100 flex size-12 items-center justify-center rounded-full bg-zinc-800 ring-1 ring-zinc-800 group-active:bg-zinc-800/75">
            <div class="${icon} size-5.5 text-primary-200"></div></div>
          <div class="transition-100 text-sm font-medium text-zinc-400 group-hover:text-zinc-100">${label}</div>
        </button>`)}</div>
      ${resolveView(reference())}
      <div class="${statGrid} border-b border-zinc-800 p-4">${market.data ? marketStats : marketFields.map(() => html`
        <div><wa-skeleton effect="sheen" class="mb-1 h-3 w-20 rounded bg-zinc-800"></wa-skeleton><wa-skeleton effect="sheen" class="h-4.5 w-8 rounded bg-zinc-800"></wa-skeleton></div>`)}</div>
      ${resolveView(chart)}
      <div class="${statGrid} border-y border-zinc-800 p-4">${pnlStats}</div>
      ${resolveView(trades)}
      <div class="p-4"><h3 class="decoration-primary-200 mb-4 font-medium underline underline-offset-8">${t("About")} ${symbol()}</h3>
        <p class="leading-tight break-words whitespace-pre-line text-zinc-400">${plainAssetDescription(description.data?.description) || dash}</p></div>`);
  };
}
