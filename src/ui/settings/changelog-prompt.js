import { t } from "../i18n/index.js";
import { walletDialog } from "../components/dialog.js";
import { createComponent, createEffect, createSignal, on } from "../runtime/solid-reactivity.js";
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

export function createChangelogPrompt({ storage, browser, client, useWallet, unlockedState }) {
  const lastSeen = storage.defineItem("local:last_seen_changelog_version", { fallback: null });

  return function ChangelogPrompt() {
    const location = useLocation();
    const { isReady } = useWallet();
    const [open, setOpen] = createSignal(false);
    const entry = releaseNotes[0];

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

    return walletDialog({
      when: open,
      title: () => t`What's New in v${entry.version}`,
      close: () => setOpen(false),
      body() {
        const note = document.createElement("wa-callout");
        note.textContent = t("You can view the full changelog anytime in Settings → What's New");
        return [createComponent(ReleaseChanges, { entry }), note];
      },
      footer() {
        const button = document.createElement("wa-button");
        button.variant = "brand";
        button.textContent = t("Got it");
        button.addEventListener("click", () => setOpen(false));
        return button;
      },
    });
  };
}
