import { t } from "../i18n/index.js";
import { address as assertSolanaAddress } from "../../shared/solana-kit.js";
import { createComponent, createSignal, onMount } from "../runtime/solid-reactivity.js";
import { html, nothing } from "../vendor/lit-html.js";
import { setupCard } from "./setup-card.js";
import { resolveView } from "../runtime/render-view.js";

import { useMetrics, useModal, WalletClient } from "../runtime/wallet-environment.js";
import { addressesPerPath, OnboardingHeading, useOnboarding } from "./onboarding-context.js";
import { OnboardingStep, WalletImportType } from "./setup-state.js";


function connectionErrorMessage(error) {
  if (typeof error === "string") return error;
  if (error && typeof error === "object" && "message" in error && typeof error.message === "string") return error.message;
  return t("An unknown error has occured, please try again.");
}

export function ImportTrezor() {
  const { importForm, setStep, updateImportForm } = useOnboarding();
  const [connecting, setConnecting] = createSignal(true);
  const [error, setError] = createSignal(null);
  const modal = useModal();
  const { recordError } = useMetrics();

  async function connect() {
    setConnecting(true);
    try {
      const form = importForm();
      const accounts = "customDerivationPath" in form && form.customDerivationPath
        ? await WalletClient.trezorGetAddresses({ path: form.customDerivationPath })
        : await WalletClient.trezorGetAddresses({ indices: Array.from({ length: addressesPerPath }, (_, index) => index) });
      updateImportForm({
        type: WalletImportType.TREZOR,
        accounts: accounts.map(account => ({ address: assertSolanaAddress(account.address), path: account.path, mfp: "" })),
      });
      setStep(OnboardingStep.SHARED_CHOOSE_ADDRESSES);
    } catch (reason) {
      console.error(reason);
      const message = connectionErrorMessage(reason);
      modal.alert({ title: t("Failed to Connect"), content: message });
      recordError(reason, { error: { type: "trezor:import" } });
      setError(message);
      setConnecting(false);
    }
  }

  onMount(() => connect());
  const header = createComponent(OnboardingHeading, {
    title: t("Connect Trezor"), previousStep: OnboardingStep.IMPORT_HARDWARE_WALLET,
  });
  function reconnect() {
    if (connecting()) return;
    setError(null);
    connect();
  }
  return setupCard(() => html`${resolveView(header)}
    <ul class="list-inside list-decimal space-y-2">
      <li>${t("Connect and unlock your Trezor device")}</li>
      <li>${t("Approve all relevant browser permissions")}</li>
      <li>${t("Follow the instructions in Trezor Suite")}</li>
    </ul>
    <wa-button variant="brand" class="w-full" ?disabled=${connecting()} @click=${reconnect}>
      ${connecting() ? t("Connecting...") : t("Reconnect")}
    </wa-button>
    ${error() ? html`<wa-callout variant="danger">${t("Error:")} ${error()}</wa-callout>` : nothing}`);
}
