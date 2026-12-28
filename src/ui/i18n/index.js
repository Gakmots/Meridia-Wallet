import { createTranslator, languageChoices, readAppearance, resolveLanguage, resolveTheme, themeChoices } from "../../shared/presentation.js";
import { accounts } from "./accounts.js";
import { approvals } from "./approvals.js";
import { common } from "./common.js";
import { hardware } from "./hardware.js";
import { onboarding } from "./onboarding.js";
import { portfolio } from "./portfolio.js";
import { receive } from "./receive.js";
import { search } from "./search.js";
import { settings } from "./settings.js";
import { trade } from "./trade.js";

export const messages = { ...common, ...accounts, ...approvals, ...hardware, ...onboarding, ...portfolio, ...receive, ...search, ...settings, ...trade };
const storage = globalThis.chrome?.storage;
const system = globalThis.matchMedia?.("(prefers-color-scheme: dark)");
export const appearance = await readAppearance(storage?.local).catch(() => ({ language: "auto", theme: "system" }));
const browserLocale = globalThis.navigator?.language;
export const language = resolveLanguage(appearance.language, browserLocale);
export const dateLocale = browserLocale?.split("-")[0] === language.split("-")[0] ? browserLocale : language;
export const t = createTranslator(language, messages);
export const darkMode = () => resolveTheme(appearance.theme, system?.matches ?? true) === "dark";

function applyTheme() {
  const root = document.documentElement;
  const dark = darkMode();
  root.classList.toggle("wa-dark", dark);
  root.classList.toggle("wa-light", !dark);
  document.dispatchEvent(new Event("meridia-theme"));
}

if (typeof document !== "undefined") {
  document.documentElement.lang = language;
  applyTheme();
  system?.addEventListener("change", applyTheme);
  storage?.onChanged?.addListener((changes, area) => {
    if (area !== "local" || !changes.meridiaTheme) return;
    const value = changes.meridiaTheme.newValue;
    const theme = themeChoices.includes(value) ? value : "system";
    if (theme !== appearance.theme) {
      appearance.theme = theme;
      applyTheme();
    }
  });
}

export async function saveAppearance(key, value) {
  if (key === "theme" && themeChoices.includes(value)) {
    await storage.local.set({ meridiaTheme: value });
    if (appearance.theme !== value) {
      appearance.theme = value;
      applyTheme();
    }
  } else if (key === "language" && languageChoices.includes(value)) {
    await storage.local.set({ meridiaLanguage: value });
    appearance.language = value;
    // Reload only the settings view where the user made this choice. Never interrupt another window.
    if (resolveLanguage(value, navigator.language) !== language) location.reload();
  } else {
    throw new Error("Invalid presentation preference");
  }
}
