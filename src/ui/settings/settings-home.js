import { html } from "../vendor/lit-html.js";
import { createComponent, createMemo } from "../runtime/solid-reactivity.js";
import { legacyView } from "../runtime/legacy-view.js";
import { WalletRoute } from "../wallet-routes.js";
import { analyticsTitle, lockOptions, renderSettingsPage } from "./settings-layout.js";

function preferenceStatus(enabled, label = enabled ? "Enabled" : "Disabled") {
  const icon = enabled ? "i-tabler:check text-green-400" : "i-tabler:x text-red-400";
  return html`<div class="flex items-center gap-0.5"><div class="ml--0.5 size-4 ${icon}"></div><div>${label}</div></div>`;
}

function settingsRow({ title, icon, activate, status, disabled }) {
  const interaction = disabled ? "" : " group hover:bg-zinc-800/75 hover:text-zinc-50 cursor-pointer";
  return html`<button type="button" ?disabled=${disabled}
    class="transition-100 flex h-14 w-full items-center gap-4 rounded-xl bg-zinc-900 px-4 text-zinc-300 disabled:cursor-not-allowed disabled:opacity-50${interaction}"
    @click=${activate}><div class="size-5 flex-none ${icon}"></div><div class="min-w-0 text-left">${title}</div><div class="mx--4 flex-1"></div>${status
      ? html`<div class="transition-100 rounded-md bg-zinc-800 px-2 py-1 text-sm shadow group-hover:translate-x-1 group-hover:bg-zinc-700/75">${status}</div>`
      : html`<div class="i-tabler:chevron-right transition-100 size-5 text-zinc-600 group-hover:translate-x-1 group-hover:text-zinc-50"></div>`}</button>`;
}

function settingsSection(title, rows) {
  return html`<div class="space-y-1"><h2 class="text-zinc-400">${title}</h2><div class="space-y-2">${rows.map(settingsRow)}</div></div>`;
}

export function createSettingsHome({
  PageHeader, feedbackUrl, manifestVersion, useAutoApproveConfig, useAutoEarnConfig, useBlockExplorer,
  useConnectedApps, useNavigate, useSettings, useWallet,
}) {
  return function SettingsScreen() {
    const navigate = useNavigate();
    const { selectedExplorer } = useBlockExplorer();
    const { settings, isPasskeySupported, isBiometricEnabled } = useSettings();
    const { selectedAccount } = useWallet();
    const connectedApps = useConnectedApps();
    const accountAddress = createMemo(() => selectedAccount()?.address);
    const autoEarn = useAutoEarnConfig(accountAddress);
    const { query: autoApprove } = useAutoApproveConfig();
    const explorerIcon = createMemo(() => createComponent(selectedExplorer().Icon, { class: "size-3" }));
    const go = route => () => navigate(route);

    return renderSettingsPage(PageHeader, "Manage Settings", header => {
      const autoEarnTokens = Object.keys(autoEarn.data?.config?.tokenConfigs ?? {}).length;
      const autoApproveProviders = [
        autoApprove.data?.jupiterAutoApprove && "Jup",
        autoApprove.data?.meteoraAutoApprove && "Met",
        autoApprove.data?.orbAutoApprove && "Orb",
      ].filter(Boolean);
      const biometricEnabled = isBiometricEnabled();
      const biometricSupported = isPasskeySupported();
      const connectedCount = connectedApps.data?.domains.length;
      return html`${header}<div class="space-y-3">
        ${settingsSection("Preferences", [
          {
            title: "Auto Earn", icon: "i-tabler:pig-money", activate: go(WalletRoute.SETTINGS_AUTO_EARN),
            status: preferenceStatus(autoEarnTokens > 0,
              autoEarnTokens === 0 ? "Disabled" : `${autoEarnTokens} ${autoEarnTokens === 1 ? "token" : "tokens"}`),
          },
          {
            title: "Auto Approve", icon: "i-tabler:checkup-list", activate: go(WalletRoute.SETTINGS_AUTO_APPROVE),
            status: preferenceStatus(autoApproveProviders.length > 0, autoApproveProviders.join("/") || "Disabled"),
          },
          {
            title: "Block Explorer", icon: "i-tabler:blocks", activate: go(WalletRoute.SETTINGS_BLOCK_EXPLORER),
            status: html`<div class="flex items-center gap-1">${legacyView(explorerIcon())}<div>${selectedExplorer().name}</div></div>`,
          },
          {
            title: "Connect as Phantom", icon: "i-tabler:ghost-3", activate: go(WalletRoute.SETTINGS_PHANTOM_COMPAT),
            status: preferenceStatus(settings.phantomCompat),
          },
          {
            title: "Ticker Widget", icon: "i-tabler:currency-dollar", activate: go(WalletRoute.SETTINGS_TICKER_WIDGET),
            status: settings.tickerWidget === "disable" ? preferenceStatus(false) : undefined,
          },
          {
            title: analyticsTitle, icon: "i-tabler:chart-bar", activate: go(WalletRoute.SETTINGS_JUPITER_ANALYTICS),
            status: preferenceStatus(settings.jupiterTelemetry),
          },
        ])}
        ${settingsSection("Security", [
          {
            title: "Biometric Unlock", icon: "i-tabler:fingerprint", activate: go(WalletRoute.SETTINGS_PASSKEY),
            status: preferenceStatus(biometricEnabled, biometricEnabled ? "Enabled" : biometricSupported ? "Disabled" : "Unsupported"),
            disabled: !biometricSupported && !biometricEnabled,
          },
          {
            title: "Verify Every Signature", icon: "i-tabler:fingerprint", activate: go(WalletRoute.SETTINGS_BIOMETRIC_SIGNING),
            status: preferenceStatus(settings.biometricSigning === true),
          },
          { title: "Change Password", icon: "i-tabler:password-user", activate: go(WalletRoute.SETTINGS_CHANGE_PASSWORD) },
          {
            title: "Auto Lock Time", icon: "i-tabler:lock-cog", activate: go(WalletRoute.SETTINGS_AUTO_LOCK),
            status: lockOptions.find(({ value }) => value === settings.lockDelayMinutes)?.label,
          },
          {
            title: "Connected Apps", icon: "i-tabler:layers-linked", activate: go(WalletRoute.SETTINGS_CONNECTED_APPS),
            status: connectedCount,
          },
          { title: "Reset Wallet", icon: "i-tabler:trash", activate: go(WalletRoute.SETTINGS_RESET_WALLET) },
          { title: "Address Book", icon: "i-tabler:address-book", activate: go(WalletRoute.ADDRESS_BOOK) },
        ])}
        ${settingsSection("Support", [
          {
            title: "Feedback", icon: "i-tabler:pencil-heart",
            activate: () => window.open(feedbackUrl(), "_blank", "noopener,noreferrer"),
          },
          { title: "What's New", icon: "i-tabler:sparkles", activate: go(WalletRoute.SETTINGS_CHANGELOG), status: `v${manifestVersion()}` },
        ])}
      </div>`;
    });
  };
}
