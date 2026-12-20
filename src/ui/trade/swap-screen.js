import { html, nothing } from "../vendor/lit-html.js";
import { createComponent, createMemo } from "../runtime/solid-reactivity.js";
import { legacyView } from "../runtime/legacy-view.js";
import { renderView } from "../runtime/render-view.js";

export function createSwapScreen({
  SwapProvider, LimitOrderProvider, RecurringOrderProvider, MarketForm, LimitForm, DcaForm,
  AssetPicker, OrderPreview, views, modes, useSwap, showOrderPreview,
}) {
  const forms = new Map([[modes.MARKET, MarketForm], [modes.LIMIT, LimitForm], [modes.DCA, DcaForm]]);

  function SwapContents() {
    const { view, mode } = useSwap();
    return createMemo(() => {
      const activeView = view();
      if (activeView === views.SELL_ASSET || activeView === views.BUY_ASSET) return createComponent(AssetPicker, {});
      if (activeView !== views.FORM) return undefined;

      const form = createMemo(() => {
        const component = forms.get(mode());
        return component ? createComponent(component, {}) : undefined;
      });
      const orders = showOrderPreview ? createComponent(OrderPreview, {}) : undefined;
      const page = document.createElement("div");
      page.className = showOrderPreview ? "pb-24" : "flex flex-1 flex-col pb-4";
      return renderView(page, () => html`${legacyView(form())}
        ${showOrderPreview ? html`<div class="px-4">${legacyView(orders)}</div>` : nothing}`);
    });
  }

  return function SwapScreen() {
    return createComponent(SwapProvider, {
      get children() {
        return createComponent(LimitOrderProvider, {
          get children() {
            return createComponent(RecurringOrderProvider, {
              get children() { return createComponent(SwapContents, {}); },
            });
          },
        });
      },
    });
  };
}
