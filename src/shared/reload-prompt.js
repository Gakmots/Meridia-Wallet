// Each isolated world maintains its own prompt cooldown.
export function createReloadPrompt() {
  let lastPromptAt = 0;
  return function offerReload() {
    if (window !== window.top) return;
    if (document.visibilityState === "hidden") {
      document.addEventListener("visibilitychange", offerReload, { once: true });
      return;
    }
    if (Date.now() - lastPromptAt < 1000) return;
    const reload = window.confirm("Meridia Wallet was updated or reloaded, so this page can no longer sign or send transactions. Reload it now?");
    lastPromptAt = Date.now();
    if (reload) window.location.reload();
  };
}
