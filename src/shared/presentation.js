export const languageChoices = ["auto", "en", "zh-CN", "es"];
export const themeChoices = ["system", "light", "dark"];

export function resolveLanguage(choice, browserLanguage) {
  if (languageChoices.includes(choice) && choice !== "auto") return choice;
  const base = browserLanguage?.toLowerCase().split(/[-_]/)[0];
  return base === "zh" ? "zh-CN" : base === "es" ? "es" : "en";
}

export function resolveTheme(choice, systemDark) {
  return choice === "light" || choice === "dark" ? choice : systemDark ? "dark" : "light";
}

export async function readAppearance(storage) {
  const saved = await storage?.get(["meridiaLanguage", "meridiaTheme"]);
  return {
    language: languageChoices.includes(saved?.meridiaLanguage) ? saved.meridiaLanguage : "auto",
    theme: themeChoices.includes(saved?.meridiaTheme) ? saved.meridiaTheme : "system",
  };
}

// Only developer-authored messages enter the catalog. Insert values once, as text.
export function createTranslator(language, catalog) {
  const column = { "zh-CN": 0, es: 1 }[language];
  return function translate(source, ...values) {
    const key = typeof source === "string" ? source
      : source.reduce((result, part, i) => result + `{${i - 1}}` + part);
    const normalized = key.trim().replace(/\s+/g, " ");
    const localized = column != null && Object.hasOwn(catalog, normalized) ? catalog[normalized][column] : null;
    const message = localized == null ? key : key.replace(/\S[\s\S]*\S|\S/, () => localized);
    return values.length ? message.replace(/\{(\d+)\}/g, (_, index) => String(values[index])) : message;
  };
}
