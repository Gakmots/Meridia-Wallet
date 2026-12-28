import { t } from "../i18n/index.js";
import { html } from "../vendor/lit-html.js";
import { createComponent, createEffect, createMemo, createSignal, Show } from "../runtime/solid-reactivity.js";
import { renderView, resolveView } from "../runtime/render-view.js";
import { WalletRoute } from "../wallet-routes.js";
import { orderActions, useOrderTokens } from "./order-list.js";

function icon(className) {
  const node = document.createElement("div");
  node.className = className;
  return node;
}

export function createOrderDetailsScreen({
  PageHeader, PriceOrder, RecurringOrder, useParams, useLocation, useBack, usePriceOrders, useRecurringOrders,
  useTokenPortfolio, useTokenMetadata, fallbackSymbol, useCancel, useToast, errorMessage,
}) {
  return function OrderDetailsScreen() {
    const params = useParams();
    const openedInEditMode = !!useLocation().state?.edit;
    const [editing, setEditing] = createSignal(openedInEditMode);
    const back = useBack({ fallback: WalletRoute.ORDERS });
    const price = usePriceOrders();
    const recurring = useRecurringOrders();
    const cancel = useCancel({
      refetchPriceOrders: () => price.query.refetch(), refetchDcaOrders: () => recurring.query.refetch(),
    }).cancel;
    const toast = useToast();
    const [submitting, setSubmitting] = createSignal(false);
    const [lastOrder, setLastOrder] = createSignal(null);
    const query = createMemo(() => {
      if (params.kind === "price") return price.query;
      if (params.kind === "dca") return recurring.query;
    });
    const currentOrder = createMemo(() => query()?.data?.pages.flatMap(page => page.orders).find(order => order.id === params.id) ?? null);
    createEffect(() => {
      const order = currentOrder();
      if (order) setLastOrder(order);
    });
    const order = createMemo(() => currentOrder() ?? lastOrder());
    const tokens = useOrderTokens({
      useTokenPortfolio, useTokenMetadata, fallbackSymbol, orders: () => order() ? [order()] : [],
    });

    async function submitAction(action) {
      const target = order();
      if (!target) return;
      const text = orderActions[action];
      setSubmitting(true);
      try {
        await cancel(target);
        toast.show({ icon: icon("i-tabler:check size-5 flex-none text-green-400"), message: text.success });
        back();
      } catch (error) {
        toast.show({
          tone: "error", icon: icon("i-tabler:alert-circle size-5 flex-none text-red-400"),
          message: [text.failure, ": ", await errorMessage(error)],
        });
      } finally {
        setSubmitting(false);
      }
    }

    const header = createComponent(PageHeader, {
      get title() { return params.kind === "dca" ? t("DCA Order") : t("Limit Order"); },
    });
    const detail = createComponent(Show, {
      get when() { return order(); },
      get fallback() {
        return html`<div class="flex flex-1 items-center justify-center text-sm text-zinc-500">
          ${query()?.isPending ? t("Loading order…") : t("Order not found.")}</div>`;
      },
      children: readOrder => {
        const fields = {
          ...tokens,
          get order() { return readOrder(); },
          onAction: submitAction,
          get isSubmitting() { return submitting(); },
        };
        return createComponent(Show, {
          get when() { return params.kind === "price"; },
          get fallback() { return params.kind === "dca" ? createComponent(RecurringOrder, fields) : null; },
          get children() {
            return createComponent(PriceOrder, {
              ...tokens,
              get order() { return readOrder(); },
              onAction: submitAction,
              get isSubmitting() { return submitting(); },
              get isEditing() { return editing(); },
              onEnterEdit: () => setEditing(true),
              onExitEdit: () => openedInEditMode ? back() : setEditing(false),
            });
          },
        });
      },
    });

    const element = document.createElement("div");
    element.className = "flex flex-1 flex-col p-4";
    return renderView(element, () => html`${resolveView(header)}${resolveView(detail())}`);
  };
}
