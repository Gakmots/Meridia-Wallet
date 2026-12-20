import { useQueryClient } from "../vendor/query.js";
import { wellKnownTokens } from "./token-constants.js";

const holdingsRefreshOffsets = [1000, 3000, 6000];
const positionsInitialDelay = 5000;
const positionsRefreshInterval = 10000;

async function waitUntil(time) {
  if (time > Date.now()) await new Promise(resolve => setTimeout(resolve, time - Date.now()));
}

function tokenBalances(portfolio) {
  return new Map(portfolio.tokens.map(token => [token.id, token.aggregateBalance?.rawAmount ?? token.rawAmount]));
}

function changedBalances(before, after) {
  return [...new Set([...before.keys(), ...after.keys()])].filter(mint => before.get(mint) !== after.get(mint));
}

function affectsKnownPositions(changedMints, positions, snapshots) {
  const positionMints = positions?.platforms.flatMap(platform =>
    platform.positions.flatMap(position => position.assets.map(asset => asset.mintAddress))) ?? [];
  const earnMints = snapshots.flatMap(snapshot => snapshot.tokens
    .filter(token => token.tags?.includes("jup-lend-earn")).map(token => token.id));
  const knownMints = new Set([...positionMints, ...earnMints]);
  knownMints.delete(wellKnownTokens.SOL.id);
  return changedMints.some(mint => knownMints.has(mint));
}

export async function invalidatePortfolio(client, address, { affectsPositions, mints }) {
  const started = Date.now();
  const holdingsKey = ["portfolio-holdings", address];
  const initial = client.getQueryData(holdingsKey);
  const initialBalances = initial && tokenBalances(initial);
  const changedMints = new Set();
  const snapshots = [];

  for (const offset of holdingsRefreshOffsets) {
    await waitUntil(started + offset);
    await client.invalidateQueries({ queryKey: holdingsKey, exact: true });
    const state = client.getQueryState(holdingsKey);
    if (state?.status === "error" && state.errorUpdatedAt >= started) {
      if (affectsPositions || snapshots.length) break;
      return;
    }
    if (!initialBalances) continue;
    const snapshot = client.getQueryData(holdingsKey);
    if (!snapshot) {
      if (affectsPositions) break;
      return;
    }
    const changed = changedBalances(initialBalances, tokenBalances(snapshot));
    if (changed.length) {
      changed.forEach(mint => changedMints.add(mint));
      snapshots.push(snapshot);
      if (mints.every(mint => changed.includes(mint))) break;
    }
  }

  const positionsKey = ["portfolio-positions", address];
  const active = client.getQueryCache().find({ queryKey: holdingsKey, exact: true })?.isActive();
  if (initial && active && !affectsPositions
    && (!snapshots.length || !affectsKnownPositions([...changedMints], client.getQueryData(positionsKey), [initial, ...snapshots]))) return;

  const lastUpdated = client.getQueryState(positionsKey)?.dataUpdatedAt ?? 0;
  let nextRefresh = Math.max(started + positionsInitialDelay, Date.now(), lastUpdated + positionsRefreshInterval);
  for (let attempt = 0; attempt < 2; attempt++) {
    await waitUntil(nextRefresh);
    await client.invalidateQueries({ queryKey: positionsKey, exact: true });
    const state = client.getQueryState(positionsKey);
    if (state?.status === "error" && state.errorUpdatedAt >= started) return;
    nextRefresh += positionsRefreshInterval;
  }
}

export function useInvalidatePortfolio() {
  const client = useQueryClient();
  return (address, options) => { void invalidatePortfolio(client, address, options); };
}
