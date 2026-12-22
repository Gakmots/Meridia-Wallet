import { WALLET_RESET_CONFIRMATION } from "../../shared/wallet-reset.js";
import { html, nothing } from "../vendor/lit-html.js";
import { createSignal } from "../runtime/solid-reactivity.js";
import { WalletRoute } from "../wallet-routes.js";
import { renderSettingsPage } from "./settings-layout.js";

const inputClass = "transition-100 w-full rounded-xl bg-zinc-950 p-3 ring-1 ring-zinc-800 outline-none focus:ring-primary-200";

export function createResetWalletScreen({ PageHeader, WalletClient, useNavigate }) {
  return function ResetWalletScreen() {
    const navigate = useNavigate();
    const [busy, setBusy] = createSignal(false);
    const [confirmation, setConfirmation] = createSignal("");
    const [error, setError] = createSignal("");

    async function submit(event) {
      event.preventDefault();
      if (busy() || confirmation() !== WALLET_RESET_CONFIRMATION) return;
      const password = new FormData(event.currentTarget).get("password");
      if (!password) return;
      setBusy(true);
      setError("");
      try {
        await WalletClient.factoryReset({ password, confirmation: confirmation() });
        navigate(WalletRoute.ONBOARD, { replace: true });
      } catch (failure) {
        setError(failure instanceof Error ? failure.message : "Could not reset the wallet.");
      } finally {
        setBusy(false);
      }
    }

    return renderSettingsPage(PageHeader, "Reset Wallet", header => html`${header}
      <p class="leading-5 text-red-400">This removes all local wallets and settings. Back up your recovery phrases and private keys before continuing.</p>
      <form class="space-y-3 rounded-xl bg-zinc-900 p-4" @submit=${submit}>
        <label class="block space-y-1 text-zinc-400">
          <span>Type <strong>${WALLET_RESET_CONFIRMATION}</strong> to confirm</span>
          <input class=${inputClass} autocomplete="off" required
            @input=${event => { setConfirmation(event.currentTarget.value); setError(""); }}>
        </label>
        <label class="block space-y-1 text-zinc-400">
          <span>Current Password</span>
          <input name="password" class=${inputClass} type="password" autocomplete="current-password" required>
        </label>
        ${error() ? html`<div class="text-sm text-red-400" role="alert">${error()}</div>` : nothing}
        <button class="w-full cursor-pointer rounded-xl bg-red-400 p-2.5 font-semibold text-zinc-950 disabled:cursor-not-allowed disabled:opacity-50"
          type="submit" ?disabled=${busy() || confirmation() !== WALLET_RESET_CONFIRMATION}>
          ${busy() ? "Resetting..." : "Reset Wallet"}
        </button>
      </form>`);
  };
}
