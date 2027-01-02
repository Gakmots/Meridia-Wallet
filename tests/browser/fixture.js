import { existsSync } from "node:fs";
import { resolve, sep } from "node:path";
import { chromium } from "playwright-core";

export function browserOptions() {
  const executablePath = [
    process.env.CHROMIUM_PATH,
    "C:/Program Files/BraveSoftware/Brave-Browser/Application/brave.exe",
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/usr/bin/chromium", "/usr/bin/google-chrome", chromium.executablePath(),
  ].find(file => file && existsSync(file));
  if (!executablePath) throw new Error("Set CHROMIUM_PATH to a Chromium executable.");
  return { executablePath, headless: true };
}

// Runs in a fresh browser context. Never connect to a wallet or send a transaction.
function installFixtures({ version, platform, accountType, secondAccount, sidePanelMode }) {
  const address = "11111111111111111111111111111111";
  const tokens = [
    { id: "So11111111111111111111111111111111111111112", symbol: "SOL", decimals: 9, amount: 2, rawAmount: "2000000000", usdPrice: 100, price: 100, value: 200,
      links: [{ label: "Explore", url: "https://example.com/token" }] },
    { id: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v", symbol: "USDC", decimals: 6, amount: 5, rawAmount: "5000000", usdPrice: 1, price: 1, value: 5,
      reclaimableLamports: "2039280", reclaimAccounts: [{ reclaimAction: "close", reclaimableLamports: "2039280" }] },
  ];
  window.fetch = async request => {
    const { pathname } = new URL(request.url ?? request, location.href);
    if (pathname.includes("/portfolio/positions/")) {
      const position = {
        platform: { label: platform, url: "https://example.com/lend" }, value: 630.33,
        positions: [{ category: "Lending", assets: [{ symbol: "FIX", amount: 2, value: 630.33, icons: [] }] }],
      };
      return Response.json({ totalValue: 630.33, allFetchersSucceeded: true, airdrops: [], platforms: [position] });
    }
    if (pathname.includes("/v1/transactions/")) return Response.json({ transactions: [] });
    if (pathname.includes("/holdings/")) return Response.json({ tokens, totalValue: 205 });
    if (pathname.endsWith("/assets/search")) return Response.json(tokens);
    if (pathname.endsWith("/shield")) return Response.json({ warnings: {} });
    if (pathname.includes("/histories/")) return Response.json({ points: [] });
    if (pathname.includes("/pnl/")) return Response.json({ total: { pnlTotal: 0, pnlUnrealised: 0, pnlRealised: 0 } });
    return Response.json({});
  };
  window.copies = [];
  window.opened = [];
  window.open = (...args) => window.opened.push(args);
  Object.defineProperty(navigator, "clipboard", { value: { writeText: async value => window.copies.push(value) } });
  const quiet = { addListener() {}, removeListener() {} };
  const storage = {
    async get() {
      return { last_seen_changelog_version: version, ...JSON.parse(sessionStorage.getItem("preferences") ?? "{}") };
    },
    async set(values) {
      const preferences = await this.get();
      for (const key of ["meridiaLanguage", "meridiaTheme"]) {
        if (key in values) preferences[key] = values[key];
      }
      sessionStorage.setItem("preferences", JSON.stringify(preferences));
    },
    async remove() {},
  };
  const accounts = [{ address, type: accountType, label: "Fixture" }];
  if (secondAccount) accounts.push({ address: tokens[0].id, type: "readonly", label: "Second" });
  const replies = {
    getWalletState: { state: location.hash.includes("unlock") ? "LOCKED" : "UNLOCKED" },
    getUserSettings: {
      uiMode: "popup", showBalances: true,
      ...(location.hash.includes("verify-signatures") && { passkeyCredentialId: "fixture", passkeyKdfSalt: "fixture" }),
    },
    getAccounts: { accounts, selectedAddress: address },
    getCachedAccountBalances: { balances: {} }, getConnectedApps: { domains: [] },
    listSavedContacts: { contacts: [] }, listRecentContacts: { contacts: [] }, screenAddresses: { flagged: null },
    getAutoApproveConfig: { jupiterAutoApprove: true, sessionMinutes: 60, dailyUsd: 100, perTxUsd: 100 },
  };
  window.browser = window.chrome = {
    extension: { getViews: () => sidePanelMode ? [] : [window] },
    runtime: {
      id: "fixture", getURL: name => new URL(name, location.origin).href, getManifest: () => ({ version }),
      onMessage: quiet, connect: () => ({ onDisconnect: quiet, disconnect() {} }),
      async sendMessage({ type, data }) {
        if (type === "updateUserSettings" && data.type === "setAccountsOrder") {
          replies.getAccounts.accounts = data.addresses.map(id => accounts.find(account => account.address === id));
          window.savedOrder = data.addresses;
        }
        if (type === "updateUserSettings" && data.type === "setLedgerClearSign") {
          replies.getUserSettings.ledgerClearSignEnabled = data.value;
        }
        if (type === "setBiometricSigning") throw new Error("Biometric confirmation was cancelled.");
        if (type === "setAutoApproveConfig") Object.assign(replies.getAutoApproveConfig, data);
        return { res: structuredClone(replies[type] ?? {}) };
      },
    },
    storage: { local: storage, session: storage, onChanged: quiet },
    tabs: { getCurrent: async () => ({ id: 1, windowId: 1 }) },
  };
}

export async function walletPage(t, browser, version, route, width = 400, {
  locale = "en-US", colorScheme = "dark", sidePanelMode = false,
  platform = "Loopscale", accountType = "mnemonic", secondAccount = false,
  entry = width < 400 ? "sidepanel" : width > 600 ? "wallet" : "popup",
} = {}) {
  const page = await browser.newPage({ locale, colorScheme, viewport: { width, height: 600 } });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  t.after(async () => {
    await page.close();
    if (errors.length) throw new Error(errors.join("\n"));
  });
  page.setDefaultTimeout(5000);
  const origin = "https://wallet.test";
  await page.route("**/*", request => {
    const url = new URL(request.request().url());
    const file = resolve("." + url.pathname);
    if (url.origin !== origin || !file.startsWith(process.cwd() + sep) || !existsSync(file)) return request.abort();
    return request.fulfill({ path: file });
  });
  await page.addInitScript(installFixtures, { version, platform, accountType, secondAccount, sidePanelMode });
  await page.goto(`${origin}/${entry}.html#/${route}`);
  return page;
}
