import { readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { buildIconAssets } from "./generate-icons.mjs";
import { buildStyleAssets } from "./build-styles.mjs";

const project = fileURLToPath(new URL("../", import.meta.url));
const check = process.argv.includes("--check");
const products = await buildIconAssets();
const additionalPackages = new Set();
const production = { define: { "process.env.NODE_ENV": '"production"' } };

// Public font filenames used by the wallet pages and injected site widgets.
const fontFiles = {
  "inter.woff2": "inter-latin-standard-normal.woff2",
  "assets/inter-cyrillic-ext-wght-normal-B2xhLi22.woff2": "inter-cyrillic-ext-wght-normal.woff2",
  "assets/inter-cyrillic-wght-normal-CMZtQduZ.woff2": "inter-cyrillic-wght-normal.woff2",
  "assets/inter-greek-ext-wght-normal-CGAr0uHJ.woff2": "inter-greek-ext-wght-normal.woff2",
  "assets/inter-greek-wght-normal-CaVNZxsx.woff2": "inter-greek-wght-normal.woff2",
  "assets/inter-latin-ext-wght-normal-DO1Apj_S.woff2": "inter-latin-ext-wght-normal.woff2",
  "assets/inter-latin-wght-normal-Dx4kXJAl.woff2": "inter-latin-wght-normal.woff2",
  "assets/inter-vietnamese-wght-normal-CBcvBZtf.woff2": "inter-vietnamese-wght-normal.woff2",
};
const fontDirectory = path.join(project, "node_modules/@fontsource-variable/inter/files");
for (const [output, source] of Object.entries(fontFiles)) {
  products.set(output, await readFile(path.join(fontDirectory, source)));
}
for (const [output, source] of await buildStyleAssets(fontFiles)) {
  products.set(output, source);
}

// Keep query contexts, stores and feature state on the same Solid instance.
const sharedQueryReactivity = {
  name: "shared-query-reactivity",
  setup(builder) {
    builder.onResolve({ filter: /^solid-js(\/(store|web))?$/ }, () =>
      ({ path: "./solid-reactivity.js", external: true }),
    );
  },
};

// Route matching and navigation share Solid state and the wallet's browser DOM adapter.
const sharedRouterRuntime = {
  name: "shared-router-runtime",
  setup(builder) {
    builder.onResolve({ filter: /^solid-js(\/(store|web))?$/ }, ({ path }) => ({
      path: path === "solid-js/web" ? "../router/router-dom.js" : "./solid-reactivity.js",
      external: true,
    }));
  },
};

const sortableRuntime = {
  name: "sortable-runtime",
  setup(builder) {
    builder.onResolve({ filter: /^solid-js(\/(store|web))?$/ }, ({ path }) => ({
      path: path === "solid-js/web" ? "../runtime/sortable-dom.js" : "./solid-reactivity.js",
      external: true,
    }));
  },
};

for (const [entry, output, plugins = [], options = {}] of [
  ["src/ui/vendor/solid-reactivity-source.js", "src/ui/vendor/solid-reactivity.js"],
  ["src/ui/vendor/query-source.js", "src/ui/vendor/query.js", [sharedQueryReactivity]],
  ["src/ui/vendor/classes-source.js", "src/ui/vendor/classes.js"],
  ["src/ui/vendor/router-source.js", "src/ui/vendor/router.js", [sharedRouterRuntime]],
  ["src/ui/vendor/web-awesome-source.js", "src/ui/vendor/web-awesome.js", [], { metafile: true }],
  ["src/ui/vendor/sortable-source.js", "src/ui/vendor/sortable.js", [sortableRuntime], { metafile: true }],
  ["src/ui/vendor/hardware-utils-source.js", "src/ui/vendor/hardware-utils.js"],
  ["src/ui/vendor/lit-html-source.js", "src/ui/vendor/lit-html.js"],
  ["src/shared/browser-api-source.js", "src/shared/browser-api.js"],
  ["src/background/vendor/key-derivation-source.js", "src/background/vendor/key-derivation.js"],
  ["src/background/vendor/bip39-source.js", "src/background/vendor/bip39.js"],
  ["src/background/vendor/concurrency-source.js", "src/background/vendor/concurrency.js"],
  ["src/background/vendor/trezor-connect-source.js", "src/background/vendor/trezor-connect.js", [], { ...production, metafile: true }],
  ["src/ui/vendor/charting-source.js", "src/ui/vendor/charting.js"],
  ["src/shared/http-source.js", "src/shared/http.js"],
  ["src/shared/solana-kit-source.js", "src/shared/solana-kit.js", [], production],
  ["src/ui/vendor/ledger-source.js", "src/ui/vendor/ledger.js", [], { ...production, metafile: true }],
  ["src/ui/vendor/keystone-source.js", "src/ui/vendor/keystone.js", [], {
    metafile: true,
    alias: { stream: "stream-browserify" },
    define: { ...production.define, global: "globalThis" },
    inject: ["./src/ui/vendor/keystone-browser-source.js"],
  }],
  ["src/ui/vendor/sync-crypto-source.js", "src/ui/vendor/sync-crypto.js"],
  ["src/ui/vendor/ogl-source.js", "src/ui/vendor/ogl.js", [], { metafile: true }],
  ["src/ui/vendor/qr-source.js", "src/ui/vendor/qr.js", [], { metafile: true }],
  ["src/ui/vendor/collection-utils-source.js", "src/ui/vendor/collection-utils.js", [], { metafile: true }],
]) {
  const result = await build({
    absWorkingDir: project,
    entryPoints: [entry],
    bundle: true,
    write: false,
    format: "esm",
    target: "esnext",
    platform: "browser",
    legalComments: "inline",
    banner: { js: `// Generated from ${entry} and the package lockfile.` },
    plugins,
    ...options,
  });
  products.set(output, result.outputFiles[0].text);
  if (result.metafile) {
    for (const { inputs } of Object.values(result.metafile.outputs)) {
      for (const [file, input] of Object.entries(inputs)) {
        const packagePath = file.match(/((?:^|.*\/)node_modules\/(?:@[^/]+\/)?[^/]+)\//)?.[1];
        if (packagePath && input.bytesInOutput > 0) additionalPackages.add(packagePath);
      }
    }
  }
}

// Build products use forward slashes, including when esbuild passes Windows paths.
function productKey(file) {
  return path.relative(project, file).split(path.sep).join("/");
}

const generatedModules = {
  name: "generated-modules",
  setup(builder) {
    builder.onResolve({ filter: /(?:\.js|web-awesome\.css)$/ }, args => {
      const file = path.resolve(args.resolveDir, args.path);
      if (products.has(productKey(file))) return { path: file };
    });
    builder.onLoad({ filter: /web-awesome\.css$/ }, args => ({
      contents: products.get(productKey(args.path)), loader: "text",
    }));
    builder.onLoad({ filter: /\.js$/ }, args => {
      const source = products.get(productKey(args.path));
      if (source !== undefined) return { contents: source, resolveDir: path.dirname(args.path) };
    });
  },
};

for (const [entry, output, global] of [
  ["src/content/entry.js", "src/content/bridge.js", "content"],
  ["src/provider/entry.js", "src/provider/solana.js", "injected"],
]) {
  const result = await build({
    absWorkingDir: project,
    entryPoints: [entry],
    bundle: true,
    write: false,
    format: "iife",
    target: "esnext",
    keepNames: true,
    platform: "browser",
    legalComments: "inline",
    banner: { js: `// Generated from ${entry}.\n"use strict";\nvar ${global};` },
    footer: { js: `${global};` },
    plugins: [generatedModules],
  });
  products.set(output, result.outputFiles[0].text);
}

const bundledLicenses = new Map([
  ["@fontsource-variable/inter", ["LICENSE"]],
  ["@iconify-json/tabler", ["../../../licenses/tabler-LICENSE.txt"]],
  ["@unocss/preset-icons", ["LICENSE"]],
  ["@unocss/preset-wind4", ["LICENSE"]],
  ["@wallet-standard/wallet", ["LICENSE"]],
  ["async-mutex", ["LICENSE"]],
  ["eventemitter3", ["LICENSE"]],
  ["clsx", ["license"]],
  ["tailwind-merge", ["LICENSE.md"]],
  ["tweetnacl", ["LICENSE"]],
  ["@scure/bip39", ["LICENSE"]],
  ["@scure/base", ["LICENSE"]],
  ["@scure/bip32", ["LICENSE"]],
  ["@noble/hashes", ["LICENSE"]],
  ["@noble/curves", ["LICENSE"]],
  ["@noble/ed25519", ["LICENSE"]],
  ["micro-key-producer", ["LICENSE"]],
  ["@solana/web3.js", ["LICENSE"]],
  ["@solana/buffer-layout", ["LICENSE"]],
  ["@solana/addresses", ["LICENSE"]],
  ["@solana/addresses/node_modules/@solana/codecs-core", ["LICENSE"]],
  ["@solana/assertions", ["LICENSE"]],
  ["@solana/codecs-data-structures", ["LICENSE"]],
  ["@solana/codecs-data-structures/node_modules/@solana/codecs-numbers", ["LICENSE"]],
  ["@solana/codecs-strings", ["LICENSE"]],
  ["@solana/errors", ["LICENSE"]],
  ["@solana/keys", ["LICENSE"]],
  ["@solana/offchain-messages", ["LICENSE"]],
  ["@solana/transaction-messages", ["LICENSE"]],
  ["@solana/transactions", ["LICENSE"]],
  ["@solana/webcrypto-ed25519-polyfill", ["LICENSE"]],
  ["base-x", ["LICENSE.md"]],
  ["base64-js", ["LICENSE"]],
  ["bn.js", ["LICENSE"]],
  ["borsh", ["LICENSE-MIT.txt", "LICENSE-APACHE"]],
  ["bs58", ["README.md"]],
  ["buffer", ["LICENSE"]],
  ["ieee754", ["LICENSE"]],
  ["safe-buffer", ["LICENSE"]],
  ["text-encoding-utf-8", ["LICENSE.md"]],
  ["webextension-polyfill", ["LICENSE"]],
  ["solid-js", ["LICENSE"]],
  ["@solidjs/router", ["LICENSE"]],
  ["@tanstack/query-core", ["LICENSE"]],
  ["@tanstack/solid-query", ["LICENSE"]],
  ["lit-html", ["LICENSE"]],
  ["ky", ["license"]],
  ["lightweight-charts", ["LICENSE"]],
  ["fancy-canvas", ["../../licenses/fancy-canvas-LICENSE.txt"]],
]);
const additionalLicenses = await Promise.all([...additionalPackages].sort().map(async directory => {
  const files = await readdir(path.join(project, directory));
  const filenames = files.filter(name => /^(licen[sc]e|copying|notice)([._-]|$)/i.test(name)).sort();
  if (filenames.length) return [directory, filenames];
  if (directory.endsWith("/bs58")) return [directory, ["README.md"]];
  return [directory, []];
}));

const noticeInputs = [...bundledLicenses].map(([name, filenames]) => [path.join("node_modules", name), filenames]);
const notices = await Promise.all([...noticeInputs, ...additionalLicenses].map(async ([relativeDirectory, filenames]) => {
  const directory = path.join(project, relativeDirectory);
  const { name: packageName, version, license, repository } = JSON.parse(await readFile(path.join(directory, "package.json"), "utf8"));
  if (!filenames.length) {
    // Some registry tarballs declare an SPDX license in package.json without a separate license file.
    if (!license) throw new Error(`No license information found for ${packageName} ${version}`);
    const source = repository?.url ?? (typeof repository === "string" ? repository : undefined);
    return [`${packageName} ${version}`, [`Declared license: ${license}`, source].filter(Boolean).join("\n")];
  }
  const licenses = await Promise.all(filenames.map(async filename => {
    const text = await readFile(path.join(directory, filename), "utf8");
    // The bs58 4.0.1 tarball declares its license in its README.
    return (filename === "README.md" ? text.slice(text.lastIndexOf("\nLicense\n")) : text).trim();
  }));
  return [`${packageName} ${version}`, licenses.join("\n\n")];
}));
const uniqueNotices = new Map(notices);
products.set("THIRD_PARTY_NOTICES.txt", Array.from(uniqueNotices, ([packageVersion, license]) =>
  `${packageVersion}\n\n${license}`
).join("\n\n") + "\n");

for (const [file, source] of products) {
  const output = path.join(project, file);
  const expected = typeof source === "string" ? Buffer.from(source) : source;
  const current = await readFile(output).catch(error => {
    if (error.code !== "ENOENT") throw error;
    return undefined;
  });
  if (current?.equals(expected)) continue;
  if (check) {
    console.error(`${file} is out of date. Run npm run build.`);
    process.exitCode = 1;
  } else {
    await writeFile(output, expected);
    console.log(`Built ${file}`);
  }
}
