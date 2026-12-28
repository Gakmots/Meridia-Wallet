import { t } from "../i18n/index.js";
import { html, nothing } from "../vendor/lit-html.js";
import { setupCard } from "./setup-card.js";
import { syncWalletList } from "./sync-wallet-list.js";
import { createComponent, Show } from "../runtime/solid-reactivity.js";
import { resolveView } from "../runtime/render-view.js";
import { useModal, useWallet, WalletClient } from "../runtime/wallet-environment.js";
import { OnboardingHeading, useOnboarding } from "./onboarding-context.js";
import { OnboardingStep } from "./setup-state.js";
import { syncExportViews, useSyncExportState } from "./sync-export-state.js";
import { SyncQr } from "./sync-qr.js";

export function JupiterSyncExport() {
  const { view, exportable, setExportable, selectedCount, qrPayload, start, confirm } = useSyncExportState({
    WalletClient, useWallet, useModal, useOnboarding,
  });
  const header = createComponent(OnboardingHeading, {
    title: t("Desktop to Mobile"), previousStep: OnboardingStep.JUPITER_SYNC_TYPE,
  });
  const wallets = syncWalletList(() => exportable, (index, account) => setExportable(index, "isSelected", !account.isSelected));
  const qr = createComponent(Show, {
    get when() { return view() === syncExportViews.QR_CODE; },
    get children() { return SyncQr({ readPayload: qrPayload, direction: t("Desktop to Mobile") }); },
  });
  function content() {
    const count = selectedCount();
    if (view() === syncExportViews.CHOOSE_WALLETS) {
      return html`<p class="leading-tight text-zinc-400">${t("Choose which wallets to export (Hardware wallets cannot be synced):")}</p>
        ${exportable.length ? resolveView(wallets) : html`<wa-callout>${t("NO VALID WALLETS FOUND")}</wa-callout>`}
        <wa-button variant="brand" class="w-full" ?disabled=${!count} @click=${() => start()}>${t("Continue")}</wa-button>`;
    }
    if (view() === syncExportViews.QR_CODE) return resolveView(qr);
    const exporting = view() === syncExportViews.CONFIRMATION_EXPORTING;
    if (!exporting && view() !== syncExportViews.CONFIRMATION) return nothing;
    return html`<p class="leading-tight">${t("You are exporting")} ${count} ${count > 1 ? "wallets" : "wallet"} ${t("to Jupiter Mobile. Please confirm your password to complete the sync.")}</p>
      <form class="space-y-2" @submit=${confirm}>
        <input placeholder=${t("Confirm password to export")} type="password" id="password-input" name="password-input">
        <button class="wa-brand w-full" type="submit" ?disabled=${exporting}>${exporting ? t("Exporting...") : t("Export")}</button>
      </form>`;
  }
  return setupCard(() => html`${resolveView(header)}${content()}`);
}
