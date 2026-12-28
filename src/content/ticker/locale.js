import { createTranslator, readAppearance, resolveLanguage, resolveTheme } from "../../shared/presentation.js";
import { messages } from "./messages.js";

export let t = createTranslator("en", messages);
export let tickerTheme = "wa-dark";

export async function configureTicker(storage) {
  const preferences = await readAppearance(storage).catch(() => ({}));
  t = createTranslator(resolveLanguage(preferences.language, navigator.language), messages);
  const dark = window.matchMedia?.("(prefers-color-scheme: dark)").matches ?? true;
  tickerTheme = `wa-${resolveTheme(preferences.theme, dark)}`;
}
