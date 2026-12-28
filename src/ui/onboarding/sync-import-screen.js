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
    get title() { return hasPassword() ? "Mobile to Desktop" : "Secure Your Wallet"; },
    previousStep: OnboardingStep.JUPITER_SYNC_TYPE,
    get disabled() { return importing(); },
  });
  const wallets = syncWalletList(() => reviewedAccounts() ?? []);
  const qr = createComponent(Show, {
    get when() { return hasPassword() && !reviewedAccounts() && !disconnected(); },
    get children() { return SyncQr({ readPayload: qrPayload, direction: "Mobile to Desktop" }); },
  });

  function review(count) {
    const rejected = rejections();
    const label = `Import ${count} ${rejected.length ? "valid " : ""}${count === 1 ? "wallet" : "wallets"}`;
    return html`<form class="space-y-3" @submit=${saveAccounts}>
      <p class="leading-tight text-zinc-400">${count
        ? "Review the wallets received from your phone before importing them."
        : "No new wallets can be imported from this sync."}</p>
      ${rejected.length ? html`<wa-callout variant="warning">
        ${rejected.length} ${rejected.length > 1 ? "wallets" : "wallet"} cannot be imported.
        ${count ? "Only the valid wallets listed below will be saved." : ""} Correct the issues on your phone and sync again.
        <ul class="list-inside list-disc">${rejected.map(item => html`<li>Wallet ${item.index + 1}: ${item.reason}</li>`)}</ul>
      </wa-callout>` : nothing}
      ${count ? html`${resolveView(wallets)}
        <button class="wa-brand w-full" type="submit" ?disabled=${importing()}>${importing() ? "Importing..." : label}</button>`
        : html`<wa-button type="button" variant="brand" class="w-full" @click=${() => goBack()}>Start a new sync</wa-button>`}
    </form>`;
  }

  return setupCard(() => {
    const accounts = reviewedAccounts();
    return html`${resolveView(header)}
      ${disconnected() ? html`<wa-callout variant="warning">
        The connection closed. ${accounts?.length ? "You can still import the wallets listed below." : ""}
        To sync again, go back and scan a new QR code.
      </wa-callout>` : nothing}
      ${!hasPassword() ? html`<form class="space-y-3" @submit=${confirmPassword}>
        <p class="leading-tight text-zinc-400">Secure your wallet before connecting to Jupiter Mobile.</p>
        <label>Enter Password<input type="password" name="password-input" placeholder="At least 6 characters" minlength="6"></label>
        <label>Confirm Password<input type="password" name="confirm-password-input" placeholder="Re-enter your password" minlength="6"></label>
        <button class="wa-brand w-full" type="submit">Continue</button>
      </form>` : accounts ? review(accounts.length) : resolveView(qr)}`;
  });
}
