import { execFileSync } from "node:child_process";
import { readFile } from "node:fs/promises";

export async function buildIconAssets() {
  const artwork = await readFile(new URL("../icon/meridia.svg", import.meta.url), "utf8");
  const lockedArtwork = artwork.replace(/(<polygon\b[^>]*\bfill=")#[0-9a-f]{6}(")/i, "$1#a9b9ce$2");
  if (lockedArtwork === artwork) throw new Error("The Meridia icon must have a colored polygon.");

  const iconUri = "data:image/svg+xml," + encodeURIComponent(artwork.trim().replace(/>\s+</g, "><"));
  const assets = new Map([
    ["src/provider/wallet-icon.js", `// Generated from icon/meridia.svg.\nexport default ${JSON.stringify(iconUri)};\n`]
  ]);
  const inkscape = process.env.INKSCAPE ?? "inkscape";
  for (const size of [16, 32, 48, 128]) {
    for (const [suffix, svg] of [["", artwork], ["-locked", lockedArtwork]]) {
      try {
        const png = execFileSync(inkscape, [
          "--pipe", "--export-type=png", `--export-width=${size}`, "--export-filename=-"
        ], { input: svg, windowsHide: true });
        assets.set(`icon/${size}${suffix}.png`, png);
      } catch (error) {
        if (error.code !== "ENOENT") throw error;
        throw new Error("Inkscape is needed to build the extension icons. Add it to PATH or set INKSCAPE to its CLI path.", { cause: error });
      }
    }
  }
  return assets;
}
