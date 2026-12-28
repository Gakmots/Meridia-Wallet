import { html, nothing } from "../vendor/lit-html.js";
import { renderView, resolveView } from "../runtime/render-view.js";
import { createComponent, For } from "../runtime/solid-reactivity.js";
import { ScrollArea } from "../components/scroll-area.js";
import { ShortAddress } from "../components/short-address.js";
import { Avatar } from "../components/wallet-avatar.js";

export function syncWalletList(accounts, toggle) {
  return createComponent(ScrollArea, {
    class: "max-h-40vh space-y-2",
    get children() {
      return createComponent(For, {
        get each() { return accounts(); },
        children(account, index) {
          const avatar = createComponent(Avatar, { id: account.address, class: "size-9 shrink-0" });
          const address = createComponent(ShortAddress, { address: account.address, class: "font-normal text-zinc-400" });
          const row = document.createElement("div");
          row.className = "flex h-16 items-center gap-3 rounded-xl bg-zinc-800 px-4";
          if (toggle) row.addEventListener("click", () => toggle(index(), account));
          return renderView(row, () => html`${resolveView(avatar)}
            <div class="min-w-0 flex-1 text-left">
              <div class="truncate font-semibold">${account.label}</div>${resolveView(address)}
            </div>
            ${toggle ? html`<wa-checkbox aria-label=${account.label} .checked=${account.isSelected}
              @click=${event => event.stopPropagation()} @change=${() => toggle(index(), account)}></wa-checkbox>` : nothing}`);
        },
      });
    },
  });
}
