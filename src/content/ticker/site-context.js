import { findCandidates, selectBadges } from "./candidates.js";

const streamLimitMs = 120_000;
const viewMargin = "300px 0px";
const defaultBadgeStyle = "display: flex; flex-wrap: wrap; gap: 6px; margin-top: 4px;";

export function createSiteContextManager({ addFont, mountBadge }) {
  return class SiteContextManager {
    #config;
    #visibility;
    #resolver;
    #site;
    #onVisibilityChange;
    #processed = new WeakMap();
    #quietStates = new WeakMap();
    #mutationObserver;
    #intersectionObserver;
    #visible;
    #destroyed = false;
    #active = new Map();
    #stale = new Map();
    #page = "";
    #scanTimer;
    #quietTimer;

    constructor(config, visibility, resolver, site, onVisibilityChange) {
      this.#config = config;
      this.#visibility = config.requireVerified ? "verified" : visibility;
      this.#resolver = resolver;
      this.#site = site;
      this.#onVisibilityChange = onVisibilityChange;
    }

    async init() {
      addFont();
      try {
        if (this.#config.prepare) await this.#config.prepare();
      } catch (error) {
        console.error("Ticker site preparation failed", error);
      }
      if (this.#destroyed) return;
      this.#mutationObserver = new MutationObserver(() => this.#scheduleScan());
      this.#mutationObserver.observe(document.body, {
        childList: true, subtree: true,
        ...(this.#site === "claude" && { attributeFilter: ["data-is-streaming"] }),
        characterData: this.#config.requireQuietMs !== undefined,
      });
      if (this.#config.probeOnlyWhenVisible) {
        this.#visible = new WeakSet();
        this.#intersectionObserver = new IntersectionObserver(entries => {
          let changed = false;
          for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            this.#visible.add(entry.target);
            this.#intersectionObserver.unobserve(entry.target);
            changed = true;
          }
          if (changed) this.#scheduleScan();
        }, { rootMargin: viewMargin });
      }
      this.#runScan();
    }

    destroy() {
      this.#destroyed = true;
      clearTimeout(this.#scanTimer);
      clearTimeout(this.#quietTimer);
      this.#mutationObserver?.disconnect();
      this.#intersectionObserver?.disconnect();
      this.#dispose(this.#active);
      this.#dispose(this.#stale);
    }

    #dispose(entries, predicate = () => true) {
      for (const [container, group] of entries) {
        if (!predicate(container, group)) continue;
        for (const dispose of group.disposers) dispose();
        container.remove();
        entries.delete(container);
      }
    }

    #scheduleScan() {
      clearTimeout(this.#scanTimer);
      this.#scanTimer = setTimeout(() => this.#runScan(), this.#config.debounceMs);
    }

    #runScan() {
      this.#scan().catch(error => console.error("Ticker scan failed", error));
    }

    async #scan() {
      if (this.#destroyed) return;
      const page = window.location.href;
      if (this.#page && this.#page !== page) {
        for (const entry of this.#active) this.#stale.set(...entry);
        this.#active.clear();
        this.#processed = new WeakMap();
      }
      this.#page = page;
      this.#dispose(this.#active, (container, group) => !group.source.isConnected || !container.isConnected);
      const containers = this.#config.matchesUrl?.(page) === false ? [] : document.querySelectorAll(this.#config.containerSelector);
      const pending = [];
      for (const container of containers) {
        const previous = this.#processed.get(container);
        if (previous) {
          const removed = previous.badge && !previous.badge.isConnected;
          const changed = previous.text !== undefined && this.#renderedText(container) !== previous.text;
          if (!removed && !changed) continue;
          this.#dispose(this.#active, badge => badge === previous.badge);
          this.#processed.delete(container);
        }
        if (this.#visible && !this.#visible.has(container)) {
          this.#intersectionObserver.observe(container);
          continue;
        }
        pending.push(this.#process(container));
      }
      await Promise.all(pending);
      if (page === this.#page && (pending.length || !containers.length)) this.#dispose(this.#stale);
    }

    #renderedText(container) {
      const element = container.querySelector(this.#config.textSelector);
      return element instanceof HTMLElement ? (element.innerText ?? element.textContent).trim() : null;
    }

    #settled(container) {
      const quietMs = this.#config.requireQuietMs;
      if (quietMs === undefined) return true;
      const text = this.#renderedText(container);
      if (!text) {
        this.#quietStates.delete(container);
        return false;
      }
      const now = Date.now();
      const last = this.#quietStates.get(container);
      if (!last || last.text !== text) {
        const firstAt = last?.firstAt ?? now;
        this.#quietStates.set(container, { text, changedAt: now, firstAt, gaveUp: now - firstAt >= streamLimitMs });
        if (!last?.gaveUp) this.#checkQuietAfter(quietMs);
        return false;
      }
      const elapsed = now - last.changedAt;
      if (elapsed >= quietMs) return true;
      this.#checkQuietAfter(quietMs - elapsed);
      return false;
    }

    #checkQuietAfter(delay) {
      clearTimeout(this.#quietTimer);
      this.#quietTimer = setTimeout(() => this.#runScan(), delay);
    }

    async #process(container) {
      const config = this.#config;
      if (!this.#settled(container) || config.shouldProcess?.(container) === false) return;
      const text = config.extractText ? config.extractText(container) : container.querySelector(config.textSelector)?.textContent;
      if (text == null) return;
      const candidates = findCandidates(text, config.maxCandidates);
      const state = { badge: null, text: this.#quietStates.get(container)?.text };
      if (candidates.length === 0) {
        this.#processed.set(container, state);
        return;
      }
      const target = () => config.getInjectionTarget ? config.getInjectionTarget(container) : container.querySelector(config.injectionSelector);
      let anchor = target();
      if (!anchor) return;

      const processed = this.#processed;
      processed.set(container, state);
      const sortBy = config.sortForPage ? config.sortForPage(this.#page) : config.sortBy;
      const resolutions = await Promise.all(candidates.map(async candidate => ({
        candidate, resolution: await this.#resolver.resolve(candidate, sortBy, config.requireVerified),
      })));
      if (this.#destroyed || processed !== this.#processed || processed.get(container) !== state) return;
      if (!container.isConnected || (!anchor.isConnected && !(anchor = target())?.isConnected)) {
        processed.delete(container);
        return;
      }

      const accepted = resolutions.filter(({ candidate, resolution }) =>
        !resolution.token || config.acceptToken?.(resolution.token, candidate) !== false,
      );
      const badges = selectBadges(accepted, config.useResolvedLabel);
      if (badges.length) {
        state.badge = this.#attach(container, badges, anchor, sortBy);
        if (!state.badge) processed.delete(container);
      } else if (resolutions.some(({ resolution }) => !resolution.checked && resolution.reason === "budget")) {
        processed.delete(container);
      }
    }

    #attach(source, badges, anchor, sortBy) {
      const config = this.#config;
      if (source.querySelector(`.${config.badgeClass}`)) return null;
      const container = document.createElement("div");
      container.className = config.badgeClass;
      container.style.cssText = config.badgeContainerStyle ?? defaultBadgeStyle;
      const disposers = badges.map(badge => {
        const host = document.createElement("div");
        host.style.cssText = "position: relative; display: inline-block;";
        container.append(host);
        return mountBadge({
          host, badge, visibility: this.#visibility, sortBy, pageSurface: config.pageSurface,
          site: this.#site, onVisibilityChange: this.#onVisibilityChange,
        });
      });
      this.#active.set(container, { source, disposers });
      const position = config.injectionPosition;
      anchor.insertAdjacentElement(typeof position === "function" ? position(anchor) : position, container);
      return container;
    }
  };
}
