import { t } from "../i18n/index.js";
import { startOwnedTimer } from "../runtime/owned-browser-effects.js";
import { batch, createEffect, createMemo, createSignal } from "../runtime/solid-reactivity.js";
import { chunk } from "../vendor/collection-utils.js";
import { requestReclaimQuote } from "./reclaim-api.js";

const requestMintLimit = 200;
const hardwareAccountLimit = 8;
const amountTooSmallCode = -10001;
const minQuoteAgeMs = 15000;
const maxQuoteAgeMs = 96 * 300;
const serverCacheAgeMs = 115000;

function sumLamports(quotes, field) {
  return quotes.reduce((total, quote) => total + BigInt(quote[field]), 0n).toString();
}

function sumUsd(quotes, field) {
  if (quotes.every(quote => quote[field] !== undefined)) return quotes.reduce((total, quote) => total + quote[field], 0);
}

function combineQuotes(quotes) {
  const expireAt = quotes.map(quote => quote.expireAt).sort((first, second) => Date.parse(first) - Date.parse(second)).at(0) ?? "";
  return {
    accounts: quotes.flatMap(quote => quote.accounts),
    transactions: quotes.flatMap(quote => quote.transactions),
    netLamportsReclaimed: sumLamports(quotes, "netLamportsReclaimed"),
    netReclaimedUsdAmount: sumUsd(quotes, "netReclaimedUsdAmount"),
    gasCostLamports: sumLamports(quotes, "gasCostLamports"),
    gasCostUsdAmount: sumUsd(quotes, "gasCostUsdAmount"),
    skippedMints: quotes.flatMap(quote => quote.skippedMints ?? []),
    expireAt,
  };
}

export function useReclaimQuote({ owner, mints, hardware }) {
  const [quote, setQuote] = createSignal(null);
  const [isRefreshing, setRefreshing] = createSignal(false);
  const [error, setError] = createSignal(null);
  const [quotedOwner, setQuotedOwner] = createSignal();
  const [approving, setApproving] = createSignal(false);
  const [expired, setExpired] = createSignal(false);
  const [quoteDeadline, setQuoteDeadline] = createSignal(0);
  const [cacheDeadline, setCacheDeadline] = createSignal(0);
  const canApprove = createMemo(() => !!quote() && !approving() && !expired() && !error() && quotedOwner() === owner());

  createEffect(() => {
    if (!quote() || approving()) return;
    startOwnedTimer(() => {
      setExpired(true);
      refresh();
    }, Math.max(0, quoteDeadline() - performance.now()), setTimeout);
  });

  function approve() {
    const current = quote();
    if (current && performance.now() >= quoteDeadline()) {
      setExpired(true);
      setError(t("Reclaim quote expired. Go back and review again."));
      return null;
    }
    if (!canApprove() || !current) return null;
    setApproving(true);
    return current;
  }

  async function refresh() {
    if (isRefreshing() || approving()) return;
    batch(() => {
      setRefreshing(true);
      setError(null);
    });

    try {
      const address = owner();
      if (!address) throw new Error("No wallet address found");
      const requestTime = Date.now();
      const startedAt = performance.now();
      const maxAccountsPerTransaction = hardware?.() ? hardwareAccountLimit : undefined;
      const batches = chunk(mints(), requestMintLimit);
      const responses = await Promise.all(batches.map(group => requestReclaimQuote({
        owner: address, mints: group, maxAccountsPerTransaction,
      })));
      if (approving()) return;
      if (owner() !== address) throw new Error("Wallet changed. Go back and review again.");

      const tooSmall = entry => entry.code === amountTooSmallCode;
      const quotes = responses.some(entry => !tooSmall(entry)) ? responses.filter(entry => !tooSmall(entry)) : responses;
      const failed = quotes.find(entry => entry.code !== 0 || entry.error);
      if (failed) throw new Error(failed.error || t("Failed to craft transaction"));
      if (quotes.some(entry => entry.accounts.length === 0)) throw new Error("Unable to confirm account actions. Please try again.");
      if (quotes.length === 0 || quotes.some(entry => entry.transactions.length === 0)) throw new Error("Failed to craft transaction");

      const combined = combineQuotes(quotes);
      combined.skippedMints.push(...batches.flatMap((group, index) => tooSmall(responses[index])
        ? group.map(mint => ({ mint, reason: "amount_too_small" })) : []));
      const expiration = Date.parse(combined.expireAt) - requestTime;
      const age = Number.isFinite(expiration) ? Math.min(Math.max(expiration, minQuoteAgeMs), maxQuoteAgeMs) : minQuoteAgeMs;
      const deadline = startedAt + age;
      if (performance.now() >= deadline) throw new Error("Reclaim quote expired. Please try again.");

      batch(() => {
        setQuote(combined);
        setQuotedOwner(address);
        setQuoteDeadline(deadline);
        setCacheDeadline(startedAt + serverCacheAgeMs);
        setExpired(false);
        setError(null);
      });
    } catch (reason) {
      if (approving()) {
        console.error("Reclaim refresh failed after approval", reason);
        return;
      }
      batch(() => {
        setQuote(null);
        setQuotedOwner(undefined);
        setError(reason instanceof Error ? reason.message : t("Failed to craft transaction"));
      });
    } finally {
      setRefreshing(false);
    }
  }

  return { quote, isRefreshing, error, canApprove, approve, refresh, cacheDeadline };
}
