import { html } from "../vendor/lit-html.js";
import { createComponent, createEffect, createMemo, createSignal, For, on, Show } from "../runtime/solid-reactivity.js";
import { legacyView } from "../runtime/legacy-view.js";
import { renderView } from "../runtime/render-view.js";
import { WalletRoute } from "../wallet-routes.js";

export const orderActions = {
  cancel: { button: "Cancel", pending: "Cancelling...", success: "Order cancelled", failure: "Cancel failed" },
  withdraw: { button: "Withdraw", pending: "Withdrawing...", success: "Order withdrawn", failure: "Withdraw failed" },
};

export function useOrderTokens({ useTokenPortfolio, useTokenMetadata, fallbackSymbol, orders }) {
  const portfolio = useTokenPortfolio();
  const heldTokens = createMemo(() => new Map((portfolio.data?.tokens ?? []).map(token => [
    token.id, { id: token.id, symbol: token.symbol, icon: token.icon, decimals: token.decimals, scaledUiMultiplier: token.scaledUiMultiplier },
  ])));
  const missingMints = createMemo(() => {
    const held = heldTokens();
    const mints = new Set();
    for (const { inputMint, outputMint } of orders()) {
      if (!held.has(inputMint)) mints.add(inputMint);
      if (!held.has(outputMint)) mints.add(outputMint);
    }
    return [...mints];
  });
  const metadata = useTokenMetadata(missingMints);
  function lookupFor(mint) {
    return heldTokens().get(mint) ?? metadata.query.data?.[mint] ?? null;
  }
  return { lookupFor, symbolFor: mint => lookupFor(mint)?.symbol ?? fallbackSymbol(mint) };
}

function noticeIcon(className) {
  const icon = document.createElement("div");
  icon.className = className;
  return icon;
}

export function createOrdersList({
  useAuth, usePriceOrders, useRecurringOrders, useTokenPortfolio, useTokenMetadata, useCancel,
  useWallet, useToast, useNavigate, useScroll, fallbackSymbol, errorMessage, PriceOrderCard, RecurringOrderCard,
}) {
  return function OrdersList(props) {
    const auth = useAuth();
    const limit = () => props.tab === "limit";
    const price = usePriceOrders({ enabled: () => auth.hasAuth() && limit(), onAuthRejected: auth.refetch });
    const recurring = useRecurringOrders({ enabled: () => auth.hasAuth() && props.tab === "recurring", onAuthRejected: auth.refetch });
    const { cancel } = useCancel({
      refetchPriceOrders: () => price.query.refetch(), refetchDcaOrders: () => recurring.query.refetch(),
    });
    const { selectedAccount } = useWallet();
    const toast = useToast();
    const navigate = useNavigate();
    const address = createMemo(() => selectedAccount()?.address ?? null);
    const query = createMemo(() => limit() ? price.query : recurring.query);
    const orders = createMemo(() => query().data?.pages.flatMap(page => page.orders) ?? []);
    const loading = createMemo(() => (!!address() && auth.query.isPending)
      || (auth.hasAuth() && orders().length === 0 && query().isFetching));
    const [submitting, setSubmitting] = createSignal(new Set());
    const [triedAutoSignIn, setTriedAutoSignIn] = createSignal(false);

    async function authenticate(operation) {
      try {
        await operation();
      } catch (error) {
        toast.show({
          tone: "error", icon: noticeIcon("i-tabler:alert-circle size-5 flex-none text-red-400"),
          message: ["Sign-in failed: ", await errorMessage(error)],
        });
      }
    }

    createEffect(on(address, () => setTriedAutoSignIn(false)));
    createEffect(() => {
      if (!props.autoSignIn || triedAutoSignIn() || auth.isAuthenticating() || auth.query.isPending
        || auth.hasAuth() || auth.query.data !== false) return;
      setTriedAutoSignIn(true);
      void authenticate(auth.authenticate);
    });
    const scroll = useScroll();
    createEffect(on(() => scroll.y, top => {
      if (top + window.innerHeight + 369 < document.body.scrollHeight) return;
      const current = query();
      if (current.hasNextPage && !current.isFetchingNextPage) void current.fetchNextPage();
    }));

    const orderTokens = useOrderTokens({ useTokenPortfolio, useTokenMetadata, fallbackSymbol, orders });

    function openOrder(id, edit = false) {
      navigate(WalletRoute.ORDER_DETAIL(limit() ? "price" : "dca", id), { state: { edit } });
    }

    async function submitAction(order, action) {
      if (submitting().has(order.id)) return;
      const text = orderActions[action];
      setSubmitting(current => new Set(current).add(order.id));
      try {
        await cancel(order);
        toast.show({ icon: noticeIcon("i-tabler:check size-5 flex-none text-green-400"), message: text.success });
      } catch (error) {
        console.error(text.failure, error);
        toast.show({
          tone: "error", icon: noticeIcon("i-tabler:alert-circle size-5 flex-none text-red-400"),
          message: [text.failure, ": ", await errorMessage(error)],
        });
      } finally {
        setSubmitting(current => {
          const remaining = new Set(current);
          remaining.delete(order.id);
          return remaining;
        });
      }
    }

    function orderRows() {
      const renderCards = Card => createComponent(For, {
        get each() { return orders(); },
        children: order => createComponent(Card, {
          order, ...orderTokens, onClick: () => openOrder(order.id),
          onAction: action => void submitAction(order, action),
          onEdit: () => openOrder(order.id, true),
          get isSubmitting() { return submitting().has(order.id); },
        }),
      });
      return createComponent(Show, {
        get when() { return limit(); },
        get fallback() { return props.tab === "recurring" ? renderCards(RecurringOrderCard) : null; },
        get children() { return renderCards(PriceOrderCard); },
      });
    }

    const cards = createComponent(Show, {
      get when() { return !loading() && orders().length > 0; },
      get children() { return orderRows(); },
    });

    function emptyState() {
      if (auth.hasAuth()) {
        return html`<div class="flex flex-col items-center p-3 text-center">
          <div class="my-4 flex size-20 items-center justify-center rounded-full bg-linear-to-b from-zinc-800 to-zinc-950">
            <div class="flex size-12 items-center justify-center rounded-full bg-zinc-700">
              <div class="size-7 text-zinc-400 ${limit() ? "i-tabler:target-arrow" : "i-tabler:repeat"}"></div>
            </div>
          </div>
          <div class="mb-2 font-medium">Your ${limit() ? "limit" : "DCA"} orders will appear here</div>
          <div class="text-sm leading-4 text-zinc-400">Place an order from Swap to get started</div>
        </div>`;
      }
      const needsPairing = auth.requiresPairing();
      return html`<div class="flex items-center justify-between gap-3 py-1">
        <div class="min-w-0 text-sm text-zinc-500">${needsPairing ? "Connect your Ledger device to continue." : "Sign in to view your existing orders."}</div>
        <button class="bg-primary-200 active:bg-primary-200/80 transition-100 flex-none cursor-pointer rounded-full px-3 py-1.5 text-xs font-semibold text-zinc-950 disabled:cursor-not-allowed disabled:opacity-50"
          ?disabled=${auth.isAuthenticating()} @click=${() => authenticate(auth.requiresPairing() ? auth.pairAndAuthenticate : auth.authenticate)}>
          ${auth.isAuthenticating() ? "Signing in…" : needsPairing ? "Connect" : "Sign in"}
        </button>
      </div>`;
    }

    function pagination() {
      const current = query();
      if (current.isFetchingNextPage) return html`<div class="flex items-center justify-center gap-2 p-3 text-zinc-500">
        <div class="i-tabler:loader-2 size-5 animate-spin"></div>Loading more...</div>`;
      if (current.hasNextPage) return html`<button class="transition-100 flex w-full cursor-pointer justify-center rounded-xl bg-zinc-800 p-3 font-medium active:bg-zinc-800/75"
        @click=${() => void query().fetchNextPage()}>Load more</button>`;
      return html`<div class="-mx-4 flex items-center justify-center border-t border-zinc-800 p-3 text-sm text-zinc-500">No more orders</div>`;
    }

    const view = document.createElement("div");
    view.className = "space-y-2";
    return renderView(view, () => {
      if (loading()) return html`<div class="h-12 animate-pulse rounded bg-zinc-800/50"></div>
        <div class="h-12 animate-pulse rounded bg-zinc-800/50"></div>`;
      if (orders().length === 0) return emptyState();
      return html`${legacyView(cards())}${pagination()}`;
    });
  };
}
