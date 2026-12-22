import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { JSDOM } from "jsdom";
import postcss from "postcss";

const project = new URL("../", import.meta.url);
const utilities = "/assets/wallet-utilities.css";
const pageStyles = "/assets/wallet-page.css";
const shellStyles = "/assets/meridian.css";

function orderedCssNodes(nodes) {
  return nodes.filter(node => node.type !== "comment").map(node => {
    if (node.type === "decl") return ["decl", node.prop, node.value, Boolean(node.important)];
    if (node.type === "atrule") return ["atrule", node.name, node.params, orderedCssNodes(node.nodes ?? [])];

    assert.equal(node.type, "rule");
    const selectors = node.selectors.slice().sort();
    const declarations = orderedCssNodes(node.nodes);
    // Theme variables are unique in this rule. Selector order in a comma list also has no effect.
    if (selectors.includes(":root") && node.nodes.every(child => child.prop?.startsWith("--"))) {
      assert.equal(new Set(node.nodes.map(child => child.prop)).size, node.nodes.length);
      declarations.sort((first, second) => first[1] < second[1] ? -1 : 1);
    }
    return ["rule", selectors, declarations];
  });
}

test("the rebuilt styles preserve the 1.23.0 selectors, declarations and cascade order", async () => {
  // Recorded from the 1.23.0 release styles after parsing and normalizing with the pinned Lightning CSS.
  const fingerprints = {
    [utilities]: "8b86ece1ec8a8b7660183308de22eeec594bb9da2638aa1453c97c7fc1258288",
    [pageStyles]: "8ec74d7d34e270283d37720cfe39e4f117c2754a0a6e078461682bb119a44092",
  };
  for (const [path, fingerprint] of Object.entries(fingerprints)) {
    const source = await readFile(new URL(path.slice(1), project), "utf8");
    const rules = orderedCssNodes(postcss.parse(source).nodes);
    const digest = createHash("sha256").update(JSON.stringify(rules)).digest("hex");
    assert.equal(digest, fingerprint, path);
  }
});

test("each wallet entry loads its stylesheet modules in cascade order", async () => {
  const pages = {
    "popup.html": [utilities, pageStyles, shellStyles],
    "sidepanel.html": [utilities, pageStyles, shellStyles],
    "wallet.html": [utilities, pageStyles, shellStyles, "/assets/desktop-portfolio.css"],
    "passkey.html": [utilities, shellStyles],
    "passphrase.html": [shellStyles],
  };
  for (const [path, expected] of Object.entries(pages)) {
    const dom = new JSDOM(await readFile(new URL(path, project), "utf8"));
    try {
      const loaded = [...dom.window.document.querySelectorAll('link[rel="stylesheet"]')]
        .map(link => link.getAttribute("href"));
      assert.deepEqual(loaded, expected, path);
    } finally {
      dom.window.close();
    }
  }
});
