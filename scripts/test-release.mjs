import assert from "node:assert/strict";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, join, resolve, sep } from "node:path";
import { tmpdir } from "node:os";
import { unzipSync } from "fflate";
import { chromium } from "playwright-core";
import { browserOptions } from "../tests/browser/fixture.js";

const { version } = JSON.parse(await readFile("manifest.json", "utf8"));
const zip = await readFile(`dist/Meridia-Wallet-${version}-rebuilt.zip`);
const folder = await mkdtemp(join(tmpdir(), "meridia-test-"));
const root = join(folder, "meridia-wallet");
let context;
try {
  for (const [name, bytes] of Object.entries(unzipSync(zip))) {
    const path = resolve(folder, name);
    assert.ok(path.startsWith(root + sep));
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, bytes);
  }
  context = await chromium.launchPersistentContext(join(folder, "profile"), {
    ...browserOptions(), offline: true, locale: "en-US",
    args: [`--disable-extensions-except=${root}`, `--load-extension=${root}`, "--disable-background-networking"],
  });
  const isWallet = worker => worker.url().endsWith("/src/background/service-worker.js");
  const worker = context.serviceWorkers().find(isWallet) ??
    await context.waitForEvent("serviceworker", { predicate: isWallet, timeout: 12000 });
  const base = `chrome-extension://${new URL(worker.url()).host}/`;
  assert.equal(await worker.evaluate(() => chrome.runtime.getManifest().version), version);

  for (const entry of ["wallet", "popup", "sidepanel"]) {
    const page = await context.newPage();
    const expanded = entry === "wallet";
    const onboarding = expanded ? Promise.resolve(page) : context.waitForEvent("page", {
      predicate: tab => tab.url().startsWith(base + "popup.html#"), timeout: 10000,
    });
    const loading = page.goto(base + entry + ".html").catch(error => {
      if (expanded || !page.isClosed()) throw error;
    });
    const [tab] = await Promise.all([onboarding, loading]);
    tab.setDefaultTimeout(8000);
    await tab.getByText("Create a new wallet", { exact: true }).first().click();
    await tab.getByText("New Seed Phrase", { exact: true }).first().waitFor();
    assert.ok(await tab.locator("wa-card.setup-card wa-button.settings-row").first().evaluate(
      node => node.matches(":defined") && node.getBoundingClientRect().height > 0,
    ));
    const state = await tab.evaluate(async () => {
      const { extensionMessenger } = await import(chrome.runtime.getURL("src/ui/runtime/extension-transport.js"));
      return extensionMessenger.sendMessage("getWalletState", {});
    });
    assert.deepEqual(state, { state: "CLEAN" });
    await tab.close();
    console.log(`${entry}.html loaded from the release ZIP`);
  }

  // Also use real extension storage in a clean, offline profile. Stop before generating a seed.
  for (const [language, theme, create, next] of [
    ["zh-CN", "dark", "创建新钱包", "新助记词"],
    ["es", "light", "Crear una billetera", "Nueva frase de recuperación"],
  ]) {
    await worker.evaluate(([meridiaLanguage, meridiaTheme]) => chrome.storage.local.set({ meridiaLanguage, meridiaTheme }),
      [language, theme]);
    const page = await context.newPage();
    page.setDefaultTimeout(8000);
    await page.goto(base + "wallet.html");
    await page.getByText(create, { exact: true }).first().click();
    await page.getByText(next, { exact: true }).first().waitFor();
    assert.equal(await page.locator("html").getAttribute("lang"), language);
    assert.ok(await page.locator("html").evaluate((root, name) => root.classList.contains(name), `wa-${theme}`));
    await page.close();
    console.log(`Verified ${language} / ${theme} onboarding in the release ZIP`);
  }
} finally {
  await context?.close();
  await rm(folder, { recursive: true, force: true });
}
