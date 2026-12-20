import { ScrollArea } from "../components/scroll-area.js";
import { delegateEvents } from "../runtime/dom-events.js";
import { insert } from "../runtime/dom-slots.js";
import { createComponent, createEffect, createSignal, on } from "../runtime/solid-reactivity.js";
import { Dialog } from "../vendor/overlay-primitives.js";
import { useLocation } from "../vendor/router.js";
import { WalletRoute } from "../wallet-routes.js";
import { ReleaseChanges } from "./changelog.js";
import { releaseNotes } from "./release-notes.js";

const excludedRoutes = [
  WalletRoute.ONBOARD, WalletRoute.UNLOCK, WalletRoute.APPROVE_CONNECT,
  WalletRoute.APPROVE_TRANSACTION, WalletRoute.APPROVE_MESSAGE,
];

function isExcluded(path) {
  return excludedRoutes.some(route => path.startsWith(route));
}

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export function createChangelogPrompt({ storage, browser, client, useWallet, unlockedState }) {
  const lastSeen = storage.defineItem("local:last_seen_changelog_version", { fallback: null });

  return function ChangelogPrompt() {
    const location = useLocation();
    const { isReady } = useWallet();
    const [open, setOpen] = createSignal(false);
    const entry = releaseNotes[0];
    let panel;

    async function showNewRelease() {
      const version = browser.runtime.getManifest().version;
      if (entry.version !== version || isExcluded(location.pathname)) return;
      try {
        if (await lastSeen.getValue() === version || isExcluded(location.pathname)) return;
        if ((await client.getWalletState()).state !== unlockedState || isExcluded(location.pathname)) return;
        setOpen(true);
        try {
          await lastSeen.setValue(version);
        } catch (error) {
          setOpen(false);
          console.error("Failed to record the changelog version", error);
        }
      } catch (error) {
        console.error("Failed to evaluate the changelog prompt", error);
      }
    }

    createEffect(on([isReady, () => location.pathname], ([ready, pathname]) => {
      if (!ready || isExcluded(pathname)) setOpen(false);
      else showNewRelease();
    }));

    function header() {
      const heading = element("div", "flex items-center justify-between border-b border-zinc-700 p-4");
      insert(heading, [
        createComponent(Dialog.Title, { class: "font-semibold", children: `What's New in v${entry.version}` }),
        createComponent(Dialog.CloseButton, {
          class: "transition-100 -m-2 cursor-pointer rounded-md bg-zinc-900 p-2 text-zinc-500 hover:bg-zinc-800 hover:text-zinc-200",
          get children() { return element("div", "i-tabler:x size-5"); },
        }),
      ], null);
      return heading;
    }

    function description() {
      return createComponent(ScrollArea, {
        class: "max-h-70vh",
        gradientClass: "rounded-md",
        get children() {
          return createComponent(Dialog.Description, {
            as: "div",
            class: "space-y-4 p-4",
            get children() {
              const note = element("div", "flex items-center gap-2 rounded-xl bg-zinc-950 p-3 text-sm text-zinc-500");
              note.append(
                element("div", "i-tabler:info-circle size-4 flex-none"),
                element("span", undefined, "You can view the full changelog anytime in Settings → What's New"),
              );
              return [createComponent(ReleaseChanges, { entry }), note];
            },
          });
        },
      });
    }

    function footer() {
      const actions = element("div", "border-t border-zinc-700 p-4");
      const button = element("button", "transition-100 bg-primary-200 active:bg-primary-200/80 h-10.5 w-full cursor-pointer rounded-xl font-semibold text-zinc-950", "Got it");
      delegateEvents(["click"]);
      button.$$click = () => setOpen(false);
      actions.append(button);
      return actions;
    }

    return createComponent(Dialog, {
      get open() { return open(); },
      onOpenChange: setOpen,
      get children() {
        return createComponent(Dialog.Portal, {
          get children() {
            const overlay = createComponent(Dialog.Overlay, { class: "fixed inset-0 z-100 backdrop-blur" });
            const center = element("div", "fixed inset-0 z-101 flex items-center justify-center");
            insert(center, createComponent(Dialog.Content, {
              ref: node => { panel = node; },
              onOpenAutoFocus(event) {
                event.preventDefault();
                panel?.focus();
              },
              class: "max-w-95vw w-md rounded-md bg-zinc-900 ring-1 ring-zinc-700 focus:outline-none",
              get children() { return [header(), description(), footer()]; },
            }));
            return [overlay, center];
          },
        });
      },
    });
  };
}
