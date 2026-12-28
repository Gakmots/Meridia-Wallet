import { t } from "../i18n/index.js";
import { html, nothing } from "../vendor/lit-html.js";
import { createComponent, createSignal } from "../runtime/solid-reactivity.js";
import { resolveView } from "../runtime/render-view.js";
import { WalletRoute } from "../wallet-routes.js";
import { analyticsTitle, binaryPreferenceOptions, lockOptions, preferenceOptions, renderSettingsPage } from "./settings-layout.js";

export function createWalletPreferences({ PageHeader, useBack, useBlockExplorer, explorers, useModal, useSettings }) {
  function AutoLockSettingsScreen() {
    const { settings, updateUserSettings } = useSettings();
    const selectDelay = delay => updateUserSettings({ type: "setLockDelayMinutes", delay });
    return renderSettingsPage(PageHeader, t("Auto Lock Time"), header => html`
      ${header}
      <div class="space-y-2">
        ${preferenceOptions({ options: lockOptions, selectedValue: settings.lockDelayMinutes, change: selectDelay })}
      </div>
    `);
  }

  function BlockExplorerSettingsScreen() {
    const { selectedExplorer, updateExplorer } = useBlockExplorer();
    const options = Object.values(explorers).map(({ id, name, Icon }) => ({
      id, name, icon: createComponent(Icon, { class: "size-4.5" }),
    }));
    return renderSettingsPage(PageHeader, t("Block Explorer"), header => html`
      ${header}
      <div class="space-y-2">
        ${preferenceOptions({
          options: options.map(({ id, name, icon }) => ({ value: id, label: name, icon: resolveView(icon) })),
          selectedValue: selectedExplorer().id,
          change: updateExplorer,
        })}
      </div>
    `);
  }

  function PhantomCompatibilitySettingsScreen() {
    const { settings, updateUserSettings } = useSettings();
    const [changed, setChanged] = createSignal(false);
    function save(value) {
      setChanged(true);
      return updateUserSettings({ type: "setPhantomCompat", value });
    }
    return renderSettingsPage(PageHeader, t("Connect as Phantom"), header => html`
      <div class="flex items-center gap-1.5">
        ${header}<div class="rounded bg-zinc-800 px-1.5 py-0.5 text-sm text-zinc-300">${t("Experimental")}</div>
      </div>
      <div class="space-y-2">${preferenceOptions({
        options: binaryPreferenceOptions, selectedValue: settings.phantomCompat, change: save,
      })}</div>
      <div class="space-y-2 text-zinc-300">
        <div class="leading-tight">${settings.phantomCompat
          ? t("For dApps that do not show Meridia Wallet as an option, connecting with Phantom will always use Meridia Wallet instead, even if you have Phantom installed.")
          : t("Enable to allow connecting to dApps that do not show Meridia Wallet as an option.")}</div>
        ${changed() ? html`<div class="leading-tight text-yellow-400">${t("Please reload the dApps and reconnect to them for the changes to take effect.")}</div>` : nothing}
      </div>
    `);
  }

  function JupiterAnalyticsSettings() {
    const { settings, updateUserSettings } = useSettings();
    const { alert } = useModal();
    const goBack = useBack({ fallback: WalletRoute.SETTINGS });
    const [saving, setSaving] = createSignal(false);
    async function save(value) {
      if (saving() || value === settings.jupiterTelemetry) return;
      setSaving(true);
      try {
        await updateUserSettings({ type: "setJupiterTelemetry", value });
      } catch {
        alert({ title: t("Could not save analytics preference"), content: t("Please try again.") });
      } finally {
        setSaving(false);
      }
    }
    return renderSettingsPage(PageHeader, analyticsTitle, header => html`
      ${header}<div class="space-y-2">${preferenceOptions({
        options: binaryPreferenceOptions, selectedValue: settings.jupiterTelemetry, change: save,
        saving: saving(),
      })}</div>
    `, goBack);
  }

  return { AutoLockSettingsScreen, BlockExplorerSettingsScreen, PhantomCompatibilitySettingsScreen, JupiterAnalyticsSettings };
}
