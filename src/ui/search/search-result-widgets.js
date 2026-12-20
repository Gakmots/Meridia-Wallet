import { ShortAddress } from "../components/short-address.js";
import { TokenImage } from "../components/token-image.js";
import { useAmounts } from "../components/amount-format.js";
import { hasStockIssuer, stockIssuerId } from "../portfolio/asset-market-data.js";
import { delegateEvents } from "../runtime/dom-events.js";
import { insert } from "../runtime/dom-slots.js";
import { jupiterLinks } from "../runtime/jupiter-links.js";
import { For, Show, createComponent, createMemo, createRenderEffect } from "../runtime/solid-reactivity.js";
import { mergeClasses } from "../vendor/classes.js";
import { SwitchControl } from "../vendor/overlay-primitives.js";
import { useQuery } from "../vendor/query.js";
import { useNavigate } from "../vendor/router.js";
import { http } from "../../shared/http.js";
import { WalletRoute } from "../wallet-routes.js";
import { openSearchHistoryEntry } from "./result-url.js";

const rowClass = "flex h-15 w-full cursor-pointer items-center gap-4 px-4 hover:bg-zinc-900";
const titleClass = "truncate pb-0.5 text-sm leading-none font-semibold";
const switchClass = "inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent shadow-sm transition-shadow data-[disabled]:cursor-not-allowed transition-property-[box-shadow,color,background-color] ring-1 ring-zinc-800 bg-zinc-700 data-[checked]:bg-primary-200/20 hover:ring-primary-200 data-[disabled]:hover:ring-zinc-800";
const switchThumbClass = "pointer-events-none block h-4 w-4 translate-x-0 rounded-full shadow-lg transition-transform data-[checked]:translate-x-4 bg-zinc-400 data-[checked]:bg-primary-200";

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export function SearchLinkResult(props) {
  const row = element("button", `group ${rowClass}`);
  const details = element("div", "flex min-w-0 flex-1 flex-col gap-0.5");
  const heading = element("div", "flex items-center gap-1.5");
  const title = element("span", titleClass);
  const category = element("span", "shrink-0 rounded bg-zinc-400/12 px-1.5 py-0.5 text-xs text-zinc-400");
  const external = element("div", "i-tabler:external-link group-hover:text-primary-200 size-4 shrink-0 text-zinc-400");
  heading.append(title, category);
  details.append(heading);
  row.append(details, external);
  delegateEvents(["click"]);
  row.$$click = () => props.onClick();

  insert(row, createComponent(Show, {
    get when() { return props.avatarContent; },
    get children() { return props.avatarContent; },
    get fallback() {
      const avatar = element("div", "flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-zinc-800");
      insert(avatar, createComponent(Show, {
        get when() { return props.icon; },
        get children() {
          return createComponent(TokenImage, { get src() { return props.icon; }, class: "size-8 rounded-full" });
        },
        get fallback() {
          const icon = document.createElement("div");
          createRenderEffect(() => { icon.className = mergeClasses("size-4 text-zinc-200", props.fallbackIcon ?? "i-tabler:question-mark"); });
          return icon;
        },
      }));
      return avatar;
    },
  }), details);
  insert(title, () => props.title);
  insert(category, () => props.category);
  insert(heading, () => props.extraTags, null);
  insert(details, createComponent(Show, {
    get when() { return props.subtitle; },
    get children() {
      const subtitle = element("span", "truncate text-left text-xs text-zinc-400");
      insert(subtitle, () => props.subtitle);
      return subtitle;
    },
  }), null);
  insert(row, () => props.rightContent, external);
  return row;
}

export function VerifiedSearchSwitch(props) {
  const label = element("div", "flex items-center gap-1 text-xs text-zinc-500");
  label.append(element("div", "i-tabler:rosette-discount-check size-3.5"), element("span", undefined, "Verified"));
  insert(label, createComponent(SwitchControl, {
    get checked() { return props.checked; },
    get onChange() { return props.onChange; },
    get children() {
      return [createComponent(SwitchControl.Input, {}), createComponent(SwitchControl.Control, {
        class: `${switchClass} scale-75`,
        get children() { return createComponent(SwitchControl.Thumb, { class: switchThumbClass }); },
      })];
    },
  }), null);
  return label;
}

export function createSearchHistory(client) {
  return function SearchHistory(props) {
    const navigate = useNavigate();
    delegateEvents(["click"]);
    async function open(item) {
      const { lastClicked, ...entry } = item;
      await client.upsertGlobalSearchHistory(entry);
      props.refetchSearchHistory();
      if (item.type === "token") navigate(WalletRoute.ASSETS(item.id));
      else openSearchHistoryEntry(item.url);
    }

    function renderEntry(item) {
      const button = element("button", "hover:ring-primary-200 transition-100 flex max-w-full shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-zinc-900 py-1 pr-2 pl-1 ring-1 ring-zinc-800");
      const title = element("span", "max-w-40 truncate text-xs font-semibold text-zinc-300");
      const category = element("span", "text-xs text-zinc-500");
      button.append(title, category);
      button.$$click = () => open(item);
      insert(button, () => {
        if (item.type !== "wallet" && item.icon) return createComponent(TokenImage, { get src() { return item.icon; }, class: "size-4 rounded-full" });
        const badge = element("div", "flex size-4 shrink-0 items-center justify-center rounded-full bg-zinc-700");
        badge.append(element("div", `i-tabler:${item.type === "wallet" ? "wallet" : "sparkles"} size-2.5 text-zinc-200`));
        return badge;
      }, title);
      insert(title, () => item.symbol);
      insert(category, () => item.category);
      return button;
    }

    return createComponent(Show, {
      get when() { return props.items.length > 0; },
      get children() {
        const panel = element("div", "space-y-2 px-4 py-2");
        const header = element("div", "flex items-center justify-between");
        const clear = element("button", "transition-100 cursor-pointer text-xs text-zinc-400 hover:text-zinc-100", "Clear All");
        clear.$$click = async () => {
          await client.resetGlobalSearchHistory();
          props.refetchSearchHistory();
        };
        header.append(element("span", "text-xs font-semibold text-zinc-400", "Recent"), clear);
        const items = element("div", "flex flex-wrap items-center gap-1.5");
        panel.append(header, items);
        insert(items, createComponent(For, { get each() { return props.items; }, children: renderEntry }));
        return panel;
      },
    });
  };
}

export function createSearchTokenResult(useStockIssuers) {
  function TokenBadge(props) {
    const hasLaunchpad = () => !!props.token.launchpad;
    const issuer = () => stockIssuerId(props.token.stockData?.id);
    const launchpads = useQuery(() => ({
      queryKey: ["launchpad_metadata"], queryFn: () => http.get(jupiterLinks.LAUNCHPAD_METADATA).json(),
      staleTime: 60 * 60 * 1000, gcTime: 24 * 60 * 60 * 1000, enabled: hasLaunchpad(),
    }));
    const { query: issuers } = useStockIssuers(() => !hasLaunchpad() && !!issuer());
    const badgeInfo = createMemo(() => {
      if (hasLaunchpad() && launchpads.data) return launchpads.data.launchpadInfo[props.token.launchpad];
      const id = issuer();
      if (id && hasStockIssuer(id, issuers.data?.enabled)) return issuers.data?.info?.[id];
    });
    const avatar = element("div", "relative shrink-0 size-8");
    insert(avatar, createComponent(TokenImage, { get src() { return props.token.icon; }, class: "size-full rounded-full" }), null);
    insert(avatar, createComponent(Show, {
      get when() { return badgeInfo(); },
      children: info => {
        const icon = element("div", "absolute -right-1 -bottom-0.5 flex items-center justify-center rounded-full bg-zinc-950 p-0.5 ring-1");
        const image = element("img", "size-2.5 rounded-full");
        icon.append(image);
        createRenderEffect(() => {
          const { color, iconUrl } = info();
          if (color == null) icon.style.removeProperty("--un-ring-color");
          else icon.style.setProperty("--un-ring-color", color);
          image.setAttribute("src", `${jupiterLinks.BASE}${iconUrl}`);
        });
        return icon;
      },
    }), null);
    return avatar;
  }

  return function SearchTokenResult(props) {
    const { formatLargeNumbers } = useAmounts();
    const row = element("button", rowClass);
    const details = element("div", "min-w-0 flex-1 space-y-0.5 overflow-hidden");
    const heading = element("div", "flex items-center gap-1");
    const symbol = element("span", titleClass);
    const address = element("div", "flex items-center gap-1 text-xs text-zinc-400");
    const metrics = element("div", "grid w-36 shrink-0 grid-cols-2 gap-1 text-xs");
    heading.append(symbol);
    details.append(heading, address);
    row.append(details, metrics);
    delegateEvents(["click"]);
    row.$$click = () => props.onClick();
    insert(row, createComponent(TokenBadge, { get token() { return props.token; } }), details);
    insert(symbol, () => props.token.symbol);
    insert(heading, createComponent(Show, {
      get when() { return props.token.isVerified; },
      get children() { return element("div", "i-tabler:rosette-discount-check text-primary-200 size-4"); },
    }), null);
    insert(address, createComponent(ShortAddress, { get address() { return props.token.id; } }));

    const readMetrics = {
      MC: () => formatLargeNumbers(props.token.mcap ?? 0, "currency"),
      VOL: () => formatLargeNumbers((props.token.stats24h?.buyVolume ?? 0) + (props.token.stats24h?.sellVolume ?? 0), "currency"),
      LIQ: () => formatLargeNumbers(props.token.liquidity ?? 0, "currency"),
      ORG: () => props.token.organicScore.toFixed(0),
    };
    for (const [name, readValue] of Object.entries(readMetrics)) {
      const metric = element("div", "flex items-center gap-1");
      const value = element("span", "font-medium");
      metric.append(element("span", "text-zinc-400", name), value);
      insert(value, readValue);
      if (name === "ORG") createRenderEffect(() => {
        const high = props.token.organicScoreLabel === "high";
        value.classList.toggle("text-green-400", high);
        value.classList.toggle("text-zinc-400", !high);
      });
      metrics.append(metric);
    }
    return row;
  };
}
