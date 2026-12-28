import { t } from "../i18n/index.js";
import { insert } from "../runtime/dom-slots.js";
import { Show, createComponent, createRenderEffect, createSignal, onMount } from "../runtime/solid-reactivity.js";
import { LedgerAction } from "../hardware/wallet-devices.js";
import { OnboardingStep, WalletImportType } from "./setup-state.js";

const addressesPerPath = 20;
const phases = { CONNECTION: "connecting", ADDRESSES: "retrieving_addresses", FAILED: "failed_to_connect" };
const buttonLabels = { [phases.CONNECTION]: t("Connecting..."), [phases.ADDRESSES]: t("Retrieving addresses..."), [phases.FAILED]: t("Reconnect") };

function keystoneError(error) {
  if (typeof error === "string") return error;
  if (error && typeof error === "object" && "message" in error && typeof error.message === "string") return error.message;
  return t("An unknown error has occured, please try again.");
}

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

async function discoverAccounts(device, customPath, setProgress) {
  if (customPath) return [await device.getAddress({ type: "custom", path: device.normalizePath(customPath) })];

  const paths = device.derivationPaths.flatMap(type => Array.from(
    { length: addressesPerPath }, (_, index) => ({ type, index }),
  ).filter(({ index }) => type !== "backpack-legacy" || index !== 0));
  paths.push({ type: "root" });

  if (device.getAddresses) {
    const accounts = await device.getAddresses(paths, setProgress);
    device.orderDiscoveredAccounts?.(accounts);
    return accounts;
  }

  const accounts = [];
  for (const path of paths) {
    accounts.push(await device.getAddress(path));
    setProgress(100 * accounts.length / paths.length);
  }
  return accounts;
}

export function createHardwareImportScreens({ Ledger, Keystone, Heading, ProgressBar, useOnboarding, useModal, useMetrics }) {
  const ledger = {
    type: WalletImportType.LEDGER,
    title: t("Connect Ledger"),
    instructions: [
      t("Connect and unlock your Ledger device"), t("Approve all relevant browser permissions"),
      t("Open the Solana app on your Ledger device"),
    ],
    derivationPaths: ["legacy", "current", "ledger-live", "backpack-legacy"],
    normalizePath: path => path.replace("m/", ""),
    async connect(setRequiredAction) {
      await Ledger.pairDevice();
      await Ledger.getAppConfiguration(setRequiredAction);
      setRequiredAction(null);
    },
    async getAddress(options) {
      const { address, path } = await Ledger.getAddress(options);
      return { address, path, mfp: "" };
    },
    errorMessage: error => Ledger.extractErrorMessage(error),
    errorInfo: error => ({ type: "ledger:import", ...Ledger.describeError(error) }),
  };
  const keystone = {
    type: WalletImportType.KEYSTONE,
    title: t("Connect Keystone"),
    instructions: [
      t("Unlock your Keystone device and connect to it via a suitable USB cable"),
      t("Approve all connection requests on your Keystone device as needed"), t("Approve all relevant browser permissions"),
    ],
    derivationPaths: ["current", "legacy", "ledger-live", "backpack-legacy"],
    normalizePath: path => path,
    connect: () => Keystone.pairDevice(),
    getAddresses: (paths, progress) => Keystone.getAddresses(paths, progress),
    async getAddress(options) {
      const { address, path, mfp } = await Keystone.getAddress(options);
      return { address, path, mfp };
    },
    orderDiscoveredAccounts(accounts) {
      const firstLegacyPath = Keystone.getDerivationPath({ type: "legacy", index: 0 });
      const index = accounts.findIndex(account => account.path === firstLegacyPath);
      if (index !== -1) accounts.splice(1, 0, ...accounts.splice(index, 1));
    },
    errorMessage: keystoneError,
    errorInfo: () => ({ type: "keystone:import" }),
  };

  function importScreen(device) {
    return function ImportDevice() {
      const { importForm, setStep, updateImportForm } = useOnboarding();
      const [phase, setPhase] = createSignal(phases.CONNECTION);
      const [error, setError] = createSignal(null);
      const [progress, setProgress] = createSignal(0);
      const modal = useModal();
      const { recordError } = useMetrics();
      const [requiredAction, setRequiredAction] = createSignal(null);

      async function connect() {
        try {
          setPhase(phases.CONNECTION);
          await device.connect(setRequiredAction);
          setPhase(phases.ADDRESSES);
          const form = importForm();
          const customPath = "customDerivationPath" in form ? form.customDerivationPath : undefined;
          const accounts = await discoverAccounts(device, customPath, setProgress);
          updateImportForm({ type: device.type, accounts });
          setStep(OnboardingStep.SHARED_CHOOSE_ADDRESSES);
        } catch (reason) {
          console.error(reason);
          const message = device.errorMessage(reason);
          modal.alert({ title: t("Failed to Connect"), content: message });
          recordError(reason, { error: device.errorInfo(reason) });
          setError(message);
          setProgress(0);
          setPhase(phases.FAILED);
        }
      }

      onMount(() => connect());
      const card = element("wa-card", "setup-card");
      const instructions = element("ul", "list-inside list-decimal space-y-2");
      instructions.append(...device.instructions.map(instruction => element("li", undefined, instruction)));
      const status = document.createElement("div");
      const progressHeader = element("div", "flex items-center justify-between text-zinc-400");
      const percentage = element("div");
      progressHeader.append(element("div", undefined, t("Progress")), percentage);
      status.append(progressHeader);
      const button = element("wa-button", "mt-4 w-full");
      button.variant = "brand";
      card.append(instructions, status, button);

      insert(card, createComponent(Heading, { title: device.title, previousStep: OnboardingStep.IMPORT_HARDWARE_WALLET }), instructions);
      insert(percentage, () => `${Math.round(progress())}%`);
      insert(status, createComponent(ProgressBar, { get value() { return progress(); } }), null);
      button.addEventListener("click", () => {
        if (phase() !== phases.FAILED) return;
        setError(null);
        connect();
      });
      insert(button, () => {
        if (requiredAction() === LedgerAction.UnlockDevice) return t("Unlock Ledger");
        if (requiredAction() === LedgerAction.ConfirmOpenApp) return t("Open Solana App on Ledger");
        return buttonLabels[phase()];
      });
      insert(card, createComponent(Show, {
        get when() { return error(); },
        get children() {
          const warning = element("p", "mt-2 text-sm leading-4 text-red-400", t("Error: "));
          insert(warning, error, null);
          return warning;
        },
      }), null);
      createRenderEffect(() => {
        button.disabled = phase() === phases.CONNECTION;
      });
      return card;
    };
  }

  return { ImportLedger: importScreen(ledger), ImportKeystone: importScreen(keystone) };
}
