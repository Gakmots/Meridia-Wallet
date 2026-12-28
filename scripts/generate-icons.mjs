import { icons as tabler } from "@iconify-json/tabler";
import { Resvg } from "@resvg/resvg-js";
import { readFile } from "node:fs/promises";

async function walletIcons() {
  const lines = ["// Generated from src/artwork/*.svg"];
  for (const name of ["orb", "solana", "solscan", "ledger", "trezor", "keystone"]) {
    const svg = await readFile(new URL(`../src/artwork/${name}.svg`, import.meta.url), "utf8");
    lines.push(`export const ${name} = ${JSON.stringify(svg.trim())};`);
  }
  return lines.join("\n") + "\n";
}

// Share Tabler's paths with the isolated ticker without bundling the icon collection.
function tickerPaths() {
  const paths = {};
  for (const name of ["rosette-discount-check", "shield-exclamation", "settings", "chevron-down", "copy"]) {
    const { body } = tabler.icons[name];
    paths[name] = [...body.matchAll(/<path\b[^>]*\bd="([^"]+)"/g)].map(match => match[1]);
    if (!paths[name].length) throw new Error(`Missing Tabler path for ${name}`);
  }
  return `// Generated from @iconify-json/tabler.\nexport const paths = ${JSON.stringify(paths)};\n`;
}

export async function buildIconAssets() {
  const [artwork, lockedArtwork] = await Promise.all([
    readFile(new URL("../icon/meridia.svg", import.meta.url), "utf8"),
    readFile(new URL("../icon/meridia-locked.svg", import.meta.url), "utf8"),
  ]);

  const iconUri = "data:image/svg+xml," + encodeURIComponent(artwork.trim().replace(/>\s+</g, "><"));
  const assets = new Map([
    ["src/ui/vendor/wallet-icons.js", await walletIcons()],
    ["src/content/ticker/icon-paths.js", tickerPaths()],
    ["src/provider/wallet-icon.js", `// Generated from icon/meridia.svg.\nexport default ${JSON.stringify(iconUri)};\n`]
  ]);
  for (const size of [16, 32, 48, 128]) {
    for (const [suffix, svg] of [["", artwork], ["-locked", lockedArtwork]]) {
      const renderer = new Resvg(svg, { fitTo: { mode: "width", value: size }, font: { loadSystemFonts: false } });
      assets.set(`icon/${size}${suffix}.png`, renderer.render().asPng());
    }
  }
  return assets;
}
