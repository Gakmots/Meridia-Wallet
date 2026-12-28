import { t } from "../i18n/index.js";
import { isAddress } from "../../shared/solana-kit.js";
import { createEffect, createSignal, getOwner, on, onCleanup } from "../runtime/solid-reactivity.js";
import { useQuery } from "../vendor/query.js";

const suffixes = [".sns", ".sol", ".skr"];
const inputDelayMs = 300;
const staleTime = 30 * 60 * 1000;

export function isSupportedRecipientDomain(value) {
  return suffixes.some(suffix => value.endsWith(suffix) && value.length > suffix.length);
}

export function createDomainResolution(searchApi) {
  return function useDomainResolution(readInput) {
    const [domain, setDomain] = createSignal("");
    let lookupTimer;
    const cancelLookup = () => clearTimeout(lookupTimer);
    if (getOwner()) onCleanup(cancelLookup);

    createEffect(on(readInput, input => {
      const normalized = input.trim().toLowerCase();
      cancelLookup();
      if (normalized === domain()) return;
      setDomain("");
      if (isSupportedRecipientDomain(normalized)) {
        lookupTimer = setTimeout(() => setDomain(normalized), inputDelayMs);
      }
    }));

    return {
      query: useQuery(() => ({
        queryKey: ["domain-resolve", domain()],
        queryFn: async () => (await searchApi.resolveDomain(domain())).address,
        enabled: () => isSupportedRecipientDomain(domain()),
        staleTime,
        retry: false,
      })),
    };
  };
}

export function recipientError({ recipient, address, isDomainLoading, isDomainError, isTouched, isToken }) {
  if (!recipient || isDomainLoading) return;
  if (isDomainError) return isTouched ? t("Recipient domain is not a valid domain.") : undefined;
  if (!isAddress(address)) {
    if (isTouched && !isSupportedRecipientDomain(recipient.toLowerCase())) return t("Recipient address is not a valid Solana address.");
    return;
  }
  if (isToken) return t("Recipient address is a token, sending is blocked as it will incur permanent loss of funds!");
}

export function isValidRecipient({ address, isDomainError, isToken }) {
  return !isDomainError && isAddress(address) && !isToken;
}
