import assert from "node:assert/strict";
import { test } from "node:test";
import { JSDOM } from "jsdom";
import { createCandidateResolver, selectToken } from "../src/content/candidate-resolver.js";
import { selectBadges } from "../src/content/ticker/candidates.js";
import { createTickerSites } from "../src/content/ticker/sites.js";
import { loadTickerDetails } from "../src/content/ticker/token-data.js";

const sol = { id: "mint", symbol: "SOL", mcap: 100, isVerified: true };
const symbol = { kind: "symbol", query: "SOL" };

test("ticker ranking distinguishes exact symbols, stocks, wrapped aliases, addresses and lookalikes", () => {
  const stock = { id: "stock", symbol: "SOLx", stockData: { underlyingSymbol: "SOL" } };
  const wrapped = { id: "wrapped", symbol: "WSOL", mcap: 999 };
  const tokens = [
    { id: "lookalike", symbol: "SOLX", mcap: 10000 }, stock, wrapped,
    { ...sol, id: "small", mcap: 2 }, { ...sol, id: "blocked", audit: { isSus: true }, mcap: 10000 }, sol,
  ];
  assert.equal(selectToken(tokens, { ...symbol, query: " $sol " }), sol);
  assert.equal(selectToken(tokens, symbol, "stocks"), stock);
  assert.equal(selectToken(tokens, symbol, "stocks", true), sol);
  assert.equal(selectToken([wrapped], symbol), wrapped);
  assert.equal(selectToken([{ symbol: "WABC", id: "wabc" }], { ...symbol, query: "ABC" }), null);
  assert.equal(selectToken(tokens, { kind: "address", query: "mint" }), sol);
  assert.equal(selectToken(tokens, { kind: "address", query: "MINT" }), null);
});

test("a ticker stays pinned across reranking, with separate stock and verification caches", async () => {
  let probes = 0;
  const Resolver = createCandidateResolver(async () => {
    probes++;
    return { tokens: [{ id: "another", symbol: "SOLX" }, sol] };
  });
  const resolver = new Resolver("enable");
  const resolution = await resolver.resolve(symbol);
  await resolver.resolve(symbol);
  await resolver.resolve(symbol, "stocks");
  await resolver.resolve(symbol, undefined, true);
  assert.equal(probes, 3);
  const [badge] = selectBadges([{ candidate: symbol, resolution }]);
  const bridge = {
    datapiSearch: async () => ({ tokens: [{ ...sol, id: "different", mcap: 500 }, sol] }),
    datapiGetChart: async () => ({ candles: [] }),
  };
  assert.equal((await loadTickerDetails(bridge, badge, "verified")).main.id, sol.id);
  bridge.datapiSearch = async () => ({ tokens: [{ ...sol, id: "different" }] });
  assert.equal(await loadTickerDetails(bridge, badge, "verified"), null);
});

test("new and legacy answer layouts use one completed response and its own controls", () => {
  const sites = createTickerSites({});
  const config = name => sites.find(item => item.site === name).config;
  for (const [name, markup] of [
    ["chatgpt", '<article data-turn-key><div class="agent-turn"><div data-final-response>$SOL</div></div><div data-talvt-turn-state><div class="turn-action-controls"></div></div></article>'],
    ["chatgpt", '<div class="agent-turn"><div class="markdown">$SOL</div><div><button data-testid="copy-turn-action-button"></button></div></div>'],
    ["claude", '<article><div class="group"><div data-is-streaming="false"><div class="standard-markdown">$SOL</div></div></div></article>'],
    ["gemini", '<section data-test-id="model-response"><div data-model-response-turn-id>$SOL</div><div data-testid="chat-response-action-bar"></div></section>'],
    ["gemini", '<div class="response-container"><div class="markdown markdown-main-panel">$SOL</div><div class="buttons-container-v2"></div></div>'],
  ]) {
    const { window } = new JSDOM(markup);
    const site = config(name);
    const eligible = [...window.document.querySelectorAll(site.containerSelector)].filter(site.shouldProcess);
    assert.equal(eligible.length, 1, name);
    const [container] = eligible;
    assert.equal(site.extractText(container), "$SOL");
    assert.ok(site.getInjectionTarget?.(container) ?? container.querySelector(site.injectionSelector));
    if (name === "claude") {
      container.querySelector("[data-is-streaming]").setAttribute("data-is-streaming", "true");
      assert.equal(site.shouldProcess(container), false);
    }
    window.close();
  }
  assert.equal(config("yahooFinance").sortForPage("https://finance.yahoo.com/chart/ABC"), "stocks");
  assert.equal(config("yahooFinance").sortForPage("https://finance.yahoo.com/quote/SOL-USD"), undefined);
});

test("X excludes quoted posts and promotions from ticker text", () => {
  const { window } = new JSDOM('<article><div dir="auto"><span id="post-text">$SOL</span><a href="/foo/status/1">$FAKE</a></div></article>');
  const site = createTickerSites({}).find(item => item.site === "x").config;
  const article = window.document.querySelector(site.containerSelector);
  assert.ok(site.shouldProcess(article));
  assert.equal(site.extractText(article), "$SOL");
  article.firstChild.id = "ad-promoted";
  assert.equal(site.shouldProcess(article), false);
  window.close();
});
