import { t } from "../i18n/index.js";
import { html } from "../vendor/lit-html.js";
import { resolveView } from "../runtime/render-view.js";
import { WalletRoute } from "../wallet-routes.js";
import { renderSettingsPage } from "./settings-layout.js";
import { createAutoEarnSettings } from "./auto-earn-settings.js";
import { createResetWalletScreen } from "./reset-wallet.js";
import { createBiometricSettings, createBiometricSigningScreen } from "./biometric-settings.js";
import { createChangelogScreen } from "./changelog.js";
import { createConnectedAppsSettings } from "./connected-apps.js";
import { createChangePasswordSettings } from "./password-settings.js";
import { createAppearanceScreens } from "./appearance.js";
import { createSettingsHome } from "./settings-home.js";
import { createTickerPreferences } from "./ticker-preferences.js";
import { createWalletPreferences } from "./wallet-preferences.js";

export function createWalletSettings(dependencies) {
  const { ConnectedAppsSettingsScreen, useConnectedApps } = createConnectedAppsSettings(dependencies);
  const { AutoEarnSettingsScreen, useAutoEarnConfig } = createAutoEarnSettings(dependencies);
  const { PageHeader, AutoApprovePanel, useNavigate, useSettings } = dependencies;

  function AutoApproveSettingsScreen() {
    const navigate = useNavigate();
    const { settings } = useSettings();
    const panel = AutoApprovePanel({
      onSpendingLimitClick: () => navigate(WalletRoute.SETTINGS_AUTO_APPROVE_LIMITS),
      onDailyLimitClick: () => navigate(WalletRoute.SETTINGS_DAILY_LIMIT),
    });
    return renderSettingsPage(PageHeader, t("Auto Approve"), header => html`${header}
      ${settings.biometricSigning ? html`<p class="leading-5 text-yellow-400">${t("Auto Approve is paused while Verify Every Signature is enabled.")}</p>` : ""}
      ${resolveView(panel)}`);
  }

  return {
    AutoEarnSettingsScreen, AutoApproveSettingsScreen,
    SettingsScreen: createSettingsHome({ ...dependencies, useAutoEarnConfig, useConnectedApps }),
    ...createAppearanceScreens(dependencies),
    ...createWalletPreferences(dependencies),
    ConnectedAppsSettingsScreen,
    BiometricSigningScreen: createBiometricSigningScreen(dependencies),
    ResetWalletScreen: createResetWalletScreen(dependencies),
    PasskeySettingsScreen: createBiometricSettings(dependencies),
    ChangePasswordScreen: createChangePasswordSettings(dependencies),
    TickerWidgetSettingsScreen: createTickerPreferences(dependencies),
    ChangelogScreen: createChangelogScreen(dependencies.PageHeader),
  };
}
