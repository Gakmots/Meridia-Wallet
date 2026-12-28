import { t } from "../i18n/index.js";
import { decimalFromQuery } from "../components/decimal-input.js";
import { transactionAction } from "./transaction-action.js";
import { HTTPError } from "../../shared/http.js";
import { createFeatureContext } from "../runtime/feature-context.js";
import { batch, createEffect, createMemo, createSignal, on, onCleanup, onMount } from "../runtime/solid-reactivity.js";
import { html } from "../vendor/lit-html.js";
import { renderView } from "../runtime/render-view.js";
import { createMarketSwapSubmit } from "./market-swap.js";

export const swapViews = { FORM: "form", SELL_ASSET: "sell_asset", BUY_ASSET: "buy_asset" };
export const swapModes = { MARKET: "market", LIMIT: "limit", DCA: "recurring" };
export const swapModeLabels = { [swapModes.MARKET]: t("Market"), [swapModes.LIMIT]: t("Limit"), [swapModes.DCA]: "DCA" };

function node(className) {
  const element = document.createElement("div");
  element.className = className;
  return element;
}

export function createSwapState({
  api, useSearchParams, useTokenPortfolio, useInvalidatePortfolio, useAmounts, useWallet, useMetrics, useModal, useToast, useBlockExplorer,
  useTokenAccount, walletVersion, lookupTokens, scaledUiMultiplier, nativeMint, stableMint, sign, events,
}) {
  return createFeatureContext("Swap", () => {
    const [view, setView] = createSignal(swapViews.FORM);
    const [search, setSearch] = useSearchParams();
    const portfolio = useTokenPortfolio();
    const invalidate = useInvalidatePortfolio();
    const { toChainAmount, bigIntAbs, fromChainAmount } = useAmounts();
    const { selectedAccount } = useWallet();
    const { sendEvent } = useMetrics();
    const modal = useModal();
    const { openExplorer } = useBlockExplorer();
    const toast = useToast();
    const [isExecuting, setExecuting] = createSignal(false);
    const [sellAsset, setSell] = createSignal(null);
    const [buyAsset, setBuy] = createSignal(null);
    const [swapResult, setReceipt] = createSignal(null);
    const [quote, setQuote] = createSignal(null);
    const [isQuoteLoading, setLoading] = createSignal(false);
    const [polling, setPolling] = createSignal(true);
    const amount = createMemo(() => decimalFromQuery(search.amount));
    const source = () => search.source;
    const widgetHeader = createMemo(() => source() === "ticker_widget" ? api.widgetHeader : undefined);
    const mode = createMemo(() => Object.values(swapModes).includes(search.mode) ? search.mode : swapModes.MARKET);
    let queuedPatch;
    let activeRequest;
    let debounce;
    let dismissWarning = () => {};
    let disposed = false;

    function updateSearch(patch) {
      if (!queuedPatch) queueMicrotask(() => {
        const current = queuedPatch;
        queuedPatch = undefined;
        if (current) setSearch(current, { replace: true });
      });
      queuedPatch = { ...queuedPatch, ...patch };
    }
    function setMode(next) {
      if (mode() !== next) updateSearch({ mode: next === swapModes.MARKET ? undefined : next });
    }

    const holding = mint => portfolio.data?.tokens.find(token => token.id === mint);
    const sellBalance = createMemo(() => sellAsset() ? holding(sellAsset().id)?.amount ?? 0 : null);
    const buyBalance = createMemo(() => {
      if (!buyAsset()) return null;
      const token = holding(buyAsset().id);
      return token?.aggregateBalance?.amount ?? token?.amount ?? 0;
    });

    function reportAsset(action, previous, next) {
      sendEvent(events.assetChanged, {
        action, previous_mint: previous, current_mint: next, mode: mode(), ...(source() && { source: source() }),
      });
    }
    function chooseAsset(side, asset, notify = false) {
      const read = side === "sell" ? sellAsset : buyAsset;
      if (notify) reportAsset(`select_${side}`, read()?.id ?? null, asset.id);
      if (asset.id !== read()?.id) setQuote(null);
      (side === "sell" ? setSell : setBuy)(asset);
      updateSearch({ [side]: asset.id });
    }
    function arrangeAssetPair() {
      const sell = sellAsset();
      const buy = buyAsset();
      batch(() => {
        if (buy) chooseAsset("sell", buy);
        if (sell) chooseAsset("buy", sell);
      });
      return { sell, buy };
    }
    function swapAssetPair() {
      const { sell, buy } = arrangeAssetPair();
      reportAsset("flip", sell?.id ?? null, buy?.id ?? null);
    }

    async function loadQuote() {
      if (!polling()) return;
      const value = amount();
      const sell = sellAsset();
      const buy = buyAsset();
      activeRequest?.abort();
      if (!value || !Number(value) || !sell?.id || sell.decimals == null || !buy?.id) {
        setLoading(false);
        setQuote(null);
        return;
      }
      const request = new AbortController();
      activeRequest = request;
      const raw = toChainAmount(value, sell.decimals, sell.scaledUiMultiplier);
      const balance = holding(sell.id)?.rawAmount ?? "0";
      const input = sell.scaledUiMultiplier && bigIntAbs(BigInt(raw) - BigInt(balance)) <= 1n ? balance : raw;
      const account = selectedAccount();
      let result;
      try {
        result = await api.getOrder({
          inputMint: sell.id, outputMint: buy.id, amount: input, taker: account?.address,
          maxSupportedTransactionVersion: account ? walletVersion(account.type) : 0,
        }, request.signal, widgetHeader());
      } catch (error) {
        if (request.signal.aborted) return;
        console.error("Swap order request failed", error);
        result = { error: error instanceof HTTPError && error.response.status === 429
          ? t("Too many swap requests. Please try again shortly.") : t("Swap is temporarily unavailable. Please try again.") };
      }
      if (!request.signal.aborted && value === amount() && sell.id === sellAsset()?.id && buy.id === buyAsset()?.id) {
        batch(() => { setLoading(false); setQuote(result); });
      }
    }

    function scheduleQuote() {
      clearTimeout(debounce);
      debounce = setTimeout(loadQuote, 369);
    }
    createEffect(on([amount, sellAsset, buyAsset], () => {
      if (amount()) {
        setQuote(null);
        setLoading(true);
        scheduleQuote();
      } else {
        activeRequest?.abort();
        setQuote(null);
        setLoading(false);
      }
    }));
    createEffect(() => {
      if (!polling()) return;
      const interval = setInterval(scheduleQuote, 1_500);
      onCleanup(() => clearInterval(interval));
    });

    onMount(async () => {
      const input = search.sell ?? stableMint;
      let output = search.buy ?? nativeMint;
      if (input === output) output = input === nativeMint ? stableMint : nativeMint;
      const sell = holding(input);
      const buy = holding(output);
      setSell(sell ?? null);
      setBuy(buy ?? null);
      if (sell && buy) return;
      const tokens = await lookupTokens({ query: [input, output].sort().join(",") });
      if (disposed) return;
      const assets = tokens.map(token => ({
        id: token.id, symbol: token.symbol, icon: token.icon, decimals: token.decimals,
        price: token.usdPrice ?? 0, priceChange: token.stats24h?.priceChange ?? 0, isVerified: token.isVerified,
        tags: token.tags?.includes("jup-lend-earn") ? ["jup-lend-earn"] : undefined,
        scaledUiMultiplier: scaledUiMultiplier(token.scaledUiConfig),
      }));
      setSell(assets.find(asset => asset.id === input) ?? null);
      setBuy(assets.find(asset => asset.id === output) ?? null);
    });

    onCleanup(() => {
      disposed = true;
      queuedPatch = undefined;
      clearTimeout(debounce);
      activeRequest?.abort();
      dismissWarning();
    });
    const submit = createMarketSwapSubmit({
      getQuote: quote, getAccount: selectedAccount, isSubmitting: isExecuting, setSubmitting: setExecuting,
      setPolling(enabled) { setPolling(enabled); if (!enabled) activeRequest?.abort(); },
      getSellAsset: sellAsset, getBuyAsset: buyAsset, getAmount: amount, getSource: source, getHeaders: widgetHeader,
      confirmPriceImpact: message => new Promise(resolve => {
        const title = renderView(node("flex items-center gap-2 text-red-400"), () =>
          html`<span class="i-tabler:alert-triangle-filled size-6 flex-none"></span><span>${t("Severe Price Impact")}</span>`);
        const content = document.createElement("span");
        content.className = "text-red-400";
        content.textContent = message;
        dismissWarning = modal.confirm({
          title, content, confirmText: t("Swap anyway"), confirmStyle: "danger", confirmDelayMs: 1_000,
          onConfirm: () => resolve(true), onClose: () => resolve(false),
        });
      }),
      getFallbackQuote: (account, original, details, headers) => api.getOrder({
        inputMint: details.inputMint, outputMint: details.outputMint, amount: original.inAmount,
        taker: account.address, maxSupportedTransactionVersion: 0,
      }, undefined, headers),
      sign, execute: api.postExecute, report: payload => sendEvent(events.submitted, payload),
      showFailure: signature => toast.show({
        tone: "error", icon: node("i-tabler:alert-circle size-5 flex-none text-red-400"),
        message: t("Swap failed. Please try again."), action: transactionAction(signature, openExplorer),
      }),
      showUncertain(message, signature) {
        const action = transactionAction(signature, openExplorer);
        modal.alert({
          title: t("Swap Status Unknown"),
          content: action ? html`<p class="break-words">${message}</p>
            <wa-button appearance="plain" @click=${action.run}>${action.label}</wa-button>` : message,
        });
      },
      handleError: () => false, invalidate, solMint: nativeMint,
      formatAmount: fromChainAmount, setReceipt, clearAmount: () => updateSearch({ amount: "" }),
    });
    return {
      view, setView, mode, setMode, source, sellAsset, buyAsset, sellBalance, buyBalance,
      setSellAsset: asset => chooseAsset("sell", asset, true), setBuyAsset: asset => chooseAsset("buy", asset, true),
      sellTokenAccount: useTokenAccount(() => sellAsset()?.id, "spend"),
      buyTokenAccount: useTokenAccount(() => buyAsset()?.id, "buy"),
      arrangeAssetPair, swapAssetPair, amount, setAmount: amount => updateSearch({ amount }),
      quote, isQuoteLoading, swapResult, widgetHeader, isExecuting, submit,
    };
  });
}
