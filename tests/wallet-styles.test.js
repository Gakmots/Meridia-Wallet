import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { JSDOM } from "jsdom";

const project = new URL("../", import.meta.url);
const utilities = "/assets/wallet-utilities.css";
const pageStyles = "/assets/wallet-page.css";
const shellStyles = "/assets/meridian.css";

test("the locally bundled Web Awesome theme contains no remote styles", async () => {
  const built = await readFile(new URL("assets/web-awesome.css", project), "utf8");
  const source = await readFile(new URL("src/styles/web-awesome.css", project), "utf8");
  assert.match(source, /@awesome\.me\/webawesome\/dist\/styles\/native\.css/);
  assert.match(built, /--wa-color-brand-fill-loud:\s*#7ae7d2/);
  assert.doesNotMatch(built, /@import|url\(["']?https?:/);
});

test("wallet spacing utilities do not override Web Awesome spacing inside components", async () => {
  const css = await readFile(new URL("assets/wallet-utilities.css", project), "utf8");
  assert.match(css, /--wallet-unit\b/);
  assert.doesNotMatch(css, /--spacing\b/);
});

test("each wallet entry loads its stylesheet modules in cascade order", async () => {
  const pages = {
    "popup.html": [utilities, pageStyles, shellStyles],
    "sidepanel.html": [utilities, pageStyles, shellStyles],
    "wallet.html": [utilities, pageStyles, shellStyles, "/assets/desktop-portfolio.css"],
    "passkey.html": [utilities, shellStyles],
    "pair-device.html": [utilities, shellStyles],
    "passphrase.html": [shellStyles],
  };
  for (const [path, expected] of Object.entries(pages)) {
    const dom = new JSDOM(await readFile(new URL(path, project), "utf8"));
    try {
      const loaded = [...dom.window.document.querySelectorAll('link[rel="stylesheet"]')]
        .map(link => link.getAttribute("href"));
      assert.deepEqual(loaded, ["/assets/web-awesome.css", ...expected], path);
      assert.ok(dom.window.document.documentElement.classList.contains("wa-dark"));
    } finally {
      dom.window.close();
    }
  }
});
