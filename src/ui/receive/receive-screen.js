import { html, nothing } from "../vendor/lit-html.js";
import { createMemo, createSignal } from "../runtime/solid-reactivity.js";
import { legacyView } from "../runtime/legacy-view.js";
import { renderView } from "../runtime/render-view.js";
import { ApprovalButtons } from "../approvals/approval-controls.js";
import { createNetworkSelector } from "./network-selector.js";

const solana = { key: "solana", label: "Solana" };

function resolveNetwork(key, chains, walletAddress) {
  if (key === solana.key) {
    return { isNative: true, label: solana.label, address: walletAddress, unavailableChainName: null };
  }
  const chain = chains?.find(network => network.key === key || String(network.chainId) === key);
  return {
    isNative: false, chain, label: chain?.label ?? "Network",
    address: walletAddress ? chain?.depositAddress : undefined,
    unavailableChainName: chain ? chain.unavailableChainName : "This network",
  };
}

function networkConfirmation(label, approve) {
  return html`<div class="z-1 col-start-1 row-start-1 w-full max-w-78 min-w-0 self-center justify-self-center rounded-xl bg-zinc-900 p-4 ring-1 ring-zinc-700">
    <div class="mb-4 text-center font-semibold">Confirm deposit network</div>
    <div class="mb-4 grid grid-cols-[minmax(0,1fr)_16px_minmax(0,1fr)] items-center gap-2.5 text-center">
      <div class="min-w-0"><div class="mb-1 text-xs text-zinc-400">Send from</div><div class="text-sm font-medium break-words">${label}</div></div>
      <div class="i-tabler:arrow-right size-4 text-zinc-400"></div>
      <div><div class="mb-1 text-xs text-zinc-400">Receive on</div><div class="text-sm font-medium">Solana</div></div>
    </div>
    <div class="mb-4 text-center text-xs text-zinc-400">Only send to this address on <b>${label}</b>.</div>
    <button type="button" class="bg-primary-200 active:bg-primary-200/80 h-10.5 w-full cursor-pointer rounded-xl px-3 text-sm font-semibold text-zinc-950"
      @click=${approve}>Confirm ${label}</button>
    <div class="mt-3 text-center text-xs leading-snug text-yellow-400">Only send a listed token on ${label}. Other tokens or networks can result in permanent loss of funds.</div>
  </div>`;
}

function loadingAddress() {
  return html`<div class="flex flex-1 flex-col items-center">
    <div class="mt-8 size-40 animate-pulse rounded-2xl bg-zinc-800"></div>
    <div class="mt-8 h-4 w-48 animate-pulse rounded bg-zinc-800"></div>
    <div class="mt-4 h-12 w-64 animate-pulse rounded bg-zinc-800"></div>
  </div>`;
}

export function createReceiveScreen({
  PageHeader, ChainIcon, DepositDetails, Menu, receiveAddressCopied, useBack, useClipboardFeedback,
  useDepositAddresses, useDepositIcons, useDepositTokens, useMetrics, useSearchParams, useWallet,
}) {
  const NetworkSelector = createNetworkSelector({ Menu, ChainIcon });

  return function ReceiveScreen() {
    const back = useBack();
    const { copyToClipboard, showCheckmark } = useClipboardFeedback();
    const { sendEvent } = useMetrics();
    const { selectedAccount } = useWallet();
    const [search, setSearch] = useSearchParams();
    const requestedKey = () => typeof search.chain === "string" && search.chain ? search.chain : solana.key;
    const chains = useDepositAddresses(() => requestedKey() !== solana.key);
    const { query: icons } = useDepositIcons();
    const activeNetwork = createMemo(() => resolveNetwork(requestedKey(), chains.data?.depositChains, selectedAccount()?.address));
    const networkKey = () => activeNetwork().chain?.key ?? requestedKey();
    const iconUrl = key => icons.data?.icons[key] ?? null;
    const [confirmed, setConfirmed] = createSignal();
    const confirmationKey = createMemo(() =>
      JSON.stringify([selectedAccount()?.address, networkKey(), activeNetwork().address, activeNetwork().label]),
    );
    const revealed = () => activeNetwork().isNative || Boolean(activeNetwork().address && confirmed() === confirmationKey());
    const needsConfirmation = () => Boolean(activeNetwork().address && !revealed());
    const { query: tokenQuery } = useDepositTokens(() => activeNetwork().isNative || !revealed() ? undefined : activeNetwork().chain?.chainId);
    const tokens = createMemo(() => tokenQuery.data?.tokens ?? []);
    const token = createMemo(() => tokens().find(item => item.address === search.token)
      ?? tokens().find(item => item.isQuoteToken) ?? tokens()[0]);

    function selectNetwork(key) {
      if (key === networkKey()) return;
      setConfirmed(undefined);
      setSearch({ chain: key, token: undefined }, { replace: true });
    }
    function selectToken(address) {
      if (token()?.address !== address) setSearch({ token: address }, { replace: true });
    }
    function copyAddress() {
      const { address } = activeNetwork();
      if (!address || !revealed()) return;
      sendEvent(receiveAddressCopied, { chain: networkKey() });
      copyToClipboard(address);
    }

    const header = PageHeader({ title: "Receive Assets" });
    const availableNetworks = createMemo(() => [solana, ...(chains.data?.depositChains ?? [])]);
    const selector = NetworkSelector({
      get selectedKey() { return networkKey(); },
      get isNative() { return activeNetwork().isNative; },
      get networks() { return availableNetworks(); },
      get label() { return activeNetwork().label; },
      get isLoading() { return chains.isLoading; },
      get isError() { return chains.isError; },
      iconUrl, retry: () => chains.refetch(), select: selectNetwork,
    });
    const details = createMemo(() => activeNetwork().address ? DepositDetails({
      get address() { return activeNetwork().address; },
      get chain() { return activeNetwork().chain; },
      get chainIconUrl() { return iconUrl(networkKey()); },
      get token() { return token(); },
      get tokens() { return tokens(); },
      get tokensIncomplete() { return tokenQuery.isError || tokenQuery.data?.allChecksSucceeded === false; },
      get tokensLoading() { return tokenQuery.isLoading; },
      get isNative() { return activeNetwork().isNative; },
      get label() { return activeNetwork().label; },
      get revealed() { return revealed(); },
      showCheckmark, onSelectToken: selectToken, onCopy: copyAddress,
    }) : undefined);
    const buttons = ApprovalButtons({
      onApproveClick: copyAddress,
      onCancelClick: back,
      get approveTitle() { return showCheckmark() ? "Copied" : "Copy Address"; },
      cancelTitle: "Close",
      get isApproveDisabled() { return !activeNetwork().address || !revealed(); },
    });

    function addressContents() {
      const { address, isNative, unavailableChainName } = activeNetwork();
      if (!isNative && chains.isLoading) return loadingAddress();
      if (!isNative && !address && chains.isError) {
        return html`<div class="rounded-xl bg-red-900/15 px-4 py-3 text-sm text-red-400 ring-1 ring-red-800">Failed to fetch deposit address. Please try again.</div>`;
      }
      if (unavailableChainName) {
        return html`<div class="flex flex-1 flex-col items-center justify-center text-center">
          <div class="w-full rounded-xl bg-red-900/15 px-4 py-3 text-sm text-red-400 ring-1 ring-red-800">${unavailableChainName} is temporarily unavailable. Please try again later.</div>
        </div>`;
      }
      return legacyView(details());
    }

    const page = document.createElement("div");
    page.className = "flex flex-col space-y-3 p-4";
    return renderView(page, () => {
      const blocked = needsConfirmation();
      const obscured = blocked ? " pointer-events-none select-none blur-md opacity-40" : "";
      return html`
        <div class="flex justify-between pb-1">${header}${legacyView(selector)}</div>
        <div class="grid">
          <div class="col-start-1 row-start-1 flex flex-col space-y-2${obscured}" .inert=${blocked}>${addressContents()}</div>
          ${blocked ? networkConfirmation(activeNetwork().label, () => setConfirmed(confirmationKey())) : nothing}
        </div>
        ${buttons}`;
    });
  };
}
