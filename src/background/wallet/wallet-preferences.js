import { AutoEarnAlarm } from "../auto-earn-alarm.js";
import { isAddress } from "../../shared/solana-kit.js";
import { AutoLockAlarm, WalletSettings } from "./setup.js";
import { walletEvents } from "../../shared/wallet-metrics.js";
import { WalletRoute } from "../../shared/wallet-routes.js";
import { TickerSitePatterns, isJupiterHost } from "../services/site-policy.js";
import { tickerSwapSellMint } from "./swap-tokens.js";
import { WalletMetrics } from "../services/transaction-risk-and-telemetry.js";
import { AddressScreening } from "../services/address-screening.js";
import {
  AccountBalanceCache, ApprovalWindowManager, EncryptedAccountStore, WalletEncryption,
} from "./account-and-request-state.js";
import { broadcastAccountChanged } from "../messaging/account-changes.js";
import { AutoEarnSettings, ConnectedSites } from "./settings-and-request-policy.js";
import { passphrases, walletMutationMutex } from "./operation-state.js";
import { getWalletState, listAccounts, toWalletStandardAccount } from "./wallet-access.js";

let accountSelectionRevision = 0;

export async function updateUserSettings(request) {
  switch (request.type) {
    case "setLedgerClearSign":
      if (typeof request.value !== "boolean") throw new Error("Invalid Ledger preference.");
      await WalletSettings.update({ ledgerClearSignEnabled: request.value });
      return {};

    case "setJupiterTelemetry":
      if (typeof request.value !== "boolean") throw new Error("Invalid telemetry preference.");
      await WalletSettings.update({ jupiterTelemetry: request.value });
      return {};

    case "setSelectedAccount":
      return walletMutationMutex.runExclusive(async () => {
        const [{ accounts }, connectedHosts] = await Promise.all([listAccounts(), ConnectedSites.list()]);
        const selectedIndex = accounts.findIndex(account => account.address === request.address);
        if (selectedIndex === -1) throw new Error("Failed to find account");

        const { previous } = await WalletSettings.update({ selectedAccountIdx: selectedIndex });
        ApprovalWindowManager.selectionChanged(request.address, request.approvalId);
        if (request.followSelected === true) void ApprovalWindowManager.notifyAccountListChanged(request.address);
        const previousAccount = accounts.at(previous.selectedAccountIdx);
        const selected = toWalletStandardAccount(accounts[selectedIndex], false);
        const jupiterAccounts = accounts.map(account => toWalletStandardAccount(account, true));
        const selectedForJupiter = jupiterAccounts[selectedIndex];
        const remaining = jupiterAccounts.filter(account => account.address !== selectedForJupiter.address);
        const revision = ++accountSelectionRevision;

        // Screening runs after the selection is committed. Later selections supersede pending notifications.
        void AddressScreening.screen([selected.address]).then(async flagged => {
          if (revision !== accountSelectionRevision) return;
          if (flagged) {
            await broadcastAccountChanged({ accounts: [] }, connectedHosts);
            return;
          }
          await Promise.all([
            broadcastAccountChanged({ accounts: [selectedForJupiter, ...remaining] }, connectedHosts.filter(host => host === "jup.ag")),
            broadcastAccountChanged({ accounts: [selectedForJupiter] }, connectedHosts.filter(host => host !== "jup.ag" && isJupiterHost(host))),
            broadcastAccountChanged({ accounts: [selected] }, connectedHosts.filter(host => !isJupiterHost(host))),
          ]);
        }).catch(error => console.error("Failed to broadcast the account change", error));

        if (previousAccount && previousAccount.address !== selected.address) {
          WalletMetrics.sendEvent(walletEvents.WALLET_SWITCHED, {
            previous: { address: previousAccount.address },
            current: { address: selected.address },
            view_mode: request.sourceViewMode,
          });
        }
        return {};
      });

    case "deleteAccount":
      return walletMutationMutex.runExclusive(async () => {
        const [{ accounts }, { selectedAccountIdx }] = await Promise.all([listAccounts(), WalletSettings.get()]);
        if (accounts.length === 1) throw new Error("Cannot delete last account");
        const deletedIndex = accounts.findIndex(account => account.address === request.address);
        if (deletedIndex === -1) throw new Error("Failed to find account to delete");
        passphrases.forget(request.address);
        await EncryptedAccountStore.delete(request.address);
        await Promise.all([
          AutoEarnSettings.remove(request.address),
          AccountBalanceCache.delete(request.address),
          AutoEarnAlarm.reset(),
        ]);
        if (deletedIndex < selectedAccountIdx) {
          await WalletSettings.update({ selectedAccountIdx: selectedAccountIdx - 1 });
        } else if (deletedIndex === selectedAccountIdx) {
          await WalletSettings.update({ selectedAccountIdx: 0 });
        }
        ApprovalWindowManager.notifyAccountListChanged();
        return {};
      });

    case "setAccountLabel":
      await EncryptedAccountStore.update(request.address, { label: request.label });
      ApprovalWindowManager.notifyAccountListChanged();
      return {};

    case "setAccountsOrder":
      return walletMutationMutex.runExclusive(async () => {
        const { selectedAccountIdx } = await WalletSettings.get();
        const { accounts } = await listAccounts();
        const selectedAddress = accounts[selectedAccountIdx].address;
        await EncryptedAccountStore.reorder(request.addresses);
        const nextIndex = request.addresses.indexOf(selectedAddress);
        await WalletSettings.update({ selectedAccountIdx: Math.max(nextIndex, 0) });
        ApprovalWindowManager.notifyAccountListChanged();
        return {};
      });

    case "setUiMode": {
      const { previous, current } = await ApprovalWindowManager.setUiMode(request.mode, request.windowId);
      recordSettingChange(request, previous, current);
      return {};
    }

    case "setLockDelayMinutes": {
      const { previous, current } = await WalletSettings.update({ lockDelayMinutes: request.delay });
      await AutoLockAlarm.reset();
      recordSettingChange(request, previous.lockDelayMinutes, current.lockDelayMinutes);
      return {};
    }

    case "setShowBalances":
      return updateTrackedSetting(request, "showBalances", request.showBalances);
    case "setExplorer":
      return updateTrackedSetting(request, "explorer", request.explorer);
    case "setPhantomCompat":
      return updateTrackedSetting(request, "phantomCompat", request.value);
    case "setHoldingsValueFilter":
      return updateTrackedSetting(request, "holdingsValueFilter", request.value);
    case "setTickerWidget":
      return updateTrackedSetting(request, "tickerWidget", request.value);
    case "setTickerSiteEnabled":
      if (!Object.keys(TickerSitePatterns).includes(request.site)) throw new Error("invalid ticker site");
      await setTickerSiteEnabled(request.site, request.enabled, request.sourceViewMode);
      return {};
  }
}

export function recordSettingChange({ type, sourceViewMode }, previous, current) {
  if (previous !== current) {
    WalletMetrics.sendEvent(walletEvents.SETTING_CHANGED, { key: type, previous, current, view_mode: sourceViewMode });
  }
}

export async function updateTrackedSetting(request, field, value) {
  const { previous, current } = await WalletSettings.update({ [field]: value });
  recordSettingChange(request, previous[field], current[field]);
  return {};
}

export async function setTickerSiteEnabled(site, enabled, sourceViewMode) {
  const { previous, current } = await WalletSettings.update(({ tickerDisabledSites }) => ({
    tickerDisabledSites: enabled ? tickerDisabledSites.filter(disabled => disabled !== site)
      : [...new Set([...tickerDisabledSites, site])],
  }));
  const wasEnabled = !previous.tickerDisabledSites.includes(site);
  const isEnabled = !current.tickerDisabledSites.includes(site);
  if (wasEnabled !== isEnabled) {
    WalletMetrics.sendEvent(walletEvents.SETTING_CHANGED, {
      key: "setTickerSiteEnabled", site, previous: wasEnabled, current: isEnabled, view_mode: sourceViewMode,
    });
  }
}

export async function updateTickerSettings(request, site) {
  if (typeof request.siteEnabled === "boolean") {
    await setTickerSiteEnabled(site, request.siteEnabled);
    return {};
  }
  if (typeof request.verifiedOnly !== "boolean") throw new Error("invalid ticker settings");
  const mode = request.verifiedOnly ? "verified" : "enable";
  const { previous, current } = await WalletSettings.update(({ tickerWidget }) =>
    tickerWidget === "disable" ? {} : { tickerWidget: mode }
  );
  if (previous.tickerWidget === "disable") throw new Error("ticker widget is disabled");
  if (previous.tickerWidget !== current.tickerWidget) {
    WalletMetrics.sendEvent(walletEvents.SETTING_CHANGED, {
      key: "setTickerWidget", previous: previous.tickerWidget, current: current.tickerWidget,
    });
  }
  return {};
}

export async function getUserSettings(_request) {
  const {
    id: _id,
    passwordSalt: _passwordSalt,
    selectedAccountIdx: _selectedAccountIndex,
    ...settings
  } = await WalletSettings.get();
  return { ...settings, ...await WalletEncryption.getPasskeySettings() };
}

export async function getMetricsIdentity(_request) {
  const {
    id
  } = await WalletSettings.get();
  return {
    id
  };
}

export async function openTickerWidget(request, sender) {
  const { mintAddress, source } = request;
  if (!isAddress(mintAddress)) return {};
  const search = new URLSearchParams({ sell: tickerSwapSellMint(mintAddress), buy: mintAddress, source });
  const { ok, surface } = await ApprovalWindowManager.createContextWindow(`${WalletRoute.SWAP}?${search}`, sender);
  try {
    const { state } = await getWalletState({});
    WalletMetrics.sendEvent(walletEvents.TICKER_WIDGET_WINDOW_RESULT, { ok, surface, mint: mintAddress, wallet_state: state });
  } catch (error) {
    console.error("Failed to record ticker widget window result", error);
  }
  return {};
}
