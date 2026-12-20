import { base58 } from "@scure/base";

const tokenPattern = /(?<symbol>\$[A-Za-z]{2,10}\b)|(?<address>\b[1-9A-HJ-NP-Za-km-z]{32,44}\b)/g;

function candidate({ symbol, address }) {
  if (symbol) return { kind: "symbol", query: symbol.slice(1).toUpperCase() };
  if (address) {
    try {
      if (base58.decode(address).length === 32) return { kind: "address", query: address };
    } catch {
      return null;
    }
  }
  return null;
}

export function findCandidates(text, limit) {
  const found = new Map();
  for (const { groups } of text.matchAll(tokenPattern)) {
    const match = candidate(groups);
    if (!match || found.has(match.query)) continue;
    found.set(match.query, match);
    if (found.size === limit) break;
  }
  return [...found.values()];
}

export function selectBadges(results, pinToMint = false) {
  const preferred = new Map();
  for (const entry of results) {
    const { checked, token } = entry.resolution;
    if (checked && token && (!preferred.has(token.id) || entry.candidate.kind === "address")) {
      preferred.set(token.id, entry);
    }
  }

  return results.flatMap(entry => {
    const { candidate, resolution } = entry;
    const { token } = resolution;
    if (!token || preferred.get(token.id) !== entry) return [];
    return [{
      ...candidate,
      label: candidate.kind === "address" || pinToMint ? token.symbol : candidate.query,
      ...(pinToMint && { mint: token.id }),
    }];
  });
}
