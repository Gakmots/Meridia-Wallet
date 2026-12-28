import { t } from "../i18n/index.js";
import { isAddress as isSolanaAddress } from "../../shared/solana-kit.js";
import { isSupportedRecipientDomain } from "./recipient-domain.js";

// Lowercasing can expand a character. Map match boundaries back to the original label.
function matchRecipientLabel(label, query) {
  const index = label?.toLowerCase().indexOf(query) ?? -1;
  if (index < 0) return;
  function originalIndex(boundary) {
    let offset = 0;
    while (label.slice(0, offset).toLowerCase().length < boundary) offset++;
    return offset;
  }
  return { start: originalIndex(index), end: originalIndex(index + query.length) };
}

export function collectRecipientMatches({ input, recent, saved, wallets, selectedAddress, recentLimit }) {
  const query = input.toLowerCase();
  if (isSolanaAddress(input) || isSupportedRecipientDomain(query)) return [];
  const seen = new Set([selectedAddress]);
  const groups = [];

  function addGroup(title, entries, limit) {
    const rows = [];
    for (const { address, label } of entries) {
      if (rows.length === limit) break;
      if (seen.has(address)) continue;
      const labelMatch = query ? matchRecipientLabel(label, query) : undefined;
      if (!query || labelMatch) rows.push({ address, label, labelMatch });
    }
    if (!rows.length) return;
    for (const { address } of rows) seen.add(address);
    groups.push({ title, rows });
  }

  if (!query) addGroup(t("Recent"), recent, recentLimit);
  addGroup(t("Contacts"), saved);
  addGroup(t("Your wallets"), wallets.filter(wallet => wallet.type !== "readonly"));
  return groups;
}
