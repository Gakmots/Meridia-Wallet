import { html, nothing } from "../vendor/lit-html.js";
import { createComponent, createSignal } from "../runtime/solid-reactivity.js";
import { legacyView } from "../runtime/legacy-view.js";
import { WalletRoute } from "../wallet-routes.js";
import { analyticsTitle, binaryPreferenceOptions, checkmark, lockOptions, preferenceOptions, renderSettingsPage } from "./settings-layout.js";

export function createWalletPreferences({ PageHeader, useBack, useBlockExplorer, explorers, useModal, useSettings }) {
  function AutoLockSettingsScreen() {
    const { settings, updateUserSettings } = useSettings();
    const selectDelay = delay => updateUserSettings({ type: "setLockDelayMinutes", delay });
    return renderSettingsPage(PageHeader, "Auto Lock Time", header => html`
      ${header}
      <div class="space-y-2">
        ${lockOptions.map(({ label, value }) => {
          const selected = value === settings.lockDelayMinutes;
          const tone = selected ? "ring-1 ring-primary-200 text-zinc-50" : "text-zinc-400";
          return html`<button class="transition-100 group flex w-full cursor-pointer items-center justify-between gap-4 rounded-xl bg-zinc-900 px-4 py-4 hover:bg-zinc-800/75 hover:text-zinc-50 ${tone}"
            @click=${() => selectDelay(value)}><div>${label}</div>${checkmark(selected)}</button>`;
        })}
      </div>
    `);
  }

  function BlockExplorerSettingsScreen() {
    const { selectedExplorer, updateExplorer } = useBlockExplorer();
    const options = Object.values(explorers).map(({ id, name, Icon }) => ({
      id, name, icon: createComponent(Icon, { class: "size-4.5" }),
    }));
    return renderSettingsPage(PageHeader, "Block Explorer", header => html`
      ${header}
      <div class="space-y-2">
        ${options.map(({ id, name, icon }) => {
          const selected = id === selectedExplorer().id;
          const tone = selected ? "ring-1 ring-primary-200 text-zinc-50" : "text-zinc-400";
          return html`<button class="transition-100 group flex w-full cursor-pointer items-center gap-4 rounded-xl bg-zinc-900 px-4 py-4 hover:bg-zinc-800/75 hover:text-zinc-50 ${tone}"
            @click=${() => updateExplorer(id)}>${legacyView(icon)}<div>${name}</div><div class="flex-1"></div>${checkmark(selected)}</button>`;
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
    return renderSettingsPage(PageHeader, "Connect as Phantom", header => html`
      <div class="flex items-center gap-1.5">
        ${header}<div class="rounded bg-zinc-800 px-1.5 py-0.5 text-sm text-zinc-300">Experimental</div>
      </div>
      <div class="space-y-2">${preferenceOptions({
        options: binaryPreferenceOptions, selectedValue: settings.phantomCompat, change: save, explicitType: true,
      })}</div>
      <div class="space-y-2 text-zinc-300">
        <div class="leading-tight">${settings.phantomCompat
          ? "For dApps that do not show Meridia Wallet as an option, connecting with Phantom will always use Meridia Wallet instead, even if you have Phantom installed."
          : "Enable to allow connecting to dApps that do not show Meridia Wallet as an option."}</div>
        ${changed() ? html`<div class="leading-tight text-yellow-400">Please reload the dApps and reconnect to them for the changes to take effect.</div>` : nothing}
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
        alert({ title: "Could not save analytics preference", content: "Please try again." });
      } finally {
        setSaving(false);
      }
    }
    return renderSettingsPage(PageHeader, analyticsTitle, header => html`
      ${header}<div class="space-y-2">${preferenceOptions({
        options: binaryPreferenceOptions, selectedValue: settings.jupiterTelemetry, change: save,
        saving: saving(), explicitType: true,
      })}</div>
    `, goBack);
  }

  return { AutoLockSettingsScreen, BlockExplorerSettingsScreen, PhantomCompatibilitySettingsScreen, JupiterAnalyticsSettings };
}
