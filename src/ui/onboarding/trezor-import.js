import { address as assertSolanaAddress } from "../../shared/solana-kit.js";
import { Show, createComponent, createRenderEffect, createSignal, onMount } from "../runtime/solid-reactivity.js";
import { delegateEvents, insert, template } from "../runtime/wallet-dom.js";
import { useMetrics, useModal, WalletClient } from "../runtime/wallet-environment.js";
import { addressesPerPath, OnboardingHeading, useOnboarding } from "./onboarding-context.js";
import { OnboardingStep, WalletImportType } from "./setup-state.js";

const instructions = template('<div class="w-full space-y-3 rounded-xl bg-zinc-900 p-6"><ul class="list-inside list-decimal space-y-2"><li>Connect and unlock your Trezor device</li><li>Approve all relevant browser permissions</li><li>Follow the instructions in Trezor Suite</li></ul><button class="transition-100 mt-4 flex h-11 w-full items-center justify-center rounded-xl font-semibold"></button></div>');

function connectionErrorMessage(error) {
  if (typeof error === "string") return error;
  if (error && typeof error === "object" && "message" in error && typeof error.message === "string") return error.message;
  return "An unknown error has occured, please try again.";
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
      modal.alert({ title: "Failed to Connect", content: message });
      recordError(reason, { error: { type: "trezor:import" } });
      setError(message);
      setConnecting(false);
    }
  }

  onMount(() => connect());
  delegateEvents(["click"]);
  const container = instructions();
  const [list, button] = container.children;
  const buttonClass = button.className;
  insert(container, createComponent(OnboardingHeading, {
    title: "Connect Trezor", previousStep: OnboardingStep.IMPORT_HARDWARE_WALLET,
  }), list);
  button.$$click = () => {
    if (connecting()) return;
    setError(null);
    connect();
  };
  insert(button, () => connecting() ? "Connecting..." : "Reconnect");
  insert(container, createComponent(Show, {
    get when() { return error(); },
    get children() {
      const warning = document.createElement("p");
      warning.className = "mt-2 text-sm leading-4 text-red-400";
      insert(warning, () => "Error: " + error());
      return warning;
    },
  }), null);
  createRenderEffect(() => {
    button.className = buttonClass + (connecting()
      ? " bg-zinc-800 text-zinc-400 cursor-pointer"
      : " bg-primary-200 active:bg-primary-200/20 cursor-pointer text-zinc-950");
    button.disabled = connecting();
  });
  return container;
}
