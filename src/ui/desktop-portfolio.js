import { ay as For, c as render, i as insert, S as Show, a8 as effect } from "./extension-messenger.js";

export const EXPANDED_WALLET_PAGE = "/wallet.html";

export function desktopElement(tag, className, content) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (content !== undefined) insert(element, content);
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
  return render(Show, {
    get when() { return props.account; },
    children: account => {
      const heading = desktopElement("h1", "", () => account().label);
      const address = desktopElement("span", "desktop-address", () => shortAddress(account().address));
      effect(() => { address.title = account().address; });
      const copy = button(() => props.copied ? "Copied" : "Copy", "desktop-address-action", () => props.copy(account().address));
      copy.setAttribute("aria-label", "Copy wallet address");
      const receive = button("QR code", "desktop-address-action", props.receive);
      const detail = desktopElement("div", "desktop-identity-detail", [address, copy, receive]);
      return desktopElement("div", "desktop-identity", [heading, detail]);
    },
  });
}

export function DesktopAccountRail(props) {
  const list = desktopElement("div", "desktop-wallet-list");
  const title = desktopElement("h2", "", "Wallets");
  title.id = "desktop-wallet-list-title";
  insert(list, render(For, {
    get each() { return props.accounts; },
    children: account => {
      const label = desktopElement("strong", "", account.label);
      const address = desktopElement("span", "", shortAddress(account.address));
      address.title = account.address;
      const identity = desktopElement("span", "desktop-wallet-name", [label, address]);
      const balance = desktopElement("span", "desktop-wallet-value", () => props.balance(account.address));
      const select = button([props.avatar(account.address), identity, balance], "desktop-wallet-row",
        () => props.select(account.address));
      effect(() => {
        const active = props.selectedAddress === account.address;
        select.setAttribute("aria-pressed", String(active));
        select.disabled = props.busy;
      });
      const copy = button(desktopElement("span", "i-tabler:copy size-4"), "desktop-wallet-copy",
        () => props.copy(account.address));
      copy.setAttribute("aria-label", `Copy ${account.label} address`);
      copy.title = "Copy address";
      return desktopElement("div", "desktop-wallet-card", [select, copy]);
    },
  }));
  const add = button("+  Add address", "desktop-add-wallet", props.add);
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
  input.placeholder = "Search tokens";
  input.setAttribute("aria-label", "Search tokens");
  input.addEventListener("input", () => props.onSearch(input.value));
  return input;
}

export function DesktopTokenTable(props) {
  const headings = ["Token", "Price", "Amount", "USD value", "Actions"].map(text => {
    const heading = desktopElement("th", "", text);
    heading.scope = "col";
    return heading;
  });
  const header = desktopElement("thead", "", desktopElement("tr", "", headings));
  const empty = desktopElement("td", "desktop-table-empty", "No tokens match the current filters.");
  empty.colSpan = headings.length;
  const body = desktopElement("tbody", "", render(For, {
    get each() { return props.tokens; },
    fallback: desktopElement("tr", "", empty),
    children: token => {
      const symbol = token.symbol || token.id.slice(0, 4);
      const open = button([props.icon(token.icon), desktopElement("strong", "", symbol)], "desktop-token-name",
        () => props.open(token));
      const actions = render(Show, {
        get when() { return props.canTrade; },
        get children() {
          return [
            button("Swap", "desktop-token-action", () => props.swap(token.id)),
            button("Send", "desktop-token-action", () => props.send(token.id)),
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
  table.setAttribute("aria-label", "Token holdings");
  return desktopElement("div", "desktop-token-scroll", table);
}

export function DesktopSmallBalanceToggle(props) {
  return render(Show, {
    get when() { return props.count > 0; },
    get children() {
      const label = desktopElement("span", "", () => `${props.count} small-balance ${props.count === 1 ? "token" : "tokens"}`);
      const toggle = button(() => props.expanded ? "Hide small balances" : "Show small balances",
        "desktop-text-button", props.toggle);
      effect(() => { toggle.setAttribute("aria-expanded", String(props.expanded)); });
      return desktopElement("div", "desktop-small-balances", [label, toggle]);
    },
  });
}
