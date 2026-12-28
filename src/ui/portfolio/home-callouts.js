import { t } from "../i18n/index.js";
import { html, nothing } from "../vendor/lit-html.js";
import { Mutex } from "../../background/vendor/concurrency.js";
import { createComponent, createMemo, createResource, createSignal, onCleanup, onMount } from "../runtime/solid-reactivity.js";
import { renderView, resolveView } from "../runtime/render-view.js";
import { hasNonzeroTokens } from "./portfolio-queries.js";

const bannerCacheAge = 10 * 60_000;
const feedbackCooldown = 14 * 86_400_000;
const rotationDelay = 10_000;
const valueFormat = { minimumFractionDigits: 2, maximumFractionDigits: 2 };

export const calloutDefaults = { dismissedBannerIds: [], dismissedAirdropPlatforms: [], whaleDismissedAt: null };

function cachedHasTokens(balance) {
  return balance?.hasTokens ?? ((balance?.tokens ?? 0) > 0 || undefined);
}

export function showPortfolioCallouts({ defi, tokens, balances, address }) {
  const defiValue = defi?.allFetchersSucceeded || defi?.totalValue ? defi.totalValue : undefined;
  if ((tokens && hasNonzeroTokens(tokens)) || (defiValue ?? 0) !== 0 || defi?.airdrops.length) return false;
  if (tokens && defiValue !== undefined) return true;
  if (!balances) return;
  const hasTokens = cachedHasTokens(balances[address]);
  if (hasTokens || (balances[address]?.defi ?? 0) !== 0) return false;
  return hasTokens === undefined ? undefined : true;
}

export function showPortfolioFunding({ tokens, balances, address }) {
  if (tokens) return !hasNonzeroTokens(tokens);
  const hasTokens = cachedHasTokens(balances?.[address]);
  return hasTokens === undefined ? undefined : !hasTokens;
}

function httpsUrl(value) {
  try {
    const { protocol, href } = new URL(value);
    if (protocol === "https:") return href;
  } catch {}
}

function openHttps(value, decorate = url => url) {
  const url = httpsUrl(value);
  if (url) window.open(decorate(url), "_blank", "noopener,noreferrer");
}

const nonempty = value => typeof value === "string" && value.length > 0;
const relativePath = value => value.startsWith("/") && !value.startsWith("//") && !value.includes("\\");

function remoteBanner(banner, navigate, decorate, dismiss) {
  const { id, title, description, imageUrl, cta } = banner;
  if (![id, title, description].every(nonempty)) return null;
  let onClick;
  let href;
  if (cta) {
    const { link, linkType } = cta;
    if (!nonempty(link)) return null;
    if (linkType === "url" && httpsUrl(link)) href = decorate(link);
    else if (linkType === "jupiter" && relativePath(link)) href = decorate(link);
    else if (linkType === "extension" && relativePath(link)) onClick = () => navigate(link);
    else return null;
  }
  return { id, title, description, imageUrl: nonempty(imageUrl) ? imageUrl : undefined, href, onClick,
    onDismiss: banner.dismissible ? () => dismiss(id) : undefined };
}

export function createPortfolioCallouts({ Image, Amount, useWallet, useModal, useNavigate, useQuery, useDeFiPortfolio, useTokenPortfolio, client, storage, fetchBanners, decorate }) {
  const visited = new Set();
  const mutex = new Mutex();

  function airdropList(airdrops) {
    const rows = airdrops.map(airdrop => ({
      airdrop, logo: createComponent(Image, { src: airdrop.platform.image }),
      amount: airdrop.value > 0 ? createComponent(Amount, { value: airdrop.value, prefix: "$", override: valueFormat }) : null,
    }));
    const node = document.createElement("div");
    node.className = "-mx-4 -my-4 space-y-2";
    return renderView(node, () => rows.map(({ airdrop, logo, amount }) => html`
      <button class="transition-100 group flex w-full items-center gap-3 px-4 py-3 ${airdrop.link ? "hover:bg-zinc-800 cursor-pointer" : ""}"
        @click=${() => openHttps(airdrop.link, url => decorate(url, { surface: "airdrop_slot" }))}>
        ${resolveView(logo)}<div class="flex-1 text-left"><div class="leading-tight font-medium">${airdrop.platform.label}</div>
          ${amount ? html`<div class="text-sm text-zinc-300">${resolveView(amount)}</div>` : nothing}</div>
        <div class="flex items-center gap-1 ${airdrop.link ? "text-primary-200" : "text-zinc-500"}"><span class="text-sm font-medium">${t("Claim")}</span>
          <div class="i-tabler:arrow-up-right size-4 ${airdrop.link ? "group-hover:translate-x-1 group-hover:translate-y--1 transition-100" : ""}"></div></div></button>`));
  }

  return function usePortfolioCallouts() {
    const defi = useDeFiPortfolio().data;
    const tokens = useTokenPortfolio();
    const modal = useModal();
    const navigate = useNavigate();
    const { selectedAccount } = useWallet();
    const address = () => selectedAccount()?.address;
    const readonly = () => selectedAccount()?.type === "readonly";
    const banners = useQuery(() => ({
      queryKey: ["home-banners", address()],
      staleTime: bannerCacheAge,
      async queryFn() {
        const wallet = address();
        const key = `home-banners:${wallet ?? "none"}`;
        if (!visited.has(key)) {
          visited.add(key);
          const { value } = await client.getPopupCache({ key });
          if (value) {
            requestAnimationFrame(() => banners.refetch());
            return value;
          }
        }
        const value = await fetchBanners(wallet);
        await client.setPopupCache({ key, value });
        return value;
      },
    }));
    const [dismissed, { mutate }] = createResource(() => storage.getValue());

    function persist(change, label) {
      void mutex.runExclusive(async () => {
        const state = change(await storage.getValue());
        mutate(state);
        await storage.setValue(state);
      }).catch(error => console.error("Failed to persist " + label, error));
    }

    const airdrop = createMemo(() => {
      if (readonly() || !dismissed()) return null;
      const all = defi.airdrops;
      const excluded = new Set(dismissed().dismissedAirdropPlatforms);
      const eligible = all.filter(item => !excluded.has(item.platform.label));
      if (!eligible.length) return null;
      const total = eligible.reduce((sum, item) => sum + item.value, 0);
      const count = eligible.length;
      return {
        id: `airdrops:${eligible.map(item => item.platform.label).sort().join(",")}`,
        title: count === 1 ? t("You're eligible for an airdrop!") : t`You're eligible for ${count} airdrops!`,
        description: total > 0 ? t`~$${total.toFixed(2)} · View All` : t("View All"),
        imageUrl: eligible[0].platform.image, imageBadge: count > 1 ? `+${count - 1}` : undefined,
        onClick: () => modal.open({ title: t("Claimable Airdrops"), content: airdropList(eligible) }),
        onDismiss: () => persist(state => ({ ...state, dismissedAirdropPlatforms: all.map(item => item.platform.label) }), "dismissed airdrop platforms"),
      };
    });

    const feedback = createMemo(() => {
      const state = dismissed();
      const banner = banners.data?.whaleBanner;
      const threshold = banners.data?.whaleThreshold;
      if (readonly() || !state || !banner || threshold === undefined ||
          (tokens.data?.totalValue ?? 0) + defi.totalValue < threshold ||
          (state.whaleDismissedAt !== null && Date.now() - state.whaleDismissedAt < feedbackCooldown)) return null;
      return {
        id: "whale-feedback", title: banner.title, description: banner.description, imageUrl: banner.imageUrl, href: banner.href,
        onDismiss: () => persist(value => ({ ...value, whaleDismissedAt: Date.now() }), "whale dismissal"),
      };
    });

    function dismiss(id) {
      persist(value => value.dismissedBannerIds.includes(id) ? value : {
        ...value, dismissedBannerIds: [...value.dismissedBannerIds, id],
      }, "dismissed banner");
    }
    return createMemo(() => {
      const excluded = new Set(dismissed()?.dismissedBannerIds);
      const remote = dismissed() ? (banners.data?.banners ?? [])
        .map(banner => remoteBanner(banner, navigate, url => decorate(url, { surface: "home_banner" }), dismiss))
        .filter(banner => banner && !excluded.has(banner.id)) : [];
      return [airdrop(), feedback(), ...remote].filter(Boolean);
    });
  };
}

function bannerCard(slot) {
  const className = "relative w-full p-2 rounded-xl flex items-start gap-2 bg-zinc-700/50 transition-100 text-left";
  const content = html`<div class="relative size-14 shrink-0">${slot.imageUrl ? html`
    <div class="size-full overflow-hidden rounded-lg bg-zinc-800"><img class="size-full object-cover" src=${slot.imageUrl} alt=""></div>
    ${slot.imageBadge ? html`<div class="absolute -right-1 -bottom-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-zinc-600 px-1 text-xs leading-none font-medium text-zinc-50 ring-2 ring-zinc-800">${slot.imageBadge}</div>` : nothing}` : nothing}</div>
    <div class="flex min-w-0 flex-1 flex-col justify-center gap-0.5 ${slot.onDismiss ? "pr-4" : ""}">
      <div class="line-clamp-1 text-sm font-semibold text-zinc-50">${slot.title}</div>
      <div class="line-clamp-2 text-xs leading-4 text-zinc-300/80">${slot.description}</div></div>`;
  return slot.onClick || slot.href ? html`<button type="button" class="${className} hover:bg-zinc-700/70 cursor-pointer group"
    @click=${slot.onClick ?? (() => openHttps(slot.href))}>${content}</button>` : html`<div class=${className}>${content}</div>`;
}

export function PortfolioCalloutCarousel(props) {
  const [index, setIndex] = createSignal(0);
  const current = () => Math.min(index(), Math.max(0, props.slots.length - 1));
  let timer;
  let pointer;
  let ignoreClick = false;

  function pause() {
    clearInterval(timer);
  }
  function resume() {
    pause();
    if (props.slots.length > 1) timer = setInterval(() => {
      if (props.slots.length > 1) setIndex((current() + 1) % props.slots.length);
    }, rotationDelay);
  }
  function goTo(next) {
    const count = props.slots.length;
    setIndex(count ? (next % count + count) % count : 0);
    resume();
  }
  function pointerDown(event) {
    if (pointer) return;
    pointer = { id: event.pointerId, start: event.clientX, captured: false };
    ignoreClick = false;
  }
  function pointerMove(event) {
    if (pointer?.id !== event.pointerId || pointer.captured || Math.abs(event.clientX - pointer.start) < 10) return;
    pointer.captured = true;
    event.currentTarget.setPointerCapture(event.pointerId);
  }
  function pointerUp(event) {
    if (pointer?.id !== event.pointerId) return;
    const distance = event.clientX - pointer.start;
    pointer = undefined;
    if (Math.abs(distance) < 40) return;
    ignoreClick = true;
    goTo(current() + (distance < 0 ? 1 : -1));
  }
  function pointerCancel(event) {
    if (pointer?.id === event.pointerId) pointer = undefined;
  }
  function clickCapture(event) {
    if (!ignoreClick) return;
    event.stopPropagation();
    ignoreClick = false;
  }

  const node = document.createElement("div");
  node.className = "relative mb-0.5";
  node.addEventListener("pointerenter", pause);
  node.addEventListener("pointerleave", resume);
  node.addEventListener("click", clickCapture, true);
  onMount(resume);
  onCleanup(pause);
  return renderView(node, () => html`
    <div class="touch-pan-y overflow-hidden" @pointerdown=${pointerDown} @pointermove=${pointerMove}
      @pointerup=${pointerUp} @pointercancel=${pointerCancel}>
      <div class="flex transition-transform duration-300 ease-out" style=${`transform:translateX(-${current() * 100}%)`}>
        ${props.slots.map(slot => html`<div class="min-w-0 flex-[0_0_100%]">${bannerCard(slot)}</div>`)}
      </div>
    </div>
    ${props.slots[current()]?.onDismiss ? html`<button type="button" aria-label=${t("Dismiss")} class="transition-100 absolute -top-1 -right-1 cursor-pointer rounded bg-zinc-600 p-0.5 text-zinc-300 hover:bg-zinc-500 hover:text-zinc-50"
      @click=${event => { event.stopPropagation(); props.slots[current()]?.onDismiss?.(); }}><div class="i-tabler:x size-3.5"></div></button>` : nothing}
    ${props.slots.length > 1 ? html`<div class="absolute -bottom-3.5 left-1/2 flex -translate-x-1/2 items-center justify-center gap-1">
      ${props.slots.map((slot, position) => html`<button type="button" aria-label=${slot.title} class="group flex h-3 w-5 cursor-pointer items-center justify-center" @click=${() => goTo(position)}>
        <span class="h-1 rounded-full transition-all ${current() === position ? "w-3.5 bg-zinc-300" : "w-2 bg-zinc-500/60 group-hover:bg-zinc-400"}"></span></button>`)}</div>` : nothing}`);
}
