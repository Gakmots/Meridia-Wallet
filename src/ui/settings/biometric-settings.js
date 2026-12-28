import { t } from "../i18n/index.js";
import { WebAuthnPrf } from "../webauthn-prf.js";
import { html, nothing } from "../vendor/lit-html.js";
import { createSignal } from "../runtime/solid-reactivity.js";
import { WalletRoute } from "../wallet-routes.js";
import { preferenceRow, renderSettingsPage } from "./settings-layout.js";

function cancellationNotice(toast, navigate) {
  toast.show({
    message: t("Biometric verification cancelled. Settings unchanged."),
    action: { label: t("Open Settings"), run: () => navigate(WalletRoute.SETTINGS) },
  });
}

const passwordField = "password-input";
const waitingForBiometrics = t("Waiting for biometrics...");

function biometricOption({ enable, ...props }) {
  return preferenceRow({
    ...props, label: enable ? t("Enable") : t("Disable"),
    icon: enable ? "i-tabler:fingerprint text-green-400" : "i-tabler:fingerprint-off text-red-400",
  });
}

function passwordPrompt({ disable, submitting, progress, error, cancel, clearError, submit }) {
  const action = disable ? t("Disable") : t("Continue");
  const accent = disable ? "wa-danger" : "wa-brand";
  const ring = error ? "ring-red-400" : "ring-zinc-800 focus:ring-primary-200";
  return html`<form class="space-y-3 rounded-xl bg-zinc-900 p-4" @submit=${submit}>
    <div class="space-y-1">
      <label class="text-zinc-400" for=${passwordField}>${t("Current Password")}</label>
      <input class="transition-100 w-full rounded-xl bg-zinc-950 p-3 ring-1 outline-none ${ring}"
        id=${passwordField} name=${passwordField} minlength="6" type="password"
        placeholder=${disable ? t("Confirm password to disable") : t("Confirm password to enable")} @input=${clearError}>
      ${error ? html`<div class="text-sm text-red-400">${error}</div>` : nothing}
    </div>
    <div class="flex gap-3">
      <wa-button appearance="filled" class="flex-1"
        type="button" ?disabled=${submitting} @click=${cancel}>${t("Cancel")}</wa-button>
      <button class="flex-1 ${accent}"
        type="submit" ?disabled=${submitting}>${submitting ? (disable ? t("Disabling...") : progress) : action}</button>
    </div>
  </form>`;
}

export function createBiometricSigningScreen({ PageHeader, WalletClient, useSettings, useNavigate, useToast }) {
  return function BiometricSigningScreen() {
    const { settings, refresh, isBiometricEnabled } = useSettings();
    const navigate = useNavigate();
    const toast = useToast();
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
        if (failure?.message === "Biometric confirmation was cancelled.") return cancellationNotice(toast, navigate);
        setError(failure instanceof Error ? failure.message : t("Could not update signature verification."));
      } finally {
        setBusy(false);
      }
    }

    return renderSettingsPage(PageHeader, t("Verify Every Signature"), header => {
      const enabled = settings.biometricSigning === true;
      return html`${header}
        <p class="leading-tight text-zinc-400">${t("Use your enrolled passkey to verify each software-wallet signing request. Auto Approve and Auto Earn are paused while this is enabled.")}</p>
        <div class="space-y-2">
          ${biometricOption({
            enable: true, selected: enabled, disabled: busy(),
            choose: () => {
              if (enabled) return;
              if (isBiometricEnabled()) void change(true);
              else navigate(WalletRoute.SETTINGS_PASSKEY);
            },
            progress: busy() && !enabled ? waitingForBiometrics : null,
          })}
          ${biometricOption({
            enable: false, selected: !enabled, disabled: busy(),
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
        ${!isBiometricEnabled() ? html`<p class="leading-tight text-zinc-400">${t("Set up Biometric Unlock to enroll a passkey first.")}</p>` : nothing}`;
    });
  };
}

export function createBiometricSettings({ PageHeader, WalletClient, registerBiometrics, useModal, useSettings, useNavigate, useToast }) {
  return function PasskeySettingsScreen() {
    const navigate = useNavigate();
    const toast = useToast();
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
        setError(t("Incorrect password"));
        return;
      }
      setProgress(waitingForBiometrics);
      try {
        await registerBiometrics({ source: "settings", password }, stage => {
          setProgress(stage === "registering" ? t("Registering...") : t("Verifying..."));
        });
        await refresh();
        setMode(null);
      } catch (failure) {
        if (WebAuthnPrf.isCancellation(failure)) {
          setMode(null);
          return cancellationNotice(toast, navigate);
        }
        console.error("Biometric registration failed", failure);
        alert({
          title: t("Setup Failed"),
          content: t("Biometric registration failed. Try again or use your password."),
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
        setError(t("Incorrect password"));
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

    return renderSettingsPage(PageHeader, t("Biometric Unlock"), header => {
      const enabled = isBiometricEnabled();
      const supported = isPasskeySupported();
      const submitting = busy();
      const action = mode();
      return html`${header}
        <div class="space-y-2">
          ${biometricOption({
            enable: true, selected: enabled, disabled: submitting || !supported,
            choose: () => { if (!enabled) chooseMode("enable"); },
            progress: submitting && !enabled ? progress() : null,
          })}
          ${biometricOption({
            enable: false, selected: !enabled, disabled: submitting,
            choose: () => { if (enabled) chooseMode("disable"); },
          })}
        </div>
        ${action === (enabled ? "disable" : "enable") ? passwordPrompt({
          disable: enabled, submitting, progress: progress(), error: error(), clearError, submit,
          cancel: () => chooseMode(null),
        }) : nothing}
        <div class="space-y-2 text-zinc-300">
          <div class="leading-tight">${enabled
            ? t("Biometric unlock is active. Your password still works as a fallback.")
            : t("Use your device's secure unlock prompt instead of typing your wallet password.")}</div>
          ${!supported ? html`<div class="leading-tight text-zinc-400">${t("Not available in this browser. A supported Chromium browser with a platform authenticator is required.")}</div>` : nothing}
        </div>`;
    });
  };
}
