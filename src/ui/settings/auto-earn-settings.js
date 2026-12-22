import { html, nothing, repeat } from "../vendor/lit-html.js";
import { createComponent, createMemo, createSignal, For } from "../runtime/solid-reactivity.js";
import { renderSettingsPage } from "./settings-layout.js";
import { ApprovalButtons } from "../approvals/approval-controls.js";
import { createAutoEarnTokenCard } from "./auto-earn-token.js";

export function createAutoEarnSettings({
  PageHeader, NumberInput, TokenIcon, WalletClient, nativeToken, defaultReserveAmount, minimumReserve,
  faqUrl, manageDepositsUrl, useAmounts, useBack, useQuery, useSettings, useTokenPortfolio, useWallet, fetchLendMarkets,
}) {
  const TokenCard = createAutoEarnTokenCard({ NumberInput, TokenIcon });

  function useAutoEarnConfig(address) {
    return useQuery(() => ({
      queryKey: ["auto-earn-settings", address()],
      queryFn: () => WalletClient.getAutoEarnSettings({ address: address() }),
      enabled: Boolean(address()),
      staleTime: 30_000,
    }));
  }

  function minimumThreshold(mint, reserve) {
    if (mint !== nativeToken.id) return 10;
    const reserveNumber = Number(reserve);
    const defaultThreshold = 0.1;
    return reserveNumber >= minimumReserve
      ? Number((reserveNumber + defaultThreshold - minimumReserve).toFixed(nativeToken.decimals))
      : defaultThreshold;
  }

  function AutoEarnSettingsScreen() {
    const { selectedAccount } = useWallet();
    const { settings } = useSettings();
    const paused = () => settings.biometricSigning === true;
    const address = createMemo(() => selectedAccount()?.address);
    const config = useAutoEarnConfig(address);
    const portfolio = useTokenPortfolio();
    const back = useBack();
    const { toChainAmount, fromChainAmount } = useAmounts();
    const [saveError, setSaveError] = createSignal(null);
    const [saving, setSaving] = createSignal(false);
    const [riskOverride, setRiskOverride] = createSignal();
    const [draft, setDraft] = createSignal(null);
    const markets = useQuery(() => ({ queryKey: ["lend-markets"], queryFn: fetchLendMarkets, staleTime: 60_000 }));
    const eligible = () => {
      const account = selectedAccount();
      return Boolean(account && !account.requiresPassphrase && ["mnemonic", "standalone"].includes(account.type));
    };
    const riskAccepted = () => riskOverride() ?? config.data?.riskAccepted ?? false;
    const tokenConfigs = () => draft() ?? config.data?.config?.tokenConfigs ?? {};
    const loading = () => portfolio.isLoading || config.isLoading || markets.isLoading;
    const tokens = createMemo(() => {
      const holdings = new Map((portfolio.data?.tokens ?? []).map(token => [token.id, token]));
      return (markets.data ?? []).map(({ mint, symbol, totalApy, logoUrl, decimals }) => ({
        mint, symbol, totalApy, decimals, icon: holdings.get(mint)?.icon ?? logoUrl,
      }));
    });

    const native = token => token.mint === nativeToken.id;
    const enabled = token => token.mint in tokenConfigs();
    const reserve = token => native(token)
      ? fromChainAmount(tokenConfigs()[token.mint]?.reserveAmount ?? defaultReserveAmount, token.decimals) : "";
    const minimum = token => minimumThreshold(token.mint, reserve(token));
    const threshold = token => enabled(token)
      ? fromChainAmount(tokenConfigs()[token.mint].thresholdAmount, token.decimals) : String(minimum(token));

    function toggle(token, checked) {
      const configs = { ...tokenConfigs() };
      if (checked) configs[token.mint] = { thresholdAmount: toChainAmount(String(minimum(token)), token.decimals) };
      else delete configs[token.mint];
      setDraft(configs);
    }

    function editAmount(token, field, value) {
      const configs = tokenConfigs();
      setDraft({
        ...configs,
        [token.mint]: { ...configs[token.mint], [field]: toChainAmount(value, token.decimals) },
      });
    }

    function errors(token) {
      const amount = Number(threshold(token));
      const lowerBound = minimum(token);
      return {
        threshold: Number.isNaN(amount) || amount <= 0 ? "Enter a valid amount" : amount < lowerBound ? `Minimum ${lowerBound} ${token.symbol}` : null,
        reserve: native(token) && !(Number(reserve(token)) >= minimumReserve) ? `Minimum ${minimumReserve} ${token.symbol}` : null,
      };
    }

    function changed() {
      const saved = config.data?.config?.tokenConfigs ?? {};
      const edited = tokenConfigs();
      const mints = Object.keys(edited);
      return Object.keys(saved).length !== mints.length || mints.some(mint =>
        saved[mint]?.thresholdAmount !== edited[mint].thresholdAmount || saved[mint]?.reserveAmount !== edited[mint].reserveAmount,
      );
    }

    const invalid = () => tokens().some(token => {
      if (!enabled(token)) return false;
      const { threshold, reserve } = errors(token);
      return Boolean(threshold || reserve);
    });
    const saveDisabled = () => paused() || !riskAccepted() || !changed() || invalid();
    async function save(event) {
      event.preventDefault();
      const walletAddress = address();
      if (!walletAddress || saving() || saveDisabled()) return;
      setSaveError(null);
      setSaving(true);
      try {
        await WalletClient.upsertAutoEarnSettings({
          address: walletAddress, riskAccepted: riskAccepted(), config: { tokenConfigs: tokenConfigs() },
        });
        await config.refetch();
        back();
      } catch (error) {
        setSaveError(error instanceof Error ? error.message : "Failed to save");
      } finally {
        setSaving(false);
      }
    }

    async function acceptRisk(event) {
      const walletAddress = address();
      if (!walletAddress || !event.currentTarget.checked) return;
      setRiskOverride(true);
      await WalletClient.upsertAutoEarnSettings({ address: walletAddress, riskAccepted: true });
      await config.refetch();
    }

    const rowTokens = createMemo(() => paused() || loading() || !eligible() ? [] : tokens());
    const cards = createComponent(For, {
      get each() { return rowTokens(); },
      children: token => TokenCard({
        token, isNative: native(token), minimumReserve,
        get riskAccepted() { return riskAccepted(); },
        get enabled() { return enabled(token); },
        get threshold() { return threshold(token); },
        get minimumThreshold() { return minimum(token); },
        get reserve() { return reserve(token); },
        get errors() { return errors(token); },
        onToggle: enabled => toggle(token, enabled),
        onThresholdChange: value => editAmount(token, "thresholdAmount", value),
        onReserveChange: value => editAmount(token, "reserveAmount", value),
      }),
    });
    const buttons = ApprovalButtons({
      onCancelClick: back, onApproveClick: () => {}, approveTitle: "Save",
      get isApproveLoading() { return saving(); },
      get isApproveDisabled() { return saveDisabled(); },
    });

    function stateMessage(icon, text) {
      return html`<div class="space-y-3 rounded-xl bg-zinc-900 p-6 text-center">
        <div class="${icon} mx-auto size-8 text-zinc-600"></div><div class="leading-tight text-zinc-400">${text}</div>
      </div>`;
    }
    function marketChoices() {
      if (paused()) return stateMessage("i-tabler:lock", "Auto Earn is paused while Verify Every Signature is enabled.");
      if (loading()) return html`<div class="space-y-2">${[1, 2, 3].map(() => html`<div class="h-16 animate-pulse rounded-xl bg-zinc-900"></div>`)}</div>`;
      if (!eligible()) return stateMessage("i-tabler:lock", "Auto Earn requires a software wallet without a BIP-39 passphrase.");
      if (!tokens().length) return stateMessage("i-tabler:arrows-down", "No tokens are currently supported for Auto Earn.");
      return html`${!riskAccepted() ? html`
        <label class="group flex cursor-pointer items-start gap-2.5 rounded-xl bg-yellow-900/15 px-4 py-3 text-sm text-yellow-400 ring-1 ring-yellow-800 has-[input:focus-visible]:ring-yellow-400">
          <input type="checkbox" class="sr-only" @change=${acceptRisk}>
          <div class="transition-100 i-tabler:square size-4 flex-none bg-yellow-400/70 group-hover:bg-yellow-400"></div>
          <span class="leading-tight">I understand the risks of automatically depositing into Jupiter Lend.
            <a target="_blank" class="transition-100 font-medium underline underline-offset-2 hover:text-yellow-300"
              href=${faqUrl} @click=${event => event.stopPropagation()}>Learn more</a>
          </span>
        </label>` : nothing}
        <div class="space-y-2">${repeat(cards(), card => card, card => card)}</div>`;
    }

    return renderSettingsPage(PageHeader, "Auto Earn", header => html`${header}
      <form class="space-y-4" @submit=${save}>
        <div class="leading-tight text-zinc-300">Automatically deposit your token balances into Jupiter Lend's Earning Vaults once each balance exceeds its threshold. This is checked hourly.</div>
        ${marketChoices()}
        ${saveError() ? html`<div class="rounded-xl bg-red-400/10 p-3 text-sm text-red-400">${saveError()}</div>` : nothing}
        <button type="button" class="transition-100 flex h-10.5 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-zinc-900 font-medium text-zinc-300 hover:bg-zinc-800/75 hover:text-zinc-100"
          @click=${() => window.open(manageDepositsUrl(), "_blank")}><div class="i-tabler:external-link size-4"></div>Manage Deposits on Jupiter</button>
        ${buttons}
      </form>`);
  }

  return { AutoEarnSettingsScreen, useAutoEarnConfig };
}
