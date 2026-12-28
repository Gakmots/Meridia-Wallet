import { t } from "../i18n/index.js";
export const warningStyle = "rounded-xl bg-yellow-900/15 px-4 py-3 text-sm text-yellow-400 ring-1 ring-yellow-800";
export const errorStyle = "rounded-xl bg-red-900/15 px-4 py-3 text-sm text-red-400 ring-1 ring-red-800";
export const readOnlyWarning = t("This wallet is read-only and cannot perform any actions.");

export function recipientAddressWarning(sender, recipient, isOnCurve) {
  if (sender === recipient) {
    return t("You are sending to yourself. This will incur network fees, but may not change your asset balances.");
  }
  if (!isOnCurve(recipient)) {
    return t("Recipient address is not a standard user wallet, please double check the address before sending.");
  }
}
