import { t } from "../i18n/index.js";
import { HTTPError, TimeoutError } from "../../shared/http.js";
import { SigningPromptCancelled } from "../signing-passphrase-sheet.js";

export function isTransactionSigningCancelled(error) {
  return error instanceof SigningPromptCancelled
    || error instanceof Error && error.message === "User rejected the signing of the transaction";
}

export function isUnknownOrderOutcome(error) {
  return error instanceof TimeoutError || error instanceof TypeError || (error instanceof HTTPError && error.response.status >= 500);
}

export async function tradeErrorMessage(error) {
  if (error instanceof HTTPError) {
    const reply = await error.response.clone().json().catch(() => null);
    return reply?.message || reply?.error || `HTTP ${error.response.status}`;
  }
  return error instanceof Error ? error.message : t("Unknown error");
}
