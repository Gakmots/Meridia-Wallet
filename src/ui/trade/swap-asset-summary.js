import { html } from "../vendor/lit-html.js";
import { createComponent, Show } from "../runtime/solid-reactivity.js";
import { legacyView } from "../runtime/legacy-view.js";
import { renderView } from "../runtime/render-view.js";
import { WalletRoute } from "../wallet-routes.js";

export function createSwapAssetSummary({ Image, ShortAddress, Amount, Percentage, useNavigate, useSwap, useMetrics, useTokenMarket, assetClickedEvent }) {
  function AssetCard(props) {
    const navigate = useNavigate();
    const { sendEvent } = useMetrics();
    const { source } = useSwap();
    const asset = () => props.asset;
    const query = useTokenMarket(() => asset().id);
    const image = createComponent(Image, { class: "size-5", get src() { return asset().icon; } });
    const address = createComponent(ShortAddress, {
      class: "transition-100 text-zinc-400 hover:text-zinc-100", get address() { return asset().id; },
      iconOnly: true, copyOnTriggerClick: true, tooltipPlacement: "top",
    });
    const price = createComponent(Amount, {
      get value() { return query.data?.usdPrice ?? asset().price; }, prefix: "$", type: "long",
    });
    const change = createComponent(Percentage, {
      get value() { return query.data?.stats24h?.priceChange ?? asset().priceChange; }, hideBackground: true,
    });

    function open() {
      if (props.disabled) return;
      const { symbol, id } = asset();
      sendEvent(assetClickedEvent, { token_symbol: symbol, mint: id, source: "swap_form" });
      const route = WalletRoute.ASSETS(id);
      const origin = source();
      navigate(origin ? `${route}?${new URLSearchParams({ source: origin })}` : route);
    }

    return renderView(document.createElement("div"), () => html`<div
      class="transition-all-100 min-w-0 space-y-1 rounded-xl bg-zinc-900 p-3 ${props.disabled ? "" : "group cursor-pointer hover:ring-1 hover:ring-zinc-700"}"
      @click=${open}><div class="flex items-center gap-1.5">
      ${legacyView(image)}<div class="truncate leading-5 font-semibold">${asset().symbol || asset().id.slice(0, 4)}</div>
      ${legacyView(address)}<div class="flex-1"></div>
      <div class="i-tabler:arrow-up-right transition-100 size-4 flex-none text-zinc-400 group-hover:text-zinc-100"></div></div>
      <div class="flex flex-wrap items-center gap-x-1 text-sm">${legacyView(price)}${legacyView(change)}</div></div>`);
  }

  return function SwapAssetSummary(props) {
    const { sellAsset, buyAsset } = useSwap();
    const cards = [sellAsset, buyAsset].map(readAsset => createComponent(Show, {
      get when() { return readAsset(); },
      children: asset => {
        const card = createComponent(AssetCard, { get asset() { return asset(); }, get disabled() { return props.disabled; } });
        card.className = "min-w-0 flex-1";
        return card;
      },
    }));
    const node = document.createElement("div");
    node.className = "flex gap-2";
    return renderView(node, () => legacyView(cards));
  };
}
