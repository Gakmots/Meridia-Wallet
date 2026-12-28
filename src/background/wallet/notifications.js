import { createTranslator, readAppearance, resolveLanguage } from "../../shared/presentation.js";
import { extensionBrowser } from "../runtime/browser.js";

// Keep the service worker independent of the UI and read current preferences after each wake-up.
const messages = {
  "Auto Earn Success": ["自动赚取收益已存入", "Depósito automático completado"],
  "Deposited {0} into Jupiter Lend for {1}.": [
    "已为 {1} 将 {0} 存入 Jupiter Lend。", "Se ha depositado {0} en Jupiter Lend para {1}.",
  ],
  "Message Signed": ["消息已签名", "Mensaje firmado"],
  "Message signed successfully on {0}.": ["已在 {0} 成功签署消息。", "Mensaje firmado correctamente en {0}."],
  "Transaction Signed": ["交易已签名", "Transacción firmada"],
  "Transaction signed successfully on {0}.": ["已在 {0} 成功签署交易。", "Transacción firmada correctamente en {0}."],
};

async function notify(build) {
  const prefs = await readAppearance(extensionBrowser.storage.local).catch(() => ({}));
  const language = resolveLanguage(prefs.language, globalThis.navigator?.language);
  const content = build(createTranslator(language, messages));
  return extensionBrowser.notifications.create({ type: "basic", iconUrl: "/icon/128.png", ...content });
}

export function notifyDeposit(symbol, label) {
  return notify(t => ({
    title: t("Auto Earn Success"),
    message: t`Deposited ${symbol} into Jupiter Lend for ${label}.`,
  }));
}

export function notifyMessageSigned(origin) {
  return notify(t => ({
    title: t("Message Signed"),
    message: t`Message signed successfully on ${origin}.`,
  }));
}

export function notifyTransactionSigned(origin) {
  return notify(t => ({
    title: t("Transaction Signed"),
    message: t`Transaction signed successfully on ${origin}.`,
  }));
}
