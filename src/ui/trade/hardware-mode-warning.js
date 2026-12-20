import { createComponent, createMemo, delegateEvents, Show, template } from "../extension-messenger.js";
import { useViewModeSwitcher } from "../runtime/view-mode-switcher.js";
import { useWallet, walletViewMode } from "../runtime/wallet-environment.js";
import { WalletViewMode } from "../runtime/wallet-view-client.js";

const hardwareModeNotice = template('<div class="space-y-2 rounded-xl bg-yellow-900/15 px-4 py-3 text-sm text-yellow-400 ring-1 ring-yellow-800"><div><button class="transition-100 cursor-pointer font-medium underline underline-offset-2 hover:text-yellow-300">Expand View</button> or use the <button class="transition-100 cursor-pointer font-medium underline underline-offset-2 hover:text-yellow-300">Side Panel Mode</button> to sign transactions with your hardware wallet.');

const useHardwareModeWarning = () => {
    const {
      selectedAccount
    } = useWallet();
    return {
      isVisible: createMemo(() => walletViewMode === WalletViewMode.POPUP && ["ledger", "keystone", "trezor"].includes(selectedAccount()?.type))
    };
  };

const HardwareWarning = () => {
    const {
        isVisible
      } = useHardwareModeWarning(),
      {
        useStandaloneMode,
        useSidepanelMode
      } = useViewModeSwitcher();
    return createComponent(Show, {
      get when() {
        return isVisible();
      },
      get children() {
        var notice = hardwareModeNotice(),
          actions = notice.firstChild,
          description = actions.firstChild,
          openExpanded = description.nextSibling,
          openSidebar = openExpanded.nextSibling;
        description.$$click = () => useStandaloneMode();
        openSidebar.$$click = () => useSidepanelMode();
        return notice;
      }
    });
  };

delegateEvents(["click"]);

export { HardwareWarning, useHardwareModeWarning };
