import { t } from "../i18n/index.js";
import { isWebLink } from "./web-link.js";
import { iconElement } from "../components/icon.js";
import { disclosure } from "../components/disclosure.js";
import { html, nothing } from "../vendor/lit-html.js";
import { createComponent, createMemo, createRenderEffect, createSignal, For, Show } from "../runtime/solid-reactivity.js";
import { renderView, resolveView } from "../runtime/render-view.js";
import { WalletRoute } from "../wallet-routes.js";

const usdFormat = new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const headingClass = "flex items-center gap-1 text-zinc-400";

export function createDefiTab({
  Image, Tooltip, CompactNumber, Percentage, Empty, useDeFiPortfolio, useSettings, useWallet,
  useMetrics, useNavigate, portfolioUrl, decorateUrl, expandedEvent, mask, dash,
}) {
  const money = value => value === 0 ? dash : `$${usdFormat.format(value)}`;

  return function DefiTab(props) {
    const { selectedAccount } = useWallet();
    const navigate = useNavigate();
    const { query, data } = useDeFiPortfolio();
    const { settings } = useSettings();
    const { sendEvent } = useMetrics();
    const hasPositions = createMemo(() => data.platforms.length > 0);
    const hasWalletAssets = createMemo(() => data.platforms.some(platform => platform.positions.some(position => position.assets.some(asset => asset.inWallet))));
    const [tooltipOpen, setTooltipOpen] = createSignal(false);

    function heading(asTooltip) {
      const node = document.createElement("div");
      return renderView(node, () => {
        node.className = asTooltip
          ? `flex items-center cursor-pointer text-zinc-400 transition-100 group border-b border-zinc-500 border-dashed gap-1 ${tooltipOpen() ? "border-zinc-300" : ""}`
          : headingClass;
        return html`<div>${t("Positions:")}</div>
          ${!query.data ? html`<wa-skeleton effect="sheen" class="h-5 w-20 rounded bg-zinc-800"></wa-skeleton>`
            : settings.showBalances ? html`<span class="font-medium text-zinc-50">${money(data.totalValue)}</span>` : html`<div class="text-zinc-400">${mask}</div>`}`;
      });
    }
    const title = createComponent(Show, {
      get when() { return hasWalletAssets(); },
      get fallback() { return heading(false); },
      get children() {
        const tip = document.createElement("div");
        tip.className = "mt-1.5 max-w-56 rounded-md bg-zinc-900 px-2.5 py-1.5 text-sm ring-1 ring-zinc-700";
        tip.textContent = t('Excludes tokens marked "In wallet", which are counted in Holdings.');
        return createComponent(Tooltip, { trigger: heading(true), content: tip, onOpenChange: setTooltipOpen });
      },
    });

    function assetRow(asset) {
      const icons = createComponent(For, {
        get each() { return asset.icons; },
        children: (icon, index) => {
          const image = createComponent(Image, { src: icon, class: "size-full" });
          const node = document.createElement("div");
          return renderView(node, () => {
            node.className = index() > 0 ? "size-6 -ml-1" : "size-6";
            node.style.zIndex = asset.icons.length - index();
            return resolveView(image);
          });
        },
      });
      const quantity = createComponent(CompactNumber, { get value() { return asset.amount; }, type: "long" });
      const apy = createComponent(Percentage, {
        class: "ml--2 py-0.5 text-xs font-medium whitespace-nowrap", get value() { return asset.yield * 100; }, suffix: " APY",
      });
      const mint = asset.mintAddress;
      const row = document.createElement(mint ? "button" : "div");
      row.className = "w-full flex items-center gap-3 h-11 px-3" + (mint ? " cursor-pointer hover:bg-zinc-800/50" : "");
      if (mint) row.addEventListener("click", () => {
        if (asset.mintAddress) navigate(WalletRoute.ASSETS(asset.mintAddress));
      });
      return renderView(row, () => html`
        <div class="flex flex-none items-center">${resolveView(icons())}</div><div class="truncate font-medium">${asset.symbol}</div>
        ${asset.yield ? resolveView(apy) : nothing}
        ${asset.inWallet ? html`<div class="ml--2 rounded bg-zinc-800 px-1.5 py-0.5 text-xs whitespace-nowrap text-zinc-300">${t("In wallet")}</div>` : nothing}
        <div class="ml--3 flex-1"></div>
        ${settings.showBalances ? html`<div class="space-y-0.5 text-right">
          <div class="leading-none font-medium">${money(asset.value)}</div>
          ${asset.amount ? html`<div class="text-sm leading-none text-zinc-400">${resolveView(quantity)}</div>` : nothing}
        </div>` : html`<div class="text-zinc-500">${mask}</div>`}`);
    }

    function positionSection(position) {
      const rows = createComponent(For, { get each() { return position.assets; }, children: assetRow });
      const section = document.createElement("div");
      return renderView(section, () => html`
        <div class="flex items-center gap-2 px-3 text-xs font-semibold tracking-wider text-zinc-500 uppercase">${position.category}
          ${position.category === "Basket" ? html`<span class="bg-primary-200/10 text-primary-200 flex size-4 shrink-0 items-center justify-center rounded-full">
            <svg class="size-3" viewBox="0 0 256 256" fill="currentColor"><path d="M120,80A40,40,0,1,1,80,40,40,40,0,0,1,120,80Zm56,40a40,40,0,1,0-40-40A40,40,0,0,0,176,120ZM80,136a40,40,0,1,0,40,40A40,40,0,0,0,80,136Zm128,32H184V144a8,8,0,0,0-16,0v24H144a8,8,0,0,0,0,16h24v24a8,8,0,0,0,16,0V184h24a8,8,0,0,0,0-16Z"></path></svg>
          </span>` : nothing}
        </div><div>${resolveView(rows())}</div>`);
    }

    function platformLink(position) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "meridia-defi-platform-link hover:text-primary-200 transition-100 cursor-pointer text-zinc-500";
      createRenderEffect(() => {
        button.hidden = !isWebLink(position.platform.url);
        button.setAttribute("aria-label", t`Open ${position.platform.label}`);
      });
      button.append(iconElement("i-tabler:external-link", "size-4.5"));
      button.addEventListener("click", () => {
        if (!isWebLink(position.platform.url)) return;
        const url = decorateUrl(position.platform.url, { surface: "defi_platform" });
        window.open(url, "_blank", "noopener,noreferrer");
      });
      return button;
    }

    function positionCard(position) {
      return disclosure({
        class: "ring-1.5 w-full rounded-xl bg-zinc-900/50 ring-zinc-900",
        summaryClass: "meridia-defi-platform-header rounded-xl bg-zinc-900",
        action: platformLink(position),
        onOpenChange(open) {
          if (open) sendEvent(expandedEvent, { protocol: position.platform.label, position_value_usd: position.value });
        },
        summary() {
          const logo = createComponent(Image, { get src() { return position.platform.image; }, class: "size-7 ring-0" });
          const content = document.createElement("span");
          content.className = "meridia-defi-platform-content";
          return renderView(content, () => html`
            <span class="meridia-defi-platform-logo">${resolveView(logo)}</span>
            <span class="meridia-defi-platform-name font-medium" title=${position.platform.label}>${position.platform.label}</span>
            <span class="meridia-defi-platform-value font-medium ${settings.showBalances ? "" : "text-zinc-400"}">${settings.showBalances ? money(position.value) : mask}</span>
            <span aria-hidden="true" class="i-tabler:chevron-down transition-100 disclosure-icon size-5 flex-none text-zinc-500 group-hover:text-zinc-50"></span>`);
        },
        body() {
          const sections = createComponent(For, { get each() { return position.positions; }, children: positionSection });
          const group = document.createElement("div");
          group.className = "space-y-3 pt-3";
          return renderView(group, () => resolveView(sections()));
        },
      });
    }

    const platforms = createComponent(For, {
      get each() { return data.platforms; },
      children: positionCard,
    });
    const empty = createComponent(Show, {
      get when() { return query.isFetched && !hasPositions(); },
      get children() { return createComponent(Empty, { type: "defi" }); },
    });
    const root = document.createElement("div");
    return renderView(root, () => {
      root.classList.toggle("hidden", !props.isVisible);
      return html`${!query.isFetched || hasPositions() ? html`<div class="flex justify-between px-4 py-3 text-sm">
        ${resolveView(title())}
        <button class="hover:text-primary-200 transition-100 flex cursor-pointer items-center gap-1 text-zinc-400"
          @click=${() => window.open(portfolioUrl(selectedAccount()?.address ?? "", "defi_view_portfolio"), "_blank")}>
          <div class="i-tabler:external-link"></div><div>${t("View Portfolio")}</div>
        </button></div>` : resolveView(empty())}
        <div class="px-4">${!query.data ? html`<div class="space-y-3 pb-3">
          ${Array.from({ length: 5 }, (_, index) => html`<div class="ring-1.5 flex h-13 items-center space-x-3 rounded-xl bg-zinc-900 p-3 ring-zinc-900" style=${`opacity:${1 - index / 5}`}>
            <wa-skeleton effect="sheen" class="size-7 rounded-full bg-zinc-800"></wa-skeleton><wa-skeleton effect="sheen" class="h-5 w-20 rounded bg-zinc-800"></wa-skeleton>
            <div class="flex-1"></div><wa-skeleton effect="sheen" class="h-5 w-16 rounded bg-zinc-800"></wa-skeleton></div>`)}</div>`
          : hasPositions() ? html`<div class="space-y-3 pb-3">${resolveView(platforms())}</div>` : nothing}</div>
        ${query.data && hasPositions() ? html`<div class="border-t border-zinc-800 p-3 text-center text-zinc-500">${t("No more positions")}</div>` : nothing}`;
    });
  };
}
