import assert from "node:assert/strict";
import { test } from "node:test";
import { createTranslator, readAppearance, resolveLanguage, resolveTheme } from "../src/shared/presentation.js";
import { messages } from "../src/ui/i18n/index.js";
import { messages as tickerMessages } from "../src/content/ticker/messages.js";

test("a manual language takes precedence and unsupported browser locales fall back to English", () => {
  for (const [locale, expected] of [["zh", "zh-CN"], ["zh-Hant-TW", "zh-CN"], ["es-419", "es"],
    ["ES_es", "es"], ["fr-CA", "en"], ["esoteric", "en"], [undefined, "en"]]) {
    assert.equal(resolveLanguage("auto", locale), expected);
    assert.equal(resolveLanguage("en", locale), "en");
    assert.equal(resolveLanguage("es", locale), "es");
  }
});

test("appearance reads only its own keys and rejects invalid persisted options", async () => {
  const prefs = await readAppearance({ get(keys) {
    assert.deepEqual(keys, ["meridiaLanguage", "meridiaTheme"]);
    return { meridiaLanguage: "unsupported", meridiaTheme: "invalid" };
  } });
  assert.deepEqual(prefs, { language: "auto", theme: "system" });
  assert.equal(resolveTheme("system", false), "light");
  assert.equal(resolveTheme("system", true), "dark");
  assert.equal(resolveTheme("dark", false), "dark");
  assert.equal(resolveTheme("light", true), "light");
});

test("translation preserves external values, layout spaces and English fallback", () => {
  const t = createTranslator("es", { "Send {0} to {1}": ["发送 {0} 至 {1}", "A {1} enviar {0}"] });
  const address = "Swap <b>{0}</b> $&";
  assert.equal(t` Send ${12} to ${address} `, ` A ${address} enviar 12 `);
  assert.equal(t`New ${address}`, `New ${address}`);
  assert.equal(t("constructor"), "constructor");
});

test("both wallet and ticker catalogs preserve every placeholder in both translations", () => {
  const slots = value => value.match(/\{\d+\}/g)?.sort() ?? [];
  for (const catalog of [messages, tickerMessages]) {
    for (const [key, translations] of Object.entries(catalog)) {
      assert.equal(translations.length, 2, key);
      for (const translation of translations) {
        assert.ok(translation.trim(), key);
        assert.deepEqual(slots(translation), slots(key), key);
      }
    }
  }
});
