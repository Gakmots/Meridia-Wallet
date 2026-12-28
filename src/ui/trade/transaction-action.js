import { t } from "../i18n/index.js";
import { isSignature } from "../../shared/solana-kit.js";

export function transactionAction(signature, openExplorer) {
  if (typeof signature !== "string" || !/^[1-9A-HJ-NP-Za-km-z]{64,88}$/.test(signature)) return;
  if (signature === "1".repeat(64) || !isSignature(signature)) return;
  return { label: t("View transaction"), run: () => openExplorer({ type: "tx", value: signature }) };
}
