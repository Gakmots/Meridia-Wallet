import { sitePatterns as TickerSitePatterns, isGeminiApp } from "../../content/ticker/site-patterns.js";
import { extensionBrowser } from "../runtime/browser.js";

const jupiterHosts = ["jup.ag", "lock.jup.ag", "verified.jup.ag", "vote.jup.ag"];
const autoApproveHosts = [...jupiterHosts, "www.meteora.ag", "app.meteora.ag", "orbmarkets.io"];
const tabSitePatterns = Object.entries(TickerSitePatterns).filter(([site]) => site !== "gemini");

export { TickerSitePatterns };
export const TickerSymbolPattern = /^[A-Za-z0-9][A-Za-z0-9.-]{0,15}$/;
export const RWA_CACHE_TTL_MS = 15 * 60 * 1000;
export const tickerPageSurfaces = ["ai_overview", "ai_mode", "converter_card", "knowledge_panel"];

export function parseHostname(url) {
  try {
    return new URL(url).hostname;
  } catch {
    return null;
  }
}

export function isTickerSite(url) {
  return url != null && Object.values(TickerSitePatterns).some(pattern => pattern.test(url));
}

export function isTickerTab(url) {
  return url != null && (tabSitePatterns.some(([, pattern]) => pattern.test(url)) || isGeminiApp(url));
}

export function isExtensionUrl(url) {
  try {
    const target = new URL(url);
    const extension = new URL(extensionBrowser.runtime.getURL(""));
    return target.protocol === extension.protocol && target.host === extension.host;
  } catch {
    return false;
  }
}

export function isExtensionPage(sender) {
  return sender !== undefined && sender.id === extensionBrowser.runtime.id
    && sender.url !== undefined && isExtensionUrl(sender.url);
}

export function requireExtensionPage(sender) {
  if (!isExtensionPage(sender)) throw new Error("unauthorized");
}

export function requireExtensionSender(sender) {
  if (!sender || sender.id !== extensionBrowser.runtime.id) throw new Error("unauthorized");
}

export function isAutoApproveOrigin(origin) {
  return autoApproveHosts.includes(origin)
    || (origin.startsWith("https://") && autoApproveHosts.includes(parseHostname(origin)));
}

export function isJupiterHost(hostname) {
  return hostname !== null && jupiterHosts.includes(hostname);
}
