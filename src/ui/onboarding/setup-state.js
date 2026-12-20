import { createComponent, createContext, createSignal, onMount, useContext } from "../runtime/solid-reactivity.js";

export const OnboardingStep = {
  MAIN: "main",
  IMPORT_TYPE: "import-type",
  IMPORT_SEED_PHRASE: "import-seed-phrase",
  IMPORT_PRIVATE_KEY: "import-private-key",
  IMPORT_HARDWARE_WALLET: "import-hardware-wallet",
  IMPORT_LEDGER: "import-ledger",
  IMPORT_KEYSTONE: "import-keystone",
  IMPORT_TREZOR: "import-trezor",
  IMPORT_READONLY: "import-readonly",
  CREATE_TYPE: "create-type",
  CREATE_SEED_PHRASE_WARNING: "create-seed-phrase-warning",
  CREATE_SEED_PHRASE_VIEW: "create-seed-phrase-view",
  EXISTING_SEED_PHRASE: "existing-seed-phrase",
  SHARED_CHOOSE_ADDRESSES: "shared-choose-addresses",
  SHARED_LABEL_WALLET: "shared-label-wallet",
  SHARED_RECOMMEMDED_SETTINGS: "shared-recommended-settings",
  SHARED_SPENDING_LIMIT: "shared-spending-limit",
  JUPITER_SYNC_TYPE: "jupiter-sync-type",
  JUPITER_SYNC_EXPORT: "jupiter-sync-export",
  JUPITER_SYNC_IMPORT: "jupiter-sync-import",
  JUPITER_SYNC_BIOMETRICS: "shared-jupiter-sync-biometrics",
  FINAL_STEP: "final-step"
};

export const WalletImportType = {
  READONLY: "Readonly",
  SEED_PHRASE: "Seed Phrase",
  EXISTING_SEED_PHRASE: "Existing Seed Phrase",
  PRIVATE_KEY: "Private Key",
  LEDGER: "Ledger",
  KEYSTONE: "Keystone",
  TREZOR: "Trezor"
};

export function createOnboardingState({ useSearchParams }) {
  const context = createContext();

  function OnboardingProvider(props) {
    const [step, setStep] = createSignal(OnboardingStep.MAIN);
    const [importForm, setImportForm] = createSignal({ type: "__empty__" });
    const [syncPassword, setSyncPassword] = createSignal();
    const [routeParameters, setRouteParameters] = useSearchParams();

    onMount(() => {
      if (routeParameters.type === "jupiter-sync") {
        setStep(OnboardingStep.JUPITER_SYNC_TYPE);
        setRouteParameters({ type: undefined }, { replace: true });
      }
    });

    return createComponent(context.Provider, {
      value: {
        step, setStep, importForm, syncPassword, setSyncPassword,
        updateImportForm: patch => setImportForm(current => ({ ...current, ...patch })),
        resetImportForm: () => setImportForm({ type: "__empty__" }),
      },
      get children() { return props.children; },
    });
  }

  function useOnboarding() {
    const state = useContext(context);
    if (!state) throw new Error("useOnboard must be used within a OnboardProvider");
    return state;
  }

  return { OnboardingProvider, useOnboarding };
}
