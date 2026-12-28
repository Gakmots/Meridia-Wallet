import { t } from "../i18n/index.js";
import { onCleanup } from "../runtime/solid-reactivity.js";

export const unknownOrderStatus = t("Order status unknown. We're refreshing your orders. Check Your Orders before trying again.");

function prependOrder(cache, order) {
  if (!cache?.pages.length) {
    return { pages: [{ orders: [order], pagination: { total: 1, limit: 1, offset: 0 } }], pageParams: [0] };
  }
  if (cache.pages.some(page => page.orders.some(({ id }) => id === order.id))) return cache;
  const [first, ...rest] = cache.pages;
  return { ...cache, pages: [{ ...first, orders: [order, ...first.orders] }, ...rest] };
}

export function createOrderCache({ key, queryClient, orders, invalidate, portfolio, isClosed }) {
  const timeouts = new Set();
  onCleanup(() => timeouts.forEach(clearTimeout));

  function refreshLater(refresh) {
    for (const delay of [2_500, 8_000]) {
      const timer = setTimeout(() => {
        timeouts.delete(timer);
        void refresh();
      }, delay);
      timeouts.add(timer);
    }
  }

  return {
    trackPending(order, address) {
      const queryKey = [key, address];
      const insert = cache => prependOrder(cache, order);
      queryClient.setQueryData(queryKey, insert);
      refreshLater(async () => {
        await orders.refetch();
        if (!isClosed(order.id)) queryClient.setQueryData(queryKey, insert);
      });
    },
    refreshUnknown(address, mint) {
      void orders.refetch();
      invalidate(address, { affectsPositions: true, mints: [mint] });
      refreshLater(() => {
        void orders.refetch();
        void portfolio.refetch({ cancelRefetch: false });
      });
    },
  };
}
