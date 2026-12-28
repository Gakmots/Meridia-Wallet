import { t } from "../i18n/index.js";
import { createUuidV7 } from "../../shared/uuid-v7.js";
import { createMemo, createSignal, createStore, onCleanup } from "../runtime/solid-reactivity.js";
import { OnboardingStep } from "./setup-state.js";
import { useSyncRelay } from "./sync-relay.js";
import { encodeMnemonic, formatPrivateKeyForSync } from "./wallet-keys.js";

export const syncExportViews = {
  CHOOSE_WALLETS: "choose-wallets",
  QR_CODE: "qr-code",
  CONFIRMATION: "confirmation",
  CONFIRMATION_EXPORTING: "confirmation-exporting",
};

const passwordField = "password-input";

export function useSyncExportState({ WalletClient, useWallet, useModal, useOnboarding }) {
  const { accounts } = useWallet();
  const { connect } = useSyncRelay(createUuidV7);
  const modal = useModal();
  const { setStep } = useOnboarding();
  const [view, setView] = createSignal(syncExportViews.CHOOSE_WALLETS);
  const [exportable, setExportable] = createStore(accounts().flatMap(account =>
    account.type === "standalone" || account.type === "mnemonic" && !account.requiresPassphrase
      ? { label: account.label, address: account.address, isSelected: true } : [],
  ));
  const selectedCount = createMemo(() => exportable.filter(account => account.isSelected).length);
  const [qrPayload, setQrPayload] = createSignal();
  let closed = false;
  let sendPayload = () => { throw new Error("Connection not initialised yet"); };
  onCleanup(() => { closed = true; });

  function pairingError() {
    modal.alert({
      title: t("Could Not Verify Pairing"),
      content: t("Go back to start a new sync and scan the new QR code. If pairing still fails, update Jupiter Mobile and try again."),
    });
  }

  async function start() {
    if (selectedCount() === 0) return;
    setView(syncExportViews.QR_CODE);
    connect({
      type: "export",
      onOpen: value => { setQrPayload(value); },
      onUnverifiedPairing: pairingError,
      onDisconnected() {
        if (closed) return;
        modal.alert({
          title: t("Jupiter Sync Disconnected"),
          content: t("The connection closed before your phone confirmed the import. Start a new sync to try again."),
        });
        setStep(OnboardingStep.JUPITER_SYNC_TYPE);
      },
      onReady(send) {
        sendPayload = send;
        setView(syncExportViews.CONFIRMATION);
      },
      onDone() { setStep(OnboardingStep.FINAL_STEP); },
    });
  }

  function incorrectPassword() {
    modal.alert({ title: t("Incorrect Password"), content: t("The password you entered is incorrect.") });
  }

  async function confirm(event) {
    event.preventDefault();
    if (view() !== syncExportViews.CONFIRMATION) return;
    const password = new FormData(event.target).get(passwordField)?.toString().trim() || "";
    if (!password) {
      incorrectPassword();
      return;
    }

    setView(syncExportViews.CONFIRMATION_EXPORTING);
    const payload = { type: "accounts", accounts: [] };
    try {
      for (const account of exportable) {
        if (!account.isSelected) continue;
        if (closed) return;
        const exported = await WalletClient.export({ password, address: account.address });
        if (closed) return;

        const privateKey = formatPrivateKeyForSync(exported.privateKey, account.address);
        if (exported.type === "standalone") {
          payload.accounts.push({ type: "private_key", label: account.label, private_key: privateKey });
        } else {
          payload.accounts.push({
            type: "seed_phrase", label: account.label, private_key: privateKey,
            seed_phrase: encodeMnemonic(exported.mnemonic), derivation_path: exported.path,
          });
        }
      }
    } catch {
      if (closed) return;
      incorrectPassword();
      setView(syncExportViews.CONFIRMATION);
      return;
    }
    if (closed) return;
    try {
      sendPayload(payload);
    } catch {
      modal.alert({ title: t("Jupiter Sync Disconnected"), content: t("The wallets could not be sent. Start a new sync to try again.") });
      setStep(OnboardingStep.JUPITER_SYNC_TYPE);
    }
  }

  return { view, exportable, setExportable, selectedCount, qrPayload, start, confirm };
}
