import { useAppearanceRows } from "./appearance.js";
import { t } from "../i18n/index.js";
import { ledgerSigningControl } from "../hardware/clear-signing.js";
import { html, nothing } from "../vendor/lit-html.js";
import { createComponent, createMemo } from "../runtime/solid-reactivity.js";
import { resolveView } from "../runtime/render-view.js";
import { WalletRoute } from "../wallet-routes.js";
import { analyticsTitle, lockOptions, renderSettingsPage } from "./settings-layout.js";

function preferenceStatus(enabled, label = enabled ? t("Enabled") : t("Disabled")) {
  const icon = enabled ? "i-tabler:check text-green-400" : "i-tabler:x text-red-400";
  return html`<div class="flex items-center gap-0.5"><div class="ml--0.5 size-4 ${icon}"></div><div>${label}</div></div>`;
}

function settingsRow({ title, icon, activate, status, disabled }) {
  return html`<wa-button appearance="filled" class="settings-row" ?disabled=${disabled} @click=${activate}>
    <span class="size-5 flex-none ${icon}"></span>
    <span class="min-w-0 flex-1">${title}</span>
    ${status
      ? html`<span><wa-badge appearance="filled">${status}</wa-badge></span>`
      : html`<span class="i-tabler:chevron-right size-5 text-zinc-500"></span>`}
  </wa-button>`;
}

function settingsSection(title, rows) {
  return html`<div class="space-y-1"><h2 class="text-zinc-400">${title}</h2><div class="space-y-2">${rows.map(settingsRow)}</div></div>`;
}

export function createSettingsHome({
  PageHeader, feedbackUrl, manifestVersion, useAutoApproveConfig, useAutoEarnConfig, useBlockExplorer,
  useConnectedApps, useModal, useNavigate, useSettings, useWallet,
}) {
  return function SettingsScreen() {
    const navigate = useNavigate();
    const appearanceRows = useAppearanceRows(navigate);
    const { selectedExplorer } = useBlockExplorer();
    const { settings, updateUserSettings, isPasskeySupported, isBiometricEnabled } = useSettings();
    const { selectedAccount, accounts } = useWallet();
    const modal = useModal();
    const ledgerSettings = createMemo(() => accounts().some(account => account.type === "ledger")
      ? ledgerSigningControl({
        enabled: () => settings.ledgerClearSignEnabled !== false,
        change: value => updateUserSettings({ type: "setLedgerClearSign", value }), modal,
      }) : nothing);
    const connectedApps = useConnectedApps();
    const accountAddress = createMemo(() => selectedAccount()?.address);
    const autoEarn = useAutoEarnConfig(accountAddress);
    const { query: autoApprove } = useAutoApproveConfig();
    const explorerIcon = createMemo(() => createComponent(selectedExplorer().Icon, { class: "size-3" }));
    const go = route => () => navigate(route);

    return renderSettingsPage(PageHeader, t("Manage Settings"), header => {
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
        ${settingsSection(t("Preferences"), [
          ...appearanceRows(),
          {
            title: t("Auto Earn"), icon: "i-tabler:pig-money", activate: go(WalletRoute.SETTINGS_AUTO_EARN),
            status: preferenceStatus(autoEarnTokens > 0,
              autoEarnTokens === 0 ? t("Disabled") : `${autoEarnTokens} ${autoEarnTokens === 1 ? t("token") : t("tokens")}`),
          },
          {
            title: t("Auto Approve"), icon: "i-tabler:checkup-list", activate: go(WalletRoute.SETTINGS_AUTO_APPROVE),
            status: preferenceStatus(autoApproveProviders.length > 0, autoApproveProviders.join("/") || t("Disabled")),
          },
          {
            title: t("Block Explorer"), icon: "i-tabler:blocks", activate: go(WalletRoute.SETTINGS_BLOCK_EXPLORER),
            status: html`<div class="flex items-center gap-1">${resolveView(explorerIcon())}<div>${selectedExplorer().name}</div></div>`,
          },
          {
            title: t("Connect as Phantom"), icon: "i-tabler:ghost-3", activate: go(WalletRoute.SETTINGS_PHANTOM_COMPAT),
            status: preferenceStatus(settings.phantomCompat),
          },
          {
            title: t("Ticker Widget"), icon: "i-tabler:currency-dollar", activate: go(WalletRoute.SETTINGS_TICKER_WIDGET),
            status: settings.tickerWidget === "disable" ? preferenceStatus(false) : undefined,
          },
          {
            title: analyticsTitle, icon: "i-tabler:chart-bar", activate: go(WalletRoute.SETTINGS_JUPITER_ANALYTICS),
            status: preferenceStatus(settings.jupiterTelemetry),
          },
        ])}
        ${settingsSection(t("Security"), [
          {
            title: t("Biometric Unlock"), icon: "i-tabler:fingerprint", activate: go(WalletRoute.SETTINGS_PASSKEY),
            status: preferenceStatus(biometricEnabled, biometricEnabled ? t("Enabled") : biometricSupported ? t("Disabled") : t("Unsupported")),
            disabled: !biometricSupported && !biometricEnabled,
          },
          {
            title: t("Verify Every Signature"), icon: "i-tabler:fingerprint", activate: go(WalletRoute.SETTINGS_BIOMETRIC_SIGNING),
            status: preferenceStatus(settings.biometricSigning === true),
          },
          { title: t("Change Password"), icon: "i-tabler:password-user", activate: go(WalletRoute.SETTINGS_CHANGE_PASSWORD) },
          {
            title: t("Auto Lock Time"), icon: "i-tabler:lock-cog", activate: go(WalletRoute.SETTINGS_AUTO_LOCK),
            status: lockOptions.find(({ value }) => value === settings.lockDelayMinutes)?.label,
          },
          {
            title: t("Connected Apps"), icon: "i-tabler:layers-linked", activate: go(WalletRoute.SETTINGS_CONNECTED_APPS),
            status: connectedCount,
          },
          { title: t("Reset Wallet"), icon: "i-tabler:trash", activate: go(WalletRoute.SETTINGS_RESET_WALLET) },
          { title: t("Address Book"), icon: "i-tabler:address-book", activate: go(WalletRoute.ADDRESS_BOOK) },
        ])}
        ${ledgerSettings()}
        ${settingsSection(t("Support"), [
          {
            title: t("Feedback"), icon: "i-tabler:pencil-heart",
            activate: () => window.open(feedbackUrl(), "_blank", "noopener,noreferrer"),
          },
          { title: t("What's New"), icon: "i-tabler:sparkles", activate: go(WalletRoute.SETTINGS_CHANGELOG), status: `v${manifestVersion()}` },
        ])}
      </div>`;
    });
  };
}
