import { html, nothing } from "../vendor/lit-html.js";
import { createSignal } from "../runtime/solid-reactivity.js";
import { renderView } from "../runtime/render-view.js";
import { renderSettingsToggle } from "../settings-toggle.js";
import { mergeClasses } from "../vendor/classes.js";

export function ledgerSigningControl({ enabled, change, modal, temporary = false }) {
  const [saving, setSaving] = createSignal(false);
  async function save(value) {
    if (saving()) return;
    setSaving(true);
    try {
      await change(value);
    } catch {
      modal.alert({ title: "Could not update Clear Signing", content: "Please try again." });
    } finally {
      setSaving(false);
    }
  }
  const control = renderSettingsToggle({
    title: "Ledger Clear Signing",
    description: temporary ? "This request only. Applies to every transaction in this request." : "Show transaction details and run supported checks on Ledger.",
    get checked() { return enabled(); },
    get disabled() { return saving(); },
    onChange(value) {
      if (value) return save(true);
      modal.confirm({
        title: "Turn off Clear Signing?",
        content: `${temporary ? "For this request" : "For future Ledger transactions"}, Ledger may show fewer details and skip transaction checks. Blind signing may be required in the Solana app. Only continue if you can verify the transaction independently.`,
        cancelText: "Keep enabled", confirmText: "Turn off", onConfirm: () => save(false),
      });
    },
  }, mergeClasses);
  return renderView(document.createElement("div"), () => html`${control}
    ${enabled() ? nothing : html`<p class="mt-2 text-sm text-yellow-400">Clear Signing is off. Check all details before signing.</p>`}`);
}
