import { execFileSync } from "node:child_process";
import { readFile, writeFile } from "node:fs/promises";

const iconDirectory = new URL("../icon/", import.meta.url);
const providerFile = new URL("../src/provider/solana.js", import.meta.url);
const artwork = await readFile(new URL("meridia.svg", iconDirectory), "utf8");
const lockedArtwork = artwork.replace(/(<polygon\b[^>]*\bfill=")#[0-9a-f]{6}(")/i, "$1#a9b9ce$2");
if (lockedArtwork === artwork) throw new Error("The Meridia icon must have a colored polygon.");

const provider = await readFile(providerFile, "utf8");
const providerIconDeclaration = /^  const MERIDIA_WALLET_ICON = "[^"]*";$/m;
if (!providerIconDeclaration.test(provider)) throw new Error("Could not find the wallet provider icon.");
const svgDataUri = "data:image/svg+xml," + encodeURIComponent(artwork.trim().replace(/>\s+</g, "><"));
const updatedProvider = provider.replace(
  providerIconDeclaration,
  () => `  const MERIDIA_WALLET_ICON = ${JSON.stringify(svgDataUri)};`
);

const renderedIcons = [16, 32, 48, 128].flatMap(size =>
  [["", artwork], ["-locked", lockedArtwork]].map(([suffix, svg]) => ({
    path: new URL(`${size}${suffix}.png`, iconDirectory),
    png: execFileSync("inkscape", [
      "--pipe", "--export-type=png", `--export-width=${size}`, "--export-filename=-",
    ], { input: svg }),
  }))
);
await Promise.all([
  writeFile(providerFile, updatedProvider),
  ...renderedIcons.map(({ path, png }) => writeFile(path, png)),
]);
