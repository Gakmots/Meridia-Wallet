import { readFile } from "node:fs/promises";
import { build } from "esbuild";
import { createGenerator } from "@unocss/core";
import { transform } from "lightningcss";
import postcss from "postcss";
import { walletStyleConfig } from "../src/styles/uno.config.mjs";

const styles = new URL("../src/styles/", import.meta.url);
const readStyle = name => readFile(new URL(name, styles), "utf8");

function compile(filename, css) {
  const { code } = transform({ filename, code: Buffer.from(css), minify: true });
  return `/* Generated from src/styles/. */\n${code.toString()}\n`;
}

async function buildFontFaces(fontFiles) {
  const fontCss = await readFile(new URL(import.meta.resolve("@fontsource-variable/inter/wght.css")), "utf8");
  const assetUrls = new Map(Object.entries(fontFiles).map(([output, file]) => [file, `/${output}`]));
  const faces = postcss.parse(fontCss);
  faces.walkComments(comment => comment.remove());
  faces.walkDecls("src", source => {
    source.value = source.value.replace(/url\(\.\/files\/([^)]+)\)/, (_match, file) => {
      const url = assetUrls.get(file);
      if (!url) throw new Error(`No extension asset for Inter font ${file}`);
      return `url(${url})`;
    });
  });
  faces.walkDecls("font-family", declaration => {
    declaration.value = "Inter Variable";
  });
  return faces.toString();
}

function matchIconEncoding(value) {
  const prefix = 'url("data:image/svg+xml;utf8,';
  const svg = decodeURIComponent(value.slice(prefix.length, -2))
    .replace(" color='inherit'", "")
    .replace("<path d='M0 0h24v24H0z' stroke='none'/>", "");
  return prefix + svg.replace(/[%#<>"\\\r\n]/g, character => encodeURIComponent(character)) + '")';
}

function preserveWalletUtilities(generated, tokens) {
  const catalogueOrder = new Map([...tokens].map((token, index) => [token, index]));
  const childUtilities = [];
  for (const rule of [...generated.nodes]) {
    if (rule.type !== "rule" || !/^\.(?:space-[xy]-|divide-)/.test(rule.selector)) continue;
    const child = rule.nodes.find(node => node.selector === ":where(&>:not(:last-child))");
    if (!child) continue;
    // Keep the wallet's child selector specificity for spacing and dividers.
    const token = rule.selector.slice(1).replace(/\\(.)/g, "$1");
    childUtilities.push({
      order: catalogueOrder.get(token),
      rule: child.clone({ selector: `${rule.selector} > :not(:last-child)` }),
    });
    rule.remove();
  }
  // Follow catalogue order so divider styles can override the style set by divider widths.
  const reducedMotion = generated.nodes.find(node => node.name === "media" && node.params.includes("prefers-reduced-motion"));
  if (!reducedMotion) throw new Error("UnoCSS did not generate the wallet's reduced-motion rules");
  for (const { rule } of childUtilities.sort((first, second) => first.order - second.order)) {
    generated.insertBefore(reducedMotion, rule);
  }
  generated.walkAtRules("supports", rule => {
    if (rule.params.startsWith("(color: color-mix(in lab,")) {
      rule.params = "(color:color-mix(in lab,red,red))";
    }
  });
  generated.walkDecls("--un-icon", declaration => {
    declaration.value = matchIconEncoding(declaration.value);
  });
  generated.walkDecls("font-variant-numeric", declaration => {
    if (declaration.parent.selector === ".tabular-nums") {
      declaration.value = declaration.value.replace(/,\)/g, ")");
    }
  });
  // The alpha in this class is fixed at 20%, even if another class sets shadow opacity.
  generated.walkDecls("--un-shadow-color", declaration => {
    if (declaration.parent.selector === ".shadow-primary-200\\/20") {
      declaration.value = declaration.value.replace(
        /^color-mix\(in oklab,\s*(color-mix\(.+\))\s+var\(--un-shadow-opacity\),\s*transparent\)$/,
        "$1",
      );
    }
  });
}

export async function buildStyleAssets(fontFiles) {
  const [catalogue, fontFaces, base, defaults, animations, pageDefaults] = await Promise.all([
    readStyle("utility-classes.txt"),
    buildFontFaces(fontFiles),
    readStyle("base.css"),
    readStyle("utility-defaults.css"),
    readStyle("animations.css"),
    readStyle("page-defaults.css"),
  ]);
  const tokens = new Set(catalogue.split(/\r?\n/).filter(line => !line.startsWith("#"))
    .flatMap(line => line.trim().split(/\s+/)).filter(Boolean));
  const generator = await createGenerator(walletStyleConfig);
  const { css, matched } = await generator.generate(tokens);
  const missing = [...tokens].filter(token => !matched.has(token));
  if (missing.length) throw new Error(`UnoCSS could not resolve: ${missing.join(", ")}`);

  // WA components use --spacing for their own padding. Utility lengths must
  // keep the same scale in light DOM, including children assigned to slots.
  const utilities = postcss.parse(css.replace(/--spacing\b/g, "--wallet-unit"));
  // Use the wallet's own initial values in the generated @property fallback position.
  const propertyFallback = utilities.nodes.find(node => node.name === "supports" && node.params.includes("-webkit-hyphens"));
  const theme = utilities.nodes.find(node => node.type === "rule" && /:root\s*,\s*:host/.test(node.selector));
  if (!propertyFallback || !theme) throw new Error("Unexpected UnoCSS preflight output");
  theme.append(
    { prop: "--default-font-family", value: "var(--font-sans)" },
    { prop: "--default-monoFont-family", value: "var(--font-mono)" },
  );
  propertyFallback.replaceWith(postcss.parse(defaults));
  utilities.insertAfter(theme, postcss.parse(base));
  utilities.prepend(postcss.parse(fontFaces));
  preserveWalletUtilities(utilities, tokens);

  const webAwesome = await build({
    entryPoints: ["src/styles/web-awesome.css"],
    bundle: true, write: false, minify: true,
  });
  return new Map([
    ["assets/web-awesome.css", webAwesome.outputFiles[0].text],
    ["assets/wallet-utilities.css", compile("wallet-utilities.css", utilities.toString())],
    ["assets/wallet-page.css", compile("wallet-page.css", `${animations}\n${pageDefaults}`)],
  ]);
}
