import { choiceGroup } from "../components/choice-group.js";
import { html } from "../vendor/lit-html.js";
import { createComponent } from "../runtime/solid-reactivity.js";
import { legacyView } from "../runtime/legacy-view.js";
import { renderView } from "../runtime/render-view.js";

const tabs = [["limit", "Limit"], ["recurring", "DCA"]];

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
      ${choiceGroup("Order type", tabs, current(), choose)}
      ${legacyView(orders)}`);
  };
}
