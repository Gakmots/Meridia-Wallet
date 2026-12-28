import { batch, createMemo, createSignal, createStore, onCleanup } from "./solid-reactivity.js";
import { createFeatureContext } from "./feature-context.js";

export function createWalletSettingsState({ walletClient, defaults, supportsPasskey, focusTarget = window }) {
  const defaultSettings = {
    showBalances: defaults.showBalances,
    uiMode: defaults.uiMode,
    lockDelayMinutes: defaults.lockDelayMinutes,
    explorer: defaults.explorer,
    phantomCompat: defaults.phantomCompat,
    holdingsValueFilter: defaults.holdingsValueFilter,
    tickerWidget: defaults.tickerWidget,
    tickerDisabledSites: defaults.tickerDisabledSites,
    passkeyCredentialId: defaults.passkeyCredentialId,
    passkeyKdfSalt: defaults.passkeyKdfSalt,
    biometricSigning: false,
    jupiterTelemetry: false,
    ledgerClearSignEnabled: true,
  };

  const settingKeys = Object.keys(defaultSettings);
  return createFeatureContext("useSettings", () => {
    const [settings, setSettings] = createStore({ ...defaultSettings });
    const [isLoaded, setLoaded] = createSignal(false);
    const [localSelectedAddress, setLocalSelectedAddress] = createSignal();
    const [isPasskeySupported, setPasskeySupported] = createSignal(false);
    const isBiometricEnabled = createMemo(() => Boolean(settings.passkeyCredentialId && settings.passkeyKdfSalt));
    let requested = 0;
    let applied = 0;

    async function refresh() {
      const request = ++requested;
      const saved = await walletClient.getUserSettings();
      if (request < applied) return;
      applied = request;
      batch(() => {
        for (const key of settingKeys) {
          if (key in saved) setSettings(key, saved[key]);
        }
        setLoaded(true);
      });
    }

    async function updateUserSettings(update) {
      await walletClient.updateUserSettings(update);
      if (update.type === "setSelectedAccount") setLocalSelectedAddress(update.address);
      await refresh();
    }

    focusTarget.addEventListener("focus", refresh);
    onCleanup(() => focusTarget.removeEventListener("focus", refresh));
    void refresh();
    void (async () => setPasskeySupported(await supportsPasskey()))();

    return {
      settings, updateUserSettings, refresh, isLoaded, localSelectedAddress,
      setLocalSelectedAddress, isPasskeySupported, isBiometricEnabled,
    };
  });
}
