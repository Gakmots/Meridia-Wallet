import { t } from "../i18n/index.js";
import { html, nothing } from "../vendor/lit-html.js";
import { setupCard } from "./setup-card.js";
import { syncWalletList } from "./sync-wallet-list.js";
import { createComponent, Show } from "../runtime/solid-reactivity.js";
import { resolveView } from "../runtime/render-view.js";
import { transactionTools, transactionValidator } from "../runtime/wallet-data.js";
import { AddressFlaggedError, prefetchScreening, screenAddresses, useModal, useSettings, useWallet, WalletClient } from "../runtime/wallet-environment.js";
import { OnboardingHeading, useOnboarding } from "./onboarding-context.js";
import { OnboardingStep } from "./setup-state.js";
import { useSyncImportState } from "./sync-import-state.js";
import { SyncQr } from "./sync-qr.js";
import { createSyncSigningKeyFactory } from "./sync-signing-key.js";

const createSyncSigningKey = createSyncSigningKeyFactory({ transactionValidator, transactionTools });
export function JupiterSyncImport() {
  const { goBack, qrPayload, reviewedAccounts, importing, rejections, disconnected, hasPassword, saveAccounts, confirmPassword } = useSyncImportState({
    WalletClient, AddressFlaggedError, createSyncSigningKey, screenAddresses, prefetchScreening,
    useOnboarding, useWallet, useSettings, useModal,
  });
  const header = createComponent(OnboardingHeading, {
    get title() { return hasPassword() ? t("Mobile to Desktop") : t("Secure Your Wallet"); },
    previousStep: OnboardingStep.JUPITER_SYNC_TYPE,
    get disabled() { return importing(); },
  });
  const wallets = syncWalletList(() => reviewedAccounts() ?? []);
  const qr = createComponent(Show, {
    get when() { return hasPassword() && !reviewedAccounts() && !disconnected(); },
    get children() { return SyncQr({ readPayload: qrPayload, direction: t("Mobile to Desktop") }); },
  });

  function review(count) {
    const rejected = rejections();
    const label = rejected.length
      ? count === 1 ? t`Import ${count} valid wallet` : t`Import ${count} valid wallets`
      : count === 1 ? t`Import ${count} wallet` : t`Import ${count} wallets`;
    return html`<form class="space-y-3" @submit=${saveAccounts}>
      <p class="leading-tight text-zinc-400">${count
        ? t("Review the wallets received from your phone before importing them.")
        : t("No new wallets can be imported from this sync.")}</p>
      ${rejected.length ? html`<wa-callout variant="warning">
        ${rejected.length} ${rejected.length > 1 ? "wallets" : "wallet"} ${t("cannot be imported.")}
        ${count ? t("Only the valid wallets listed below will be saved.") : ""} ${t("Correct the issues on your phone and sync again.")}
        <ul class="list-inside list-disc">${rejected.map(item => html`<li>${t("Wallet")} ${item.index + 1}: ${item.reason}</li>`)}</ul>
      </wa-callout>` : nothing}
      ${count ? html`${resolveView(wallets)}
        <button class="wa-brand w-full" type="submit" ?disabled=${importing()}>${importing() ? t("Importing...") : label}</button>`
        : html`<wa-button type="button" variant="brand" class="w-full" @click=${() => goBack()}>${t("Start a new sync")}</wa-button>`}
    </form>`;
  }

  return setupCard(() => {
    const accounts = reviewedAccounts();
    return html`${resolveView(header)}
      ${disconnected() ? html`<wa-callout variant="warning">
        ${t("The connection closed.")} ${accounts?.length ? t("You can still import the wallets listed below.") : ""}
        ${t("To sync again, go back and scan a new QR code.")}
      </wa-callout>` : nothing}
      ${!hasPassword() ? html`<form class="space-y-3" @submit=${confirmPassword}>
        <p class="leading-tight text-zinc-400">${t("Secure your wallet before connecting to Jupiter Mobile.")}</p>
        <label>${t("Enter Password")}<input type="password" name="password-input" placeholder=${t("At least 6 characters")} minlength="6"></label>
        <label>${t("Confirm Password")}<input type="password" name="confirm-password-input" placeholder=${t("Re-enter your password")} minlength="6"></label>
        <button class="wa-brand w-full" type="submit">${t("Continue")}</button>
      </form>` : accounts ? review(accounts.length) : resolveView(qr)}`;
  });
}
