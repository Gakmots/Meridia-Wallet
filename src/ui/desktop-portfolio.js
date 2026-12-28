import { t } from "./i18n/index.js";
import { iconElement } from "./components/icon.js";
import { For, Show, createComponent, createRenderEffect } from "./runtime/solid-reactivity.js";
import { renderView, resolveView } from "./runtime/render-view.js";

export const EXPANDED_WALLET_PAGE = "/wallet.html";

export function desktopElement(tag, className, content) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (content !== undefined) renderView(element, () => resolveView(content));
  return element;
}

function button(label, className, onClick) {
  const element = desktopElement("button", className, label);
  element.type = "button";
  element.addEventListener("click", onClick);
  return element;
}

function shortAddress(address) {
  return `${address.slice(0, 6)}…${address.slice(-6)}`;
}

export function DesktopAccountIdentity(props) {
  return createComponent(Show, {
    get when() { return props.account; },
    children: account => {
      const heading = desktopElement("h1", "", () => account().label);
      const address = desktopElement("span", "desktop-address", () => shortAddress(account().address));
      createRenderEffect(() => { address.title = account().address; });
      const copy = button(() => props.copied ? t("Copied") : t("Copy"), "desktop-address-action", () => props.copy(account().address));
      copy.setAttribute("aria-label", t("Copy wallet address"));
      const receive = button(t("QR code"), "desktop-address-action", props.receive);
      const detail = desktopElement("div", "desktop-identity-detail", [address, copy, receive]);
      return desktopElement("div", "desktop-identity", [heading, detail]);
    },
  });
}

export function DesktopAccountRail(props) {
  const title = desktopElement("h2", "", t("Wallets"));
  title.id = "desktop-wallet-list-title";
  const list = desktopElement("div", "desktop-wallet-list", createComponent(For, {
    get each() { return props.accounts; },
    children: account => {
      const label = desktopElement("strong", "", account.label);
      const address = desktopElement("span", "", shortAddress(account.address));
      address.title = account.address;
      const identity = desktopElement("span", "desktop-wallet-name", [label, address]);
      const balance = desktopElement("span", "desktop-wallet-value", () => props.balance(account.address));
      const select = button([props.avatar(account.address), identity, balance], "desktop-wallet-row",
        () => props.select(account.address));
      createRenderEffect(() => {
        const active = props.selectedAddress === account.address;
        select.setAttribute("aria-pressed", String(active));
        select.disabled = props.busy;
      });
      const copy = button(iconElement("i-tabler:copy", "size-4"), "desktop-wallet-copy",
        () => props.copy(account.address));
      copy.setAttribute("aria-label", t`Copy ${account.label} address`);
      copy.title = t("Copy address");
      return desktopElement("div", "desktop-wallet-card", [select, copy]);
    },
  }));
  const add = button(t("+  Add address"), "desktop-add-wallet", props.add);
  const aside = desktopElement("aside", "desktop-account-rail", [title, list, add]);
  aside.setAttribute("aria-labelledby", title.id);
  return aside;
}

export function matchPortfolioTokens(tokens, value) {
  const query = value.trim().toLowerCase();
  return tokens.filter(token => !query || [token.symbol, token.name, token.id]
    .some(field => typeof field === "string" && field.toLowerCase().includes(query)));
}

export function DesktopTokenSearch(props) {
  const input = desktopElement("input", "desktop-token-search");
  input.type = "search";
  input.placeholder = t("Search tokens");
  input.setAttribute("aria-label", t("Search tokens"));
  input.addEventListener("input", () => props.onSearch(input.value));
  return input;
}

export function DesktopTokenTable(props) {
  const headings = [t("Token"), t("Price"), t("Amount"), t("USD value"), t("Actions")].map(text => {
    const heading = desktopElement("th", "", text);
    heading.scope = "col";
    return heading;
  });
  const header = desktopElement("thead", "", desktopElement("tr", "", headings));
  const empty = desktopElement("td", "desktop-table-empty", t("No tokens match the current filters."));
  empty.colSpan = headings.length;
  const body = desktopElement("tbody", "", createComponent(For, {
    get each() { return props.tokens; },
    fallback: desktopElement("tr", "", empty),
    children: token => {
      const symbol = token.symbol || token.id.slice(0, 4);
      const open = button([props.icon(token.icon), desktopElement("strong", "", symbol)], "desktop-token-name",
        () => props.open(token));
      const actions = createComponent(Show, {
        get when() { return props.canTrade; },
        get children() {
          return [
            button(t("Swap"), "desktop-token-action", () => props.swap(token.id)),
            button(t("Send"), "desktop-token-action", () => props.send(token.id)),
          ];
        },
      });
      return desktopElement("tr", "", [
        desktopElement("td", "", open),
        desktopElement("td", "", props.price(token)),
        desktopElement("td", "", () => props.showBalances ? props.amount(token, symbol) : props.mask),
        desktopElement("td", "", () => props.showBalances ? props.value(token.value) : props.mask),
        desktopElement("td", "desktop-token-actions", actions),
      ]);
    },
  }));
  const table = desktopElement("table", "desktop-token-table", [header, body]);
  table.setAttribute("aria-label", t("Token holdings"));
  return desktopElement("div", "desktop-token-scroll", table);
}

export function DesktopSmallBalanceToggle(props) {
  return createComponent(Show, {
    get when() { return props.count > 0; },
    get children() {
      const label = desktopElement("span", "", () => props.count === 1
        ? t`${props.count} small-balance token` : t`${props.count} small-balance tokens`);
      const toggle = button(() => props.expanded ? t("Hide small balances") : t("Show small balances"),
        "desktop-text-button", props.toggle);
      createRenderEffect(() => { toggle.setAttribute("aria-expanded", String(props.expanded)); });
      return desktopElement("div", "desktop-small-balances", [label, toggle]);
    },
  });
}

export function desktopAccountBalance({ showBalances, mask, cached, hasLiveBalance, liveBalance, unavailable, format }) {
  if (!showBalances()) return mask;
  const stored = cached();
  const balance = hasLiveBalance()
    ? liveBalance()
    : stored?.tokens !== undefined && stored?.defi !== undefined
      ? stored.tokens + stored.defi
      : undefined;
  return Number.isFinite(balance) ? format(balance) : unavailable();
}

export function renderDesktopDashboard(portfolio, railProps) {
  const sidebar = createComponent(DesktopAccountRail, railProps);
  return desktopElement("div", "desktop-dashboard", [
    desktopElement("main", "desktop-portfolio", portfolio),
    sidebar,
  ]);
}
