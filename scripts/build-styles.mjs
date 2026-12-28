import { readFile, readdir } from "node:fs/promises";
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

function preserveWalletUtilities(generated) {
  const childUtilities = [];
  for (const rule of [...generated.nodes]) {
    if (rule.type !== "rule" || !/^\.(?:space-[xy]-|divide-)/.test(rule.selector)) continue;
    const child = rule.nodes.find(node => node.selector === ":where(&>:not(:last-child))");
    if (!child) continue;
    // Keep the wallet's child selector specificity for spacing and dividers.
    const token = rule.selector.slice(1).replace(/\\(.)/g, "$1");
    childUtilities.push({
      order: token === "divide-dashed" ? 1 : 0,
      rule: child.clone({ selector: `${rule.selector} > :not(:last-child)` }),
    });
    rule.remove();
  }
  // Apply the dashed style after the solid default supplied by divider widths.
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

// The isolated ticker uses native buttons and checkboxes. Keep their nested
// states together, plus every theme variable reachable from those rules.
function tickerControls(css) {
  const sheet = postcss.parse(css);
  const native = sheet.nodes.find(rule => rule.params === "wa-native");
  if (!native?.nodes.some(rule => rule.selector?.startsWith("button,")) ||
      !native.nodes.some(rule => rule.selector?.startsWith("input[type=checkbox]"))) {
    throw new Error("Check Web Awesome native controls after updating the dependency");
  }
  for (const rule of [...native.nodes]) {
    if (!/^(\*,|strong,b|sub\b|img,|button,|input\[type=checkbox\]|label$|a:focus)/.test(rule.selector)) rule.remove();
  }
  for (const rule of [...sheet.nodes]) {
    if (rule.selector && !/\.popover|:host|:focus-visible/.test(rule.selector)) rule.remove();
  }

  const definitions = new Map();
  const used = new Set();
  function references(value) {
    for (const [, name] of value.matchAll(/var\(\s*(--[\w-]+)/g)) used.add(name);
  }
  sheet.walkDecls(({ prop, value }) => {
    if (!prop.startsWith("--")) return references(value);
    if (!definitions.has(prop)) definitions.set(prop, []);
    definitions.get(prop).push(value);
  });
  // Iteration over a Set includes dependencies discovered during the walk.
  for (const name of used) definitions.get(name)?.forEach(references);
  sheet.walkDecls(decl => {
    if (decl.prop.startsWith("--") && !used.has(decl.prop)) decl.remove();
  });
  sheet.walkRules(rule => { if (!rule.nodes.length) rule.remove(); });
  return sheet.toString();
}

async function walletTemplates() {
  const project = new URL("../../", styles);
  const pages = (await readdir(project)).filter(file => file.endsWith(".html"));
  const ui = new URL("src/ui/", project);
  const modules = (await readdir(ui, { recursive: true }))
    .map(file => file.replaceAll("\\", "/"))
    .filter(file => file.endsWith(".js") && !file.startsWith("vendor/") && !file.startsWith("i18n/"));
  const paths = [...pages, ...modules.map(file => "src/ui/" + file)].sort();
  const sources = await Promise.all(paths.map(file => readFile(new URL(file, project), "utf8")));
  // A Lit interpolation can follow a class immediately, e.g. z-0${suffix}.
  return sources.join("\n").replaceAll("${", " ${");
}

export async function buildStyleAssets(fontFiles) {
  const [templates, fontFaces, base, defaults, animations, pageDefaults] = await Promise.all([
    walletTemplates(),
    buildFontFaces(fontFiles),
    readStyle("base.css"),
    readStyle("utility-defaults.css"),
    readStyle("animations.css"),
    readStyle("page-defaults.css"),
  ]);
  const generator = await createGenerator(walletStyleConfig);
  const { css, matched } = await generator.generate(templates);
  const icons = new Set(templates.match(/\bi-tabler:[a-z0-9]+(?:-[a-z0-9]+)*/g));
  const missing = [...icons].filter(token => !matched.has(token));
  if (missing.length) throw new Error(`Unknown Tabler icons: ${missing.join(", ")}`);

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
  preserveWalletUtilities(utilities);

  const webAwesome = await build({
    entryPoints: ["src/styles/web-awesome.css"],
    bundle: true, write: false, minify: true,
  });
  return new Map([
    ["assets/web-awesome.css", webAwesome.outputFiles[0].text],
    ["assets/ticker.css", tickerControls(webAwesome.outputFiles[0].text)],
    ["assets/wallet-utilities.css", compile("wallet-utilities.css", utilities.toString())],
    ["assets/wallet-page.css", compile("wallet-page.css", `${animations}\n${pageDefaults}`)],
  ]);
}
