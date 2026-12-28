import { createComponent, createContext, createMemo, createSignal, useContext } from "../runtime/solid-reactivity.js";
import { wellKnownTokens } from "./token-constants.js";

export const reclaimViews = { SELECT: "select", REVIEW: "review" };

export function createReclaimSelection(useTokenPortfolio) {
  const context = createContext();

  function ReclaimProvider(props) {
    const [view, setView] = createSignal(reclaimViews.SELECT);
    const [selectedTokenIds, setSelectedTokenIds] = createSignal([]);
    const selection = createMemo(() => new Set(selectedTokenIds()));
    const holdings = useTokenPortfolio();
    const solPrice = createMemo(() => holdings.data?.tokens.find(token => token.id === wellKnownTokens.SOL.id)?.price ?? 0);
    const reclaimableTokens = createMemo(() => {
      const tokens = holdings.data?.reclaimError ? [] : holdings.data?.tokens ?? [];
      return tokens.filter(token => token.reclaimAccounts?.some(account =>
        (account.reclaimAction === "close" || account.reclaimAction === "excess") && BigInt(account.reclaimableLamports ?? "0") > 0n,
      )).sort((first, second) => first.isVerified !== second.isVerified
        ? first.isVerified ? 1 : -1
        : (first.symbol ?? "").localeCompare(second.symbol ?? ""));
    });
    const selectedTokens = createMemo(() => reclaimableTokens().filter(token => selection().has(token.id)));
    const estimatedReclaimAmount = createMemo(() => Number(selectedTokens().reduce(
      (total, token) => total + BigInt(token.reclaimableLamports ?? "0"), 0n,
    )) / 10 ** 9);
    const isAllSelected = createMemo(() => {
      const tokens = reclaimableTokens();
      return tokens.length > 0 && tokens.every(token => selection().has(token.id));
    });

    function toggleToken(id) {
      setSelectedTokenIds(ids => ids.includes(id) ? ids.filter(selected => selected !== id) : [...ids, id]);
    }

    return createComponent(context.Provider, {
      value: {
        view, setView, holdings, reclaimableTokens, selectedTokenIds, selectedTokens, estimatedReclaimAmount,
        solPrice, toggleToken, isAllSelected, isSelected: id => selection().has(id),
        selectAll() { setSelectedTokenIds(reclaimableTokens().map(token => token.id)); },
        deselectAll() { setSelectedTokenIds([]); },
      },
      get children() { return props.children; },
    });
  }

  function useReclaim() {
    const selection = useContext(context);
    if (!selection) throw new Error("useReclaim must be used within a ReclaimProvider");
    return selection;
  }

  return [ReclaimProvider, useReclaim];
}
