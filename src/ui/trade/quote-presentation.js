import { html } from "../vendor/lit-html.js";
import { createComponent, createSignal, Show, Switch, Match } from "../runtime/solid-reactivity.js";
import { legacyView } from "../runtime/legacy-view.js";
import { renderView } from "../runtime/render-view.js";

const DEFAULT_SOL_PRICE = 200;
const ASSOCIATED_ACCOUNT_FEE_LAMPORTS = 1_488_440;
const LAMPORTS_PER_SOL = 1_000_000_000;
const twoDecimals = { minimumFractionDigits: 2, maximumFractionDigits: 2 };

const placeholder = width => html`<div class="h-5 ${width} animate-pulse rounded bg-zinc-800"></div>`;
const symbol = asset => asset?.symbol || asset?.id.slice(0, 4);

export function walletFeeLamports(quote, accounts, nativeMint) {
  const { taker, outputMint } = quote;
  if (quote.gasless || !taker) return 0;
  let fee = 0;
  if (quote.prioritizationFeePayer === taker) fee += quote.prioritizationFeeLamports ?? 0;
  if (quote.signatureFeePayer === taker) fee += quote.signatureFeeLamports ?? 0;
  if (quote.rentFeePayer === taker && quote.rentFeeLamports && outputMint !== nativeMint &&
      !accounts?.some(account => account.id === outputMint && account.hasAssociatedAccount)) {
    fee += ASSOCIATED_ACCOUNT_FEE_LAMPORTS;
  }
  return fee;
}

export function createQuotePresentation({ Image, Amount, NumberDisplay, PrivateBalance, Tooltip, useSwap, useAmounts, useTokenPortfolio, classes, nativeMint, dash, minus }) {
  function MinimumReceived(props) {
    const { buyAsset, quote } = useSwap();
    const { fromChainAmount } = useAmounts();
    return createComponent(Show, {
      get when() { return !props.isLoading; },
      get fallback() { return renderView(document.createElement("span"), () => placeholder("w-32")); },
      get children() {
        const image = createComponent(Image, { class: "size-4.5 ring-0", get src() { return buyAsset()?.icon; } });
        return createComponent(PrivateBalance, {
          class: "flex min-w-0 items-center gap-1.5",
          get children() {
            return renderView(document.createElement("div"), () => {
              const asset = buyAsset();
              const threshold = quote()?.otherAmountThreshold;
              const value = asset?.decimals && threshold ? fromChainAmount(threshold, asset.decimals, asset.scaledUiMultiplier) : minus;
              return html`<div class="flex min-w-0 items-center gap-1.5">${legacyView(image)}
                <div class="flex min-w-0 gap-1"><div class="flex-none">${value}</div><div class="min-w-0 truncate">${symbol(asset)}</div></div></div>`;
            });
          },
        });
      },
    });
  }

  function NetworkFee(props) {
    const portfolio = useTokenPortfolio();
    const feeInSol = () => props.quote?.taker ? walletFeeLamports(props.quote, portfolio.data?.tokens, nativeMint) / LAMPORTS_PER_SOL : undefined;
    const feeInUsd = () => {
      const sol = feeInSol();
      return sol === undefined ? undefined : sol * (portfolio.data?.tokens.find(token => token.id === nativeMint)?.price || DEFAULT_SOL_PRICE);
    };

    const content = createComponent(Switch, {
      get children() {
        return [
          createComponent(Match, { get when() { return props.isLoading; }, get children() { return renderView(document.createElement("span"), () => placeholder("w-24")); } }),
          createComponent(Match, { get when() { return props.quote?.transaction === ""; }, children: dash }),
          createComponent(Match, {
            get when() { return feeInUsd() === 0; },
            get children() {
              return renderView(document.createElement("span"), () => html`<div class="text-primary-200 animate-duration-100 flex items-center gap-1.5 font-medium">
                <div class="i-tabler:gas-station-off scale-110"></div><div>Gasless</div></div>`);
            },
          }),
          createComponent(Match, {
            get when() { return feeInUsd(); },
            children: fee => createComponent(PrivateBalance, {
              class: "flex items-center gap-1.5",
              get children() {
                const usd = createComponent(NumberDisplay, {
                  get class() { return props.showFeeSol ? "leading-4 text-zinc-50" : ""; },
                  type: "compact", prefix: "$", get value() { return fee(); },
                });
                const sol = createComponent(Amount, {
                  class: "text-sm font-normal text-zinc-400", get value() { return feeInSol() ?? 0; },
                  suffix: " SOL", override: { minimumFractionDigits: 2, maximumFractionDigits: 6 }, showZero: true,
                });
                return renderView(document.createElement("div"), () => props.showFeeSol
                  ? html`<div class="flex flex-col items-end">${legacyView(usd)}${legacyView(sol)}</div>`
                  : html`<div class="flex items-center gap-1.5"><div class="i-tabler:gas-station scale-110 text-zinc-400"></div>${legacyView(usd)}</div>`);
              },
            }),
          }),
        ];
      },
    });
    const node = document.createElement("span");
    return renderView(node, () => {
      node.className = props.class ?? "";
      return legacyView(content);
    });
  }

  function PlatformFee(props) {
    return renderView(document.createElement("span"), () => props.isLoading || typeof props.feeBps !== "number"
      ? placeholder("w-12")
      : html`<span class=${props.feeBps === 0 ? "text-primary-200" : ""}>${props.feeBps / 100}%</span>`);
  }

  function PriceImpact(props) {
    const [open, setOpen] = createSignal(false);
    const impact = () => props.priceImpact ?? 0;
    return createComponent(Show, {
      get when() { return !props.isLoading; },
      get fallback() { return renderView(document.createElement("span"), () => placeholder("w-12")); },
      get children() {
        return createComponent(Tooltip, {
          onOpenChange: setOpen,
          get trigger() {
            return createComponent(Amount, {
              get class() {
                return classes("border-b border-dashed border-zinc-500 transition-100",
                  { "text-zinc-50 border-zinc-50": open(), "text-red-400": impact() <= -5, "text-yellow-400": impact() <= -1 && impact() > -5 },
                  props.class, props.classList);
              },
              get value() { return impact(); }, override: twoDecimals,
              get prefix() { return `${props.prefix ?? ""}${impact() > 0 ? "+" : ""}`; },
              get suffix() { return `%${props.suffix ?? ""}`; },
            });
          },
          get content() {
            return renderView(document.createElement("div"), () => html`<div class="mt-1.5 max-w-72 rounded-md bg-zinc-900 px-2.5 py-1.5 text-sm ring-1 ring-zinc-700">
              Estimated difference between the input USD value and the output USD value.</div>`);
          },
        });
      },
    });
  }

  function ExchangeRate(props) {
    const [inverse, setInverse] = createSignal(false);
    const { fromChainAmount } = useAmounts();
    const value = createComponent(NumberDisplay, {
      class: "flex-none", type: "long",
      get value() {
        const { quote, sellAsset, buyAsset } = props;
        if (!quote?.inAmount || !quote?.outAmount) return 0;
        const sold = Number(fromChainAmount(quote.inAmount, sellAsset.decimals, sellAsset.scaledUiMultiplier));
        const bought = Number(fromChainAmount(quote.outAmount, buyAsset.decimals, buyAsset.scaledUiMultiplier));
        return (bought / sold) ** (inverse() ? -1 : 1);
      },
    });

    function flip(event) {
      event.preventDefault();
      event.stopPropagation();
      setInverse(previous => !previous);
    }

    return renderView(document.createElement("span"), () => html`<button
      class=${classes("hover:text-primary-200 cursor-pointer transition-100 flex min-w-0 items-center gap-1", props.class, props.classList)}
      @click=${flip}>1<span class="max-w-24 flex-none truncate">${symbol(inverse() ? props.buyAsset : props.sellAsset)}</span>&asymp;${legacyView(value)}
      <span class="max-w-24 flex-none truncate">${symbol(inverse() ? props.sellAsset : props.buyAsset)}</span></button>`);
  }

  return { MinimumReceived, NetworkFee, PlatformFee, PriceImpact, ExchangeRate };
}
