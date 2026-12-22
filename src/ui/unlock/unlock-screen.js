import { html, nothing } from "../vendor/lit-html.js";
import { createComponent, createEffect, createMemo, createSignal, onCleanup, untrack } from "../runtime/solid-reactivity.js";
import { renderView } from "../runtime/render-view.js";

const PASSWORD_FIELD = "password-input";
const LOCK_LAYOUT = "meridia-lock-screen flex flex-col justify-between gap-3 p-4";
const SUBMIT_STYLE = "transition-100 mt-4 w-full cursor-pointer rounded-md p-2.5 text-lg font-semibold";
const PASSWORD_INPUT_STYLE = "transition-100 w-full rounded-md bg-zinc-900 px-3 py-2.5 text-lg ring-1 outline-none";

export function createUnlockScreens({
  BrandMark, LightRays, SettingsToggle, WalletClient, WalletRoute, WebAuthnPrf,
  isSidePanel, encodeBase64, registerBiometrics, useModal, useSearchParams, useSettings, useWallet,
}) {
  function ForgotPasswordScreen(props) {
    const modal = useModal();

    function confirmReset() {
      modal.confirm({
        title: "Confirm Reset Wallet",
        content: "This will permanently wipe your wallet and reset it to the default state and cannot be undone. Ensure that you have backed up your wallet before proceeding!",
        confirmText: "Reset",
        confirmStyle: "danger",
        onConfirm: async () => {
          await WalletClient.factoryReset({});
          window.open(`/popup.html#${WalletRoute.ONBOARD}`, "_blank");
          window.close();
        },
      });
    }

    const screen = document.createElement("div");
    screen.className = LOCK_LAYOUT;
    const showUnlock = () => props.showUnlockView();
    const logo = BrandMark({ class: "mb-2 size-20", locked: true });

    return renderView(screen, () => html`
      <button class="transition-100 -m-2 cursor-pointer p-2 text-zinc-400 hover:text-zinc-50" @click=${showUnlock}>
        <div class="i-tabler:arrow-left size-6"></div>
      </button>
      <div class="flex flex-1 flex-col items-center justify-center">
        ${logo}
        <h1 class="mb-3 text-center text-3xl font-semibold">Forgot your password?</h1>
        <p class="text-center leading-5 opacity-60">
          Unfortunately, we can't retrieve your password since it's stored solely on your device. You can either attempt more passwords, or do a full wipe and reset of your wallet.
        </p>
      </div>
      <button class="transition-100 w-full cursor-pointer rounded-md bg-zinc-800 p-2.5 text-lg font-semibold text-zinc-300 active:bg-zinc-800/75"
        @click=${showUnlock}>Try More Passwords</button>
      <button class="transition-100 w-full cursor-pointer rounded-md bg-red-500 p-2.5 text-lg font-semibold active:bg-red-700"
        @click=${confirmReset}>Wipe &amp; Reset Wallet</button>
    `);
  }

  function UnlockScreen(props) {
    const { unlock, unlockWithPasskey } = useWallet();
    const { settings, isLoaded, isBiometricEnabled, isPasskeySupported } = useSettings();
    const modal = useModal();
    const [passwordHidden, setPasswordHidden] = createSignal(true);
    const [passwordError, setPasswordError] = createSignal("");
    const [biometricError, setBiometricError] = createSignal("");
    const [biometricPending, setBiometricPending] = createSignal(false);
    const [showPassword, setShowPassword] = createSignal(false);
    const [unlocking, setUnlocking] = createSignal(false);
    const [enableBiometrics, setEnableBiometrics] = createSignal(false);
    const [enrollment, setEnrollment] = createSignal(null);
    const passwordDisabled = createMemo(() => !!passwordError() || unlocking());
    const canEnroll = createMemo(() => isLoaded() && isPasskeySupported() && !isBiometricEnabled());
    const enrollmentDescription = createMemo(() => {
      const state = enrollment();
      if (state === "registering") return "Registering...";
      if (state === "verifying") return "Verifying...";
      return "Unlock faster next time";
    });
    const [query] = useSearchParams();
    const approvalId = createMemo(() => typeof query.id === "string" ? query.id : null);
    const isApproval = createMemo(() => approvalId() != null || query.approval !== undefined);

    let biometricAttempt = null;
    let biometricTimeout;
    let attemptNumber = 0;

    onCleanup(() => {
      clearTimeout(biometricTimeout);
      biometricAttempt?.abort();
    });

    async function unlockBiometrically() {
      const credentialId = settings.passkeyCredentialId;
      const salt = settings.passkeyKdfSalt;
      const requestId = approvalId();
      if (!credentialId || !salt) return;

      const currentAttempt = ++attemptNumber;
      clearTimeout(biometricTimeout);
      biometricAttempt?.abort();
      biometricAttempt = new AbortController();
      if (isSidePanel()) biometricTimeout = setTimeout(() => biometricAttempt?.abort(), 12_000);
      setBiometricPending(true);
      setBiometricError("");

      let prfBytes;
      try {
        prfBytes = await WebAuthnPrf.evaluate(credentialId, salt, biometricAttempt.signal);
        clearTimeout(biometricTimeout);
        const prfOutput = encodeBase64(prfBytes);
        if (requestId) {
          await WalletClient.unlockWithPasskey({ prfOutput });
          await WalletClient.approve({ id: requestId, isApproved: true });
        } else {
          await unlockWithPasskey({ prfOutput });
        }
      } catch (error) {
        if (!WebAuthnPrf.isCancellation(error)) {
          console.error("Biometric unlock failed", error);
          setBiometricError("Biometric unlock failed. Try again or use your password.");
        }
      } finally {
        prfBytes?.fill(0);
        if (currentAttempt === attemptNumber) setBiometricPending(false);
      }
    }

    async function enrollAfterUnlock(password) {
      if (!password || !enableBiometrics() || isApproval()) return;
      setShowPassword(true);
      setEnrollment("registering");
      try {
        await registerBiometrics({ source: "unlock", password }, setEnrollment);
      } catch (error) {
        if (!WebAuthnPrf.isCancellation(error)) {
          console.error("Biometric setup on unlock failed", error);
          modal.alert({
            title: "Setup Failed",
            content: "Biometric registration failed. You can enable it later in Settings.",
          });
        }
      } finally {
        setEnrollment(null);
      }
    }

    async function submitPassword(event) {
      event.preventDefault();
      if (unlocking()) return;
      setUnlocking(true);
      const password = new FormData(event.target).get(PASSWORD_FIELD)?.toString() || "";
      const requestId = approvalId();
      try {
        if (requestId) {
          await WalletClient.unlock({ password });
          await WalletClient.approve({ id: requestId, isApproved: true });
        } else {
          await unlock({ password }, () => enrollAfterUnlock(password));
        }
      } catch (error) {
        console.error("Unlock failed", error);
        setPasswordError("Incorrect Password");
      } finally {
        setUnlocking(false);
      }
    }

    const promptKey = createMemo(() => {
      const requestId = approvalId();
      return requestId ? `approval:${requestId}` : query.fresh !== undefined ? "fresh" : null;
    });
    let lastPromptKey = null;
    createEffect(() => {
      const key = promptKey();
      if (!isLoaded() || !key || key === lastPromptKey) return;
      lastPromptKey = key;
      if (untrack(isBiometricEnabled)) unlockBiometrically();
    });
    createEffect(() => {
      if (showPassword() || !isBiometricEnabled()) document.getElementById(PASSWORD_FIELD)?.focus();
    });

    const enrollmentToggle = createMemo(() => canEnroll() && !isApproval() ? createComponent(SettingsToggle, {
      cardClass: "mt-4",
      get checked() { return enableBiometrics(); },
      get disabled() { return enrollment() !== null; },
      onChange: setEnableBiometrics,
      title: "Biometric Unlock",
      get description() { return enrollmentDescription(); },
    }) : nothing);

    function biometricEnrollment() {
      if (!canEnroll()) return nothing;
      if (!isApproval()) return enrollmentToggle();
      return html`
        <div class="mt-4 flex items-center gap-2 rounded-xl bg-yellow-900/15 px-4 py-3 text-sm ring-1 ring-yellow-800">
          <div class="i-tabler:info-circle size-4 flex-none text-yellow-400"></div>
          <span class="flex-1 text-yellow-400">Skip the password next time: enable Biometric Unlock in <span
            class="i-tabler:settings inline-block size-4 align-text-bottom"></span> Settings.</span>
        </div>
      `;
    }

    function clearPasswordError() {
      setPasswordError("");
      setBiometricError("");
    }

    function togglePassword(event) {
      event.preventDefault();
      setPasswordHidden(hidden => !hidden);
    }

    function passwordForm() {
      const inputRing = passwordError() ? "ring-red-400" : "ring-zinc-700 focus:ring-primary-200";
      const buttonStyle = passwordDisabled()
        ? "cursor-not-allowed bg-zinc-700 text-zinc-400"
        : "bg-primary-200 active:bg-primary-200/80 text-zinc-950";
      return html`
        <div class="space-y-3">
          <form @submit=${submitPassword}>
            <div class="relative">
              <input class="${PASSWORD_INPUT_STYLE} ${inputRing}" placeholder="Enter password to unlock"
                id=${PASSWORD_FIELD} name=${PASSWORD_FIELD} minlength="6" spellcheck="false"
                type=${passwordHidden() ? "password" : "text"} @input=${clearPasswordError}>
              <button class="transition-100 absolute right-0 h-12 cursor-pointer px-3.5 text-zinc-500 hover:text-zinc-300"
                type="button" @click=${togglePassword}>
                <div class="size-5.5 ${passwordHidden() ? "i-tabler:eye-off" : "i-tabler:eye"}"></div>
              </button>
            </div>
            ${biometricEnrollment()}
            <button class="${SUBMIT_STYLE} ${buttonStyle}" type="submit" ?disabled=${passwordDisabled()}>
              ${passwordError() || "Unlock"}
            </button>
          </form>
          <div class="flex justify-between">
            ${isBiometricEnabled() ? html`
              <button class="transition-100 flex cursor-pointer items-center gap-1 font-medium text-zinc-400 hover:text-zinc-50"
                @click=${() => setShowPassword(false)}>
                <div class="i-tabler:fingerprint size-4"></div>Unlock with Biometrics
              </button>` : nothing}
            <div class="flex-1"></div>
            <button class="transition-100 cursor-pointer font-medium text-zinc-400 hover:text-zinc-50"
              @click=${() => props.showForgotPasswordView()}>Forgot Password?</button>
          </div>
        </div>
      `;
    }

    function biometricPrompt() {
      return html`
        <div class="space-y-3">
          ${biometricError() ? html`<div class="text-center text-sm text-red-400">${biometricError()}</div>` : nothing}
          <button class="bg-primary-200 active:bg-primary-200/80 transition-100 flex w-full cursor-pointer items-center justify-center gap-2.5 rounded-md p-2.5 text-lg font-semibold text-zinc-950"
            type="button" @click=${unlockBiometrically} ?disabled=${biometricPending()}>
            <div class="i-tabler:fingerprint size-5.5"></div>
            ${biometricPending() ? "Waiting for Biometrics..." : "Unlock with Biometrics"}
          </button>
          <div class="flex justify-end">
            <button class="transition-100 cursor-pointer font-medium text-zinc-400 hover:text-zinc-50"
              @click=${() => setShowPassword(true)}>Unlock with Password</button>
          </div>
        </div>
      `;
    }

    const screen = document.createElement("div");
    screen.className = "meridia-lock-screen meridia-unlock-screen flex flex-col p-4";
    const logo = BrandMark({ class: "mb-4 size-20", locked: true });
    renderView(screen, () => html`
      <div class="flex flex-col items-center gap-2 text-center">
        ${logo}
        <h1 class="text-3xl font-semibold">Welcome Back</h1>
        <p class="text-lg opacity-60">Your personal portal into Solana</p>
      </div>
      ${isBiometricEnabled() && !showPassword() ? biometricPrompt() : passwordForm()}
    `);

    return [createComponent(LightRays, {
      raysOrigin: "top-center",
      raysColor: "#C7F284",
      raysSpeed: .25,
      lightSpread: .69,
      rayLength: 4.2,
      followMouse: false,
      noiseAmount: .1,
      distortion: .03,
      class: "z--1 pointer-events-none fixed inset-0",
    }), screen];
  }

  return { ForgotPasswordScreen, UnlockScreen };
}
