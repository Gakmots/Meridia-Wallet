export const maxWalletNameGraphemes = 20;
export const maxAddressLabelGraphemes = 16;
export const maxLabelCodeUnits = 512;

export function walletNameKey(label) {
  return typeof label === "string" ? label.trim().normalize("NFC").toLowerCase() : "";
}

export const labelSegments = new Intl.Segmenter(undefined, { granularity: "grapheme" });
const joinCharacters = /[\p{Join_Control}\u{E0020}-\u{E007F}]/gu;
const controlCharacters = /[\p{Cc}\p{Cf}]/u;

export function countLabelGraphemes(label) {
  return [...labelSegments.segment(label.trim())].length;
}

export function validateLabel(label, maxGraphemes) {
  const text = typeof label === "string" ? label.trim() : "";
  if (text.length > maxLabelCodeUnits) return "tooLong";
  const displayText = text.replace(joinCharacters, "");
  if (!displayText.trim()) return "empty";
  if (controlCharacters.test(displayText)) return "unsafe";
  if (countLabelGraphemes(text) > maxGraphemes) return "tooLong";
}

export function walletNameError(label) {
  return {
    empty: "Wallet name can't be empty.",
    unsafe: "Wallet name has invalid characters.",
    tooLong: "Wallet name too long.",
  }[validateLabel(label, maxWalletNameGraphemes)];
}

export function indexedWalletLabel(label, index) {
  if (index === 0) return label;

  const suffix = ` (${index})`;
  let prefix = "";
  let count = 0;
  for (const { segment } of labelSegments.segment(label)) {
    if (count >= maxWalletNameGraphemes - suffix.length
      || prefix.length + segment.length > maxLabelCodeUnits - suffix.length) break;
    prefix += segment;
    count++;
  }
  return `${prefix.trimEnd()}${suffix}`.trimStart();
}
