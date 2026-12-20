import { html } from "../vendor/lit-html.js";
import { createComponent, For, Show } from "../runtime/solid-reactivity.js";
import { renderView } from "../runtime/render-view.js";

export function createNetworkSelector({ Menu, ChainIcon }) {
  return function NetworkSelector(props) {
    return createComponent(Menu.Root, {
      placement: "bottom-end",
      get children() {
        return [createComponent(Menu.Trigger, {
          class: "transition-100 flex w-36 cursor-pointer items-center justify-between rounded-xl bg-zinc-900 px-3 py-2 text-zinc-50 ring-1 ring-zinc-700 hover:ring-zinc-600",
          get children() {
            const label = document.createElement("div");
            label.className = "flex min-w-0 items-center gap-2";
            const icon = ChainIcon({
              get src() { return props.iconUrl(props.selectedKey); },
              get native() { return props.isNative; },
              class: "size-4.5",
            });
            const chevron = document.createElement("div");
            chevron.className = "i-tabler:chevron-down size-4 shrink-0 text-zinc-500";
            return [renderView(label, () => html`${icon}<span class="truncate">${props.label}</span>`), chevron];
          },
        }), createComponent(Menu.Portal, {
          get children() {
            return createComponent(Menu.Content, {
              class: "z-100 mt-1 max-h-80 w-max max-w-[calc(100vw-2rem)] min-w-[var(--kb-popper-anchor-width)] overflow-y-auto rounded-xl bg-zinc-900 p-1 text-base ring-1 ring-zinc-700",
              get children() {
                return [createComponent(For, {
                  get each() { return props.networks; },
                  children: network => createComponent(Menu.Item, {
                    as: "button",
                    class: "transition-100 flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 hover:bg-zinc-800",
                    get classList() {
                      return { "text-zinc-50": props.selectedKey === network.key, "text-zinc-400": props.selectedKey !== network.key };
                    },
                    onClick: () => props.select(network.key),
                    get children() {
                      const name = document.createElement("span");
                      name.className = "min-w-0 flex-1 text-left whitespace-nowrap";
                      name.textContent = network.label;
                      return [
                        ChainIcon({ get src() { return props.iconUrl(network.key); }, native: network.key === "solana", class: "size-4.5" }),
                        name,
                        createComponent(Show, {
                          get when() { return props.selectedKey === network.key; },
                          get children() {
                            const check = document.createElement("div");
                            check.className = "i-tabler:check text-primary-200 size-4 shrink-0";
                            return check;
                          },
                        }),
                      ];
                    },
                  }),
                }), createComponent(Show, {
                  get when() { return props.networks.length === 1 && (props.isLoading || props.isError); },
                  get children() {
                    const status = document.createElement("div");
                    status.className = "px-3 py-2.5 text-sm text-zinc-500";
                    return renderView(status, () => props.isError
                      ? html`Other networks could not be loaded<button class="text-primary-200 ml-2 cursor-pointer" @click=${props.retry}>Retry</button>`
                      : "Loading other networks…");
                  },
                })];
              },
            });
          },
        })];
      },
    });
  };
}
