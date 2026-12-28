import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test, before, after } from "node:test";
import { chromium } from "playwright-core";
import { browserOptions, walletPage } from "./fixture.js";

const { version } = JSON.parse(await readFile("manifest.json", "utf8"));
let browser;
before(async () => { browser = await chromium.launch(browserOptions()); });
after(async () => browser?.close());
const open = (t, route, width) => walletPage(t, browser, version, route, width);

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
