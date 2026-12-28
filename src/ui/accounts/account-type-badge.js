import { createComponent, createMemo, createRenderEffect, Show } from "../runtime/solid-reactivity.js";
import { trezor } from "../vendor/wallet-icons.js";
import { createSvgIcon } from "../components/svg-icon.js";

export const TrezorIcon = createSvgIcon(trezor);

export function createAccountTypeBadge({ useWallet, LedgerIcon, KeystoneIcon, classes }) {
  const icons = {
    ledger: { Component: LedgerIcon, style: "ml-1.5 size-4 fill-zinc-400" },
    keystone: { Component: KeystoneIcon, style: "ml-1 size-5 fill-zinc-400" },
    trezor: { Component: TrezorIcon, style: "ml-1 size-5 fill-zinc-400" },
  };

  return function AccountTypeBadge(props) {
    const { accounts } = useWallet();
    const type = createMemo(() => accounts().find(account => account.address === props.address)?.type);
    return createComponent(Show, {
      get when() { return type(); },
      keyed: true,
      children(accountType) {
        if (accountType === "readonly") {
          const icon = document.createElement("div");
          createRenderEffect(() => { icon.className = classes("i-tabler:spy ml-1 size-4.5 text-zinc-400", props.class); });
          return icon;
        }
        const entry = icons[accountType];
        if (entry) return createComponent(entry.Component, { get class() { return classes(entry.style, props.class); } });
      },
    });
  };
}
