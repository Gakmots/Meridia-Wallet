import { tickerTheme } from "./locale.js";
import { html, render } from "../../ui/vendor/lit-html-source.js";
import { tickerLabel } from "./popover-view.js";
import { createTickerPopover } from "./popover.js";
import { badgeStyles } from "./widget-styles.js";

const hoverDelay = 200;
const closeDelay = 300;
const popoverWidth = 454;
const screenPadding = 8;
const badgeGap = 8;

export function positionPopover({ badge, viewport, height, heldTop }) {
  const left = Math.max(screenPadding, Math.min(badge.left, viewport.width - popoverWidth - screenPadding));
  const maxTop = Math.max(screenPadding, viewport.height - screenPadding - height);
  if (heldTop !== undefined) return { left, top: Math.min(heldTop, maxTop) };
  const below = viewport.height - badge.bottom - badgeGap - screenPadding;
  const above = badge.top - badgeGap - screenPadding;
  if (height <= below) return { left, top: badge.bottom + badgeGap };
  if (height <= above) return { left, top: badge.top - badgeGap - height };
  return { left, top: below >= above ? maxTop : screenPadding };
}

export function mountTickerBadge({ host, badge, bridge, ...options }) {
  const shadow = host.attachShadow({ mode: "closed" });
  const popover = document.createElement("div");
  popover.className = "jup-ticker-popover";
  popover.style.cssText = "position: fixed; z-index: 9999; display: none;";
  document.body.append(popover);

  let open = false;
  let firstHover = true;
  let ignoreClickUntil = 0;
  let openTimer;
  let closeTimer;
  let observer;
  let scrollListener;
  let top;
  let heldTop;

  const panel = createTickerPopover({
    root: popover.attachShadow({ mode: "closed" }), bridge, badge, ...options,
    enter() { clearTimeout(closeTimer); heldTop ??= top; },
    leave: scheduleClose,
  });

  function place() {
    const position = positionPopover({
      badge: host.getBoundingClientRect(), viewport: { width: window.innerWidth, height: window.innerHeight },
      height: popover.offsetHeight, heldTop,
    });
    top = position.top;
    if (heldTop !== undefined) heldTop = top;
    popover.style.left = `${position.left}px`;
    popover.style.top = `${top}px`;
  }

  function close() {
    if (!open) return;
    open = false;
    popover.style.display = "none";
    observer?.disconnect();
    scrollListener?.abort();
    void panel.close();
  }

  function show(trigger) {
    if (open) return;
    open = true;
    ignoreClickUntil = Date.now() + hoverDelay;
    heldTop = undefined;
    popover.style.display = "block";
    panel.open(trigger);
    place();
    observer = new ResizeObserver(place);
    observer.observe(popover);
    scrollListener = new AbortController();
    window.addEventListener("scroll", close, { capture: true, passive: true, signal: scrollListener.signal });
  }

  function scheduleClose() {
    clearTimeout(closeTimer);
    closeTimer = setTimeout(close, closeDelay);
  }

  function enter() {
    clearTimeout(closeTimer);
    if (!open) openTimer = setTimeout(() => {
      show("hover");
      if (firstHover) {
        panel.metric({ event: "hovered" });
        firstHover = false;
      }
    }, hoverDelay);
  }

  function leave() {
    clearTimeout(openTimer);
    scheduleClose();
  }

  function toggle(event) {
    event.stopPropagation();
    event.preventDefault();
    if (open) {
      if (Date.now() >= ignoreClickUntil) close();
    } else {
      clearTimeout(openTimer);
      panel.metric({ event: "clicked" });
      show("click");
    }
  }

  render(html`<style>${badgeStyles}</style><div class="badge ${tickerTheme}" @click=${toggle} @mouseenter=${enter} @mouseleave=${leave}>
    <span class="badge-label">${tickerLabel(badge.label)}</span><span class="arrow">↗</span></div>`, shadow);

  return () => {
    clearTimeout(openTimer);
    clearTimeout(closeTimer);
    observer?.disconnect();
    scrollListener?.abort();
    panel.dispose();
    popover.remove();
  };
}
