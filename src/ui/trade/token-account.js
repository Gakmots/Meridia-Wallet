import { t } from "../i18n/index.js";
import { createComponent, createMemo } from "../runtime/solid-reactivity.js";

export function tokenAccountIssue(token, direction, nativeMint) {
  if (direction === "buy") {
    if (token.isAssociatedAccountFrozen) return "frozenMainAccount";
    return token.isAggregateBalanceFrozen ? "frozenElsewhere" : null;
  }
  if ((token.aggregateBalance?.rawAmount ?? token.rawAmount) === "0") return null;
  if (token.isAggregateBalanceFrozen) return "frozen";
  if (token.id !== nativeMint && token.rawAmount === "0") return "outsideMainAccount";
  return token.isAssociatedAccountFrozen ? "frozen" : null;
}

export function isFrozenIssue(issue) {
  return issue === "frozen" || issue === "frozenMainAccount" || issue === "frozenElsewhere";
}

export function createTokenAccountHook({ useTokenPortfolio, nativeMint }) {
  return function useTokenAccount(mint, direction) {
    const portfolio = useTokenPortfolio();
    const token = createMemo(() => portfolio.data?.tokens.find(token => token.id === mint()));
    const issue = createMemo(() => token() ? tokenAccountIssue(token(), direction, nativeMint) : null);
    const isBlocked = createMemo(() => issue() !== null && issue() !== "frozenElsewhere");
    return { token, issue, isBlocked };
  };
}

export function createTokenAccountWarning({ Amount }) {
  return function TokenAccountWarning(props) {
    return createMemo(() => {
      const account = props.tokenAccount;
      const token = account.token();
      const symbol = token?.symbol || token?.id.slice(0, 4);
      const aggregate = token?.aggregateBalance?.amount ?? 0;
      const amount = value => [createComponent(Amount, { value, type: "long" }), " ", symbol];
      switch (account.issue()) {
        case "frozen":
          return [t("Your "), amount(token?.isAggregateBalanceFrozen ? aggregate : token?.amount ?? 0), t(" are frozen by the token issuer, so they can't be moved.")];
        case "outsideMainAccount":
          return [t("Your "), amount(aggregate), t(" are in a separate token account, which this wallet can't send or swap from.")];
        case "frozenMainAccount":
          return [t("Your "), symbol, t(" token account is frozen by the token issuer, so it can't receive more.")];
        case "frozenElsewhere":
          return [t("You hold "), amount(aggregate), t(" that the token issuer has frozen. What you buy goes to a separate account, which the issuer can also freeze.")];
        default:
          return null;
      }
    });
  };
}
