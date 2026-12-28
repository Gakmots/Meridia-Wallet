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
