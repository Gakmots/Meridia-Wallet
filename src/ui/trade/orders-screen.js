import { html } from "../vendor/lit-html.js";
import { createComponent } from "../runtime/solid-reactivity.js";
import { legacyView } from "../runtime/legacy-view.js";
import { renderView } from "../runtime/render-view.js";

const tabs = [{ label: "Limit", value: "limit" }, { label: "DCA", value: "recurring" }];

export function createOrdersScreen({ PageHeader, OrderList, tabMetric, useSearchParams, useMetrics }) {
  return function OrdersScreen() {
    const [search, setSearch] = useSearchParams();
    const { sendEvent } = useMetrics();
    const current = () => search.tab === "recurring" ? "recurring" : "limit";
    function choose(tab) {
      if (tab !== current()) sendEvent(tabMetric, { tab });
      setSearch({ tab }, { replace: true });
    }

    const header = PageHeader({ title: "Your Orders" });
    const orders = createComponent(OrderList, {
      get tab() { return current(); },
      autoSignIn: true,
    });
    const page = document.createElement("div");
    page.className = "flex flex-1 flex-col space-y-4 p-4";
    return renderView(page, () => html`${header}
      <div class="-mx-4 flex items-center gap-2 border-b border-zinc-800 px-3">
        ${tabs.map(({ value, label }) => html`<button type="button" aria-pressed=${String(value === current())}
          class="transition-100 flex h-12 w-18 cursor-pointer items-center justify-center border-t-4 border-b-2 border-t-transparent px-2 text-center font-medium ${value === current()
            ? "border-b-primary-200 text-zinc-100" : "border-b-transparent text-zinc-500 hover:text-zinc-300"}"
          @click=${() => choose(value)}>${label}</button>`)}
      </div>${legacyView(orders)}`);
  };
}
