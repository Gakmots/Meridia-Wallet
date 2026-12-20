import { Encoding } from "../runtime/codecs.js";
import { createComponent, createMemo, createRenderEffect, createSignal, onCleanup } from "../runtime/solid-reactivity.js";
import { delegateEvents, insert, template } from "../runtime/wallet-dom.js";
import { useModal, useSettings, WalletClient, walletViewMode } from "../runtime/wallet-environment.js";
import { WalletViewMode } from "../runtime/wallet-view-client.js";
import { renderSettingsToggle } from "../settings-toggle.js";
import { mergeClasses } from "../vendor/classes.js";
import { WebAuthnPrf } from "../webauthn-prf.js";
import { OnboardingHeading, useOnboarding } from "./onboarding-context.js";
import { OnboardingStep } from "./setup-state.js";

export async function registerBiometrics(request, onStatus) {
  if (walletViewMode === WalletViewMode.SIDE_PANEL) {
    const result = await WalletClient.registerPasskeyPopup(request);
    if (!result.success) throw result.cancelled ? new DOMException(result.error, "NotAllowedError") : new Error(result.error);
    return;
  }
  const credential = await WebAuthnPrf.register(onStatus);
  try {
    await WalletClient.registerPasskey({
      credentialId: credential.credentialId,
      kdfSalt: credential.kdfSalt,
      prfOutput: Encoding.marshalBase64(credential.secret),
      ...request,
    });
  } finally {
    credential.secret.fill(0);
  }
}

export const SettingsToggle = props => renderSettingsToggle(props, mergeClasses);

const biometricsCard = template('<div class="w-full space-y-3 rounded-xl bg-zinc-900 p-6"><p class="leading-5 text-zinc-400">Turn on biometric unlock to open your wallet without typing your password. You can change this later in your settings.</p><button class="bg-primary-200 active:bg-primary-200/80 transition-100 w-full cursor-pointer rounded-xl p-2.5 font-semibold text-zinc-950 disabled:cursor-not-allowed disabled:opacity-50">Continue</button></div>');

export function JupiterSyncBiometrics() {
  const { setStep, syncPassword, setSyncPassword } = useOnboarding();
  const { refresh } = useSettings();
  const { alert } = useModal();
  const [status, setStatus] = createSignal(null);
  const description = createMemo(() => {
    if (status() === "registering") return "Registering...";
    if (status() === "verifying") return "Verifying...";
    return "Turning this on continues to the next step";
  });
  onCleanup(() => setSyncPassword(undefined));

  function continueSetup() { setStep(OnboardingStep.SHARED_RECOMMEMDED_SETTINGS); }

  async function setupBiometrics() {
    if (status() !== null) return;
    setStatus("registering");
    try {
      const password = syncPassword();
      if (!password) throw new Error("Jupiter Sync password is no longer available");
      await registerBiometrics({ source: "onboarding", password }, setStatus);
    } catch (error) {
      if (!WebAuthnPrf.isCancellation(error)) {
        console.error("Biometric setup after Jupiter Sync failed", error);
        alert({ title: "Setup Failed", content: "Biometric registration failed. Try again or continue with your password." });
      }
      setStatus(null);
      return;
    }
    await refresh().catch(error => console.error("Failed to refresh biometric settings", error));
    continueSetup();
  }

  delegateEvents(["click"]);
  const card = biometricsCard();
  const [instructions, button] = card.children;
  insert(card, createComponent(OnboardingHeading, { title: "Wallets Saved" }), instructions);
  insert(card, createComponent(SettingsToggle, {
    get checked() { return status() !== null; },
    get disabled() { return status() !== null; },
    onChange(enabled) { if (enabled) setupBiometrics(); },
    cardClass: "bg-zinc-800",
    title: "Biometric Unlock",
    get description() { return description(); },
  }), button);
  button.$$click = continueSetup;
  createRenderEffect(() => { button.disabled = status() !== null; });
  return card;
}

export function useWalletLabelBiometrics() {
  const { refresh } = useSettings();
  const [credential, setCredential] = createSignal();
  const [status, setStatus] = createSignal(null);
  const hasPendingCredential = () => credential() !== undefined;
  let revision = 0;
  let disposed = false;

  function reset() {
    revision++;
    credential()?.secret.fill(0);
    setCredential(undefined);
  }

  async function enable() {
    if (disposed || status() !== null || hasPendingCredential()) return;
    const currentRevision = ++revision;
    setStatus("registering");
    try {
      const next = await WebAuthnPrf.register(progress => {
        if (currentRevision === revision) setStatus(progress);
      });
      if (currentRevision !== revision) {
        next.secret.fill(0);
        return;
      }
      setCredential(next);
    } catch (error) {
      if (currentRevision === revision) throw error;
      console.error("Superseded biometric registration failed", error);
    } finally {
      setStatus(null);
    }
  }

  async function save(password) {
    const pending = credential();
    if (!pending) return;
    try {
      await WalletClient.registerPasskey({
        source: "onboarding", password, credentialId: pending.credentialId,
        kdfSalt: pending.kdfSalt, prfOutput: Encoding.marshalBase64(pending.secret),
      });
    } finally {
      reset();
    }
    try { await refresh(); }
    catch (error) { console.error("Failed to refresh biometric settings", error); }
  }

  onCleanup(() => {
    disposed = true;
    reset();
  });
  return { hasPendingCredential, status, enable, reset, save };
}
