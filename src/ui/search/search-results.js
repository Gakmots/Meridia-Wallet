import { t } from "../i18n/index.js";
import { html } from "../vendor/lit-html.js";
import { createComponent, For } from "../runtime/solid-reactivity.js";
import { renderView, resolveView } from "../runtime/render-view.js";

export function groupSearchResults(items) {
  const groups = {
    tokens: [], perps: [], earn: [], lend: [], multiply: [], borrow: [], wallets: [], screener: [], features: [],
  };
  const loanTypes = new Map([["Earn", "earn"], ["Lend", "lend"], ["Multiply", "multiply"], ["Borrow", "borrow"]]);
  for (const item of items ?? []) {
    let group;
    switch (item.type) {
      case "token": group = "tokens"; break;
      case "perp-token": group = "perps"; break;
      case "lend-token": group = loanTypes.get(item.category); break;
      case "wallet": group = "wallets"; break;
      case "link": group = item.category === "Screener" ? "screener" : item.category === "Feature" ? "features" : undefined; break;
    }
    if (group) groups[group].push(item);
  }
  return groups;
}

const sections = [
  { key: "perps", label: "Perps", icon: "i-tabler:chart-line", type: "perp" },
  { key: "earn", label: "Earn", icon: "i-tabler:percentage", type: "lend" },
  { key: "lend", label: "Lend", icon: "i-tabler:percentage", type: "lend" },
  { key: "multiply", label: "Multiply", icon: "i-tabler:percentage", type: "lend" },
  { key: "borrow", label: "Borrow", icon: "i-tabler:percentage", type: "lend" },
  { key: "screener", label: "Screener", icon: "i-tabler:filter", type: "link" },
  { key: "features", label: "Features", badge: "Feature", icon: "i-tabler:sparkles", type: "link" },
  { key: "wallets", label: "Portfolio", badge: "Wallet", type: "wallet" },
];

function viewNode(template) {
  return renderView(document.createElement("div"), () => template);
}

export function createSearchResultSections({ LinkResult, formatCurrency }) {
  function resultRow(section, item, select) {
    const { type, key, label, badge, icon } = section;
    const title = type === "wallet" ? item.domain ?? `${item.address.slice(0, 4)}...${item.address.slice(-4)}` : item.title;
    const record = {
      id: type === "wallet" ? item.address : type === "link" ? item.url : title,
      symbol: title, type, category: type === "lend" || type === "link" ? item.category : badge ?? label,
      url: item.url,
    };
    if (type !== "wallet") record.icon = item.icon;
    const options = {
      icon: item.icon, fallbackIcon: icon, title, category: t(badge ?? label),
      subtitle: type === "link" ? item.description : undefined,
      onClick: () => select(record, item.url),
    };
    if (type === "perp") {
      if (item.maxLeverage) options.extraTags = viewNode(html`<span class="rounded-lg bg-green-400/10 py-0.5 text-xs text-green-400">${item.maxLeverage}x</span>`);
      if (item.volume) options.rightContent = viewNode(html`<div class="flex items-center gap-1 text-xs">
        <span class="text-zinc-400">VOL</span><span class="font-medium">${formatCurrency(item.volume, "currency")}</span></div>`);
    }
    if (type === "lend") {
      const apy = item.maxApy ?? item.minApy;
      if (apy) options.rightContent = viewNode(html`<span class="text-xs ${key === "borrow" ? "text-red-400" : "text-green-400"}">${key === "borrow" ? "" : t("Earn ")}${apy.toFixed(2)}${t("% APY")}</span>`);
    }
    if (type === "wallet") {
      options.avatarContent = viewNode(html`<div class="bg-primary-200/15 flex size-8 items-center justify-center rounded-full">
        <span class="text-primary-200 text-xs font-bold">${(item.domain ?? item.address).slice(0, 2).toUpperCase()}</span></div>`);
      if (item.netWorth) options.rightContent = viewNode(html`<div class="flex items-center gap-1 text-xs">
        <span class="text-zinc-400">${t("Net Worth")}</span><span class="font-medium">$${item.netWorth.toLocaleString("en-US", {
          minimumFractionDigits: 2, maximumFractionDigits: 2,
        })}</span></div>`);
    }
    return createComponent(LinkResult, options);
  }

  return function SearchResultSections(groups, select) {
    const rows = sections.map(section => ({
      section,
      list: createComponent(For, {
        get each() { return groups()[section.key]; },
        children: item => resultRow(section, item, select),
      }),
    }));
    const node = document.createElement("div");
    node.className = "space-y-4 divide-y divide-dashed divide-zinc-800";
    return renderView(node, () => html`${rows.map(({ section, list }) => groups()[section.key].length > 0
      ? html`<div><div class="mb-2 flex h-5 items-center px-4 text-xs font-semibold text-zinc-400">${t(section.label)}</div>${resolveView(list)}</div>`
      : null)}`);
  };
}
