import { appearance, saveAppearance, t } from "../i18n/index.js";
import { html, nothing } from "../vendor/lit-html.js";
import { createSignal, onCleanup } from "../runtime/solid-reactivity.js";

export function appearanceSettings() {
  const [busy, setBusy] = createSignal(false);
  const [error, setError] = createSignal(false);
  const [theme, setTheme] = createSignal(appearance.theme);
  const sync = () => setTheme(appearance.theme);
  document.addEventListener("meridia-theme", sync);
  onCleanup(() => document.removeEventListener("meridia-theme", sync));

  function preference(key, label, icon, choices) {
    const current = key === "theme" ? theme() : appearance.language;
    async function change(event) {
      const select = event.currentTarget;
      setBusy(true);
      setError(false);
      try {
        await saveAppearance(key, select.value);
      } catch {
        select.value = current;
        setError(true);
      } finally {
        setBusy(false);
      }
    }
    return html`<label class="appearance-row">
      <span class="size-5 ${icon}"></span><span>${label}</span>
      <select name=${key} aria-label=${label} ?disabled=${busy()} @change=${change}>
        ${choices.map(([value, caption]) => html`<option value=${value} .selected=${value === current}>${caption}</option>`)}
      </select>
    </label>`;
  }
  return () => html`<div class="space-y-2">
    ${preference("theme", t("Appearance"), "i-tabler:sun-moon", [
      ["system", t("System")], ["light", t("Standard")], ["dark", t("Dark")],
    ])}
    ${preference("language", t("Language"), "i-tabler:language", [
      ["auto", t("Browser language")], ["en", "English"], ["zh-CN", "简体中文"], ["es", "Español"],
    ])}
    ${error() ? html`<p role="alert" class="text-red-400">${t("Unable to save preferences. Try again.")}</p>` : nothing}
  </div>`;
}
