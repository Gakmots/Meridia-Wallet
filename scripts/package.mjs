import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { posix } from "node:path";
import { build } from "esbuild";
import { zipSync } from "fflate";
import { generatedFiles } from "./build.mjs";

const manifest = JSON.parse(await readFile("manifest.json", "utf8"));
const { version } = manifest;
for (const file of ["package.json", "package-lock.json"]) {
  if (JSON.parse(await readFile(file, "utf8")).version !== version) throw new Error(`Version mismatch in ${file}`);
}
const pages = (await readdir(".")).filter(name => name.endsWith(".html")).sort();
const shared = ["manifest.json", ...pages, "assets/meridian.css", "assets/desktop-portfolio.css",
  "icon/meridia.svg", "icon/meridia-locked.svg", "icon/solana-native.svg"];

async function sourceFiles(directory) {
  const files = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = posix.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...await sourceFiles(path));
    if (entry.isFile() && /\.(?:m?js|css|txt|svg)$/.test(path) && !generatedFiles.has(path)) files.push(path);
  }
  return files;
}

// Follow the actual extension roots. esbuild only analyzes the graph here.
// Keep the modules (and their CSP-compatible imports) exactly as built.
async function runtimeFiles() {
  const roots = new Set([
    manifest.background.service_worker,
    ...manifest.content_scripts.flatMap(script => script.js),
    ...manifest.web_accessible_resources.flatMap(group => group.resources.filter(file => file.endsWith(".js"))),
  ]);
  for (const page of pages) {
    const html = await readFile(page, "utf8");
    for (const [, src] of html.matchAll(/<script\b[^>]*\bsrc=["']\/?([^"']+)["']/g)) roots.add(src);
  }
  const { metafile } = await build({
    entryPoints: [...roots], bundle: true, format: "esm", platform: "browser",
    target: "esnext", write: false, outdir: "dist/graph", metafile: true,
  });
  const modules = Object.keys(metafile.inputs);
  for (const path of modules) {
    const buildEntry = path.endsWith("-source.js") && generatedFiles.has(path.replace(/-source\.js$/, ".js"));
    if (!path.startsWith("src/") || buildEntry) throw new Error(`Unexpected runtime import: ${path}`);
  }
  const assets = [...generatedFiles].filter(file => !file.endsWith(".js") && file !== "assets/ticker.css");
  return [...shared, ...modules, ...assets];
}

async function archive(label, files) {
  const entries = Object.create(null);
  for (const path of [...new Set(files)].sort()) entries[`meridia-wallet/${path}`] = await readFile(path);
  const name = `dist/Meridia-Wallet-${version}-${label}.zip`;
  const bytes = zipSync(entries, { level: 9, mtime: new Date(2000, 0, 1) });
  await writeFile(name, bytes);
  console.log(`${name} (${Object.keys(entries).length} files)`);
}

const source = [...shared, "README.md", "package.json", "package-lock.json"];
for (const dir of ["scripts", "licenses", "src", "tests"]) source.push(...await sourceFiles(dir));
const runtime = await runtimeFiles();
await mkdir("dist", { recursive: true });
await archive("complete-source", source);
await archive("rebuilt", runtime);
