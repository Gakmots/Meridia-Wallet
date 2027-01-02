import { appearance, language, saveAppearance, t } from "../i18n/index.js";
import { resolveLanguage } from "../../shared/presentation.js";
import { reloadLanguageSettings } from "../router/session-navigation.js";
import { createSignal, onCleanup } from "../runtime/solid-reactivity.js";
import { html, nothing } from "../vendor/lit-html.js";
import { WalletRoute } from "../wallet-routes.js";
import { preferenceOptions, renderSettingsPage } from "./settings-layout.js";

const theme = {
  key: "theme", title: t("Appearance"), icon: "i-tabler:sun-moon", route: WalletRoute.SETTINGS_APPEARANCE,
  options: [
    { value: "system", label: t("System"), icon: "i-tabler:device-desktop" },
    { value: "light", label: t("Standard"), icon: "i-tabler:sun" },
    { value: "dark", label: t("Dark"), icon: "i-tabler:moon" },
  ],
};

const locale = {
  key: "language", title: t("Language"), icon: "i-tabler:language", route: WalletRoute.SETTINGS_LANGUAGE,
  options: [
    { value: "auto", label: t("Browser language") },
    { value: "en", label: "English" },
    { value: "zh-CN", label: "简体中文" },
    { value: "es", label: "Español" },
  ],
};

function useThemeChoice() {
  const [choice, setChoice] = createSignal(appearance.theme);
  const sync = () => setChoice(appearance.theme);
  document.addEventListener("meridia-theme", sync);
  onCleanup(() => document.removeEventListener("meridia-theme", sync));
  return choice;
}

export function useAppearanceRows(navigate) {
  const selectedTheme = useThemeChoice();
  return () => [theme, locale].map(({ key, title, icon, route, options }) => {
    const current = key === "theme" ? selectedTheme() : appearance.language;
    const status = options.find(option => option.value === current).label;
    return { title, icon, status, activate: () => navigate(route) };
  });
}

export function createAppearanceScreens({ PageHeader, useBack, sidePanel }) {
  function selectionPage({ key, title, options }) {
    const goBack = useBack({ fallback: WalletRoute.SETTINGS });
    const [saving, setSaving] = createSignal(false);
    const [failed, setFailed] = createSignal(false);
    const [selectedLanguage, setSelectedLanguage] = createSignal(appearance.language);
    const selected = key === "theme" ? useThemeChoice() : selectedLanguage;
    let active = true;
    onCleanup(() => { active = false; });

    async function change(value) {
      if (saving() || value === selected()) return;
      setSaving(true);
      setFailed(false);
      try {
        await saveAppearance(key, value);
        if (active && key === "language") {
          setSelectedLanguage(value);
          if (resolveLanguage(value, navigator.language) !== language) reloadLanguageSettings(sidePanel);
        }
      } catch {
        setFailed(true);
      } finally {
        setSaving(false);
      }
    }

    return renderSettingsPage(PageHeader, title, header => html`
      ${header}
      <div class="space-y-2">${preferenceOptions({ options, selectedValue: selected(), change, saving: saving() })}</div>
      ${failed() ? html`<p role="alert" class="text-red-400">${t("Unable to save preferences. Try again.")}</p>` : nothing}
    `, goBack);
  }

  return {
    AppearanceSettingsScreen: () => selectionPage(theme),
    LanguageSettingsScreen: () => selectionPage(locale),
  };
}
