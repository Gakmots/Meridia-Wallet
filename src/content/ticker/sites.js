import { createCmcIndex } from "./cmc-index.js";
import { isGeminiApp, isGoogleAiMode } from "./site-patterns.js";

const inline = "display: inline-flex; gap: 6px; margin-left: 8px; vertical-align: middle;";
const actionRow = "display: inline-flex; gap: 6px; margin-left: 8px; align-items: center;";
const expandedSymbols = text => text.replace(/\(([A-Z]{2,10})\)/g, "$$$1 ");
const findText = selector => container => expandedSymbols(container.querySelector(selector)?.textContent ?? "");
const visible = container => container.getBoundingClientRect().height > 0;

const financeLink = 'a[href*="google.com/finance"]';
const subtitle = '[data-attrid="subtitle"]';
const googleAiResponse = '[data-subtree="aimc"]';
const cmcSymbol = "p.coin-item-symbol, span.sub-info";
const chatGptActions = '[data-testid="copy-turn-action-button"]';
const claudeStreaming = "[data-is-streaming]";
const geminiActions = ".buttons-container-v2";

function tickerSite(site, config, maxProbesPerWindow) {
  return { site, config: { badgeClass: "jup-ticker-badge", ...config }, maxProbesPerWindow };
}

export function createTickerSites(bridge) {
  const cmc = createCmcIndex(bridge);
  const googleAi = {
    containerSelector: 'div[data-scope-id="turn"]', textSelector: googleAiResponse,
    maxCandidates: 5, debounceMs: 500,
  };
  return [
    tickerSite("x", {
      containerSelector: 'article[data-testid="tweet"]',
      textSelector: '[data-testid="tweetText"]',
      injectionSelector: '[data-testid="User-Name"]',
      injectionPosition: "afterend", maxCandidates: 10, debounceMs: 100,
    }),
    tickerSite("google", {
      containerSelector: '[data-attrid="Converter"]', textSelector: "span", injectionSelector: financeLink,
      injectionPosition: "beforeend", maxCandidates: 1, debounceMs: 200, sortBy: "stocks",
      pageSurface: "converter_card", badgeContainerStyle: inline,
      extractText(container) {
        const symbol = container.querySelector(".O7Dhoe .nSSRtb")?.textContent.trim();
        return symbol ? `$${symbol}` : null;
      },
      getInjectionTarget: container => container.querySelector(financeLink)?.parentElement ?? null,
    }),
    tickerSite("google", {
      containerSelector: "div.kp-wholepage-osrp", textSelector: subtitle, injectionSelector: subtitle,
      injectionPosition: "beforeend", maxCandidates: 1, debounceMs: 200, sortBy: "stocks",
      pageSurface: "knowledge_panel", badgeContainerStyle: inline,
      extractText(container) {
        const match = container.querySelector(subtitle)?.textContent.match(/:\s*([A-Z]{1,10})\b/);
        return match ? `$${match[1]}` : null;
      },
      getInjectionTarget(container) {
        const target = container.querySelector(subtitle);
        for (let element = target; element && element !== container; element = element.parentElement) {
          if (element instanceof HTMLElement) element.style.overflow = "visible";
        }
        return target;
      },
    }),
    tickerSite("google", {
      ...googleAi, injectionSelector: googleAiResponse, injectionPosition: "beforebegin",
      matchesUrl: url => !isGoogleAiMode(url), pageSurface: "ai_overview",
      badgeContainerStyle: "display: flex; flex-wrap: wrap; gap: 6px; margin: 12px 0;",
      shouldProcess: container => visible(container) && !!document.querySelector('[data-subtree="dfa"]'),
      extractText(container) {
        const text = container.querySelector(googleAiResponse)?.textContent.trim();
        return text ? expandedSymbols(text) : null;
      },
    }),
    tickerSite("google", {
      ...googleAi, injectionSelector: '[data-container-id="main-col"]', injectionPosition: "afterend",
      matchesUrl: isGoogleAiMode, pageSurface: "ai_mode",
      badgeContainerStyle: "display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 12px;",
      requireQuietMs: 2_000, shouldProcess: visible, extractText: findText(googleAiResponse),
    }),
    tickerSite("yahooFinance", {
      containerSelector: '[data-testid="quote-title"]', textSelector: "h1", injectionSelector: "h1",
      injectionPosition: "beforeend", maxCandidates: 1, debounceMs: 200, sortBy: "stocks", badgeContainerStyle: inline,
      extractText() {
        const match = window.location.pathname.match(/\/(quote|chart)\/([A-Za-z]{2,10})(-|\/|$)/);
        return match ? `$${match[2]}` : null;
      },
      getInjectionTarget: container => (container.closest(".top") ?? container.parentElement?.parentElement)?.querySelector("span.exchange") ?? null,
    }),
    tickerSite("coinMarketCap", {
      containerSelector: "tr:has(a[href^='/currencies/'])", textSelector: cmcSymbol, injectionSelector: cmcSymbol,
      injectionPosition: "afterend", maxCandidates: 2, debounceMs: 300, badgeContainerStyle: inline,
      prepare: cmc.prepare, probeOnlyWhenVisible: true, requireVerified: true, pinToResolvedToken: true,
      extractText(container) {
        const slug = container.querySelector("a[href^='/currencies/']")?.getAttribute("href")?.match(/\/currencies\/([a-z0-9-]+)/)?.[1];
        const addresses = slug && cmc.addressesFor(slug);
        if (addresses?.length) return addresses.join(" ");
        const symbol = container.querySelector(cmcSymbol)?.textContent.trim();
        return symbol ? `$${symbol}` : null;
      },
      acceptToken(token, candidate) {
        if (!token.isVerified || token.isSus) return false;
        if (candidate.kind === "address") return true;
        if (token.isLaunchpad || token.isStock) return false;
        const query = candidate.query.toUpperCase();
        const symbol = token.symbol.toUpperCase();
        const slug = cmc.slugFor(token.id);
        return [query, `W${query}`].includes(symbol) || `W${symbol}` === query
          ? !slug || slug === `w${query.toLowerCase()}`
          : false;
      },
    }, 220),
    tickerSite("chatgpt", {
      containerSelector: "div.agent-turn", textSelector: ".markdown", injectionSelector: chatGptActions,
      injectionPosition: "beforeend", maxCandidates: 5, debounceMs: 500, sortBy: "stocks", badgeContainerStyle: actionRow,
      shouldProcess: container => !!container.querySelector(chatGptActions), extractText: findText(".markdown"),
      getInjectionTarget: container => container.querySelector(chatGptActions)?.parentElement ?? null,
    }),
    tickerSite("claude", {
      containerSelector: "div.group:has(div[data-is-streaming])", textSelector: ".standard-markdown", injectionSelector: claudeStreaming,
      injectionPosition: "afterend", maxCandidates: 5, debounceMs: 500, sortBy: "stocks",
      badgeContainerStyle: "display: flex; flex-wrap: wrap; gap: 6px; margin: 0 0 12px;",
      shouldProcess: container => container.querySelector(claudeStreaming)?.getAttribute("data-is-streaming") === "false",
      extractText: container => expandedSymbols([...container.querySelectorAll(".standard-markdown")].map(node => node.textContent).join(" ")),
    }),
    tickerSite("gemini", {
      containerSelector: "div.response-container", textSelector: ".markdown.markdown-main-panel", injectionSelector: geminiActions,
      injectionPosition: "beforeend", maxCandidates: 5, debounceMs: 500, sortBy: "stocks", badgeContainerStyle: actionRow,
      matchesUrl: isGeminiApp, shouldProcess: container => !!container.querySelector(geminiActions),
      extractText: findText(".markdown.markdown-main-panel"),
    }),
  ];
}
