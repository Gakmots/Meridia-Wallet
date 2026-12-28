import { t } from "../i18n/index.js";
import { validScanReportId } from "../../shared/wallet-api.js";
import { html, nothing } from "../vendor/lit-html.js";
import { createMemo, createSignal } from "../runtime/solid-reactivity.js";

export function scanFeedback(readId, report) {
  return createMemo(() => {
    const id = readId();
    if (!validScanReportId(id)) return nothing;
    const [status, setStatus] = createSignal("idle");
    async function submit(event) {
      event.stopPropagation();
      if (readId() !== id || status() === "sending" || status() === "sent") return;
      setStatus("sending");
      try {
        await report(id);
        setStatus("sent");
      } catch {
        setStatus("failed");
      }
    }
    return () => html`<div class="flex items-center justify-between gap-2 text-sm text-zinc-400" role="status">
      ${status() === "sent" ? t("Report sent. This warning still applies.") : html`
        <span>${status() === "failed" ? t("Could not send report.") : t("Wrong warning?")}</span>
        <wa-button type="button" size="s" appearance="outlined" ?disabled=${status() === "sending"} @click=${submit}>
          ${status() === "failed" ? t("Retry") : status() === "sending" ? t("Sending…") : t("Report it")}
        </wa-button>`}
    </div>`;
  });
}
