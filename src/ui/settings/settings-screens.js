import { html } from "../vendor/lit-html.js";
import { legacyView } from "../runtime/legacy-view.js";
import { WalletRoute } from "../wallet-routes.js";
import { renderSettingsPage } from "./settings-layout.js";
import { createAutoEarnSettings } from "./auto-earn-settings.js";
import { createBiometricSettings } from "./biometric-settings.js";
import { createChangelogScreen } from "./changelog.js";
import { createConnectedAppsSettings } from "./connected-apps.js";
import { createChangePasswordSettings } from "./password-settings.js";
import { createSettingsHome } from "./settings-home.js";
import { createTickerPreferences } from "./ticker-preferences.js";
import { createWalletPreferences } from "./wallet-preferences.js";

export function createWalletSettings(dependencies) {
  const { ConnectedAppsSettingsScreen, useConnectedApps } = createConnectedAppsSettings(dependencies);
  const { AutoEarnSettingsScreen, useAutoEarnConfig } = createAutoEarnSettings(dependencies);
  const { PageHeader, AutoApprovePanel, useNavigate } = dependencies;

  function AutoApproveSettingsScreen() {
    const navigate = useNavigate();
    const panel = AutoApprovePanel({ onSpendingLimitClick: () => navigate(WalletRoute.SETTINGS_AUTO_APPROVE_LIMITS) });
    return renderSettingsPage(PageHeader, "Auto Approve", header => html`${header}${legacyView(panel)}`);
  }

  return {
    AutoEarnSettingsScreen, AutoApproveSettingsScreen,
    SettingsScreen: createSettingsHome({ ...dependencies, useAutoEarnConfig, useConnectedApps }),
    ...createWalletPreferences(dependencies),
    ConnectedAppsSettingsScreen,
    PasskeySettingsScreen: createBiometricSettings(dependencies),
    ChangePasswordScreen: createChangePasswordSettings(dependencies),
    TickerWidgetSettingsScreen: createTickerPreferences(dependencies),
    ChangelogScreen: createChangelogScreen(dependencies.PageHeader),
  };
}
