import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test, before, after } from "node:test";
import { chromium } from "playwright-core";
import { browserOptions, walletPage } from "./fixture.js";

const { version } = JSON.parse(await readFile("manifest.json", "utf8"));
let browser;
before(async () => { browser = await chromium.launch(browserOptions()); });
after(async () => browser?.close());
const open = (t, route, width, options) => walletPage(t, browser, version, route, width, options);

test("session duration leaves space for its description", async t => {
  const page = await open(t, "settings/auto-approve");
  const select = page.locator("select");
  await select.scrollIntoViewIfNeeded();
  const label = await page.getByText("Session Duration", { exact: true }).boundingBox();
  const field = await select.boundingBox();
  assert.ok(label.width > 100 && (label.x + label.width <= field.x || label.y + label.height <= field.y));
  await select.selectOption("30");
  assert.equal(await select.inputValue(), "30");
});

test("both header copy targets copy once and do not open accounts", async t => {
  const page = await open(t, "home");
  const icon = page.locator('nav [class*="i-tabler:copy"]').first();
  const address = "11111111111111111111111111111111";
  await icon.hover();
  await page.getByText(address, { exact: true }).first().click();
  assert.deepEqual(await page.evaluate(() => window.copies), [address]);
  await icon.click();
  assert.deepEqual(await page.evaluate(() => window.copies), [address, address]);
  assert.equal(new URL(page.url()).hash, "#/home");
});

test("Space selects reclaim tokens without toggling the disclosure", async t => {
  const page = await open(t, "reclaim");
  const toggle = page.locator("wa-checkbox").first();
  await toggle.waitFor();
  const review = page.getByText("Review", { exact: true });
  const wasDisabled = await review.isDisabled();
  await toggle.focus();
  await page.keyboard.press("Space");
  assert.equal(await review.isDisabled(), !wasDisabled);
  assert.ok(await page.locator("wa-details").evaluate(el => el.open));
  await toggle.click();
  assert.equal(await review.isDisabled(), wasDisabled);
  const row = page.locator(".reclaim-row").first();
  await row.locator("wa-checkbox").click();
  assert.equal(await review.isDisabled(), !wasDisabled);
  await row.getByText("USDC", { exact: true }).click();
  assert.equal(await review.isDisabled(), wasDisabled);
});

test("order expiry fits the narrow panel and keyboard selects OCO", async t => {
  const page = await open(t, "swap", 320);
  await page.getByText("Limit", { exact: true }).first().click();
  const expiry = page.getByText("7 Days", { exact: true }).first();
  await expiry.waitFor();
  assert.ok(await expiry.evaluate(el => el.scrollWidth <= el.clientWidth));
  const trigger = page.locator('wa-dropdown.wide-menu [slot="trigger"]').first();
  await trigger.press("Enter");
  await page.locator("wa-dropdown.wide-menu wa-dropdown-item").first().waitFor();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await trigger.getByText("OCO", { exact: true }).waitFor();
});

test("asset picker focuses its search field with a single focus indicator", async t => {
  const page = await open(t, "swap");
  await page.getByText("USDC", { exact: true }).first().click();
  const input = page.locator("#asset-input");
  await input.focus();
  assert.ok(await input.evaluate(el => el.matches(":focus") && getComputedStyle(el).outlineStyle === "none"));
  await input.fill("SOL");
  await page.getByText("SOL", { exact: true }).first().click();
});

test("Escape closes reset confirmation and restores keyboard focus", async t => {
  const page = await open(t, "unlock");
  await page.getByText("Forgot Password?", { exact: true }).click();
  const openReset = page.getByText("Wipe & Reset Wallet", { exact: true });
  await openReset.press("Enter");
  await page.getByText("Confirm Reset Wallet", { exact: true }).waitFor();
  await page.keyboard.press("Escape");
  await page.locator("wa-dialog").waitFor({ state: "detached" });
  await page.waitForFunction(() => document.activeElement.textContent.trim() === "Wipe & Reset Wallet");
});

test("the smaller embedded ticker theme preserves native button and switch styles", async t => {
  const page = await browser.newPage();
  t.after(() => page.close());
  const themes = await Promise.all(["web-awesome", "ticker"].map(file => readFile(`assets/${file}.css`, "utf8")));
  assert.ok(themes[1].length < themes[0].length);
  const styles = await page.evaluate(themes => themes.map(css => {
    const host = document.body.appendChild(document.createElement("div"));
    const root = host.attachShadow({ mode: "closed" });
    const style = document.createElement("style");
    style.textContent = css;
    const panel = document.createElement("div");
    panel.className = "popover wa-dark wa-palette-default";
    root.append(style, panel);
    const controls = ["wa-brand", "wa-neutral wa-filled"].map(classes => {
      const button = document.createElement("button");
      button.className = classes;
      button.textContent = "Buy SOL";
      return button;
    });
    const toggle = document.createElement("input");
    toggle.type = "checkbox";
    toggle.role = "switch";
    toggle.checked = true;
    controls.push(toggle);
    panel.append(...controls);
    return controls.map(control => {
      const style = getComputedStyle(control);
      return [style.color, style.backgroundColor, style.border, style.borderRadius, style.padding,
        style.font, style.width, style.height, style.appearance];
    });
  }), themes);
  assert.deepEqual(styles[0], styles[1]);
});

test("wallet menu has a painted icon, a full hit area and keyboard access", async t => {
  const page = await open(t, "home");
  const trigger = page.getByRole("button", { name: "Wallet menu" });
  const icon = trigger.locator('[class~="i-tabler:dots-vertical"]');
  await icon.waitFor({ state: "attached" });
  const box = await icon.boundingBox();
  assert.ok(box.width >= 20 && box.height >= 20, JSON.stringify(box));
  assert.notEqual(await icon.evaluate(node => getComputedStyle(node).maskImage), "none");
  assert.ok((await trigger.boundingBox()).width >= 44);
  await trigger.press("Enter");
  await page.getByText("Settings", { exact: true }).first().click();
  await page.waitForURL(url => url.hash === "#/settings");
});

async function defiPage(t, width, platform) {
  const page = await open(t, "home", width, { platform });
  await page.getByText("DeFi", { exact: true }).first().click();
  await page.locator(".meridia-defi-platform-value").waitFor();
  await page.evaluate(() => document.fonts.ready);
  return page;
}

for (const width of [320, 400, 1200]) {
  test(`DeFi amounts and links align at ${width}px even with long names`, async t => {
    const page = await defiPage(t, width);
    const row = page.locator(".meridia-defi-platform-content");
    for (const label of ["Loopscale", "Long protocol ".repeat(8)]) {
      const bounds = await row.evaluate((node, label) => {
        const details = node.closest("wa-details");
        const title = node.querySelector(".meridia-defi-platform-name");
        title.textContent = label;
        const edge = details.getBoundingClientRect().right;
        const amount = node.querySelector(".meridia-defi-platform-value").getBoundingClientRect();
        const link = document.querySelector(".meridia-defi-platform-link").getBoundingClientRect();
        return { gap: edge - link.right, height: node.getBoundingClientRect().height,
          separation: link.left - amount.right, overlap: title.getBoundingClientRect().right - amount.left };
      }, label);
      assert.ok(bounds.gap >= 0 && bounds.gap <= 12, JSON.stringify(bounds));
      assert.ok(bounds.height >= 48 && bounds.separation >= 20 && bounds.overlap <= 0, JSON.stringify(bounds));
    }
  });
}

test("DeFi links and disclosure respond independently to mouse and keyboard", async t => {
  const page = await defiPage(t, 400);
  const link = page.getByRole("button", { name: "Open Loopscale" });
  const panel = page.locator("wa-details").filter({ hasText: "Loopscale" });
  for (const key of ["Enter", "Space", "click"]) {
    if (key === "click") await link.click();
    else await link.press(key);
    assert.equal(await panel.evaluate(el => el.open), false);
  }
  const urls = await page.evaluate(() => window.opened.map(([url]) => new URL(url).origin));
  assert.deepEqual(urls, Array(3).fill("https://example.com"));
  await panel.locator("summary").press("Enter");
  await page.getByText("Lending", { exact: true }).waitFor();
  await link.press("Space");
  assert.equal(await panel.evaluate(el => el.open), true);
  assert.equal(await page.evaluate(() => window.opened.length), 4);
});

test("read-only and hardware accounts render their badges without losing the header", async t => {
  for (const accountType of ["readonly", "ledger", "keystone", "trezor"]) {
    const page = await open(t, "home", 400, { accountType });
    const badge = page.locator(accountType === "readonly" ? 'nav [class~="i-tabler:spy"]' : 'nav svg[class*="fill-zinc-400"]');
    await badge.first().waitFor();
    assert.ok((await badge.first().boundingBox()).width > 0, accountType);
    if (accountType !== "readonly") assert.ok(await badge.locator("path").count() > 0);
  }
});

test("a token link and the rest of its row activate independently", async t => {
  const page = await open(t, "home");
  const row = page.locator(".token-row").filter({ has: page.getByRole("button", { name: "SOL", exact: true }) });
  const link = row.getByRole("button", { name: "Explore" });
  await link.press("Enter");
  await link.press("Space");
  await link.click();
  assert.equal(new URL(page.url()).hash, "#/home");
  assert.deepEqual(await page.evaluate(() => window.opened.map(([url]) => url)), Array(3).fill("https://example.com/token"));
  await row.click({ position: { x: 12, y: 22 } });
  await page.waitForURL(url => url.hash.startsWith("#/assets/So"));
});

test("account menus respect watch-only wallets and the last-account guard", async t => {
  for (const accountType of ["mnemonic", "readonly"]) {
    const page = await open(t, "home", 400, { accountType });
    await page.locator("nav").getByRole("button", { name: "Fixture" }).click();
    const trigger = page.getByRole("button", { name: "Wallet actions" });
    await trigger.press("Enter");
    const menu = page.locator("wa-dropdown").filter({ has: trigger });
    await menu.getByText("Rename Wallet", { exact: true }).waitFor();
    assert.equal(await menu.getByText("Export Key/Seed").count(), accountType === "mnemonic" ? 1 : 0);
    assert.equal(await menu.getByText("Delete Wallet").count(), 0);
    await page.keyboard.press("Escape");
    await trigger.waitFor();
    assert.equal(new URL(page.url()).hash.split("?")[0], "#/accounts");
  }
});

test("dragging an account handle persists the new order without switching wallets", async t => {
  const page = await open(t, "home", 400, { secondAccount: true });
  await page.locator("nav").getByRole("button", { name: "Fixture" }).click();
  const handles = page.getByRole("button", { name: "Reorder wallet" });
  await handles.nth(1).waitFor();
  const rows = page.locator("[data-address]");
  const original = await rows.evaluateAll(nodes => nodes.map(node => node.dataset.address));
  assert.equal(original.length, 2);
  const first = await handles.first().boundingBox();
  const second = await handles.nth(1).boundingBox();
  await page.mouse.move(first.x + 20, first.y + 25);
  await page.mouse.down();
  await page.mouse.move(second.x + 20, second.y + 35, { steps: 16 });
  await page.mouse.up();
  await page.waitForFunction(() => window.savedOrder?.length === 2);
  assert.deepEqual(await page.evaluate(() => window.savedOrder), original.reverse());
  await page.locator("nav").getByRole("button", { name: "Fixture" }).waitFor();
});

test("typing a decimal comma requests 1.5 USDC and never 15 USDC", async t => {
  const page = await open(t, "swap");
  await page.getByText("USDC", { exact: true }).first().waitFor();
  await page.evaluate(() => {
    const original = window.fetch;
    window.amounts = [];
    window.fetch = (request, options) => {
      const url = new URL(request.url ?? request, location.href);
      if (url.pathname === "/swap/v2/order") window.amounts.push(url.searchParams.get("amount"));
      return original(request, options);
    };
  });
  const field = page.locator("input[inputmode=decimal]:visible").first();
  await field.fill("");
  await field.pressSequentially("1,5");
  await page.waitForFunction(() => window.amounts.includes("1500000"));
  assert.equal(await field.inputValue(), "1.5");
  assert.ok(!await page.evaluate(() => window.amounts.includes("15000000")));
  await field.press("Control+a");
  await page.keyboard.insertText("1,000.50");
  assert.ok(["1.5", ""].includes(await field.inputValue()));
  await field.fill("125");
  await field.evaluate(input => input.setSelectionRange(1, 2));
  await field.press(",");
  assert.equal(await field.inputValue(), "1.5");
  assert.equal(await field.evaluate(input => input.selectionStart), 2);
});

test("Ledger defaults to Clear Signing and requires explicit confirmation", async t => {
  const page = await open(t, "settings", 400, { accountType: "ledger" });
  const control = page.locator('wa-switch[aria-label="Ledger Clear Signing"]');
  await control.click();
  await page.getByText("Keep enabled", { exact: true }).click();
  assert.ok(await control.evaluate(node => node.checked));
  await control.click();
  await page.getByText("Turn off", { exact: true }).click();
  await page.getByText(/Clear Signing is off/).waitFor();
  assert.equal(await control.evaluate(node => node.checked), false);
});

test("cancelled biometric verification keeps the setting off and offers a working Settings action", async t => {
  const page = await open(t, "settings/verify-signatures");
  await page.getByText("Enable", { exact: true }).click();
  const action = page.getByText("Open Settings", { exact: true });
  await action.waitFor();
  assert.equal(await page.locator('wa-button[aria-pressed="true"]').innerText(), "Disable");
  await action.click();
  await page.getByText("Manage Settings", { exact: true }).waitFor();
});

test("language and theme subpages save immediately, retain choices and restore automatic mode", async t => {
  const page = await open(t, "settings", 320, { locale: "zh-Hant-TW", colorScheme: "light" });
  const root = page.locator("html");
  const background = () => page.locator("body").evaluate(node => getComputedStyle(node).backgroundColor);
  const row = name => page.locator("wa-button.settings-row").filter({ hasText: name });
  const badge = name => row(name).locator("wa-badge").innerText();
  const selected = page.locator('wa-button.settings-row[aria-pressed="true"]');
  const back = name => page.getByRole("button", { name, exact: true }).click();
  assert.equal(await badge("外观"), "跟随系统");
  assert.equal(await badge("语言"), "跟随浏览器");
  assert.equal(await page.locator("#root select").count(), 0);
  assert.equal(await root.getAttribute("lang"), "zh-CN");
  assert.equal(await background(), "rgb(242, 246, 250)");

  await row("外观").press("Enter");
  assert.equal(await selected.innerText(), "跟随系统");
  assert.equal(await page.locator("wa-button.settings-row").count(), 3);
  await row("暗黑").press("Space");
  await page.locator("html.wa-dark").waitFor();
  assert.equal(await selected.innerText(), "暗黑");
  assert.equal(await background(), "rgb(11, 26, 43)");
  await back("外观");
  assert.equal(await badge("外观"), "暗黑");

  await row("语言").click();
  assert.equal(await selected.innerText(), "跟随浏览器");
  assert.equal(await page.locator("wa-button.settings-row").count(), 4);
  await row("Español").click();
  await page.locator('html[lang="es"] wa-button[aria-pressed="true"]').waitFor();
  assert.equal(await selected.innerText(), "Español");
  await back("Idioma");
  assert.equal(await badge("Idioma"), "Español");
  assert.equal(await badge("Apariencia"), "Oscuro");
  await row("Apariencia").click();
  await row("Claro").click();
  await page.locator("html.wa-light").waitFor();
  await page.emulateMedia({ colorScheme: "dark" });
  assert.equal(await background(), "rgb(242, 246, 250)");
  await row("Sistema").click();
  await page.locator("html.wa-dark").waitFor();
  await page.emulateMedia({ colorScheme: "light" });
  await page.locator("html.wa-light").waitFor();
  assert.equal(await selected.innerText(), "Sistema");
  await back("Apariencia");
  await row("Idioma").click();
  await row("Navegador").click();
  await page.locator('html[lang="zh-CN"] wa-button[aria-pressed="true"]').waitFor();
  assert.equal(await selected.innerText(), "跟随浏览器");
  await back("语言");
  assert.equal(await badge("外观"), "跟随系统");
  assert.equal(await badge("语言"), "跟随浏览器");
});

test("side panel restores language selection and back navigation after a language reload", async t => {
  const page = await open(t, "", 320, { sidePanelMode: true });
  await page.getByRole("button", { name: "Wallet menu" }).click();
  await page.getByText("Settings", { exact: true }).first().click();
  await page.getByText("Language", { exact: true }).click();
  await page.getByText("简体中文", { exact: true }).click();
  await page.locator('html[lang="zh-CN"] wa-button[aria-pressed="true"]').waitFor();
  assert.equal(await page.locator('wa-button[aria-pressed="true"]').innerText(), "简体中文");
  await page.getByRole("button", { name: "语言", exact: true }).click();
  await page.getByText("管理设置", { exact: true }).click();
  await page.getByText("兑换", { exact: true }).first().waitFor();
  await page.reload();
  await page.getByText("兑换", { exact: true }).first().waitFor();
});

test("a failed save keeps the old selection and allows retry without changing the current locale", async t => {
  const page = await open(t, "settings/language", 1024, { locale: "en-US" });
  const selected = page.locator('wa-button[aria-pressed="true"]');
  assert.equal(await selected.innerText(), "Browser language");
  await page.evaluate(() => {
    const local = chrome.storage.local;
    const save = local.set;
    local.set = async values => {
      if (!values.meridiaLanguage) return save.call(local, values);
      local.set = save;
      throw new Error("Storage unavailable");
    };
  });
  const english = page.getByText("English", { exact: true });
  await english.click();
  await page.getByRole("alert").getByText("Unable to save preferences. Try again.").waitFor();
  assert.equal(await selected.innerText(), "Browser language");
  await english.click();
  await page.locator('wa-button[aria-pressed="true"]').getByText("English", { exact: true }).waitFor();
  assert.equal(await page.getByRole("alert").count(), 0);
  await page.reload();
  assert.equal(await selected.innerText(), "English");
  await page.getByRole("button", { name: "Language", exact: true }).click();
  await page.getByText("Manage Settings", { exact: true }).waitFor();
});

test("Spanish portfolio tabs fit the side panel, navigate by stable keys and fill exact swap amounts", async t => {
  const page = await open(t, "home", 320, { locale: "es-MX", colorScheme: "light" });
  const activity = page.getByText("Actividad", { exact: true });
  await activity.waitFor();
  const rows = await page.locator(".portfolio-tabs wa-button").evaluateAll(buttons => buttons.map(btn => btn.offsetTop));
  assert.equal(rows.length, 4);
  assert.equal(new Set(rows).size, 1);
  await activity.click();
  await page.getByText("Aquí aparecerá tu actividad").waitFor();
  assert.match(page.url(), /tab=Activity/);
  await page.getByText("Tokens", { exact: true }).first().click();
  await page.getByText("Explore", { exact: true }).waitFor();
  await page.getByText("Cambiar", { exact: true }).first().click();
  await page.getByText("Mercado", { exact: true }).waitFor();
  assert.match(page.url(), /#\/swap/);
  const field = page.locator("input[inputmode=decimal]:visible").first();
  await page.getByText("Mitad", { exact: true }).click();
  assert.equal(await field.inputValue(), "2.5");
  await page.emulateMedia({ colorScheme: "dark" });
  await page.locator("html.wa-dark").waitFor();
  assert.equal(await field.inputValue(), "2.5");
  await page.getByText("Máx.", { exact: true }).click();
  assert.equal(await field.inputValue(), "5");
});

test("Chinese send and unsupported browser languages both open the original routes", async t => {
  const page = await open(t, "home", 400, { locale: "zh-CN" });
  await page.getByText("发送", { exact: true }).first().click();
  await page.getByText("发送资产", { exact: true }).waitFor();
  assert.match(page.url(), /#\/send/);
  const fallback = await open(t, "settings", 400, { locale: "ja-JP" });
  await fallback.getByText("Appearance", { exact: true }).waitFor();
  assert.equal(await fallback.locator("html").getAttribute("lang"), "en");
});

test("Chinese search preserves upstream categories and accepts only protocol risk levels", async t => {
  const page = await open(t, "home", 400, { locale: "zh-CN" });
  await page.getByText("代币", { exact: true }).first().waitFor();
  const actual = await page.evaluate(async () => {
    const { createSearchApi } = await import("/src/ui/search/search-api.js");
    const { groupSearchResults } = await import("/src/ui/search/search-results.js");
    const categories = ["Earn", "Lend", "Multiply", "Borrow"];
    const grouped = groupSearchResults(categories.map(category => ({ type: "lend-token", category })));
    let risk;
    const api = createSearchApi({ get: () => ({ json: async () => ({ risk }) }) });
    const accepted = [];
    for (risk of ["Severe", "High", "Medium", "Low", "高", "unknown"]) {
      try { accepted.push((await api.getChainalysisRisk("fixture")).risk); }
      catch (error) { if (error.message !== "Invalid chainalysis response") throw error; }
    }
    return { accepted, groups: categories.map(name => grouped[name.toLowerCase()][0]?.category) };
  });
  assert.deepEqual(actual.accepted, ["Severe", "High", "Medium", "Low"]);
  assert.deepEqual(actual.groups, ["Earn", "Lend", "Multiply", "Borrow"]);
});

test("the logo and primary controls use the cyan palette with readable labels in both themes", async t => {
  const page = await open(t, "home");
  const selected = page.locator('.portfolio-tabs wa-button[aria-pressed="true"]');
  await selected.waitFor();
  const mark = page.locator("[data-wallet-brand-mark]");
  assert.equal(await mark.getAttribute("src"), "/icon/meridia.svg");
  const logo = await mark.evaluate(async (img, svg) => {
    await img.decode();
    const doc = new DOMParser().parseFromString(svg, "image/svg+xml");
    return doc.querySelector("polygon").getAttribute("fill").toLowerCase();
  }, await readFile("icon/meridia.svg", "utf8"));
  assert.equal(logo, "#7adbe7");

  function luminance(rgb) {
    const [r, g, b] = rgb.match(/\d+/g).map(channel => {
      const x = Number(channel) / 255;
      return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }

  for (const [colorScheme, accent] of [["dark", logo], ["light", "#00667a"]]) {
    await page.emulateMedia({ colorScheme });
    await page.locator(`html.wa-${colorScheme}`).waitFor();
    const palette = await selected.evaluate(async tab => {
      const button = tab.shadowRoot.querySelector("button");
      // Measure the final theme colors after Web Awesome's foreground and background transitions.
      await Promise.all(button.getAnimations().map(animation => animation.finished));
      const primary = document.body.appendChild(document.createElement("button"));
      primary.className = "wa-brand";
      const colors = [primary, button].map(control => {
        const style = getComputedStyle(control);
        return [style.color, style.backgroundColor];
      });
      primary.remove();
      return { colors, accent: getComputedStyle(tab).getPropertyValue("--wa-color-brand-fill-loud").trim() };
    });
    assert.equal(palette.accent, accent);
    for (const pair of palette.colors) {
      const [low, high] = pair.map(luminance).sort((a, b) => a - b);
      assert.ok((high + 0.05) / (low + 0.05) >= 4.5, pair.join(" on "));
    }
  }
});
