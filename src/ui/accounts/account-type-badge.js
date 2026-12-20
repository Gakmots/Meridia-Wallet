import { createComponent, createMemo, Show } from "../runtime/solid-reactivity.js";
import { spread, template } from "../runtime/wallet-dom.js";

const trezorIcon = template('<svg viewBox="0 0 24 24"fill=none xmlns=http://www.w3.org/2000/svg><path fill-rule=evenodd clip-rule=evenodd d="M5.535 7.74707H18.466V17.7866L12.0005 20.75L5.535 17.7866V7.74707ZM6.97178 9.18385V16.8646L12.0005 19.1694L17.0292 16.8646V9.18385H6.97178Z"></path><path fill-rule=evenodd clip-rule=evenodd d="M12.0005 3.43678C10.6415 3.43678 9.48618 4.59769 9.48618 6.0974L9.48616 7.73863H14.5149V6.0974C14.5149 4.59769 13.3595 3.43678 12.0005 3.43678ZM15.9517 8.45701V6.0974C15.9517 3.86476 14.2123 2 12.0005 2C9.78875 2 8.0494 3.86476 8.0494 6.0974L8.04936 8.45661L8.04932 9.17541H15.9517V8.45701Z">');

export function TrezorIcon(props) {
  const icon = trezorIcon();
  spread(icon, props, true, true);
  return icon;
}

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
          spread(icon, { get class() { return classes("i-tabler:spy ml-1 size-4.5 text-zinc-400", props.class); } });
          return icon;
        }
        const entry = icons[accountType];
        if (entry) return createComponent(entry.Component, { get class() { return classes(entry.style, props.class); } });
      },
    });
  };
}
