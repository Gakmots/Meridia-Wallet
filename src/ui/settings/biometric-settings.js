import { html, nothing } from "../vendor/lit-html.js";
import { createSignal } from "../runtime/solid-reactivity.js";
import { WalletRoute } from "../wallet-routes.js";
import { checkmark, renderSettingsPage } from "./settings-layout.js";

const passwordField = "password-input";
const waitingForBiometrics = "Waiting for biometrics...";

function biometricOption({ enable, selected, disabled, interactive, choose, progress }) {
  const tone = selected ? "ring-1 ring-primary-200 text-zinc-50" : "text-zinc-400";
  const hover = interactive ? " hover:bg-zinc-800/75 hover:text-zinc-50 cursor-pointer" : "";
  const icon = enable ? "i-tabler:fingerprint text-green-400" : "i-tabler:fingerprint-off text-red-400";
  return html`<button class="transition-100 flex w-full items-center gap-4 rounded-xl bg-zinc-900 px-4 py-4 disabled:cursor-not-allowed disabled:opacity-50 ${tone}${hover}"
    ?disabled=${disabled} @click=${choose}><div class="size-5 ${icon}"></div><div>${enable ? "Enable" : "Disable"}</div><div class="flex-1"></div>${progress
      ? html`<div class="text-sm text-zinc-400">${progress}</div>` : nothing}${checkmark(selected)}</button>`;
}

function passwordPrompt({ disable, submitting, progress, error, cancel, clearError, submit }) {
  const action = disable ? "Disable" : "Continue";
  const accent = disable ? "bg-red-400 active:bg-red-400/80" : "bg-primary-200 active:bg-primary-200/80";
  const ring = error ? "ring-red-400" : "ring-zinc-800 focus:ring-primary-200";
  return html`<form class="space-y-3 rounded-xl bg-zinc-900 p-4" @submit=${submit}>
    <div class="space-y-1">
      <label class="text-zinc-400" for=${passwordField}>Current Password</label>
      <input class="transition-100 w-full rounded-xl bg-zinc-950 p-3 ring-1 outline-none ${ring}"
        id=${passwordField} name=${passwordField} minlength="6" type="password"
        placeholder=${disable ? "Confirm password to disable" : "Confirm password to enable"} @input=${clearError}>
      ${error ? html`<div class="text-sm text-red-400">${error}</div>` : nothing}
    </div>
    <div class="flex gap-3">
      <button class="transition-100 flex-1 cursor-pointer rounded-xl bg-zinc-800 p-2.5 font-semibold active:bg-zinc-800/75"
        type="button" ?disabled=${submitting} @click=${cancel}>Cancel</button>
      <button class="flex-1 cursor-pointer rounded-xl p-2.5 ${accent} transition-100 font-semibold text-zinc-950 disabled:cursor-wait disabled:bg-zinc-700 disabled:text-zinc-400"
        type="submit" ?disabled=${submitting}>${submitting ? (disable ? "Disabling..." : progress) : action}</button>
    </div>
  </form>`;
}

export function createBiometricSigningScreen({ PageHeader, WalletClient, useSettings, useNavigate }) {
  return function BiometricSigningScreen() {
    const { settings, refresh, isBiometricEnabled } = useSettings();
    const navigate = useNavigate();
    const [busy, setBusy] = createSignal(false);
    const [showPassword, setShowPassword] = createSignal(false);
    const [error, setError] = createSignal("");

    async function change(enabled, password) {
      if (busy()) return;
      setBusy(true);
      setError("");
      try {
        await WalletClient.setBiometricSigning({ enabled, password });
        await refresh();
        setShowPassword(false);
      } catch (failure) {
        setError(failure instanceof Error ? failure.message : "Could not update signature verification.");
      } finally {
        setBusy(false);
      }
    }

    return renderSettingsPage(PageHeader, "Verify Every Signature", header => {
      const enabled = settings.biometricSigning === true;
      return html`${header}
        <p class="leading-tight text-zinc-400">Use your enrolled passkey to verify each software-wallet signing request. Auto Approve and Auto Earn are paused while this is enabled.</p>
        <div class="space-y-2">
          ${biometricOption({
            enable: true, selected: enabled, disabled: busy(), interactive: !busy() && !enabled,
            choose: () => {
              if (enabled) return;
              if (isBiometricEnabled()) void change(true);
              else navigate(WalletRoute.SETTINGS_PASSKEY);
            },
            progress: busy() && !enabled ? waitingForBiometrics : null,
          })}
          ${biometricOption({
            enable: false, selected: !enabled, disabled: busy(), interactive: !busy() && enabled,
            choose: () => { if (enabled) setShowPassword(true); },
          })}
        </div>
        ${showPassword() ? passwordPrompt({
          disable: true, submitting: busy(), error: error(), clearError: () => setError(""),
          cancel: () => { setShowPassword(false); setError(""); },
          submit: event => {
            event.preventDefault();
            const password = new FormData(event.currentTarget).get(passwordField);
            if (password) void change(false, password);
          },
        }) : error() ? html`<div class="text-sm text-red-400" role="alert">${error()}</div>` : nothing}
        ${!isBiometricEnabled() ? html`<p class="leading-tight text-zinc-400">Set up Biometric Unlock to enroll a passkey first.</p>` : nothing}`;
    });
  };
}

export function createBiometricSettings({ PageHeader, WalletClient, registerBiometrics, useModal, useSettings }) {
  return function PasskeySettingsScreen() {
    const { alert } = useModal();
    const { refresh, isPasskeySupported, isBiometricEnabled } = useSettings();
    const [busy, setBusy] = createSignal(false);
    const [progress, setProgress] = createSignal(waitingForBiometrics);
    const [mode, setMode] = createSignal(null);
    const [error, setError] = createSignal("");
    const clearError = () => setError("");

    function chooseMode(next) {
      setMode(next);
      clearError();
    }

    async function enableBiometrics(password) {
      try {
        await WalletClient.verifyPassword({ password });
      } catch (failure) {
        console.error("Password verification failed", failure);
        setError("Incorrect password");
        return;
      }
      setProgress(waitingForBiometrics);
      try {
        await registerBiometrics({ source: "settings", password }, stage => {
          setProgress(stage === "registering" ? "Registering..." : "Verifying...");
        });
        await refresh();
        setMode(null);
      } catch (failure) {
        console.error("Biometric registration failed", failure);
        alert({
          title: "Setup Failed",
          content: "Biometric registration failed. Try again or use your password.",
        });
      }
    }

    async function disableBiometrics(password) {
      try {
        await WalletClient.removePasskey({ source: "settings", password });
        await refresh();
        setMode(null);
      } catch (failure) {
        console.error("Failed to disable biometric unlock", failure);
        setError("Incorrect password");
      }
    }

    async function submit(event) {
      event.preventDefault();
      const password = new FormData(event.currentTarget).get(passwordField)?.toString();
      const action = mode();
      if (!password || busy() || !action) return;
      setBusy(true);
      clearError();
      try {
        if (action === "disable") await disableBiometrics(password);
        else await enableBiometrics(password);
      } finally {
        setBusy(false);
      }
    }

    return renderSettingsPage(PageHeader, "Biometric Unlock", header => {
      const enabled = isBiometricEnabled();
      const supported = isPasskeySupported();
      const submitting = busy();
      const action = mode();
      return html`${header}
        <div class="space-y-2">
          ${biometricOption({
            enable: true, selected: enabled, disabled: submitting || !supported, interactive: !submitting && supported,
            choose: () => { if (!enabled) chooseMode("enable"); },
            progress: submitting && !enabled ? progress() : null,
          })}
          ${biometricOption({
            enable: false, selected: !enabled, disabled: submitting, interactive: !submitting,
            choose: () => { if (enabled) chooseMode("disable"); },
          })}
        </div>
        ${action === (enabled ? "disable" : "enable") ? passwordPrompt({
          disable: enabled, submitting, progress: progress(), error: error(), clearError, submit,
          cancel: () => chooseMode(null),
        }) : nothing}
        <div class="space-y-2 text-zinc-300">
          <div class="leading-tight">${enabled
            ? "Biometric unlock is active. Your password still works as a fallback."
            : "Use your device's secure unlock prompt instead of typing your wallet password."}</div>
          ${!supported ? html`<div class="leading-tight text-zinc-400">Not available in this browser. A supported Chromium browser with a platform authenticator is required.</div>` : nothing}
        </div>`;
    });
  };
}
