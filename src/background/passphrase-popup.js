export class PassphrasePopup {
  #busy = false;

  async request({ browser, messenger, isExtensionPage, address, origin, purpose, signal }) {
    signal.throwIfAborted();
    if (this.#busy) throw new Error("Complete the open BIP-39 passphrase prompt before trying again.");
    this.#busy = true;
    let openedWindow;
    try {
      const requestId = crypto.randomUUID();
      const query = new URLSearchParams({ requestId, address, origin, purpose });
      const url = new URL(browser.runtime.getURL("passphrase.html"));
      url.search = query;
      return await new Promise((resolve, reject) => {
        let finished = false;
        const finish = (error, value) => {
          if (finished) return;
          finished = true;
          clearTimeout(timeout);
          unsubscribe();
          browser.windows.onRemoved.removeListener(onClosed);
          signal.removeEventListener("abort", onAbort);
          if (error) reject(error);
          else resolve(value);
        };
        const onAbort = () => finish(signal.reason);
        const onClosed = id => {
          if (id === openedWindow) finish(new Error("BIP-39 passphrase entry cancelled."));
        };
        const unsubscribe = messenger.onMessage("passphrasePopupResult", ({ data, sender }) => {
          if (!isExtensionPage(sender) || new URL(sender.url).href !== url.href || data?.requestId !== requestId) return {};
          if (!data.cancelled && (typeof data.passphrase !== "string" || data.passphrase.length === 0)) {
            return { accepted: false };
          }
          finish(data.cancelled ? new Error("BIP-39 passphrase entry cancelled.") : null, data.passphrase);
          return { accepted: true };
        });
        const timeout = setTimeout(() => finish(new Error("BIP-39 passphrase entry timed out.")), 120_000);
        signal.addEventListener("abort", onAbort, { once: true });
        browser.windows.onRemoved.addListener(onClosed);
        browser.windows.create({ url: url.href, type: "popup", width: 440, height: 330, focused: true })
          .then(window => {
            if (finished) {
              if (window?.id != null) browser.windows.remove(window.id).catch(() => {});
            } else if (window?.id != null) {
              openedWindow = window.id;
            } else {
              finish(new Error("Could not open the BIP-39 passphrase prompt."));
            }
          })
          .catch(() => finish(new Error("Could not open the BIP-39 passphrase prompt.")));
      });
    } finally {
      if (openedWindow != null) browser.windows.remove(openedWindow).catch(() => {});
      this.#busy = false;
    }
  }
}
