import { t } from "../i18n/index.js";
import { html } from "../vendor/lit-html.js";
import { renderView } from "../runtime/render-view.js";
import { createComponent, createMemo, Show } from "../runtime/solid-reactivity.js";
import { useViewModeSwitcher } from "../runtime/view-mode-switcher.js";
import { useWallet, walletViewMode } from "../runtime/wallet-environment.js";
import { WalletViewMode } from "../runtime/wallet-view-client.js";

export function useHardwareModeWarning() {
  const { selectedAccount } = useWallet();
  return {
    isVisible: createMemo(() => walletViewMode === WalletViewMode.POPUP &&
      ["ledger", "keystone", "trezor"].includes(selectedAccount()?.type)),
  };
}

export function HardwareWarning() {
  const { isVisible } = useHardwareModeWarning();
  const { useStandaloneMode, useSidepanelMode } = useViewModeSwitcher();
  return createComponent(Show, {
    get when() { return isVisible(); },
    get children() {
      const notice = document.createElement("wa-callout");
      notice.variant = "warning";
      return renderView(notice, () => html`
        <button type="button" class="font-medium underline" @click=${() => useStandaloneMode()}>${t("Expand View")}</button>
        ${t("or use the")} <button type="button" class="font-medium underline" @click=${() => useSidepanelMode()}>${t("Side Panel Mode")}</button>
        ${t("to sign transactions with your hardware wallet.")}`);
    },
  });
}
