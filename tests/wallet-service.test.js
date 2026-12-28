import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { build } from "esbuild";

const background = "src/background/";
const wallet = background + "wallet/";

test("each background operation has one owner and every service call resolves", async () => {
  const api = await readFile(wallet + "wallet-service.js", "utf8");
  const modules = [...api.matchAll(/import \* as (\w+) from "\.\/([^"]+)";/g)];
  for (const [, name] of modules) assert.ok(api.includes(`...${name},`), name);
  const { metafile } = await build({
    entryPoints: modules.map(([, , name]) => wallet + name), format: "esm",
    outdir: "dist/analysis", write: false, metafile: true,
  });
  const operations = new Set();
  for (const { exports } of Object.values(metafile.outputs)) {
    for (const name of exports) {
      assert.ok(!operations.has(name), `Duplicate wallet operation: ${name}`);
      operations.add(name);
    }
  }
  for (const path of ["messaging/background-message-handlers.js", "startup.js"]) {
    const source = await readFile(background + path, "utf8");
    for (const [, name] of source.matchAll(/\b(?:WalletService|wallet)\.(\w+)\(/g)) {
      assert.ok(operations.has(name), `${path} calls unknown wallet method ${name}`);
    }
  }
});
