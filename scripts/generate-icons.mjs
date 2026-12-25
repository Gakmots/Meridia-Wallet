import { Resvg } from "@resvg/resvg-js";
import { readFile } from "node:fs/promises";

export async function buildIconAssets() {
  const [artwork, lockedArtwork] = await Promise.all([
    readFile(new URL("../icon/meridia.svg", import.meta.url), "utf8"),
    readFile(new URL("../icon/meridia-locked.svg", import.meta.url), "utf8"),
  ]);

  const iconUri = "data:image/svg+xml," + encodeURIComponent(artwork.trim().replace(/>\s+</g, "><"));
  const assets = new Map([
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
