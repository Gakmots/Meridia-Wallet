export function createApprovalWindowManager({
  browser, storage: ExtensionStorage, messenger: RuntimeMessenger, WalletSettings, WalletEncryption,
  isExtensionUrl, isExtensionPage, isOpera, navigationIntent,
}) {
  const sidePanelWindowIds = ExtensionStorage.defineItem("session:side_panel_window_ids", { fallback: [] });
  const WINDOW_PADDING = 20;

  async function openPopup(url, width, height, extra = {}) {
    const active = await browser.windows.getCurrent();
    const left = Math.max(0, (active.left ?? 0) + (active.width ?? 0) - width);
    const options = {
      url, type: "popup", focused: true, ...extra,
      width: width + WINDOW_PADDING, height: height + WINDOW_PADDING,
    };
    try {
      return await browser.windows.create({ ...options, left });
    } catch (error) {
      if (!(error instanceof Error) || !error.message.includes("Invalid value for bounds.")) throw error;
      return browser.windows.create(options);
    }
  }

  return class ApprovalWindowManager {
    static #approvalWindowId;
    static #openPanelWindows = new Set();
    static #restorePanels = Promise.resolve();
    static #pendingApproval = null;
    static #finishPasskey = null;
    static #openingPasskey = false;
    static isPasskeyPopupSender(sender) {
      return isExtensionPage(sender) && new URL(sender.url).pathname === "/passkey.html";
    }

    static async isSidePanelOpen() {
      if (!browser.runtime.getContexts) return false;
      const panels = await browser.runtime.getContexts({ contextTypes: ["SIDE_PANEL"] });
      return panels.length > 0;
    }

    static persistsSidePanelWindowIds() {
      return browser.sidePanel?.onClosed !== undefined;
    }

    static restoreSidePanelWindowIds() {
      if (!this.persistsSidePanelWindowIds()) return;
      this.#restorePanels = sidePanelWindowIds.getValue()
        .then(ids => ids.forEach(id => this.#openPanelWindows.add(id)))
        .catch(error => console.error("Failed to restore side panel windows", error));
    }

    static trackSidePanel(windowId, isOpen) {
      const update = () => {
        if (isOpen) this.#openPanelWindows.add(windowId);
        else this.#openPanelWindows.delete(windowId);
      };
      update();
      if (!this.persistsSidePanelWindowIds()) return;
      // Replay changes that arrived while the saved IDs were being read.
      this.#restorePanels = this.#restorePanels.then(() => {
        update();
        return sidePanelWindowIds.setValue([...this.#openPanelWindows]);
      }).catch(error => console.error("Failed to persist side panel windows", error));
    }

    static async isSidePanelOpenInWindow(windowId) {
      await this.#restorePanels;
      if (this.#openPanelWindows.has(windowId)) return true;
      if (!browser.runtime.getContexts) return false;
      try {
        return (await browser.runtime.getContexts({
          contextTypes: ["SIDE_PANEL"]
        })).some(panel => panel.windowId === windowId);
      } catch {
        return false;
      }
    }

    static async navigateSidePanel(requestId, origin, path, account) {
      await RuntimeMessenger.sendMessage("navigateToApproval", {
        requestId,
        origin,
        path,
        account,
      });
    }

    static async notifyApprovalCompletion(requestId) {
      try {
        await RuntimeMessenger.sendMessage("approvalCompleted", {
          requestId
        });
      } catch {}
    }

    static async notifyAutoEarnDeposit(address, mints) {
      try {
        await RuntimeMessenger.sendMessage("autoEarnDeposited", {
          address,
          mints
        });
      } catch {}
    }

    static async notifyAccountListChanged(followAddress) {
      try {
        await RuntimeMessenger.sendMessage("accountListChanged", { followAddress });
      } catch (e) {
        console.warn("Failed to notify open wallet views of an account list change", e);
      }
    }

    static async notifyWalletLockStateChanged() {
      try {
        await RuntimeMessenger.sendMessage("walletLockStateChanged", {});
      } catch {}
    }

    static async closeSidePanelInWindow(windowId) {
      try {
        if (browser.sidePanel && windowId !== undefined) await browser.sidePanel.close({ windowId });
        else await browser.sidebarAction?.close();
      } catch {}
    }

    static async createApprovalWindow(requestId, origin, path, account) {
      if (this.#approvalWindowId) try {
        await browser.windows.remove(this.#approvalWindowId);
      } catch {}
      const query = new URLSearchParams({ id: requestId, origin, ...(account && { account }) });
      const popup = await openPopup(`popup.html#${path}?${query}`, 400, 600, { incognito: false });
      if (!popup?.id) throw new Error("Failed to open popup for approval");
      this.#approvalWindowId = popup.id;
      return popup.id;
    }

    static selectionChanged(address, approvalId) {
      const pending = this.#pendingApproval;
      if (!pending?.connection || pending.connection.account === address) return;
      if (approvalId === pending.connection.requestId) pending.connection.account = address;
      else pending.cancel({ isApproved: false });
    }

    static approvalHandler(requestId, page, validate, signal, finish, connection) {
      let validating = false;
      return async ({ data, sender }) => {
        if (!isExtensionPage(sender) || data?.id !== requestId || typeof data.isApproved !== "boolean" || signal.aborted) return {};
        if (data.isApproved && connection && (data.address !== connection.account || new URL(sender.url).pathname !== page)) {
          throw new Error("The selected wallet changed. Review the connection again.");
        }
        if (validate && data.isApproved === true) {
          if (new URL(sender.url).pathname !== page) throw new Error("Unauthorized approval view.");
          if (validating) throw new Error("The approval is already being verified.");
          validating = true;
          try {
            await validate(data.signingPassphrase, signal);
          } finally {
            validating = false;
          }
        }
        signal.throwIfAborted();
        finish({
          isApproved: data.isApproved,
          signatures: data.signatures,
          lastValidBlockHeight: data.lastValidBlockHeight,
          ocmsUnsupported: data.ocmsUnsupported,
          v1Unsupported: data.v1Unsupported === true,
          ...(connection && { address: connection.account }),
        });
        return {};
      };
    }

    static async waitForUserApproval(requestId, windowId, timeoutSeconds, outlivesPanel, validate, connection) {
      return new Promise(resolveApproval => {
        const active = new AbortController();
        const finish = result => {
          if (active.signal.aborted) return;
          active.abort();
          this.#pendingApproval = null;
          removeApprovalHandler();
          clearTimeout(timer);
          browser.windows.onRemoved.removeListener(onWindowRemoved);
          browser.windows.remove(windowId);
          resolveApproval({
            ...result,
            viewMode: "popup"
          });
        };
        const onWindowRemoved = closedWindowId => {
          closedWindowId === windowId && finish({
            isApproved: false
          });
        };
        browser.windows.onRemoved.addListener(onWindowRemoved);
        const removeApprovalHandler = RuntimeMessenger.onMessage(
          "approve", this.approvalHandler(requestId, "/popup.html", validate, active.signal, finish, connection),
        );
        const timer = setTimeout(() => finish({ isApproved: false }), timeoutSeconds * 1e3);
        this.#pendingApproval = {
          cancel: finish,
          outlivesPanel,
          connection
        };
      });
    }

    static async waitForUserApprovalFromSidePanel(requestId, timeoutSeconds, validate, connection) {
      return new Promise(resolveApproval => {
        const active = new AbortController();
        const finish = result => {
          if (active.signal.aborted) return;
          active.abort();
          this.#pendingApproval = null;
          removeApprovalHandler();
          clearTimeout(timer);
          browser.windows.onRemoved.removeListener(onWindowRemoved);
          this.notifyApprovalCompletion(requestId);
          resolveApproval({
            ...result,
            viewMode: "sidepanel"
          });
        };
        const onWindowRemoved = closedWindowId => {
          this.#openPanelWindows.has(closedWindowId) && finish({
            isApproved: false
          });
        };
        browser.windows.onRemoved.addListener(onWindowRemoved);
        const removeApprovalHandler = RuntimeMessenger.onMessage(
          "approve", this.approvalHandler(requestId, "/sidepanel.html", validate, active.signal, finish, connection),
        );
        const timer = setTimeout(() => finish({ isApproved: false }), timeoutSeconds * 1e3);
        this.#pendingApproval = {
          cancel: finish,
          outlivesPanel: false,
          connection
        };
      });
    }

    static async runPasskeyPopup({ verify = false } = {}) {
      if (this.#openingPasskey || this.#finishPasskey) return {
        success: false,
        error: "A biometric popup is already in progress"
      };
      this.#openingPasskey = true;
      try {
        const requestId = crypto.randomUUID();
        const query = new URLSearchParams({ requestId, ...(verify && { mode: "verify" }) });
        const popup = await openPopup(`${browser.runtime.getURL("/passkey.html")}?${query}`, 400, 200);
        if (!popup?.id) return { success: false, error: "Failed to open biometric window" };
        return await this.waitForPasskey(requestId, popup.id);
      } finally {
        this.#openingPasskey = false;
      }
    }

    static waitForPasskey(requestId, windowId) {
      return new Promise(resolve => {
        const finish = result => {
          if (this.#finishPasskey !== finish) return;
          this.#finishPasskey = null;
          removeResultHandler();
          clearTimeout(timer);
          browser.windows.onRemoved.removeListener(onWindowRemoved);
          if (!closed) browser.windows.remove(windowId).catch(error => console.error("Failed to close passkey window", error));
          resolve(result);
        };
        let closed = false;
        const onWindowRemoved = id => {
          if (id !== windowId) return;
          closed = true;
          finish({ success: false, error: "Biometric window was closed", cancelled: true });
        };
        const removeResultHandler = RuntimeMessenger.onMessage("passkeyPopupResult", ({ data, sender }) => {
          if (!this.isPasskeyPopupSender(sender) || data?.requestId !== requestId) return {};
          if (sender.tab?.windowId !== undefined && sender.tab.windowId !== windowId) return {};
          const { requestId: receivedId, ...result } = data;
          finish(result);
          return {};
        });
        const timer = setTimeout(() => finish({ success: false, error: "Biometric prompt timed out" }), 60_000);
        browser.windows.onRemoved.addListener(onWindowRemoved);
        this.#finishPasskey = finish;
      });
    }

    static cancelPendingPasskeyPopup() {
      this.#finishPasskey?.({
        success: false,
        error: "Biometric prompt cancelled",
        cancelled: true
      });
    }

    static async updateIcon(locked) {
      const suffix = locked ? "-locked" : "";
      const path = Object.fromEntries([16, 32, 48, 128].map(size => [size, `/icon/${size}${suffix}.png`]));
      await browser.action.setIcon({ path });
    }

    static async init() {
      this.restoreSidePanelWindowIds();
      browser.windows.onRemoved.addListener(windowId => this.trackSidePanel(windowId, false));
      if (typeof browser.sidePanel !== "undefined") {
        browser.sidePanel.onClosed?.addListener(({ windowId }) => this.trackSidePanel(windowId, false));
      }
      browser.runtime.onConnect.addListener(port => {
        if (port.name !== "panel" || !isExtensionPage(port.sender)) return;
        port.onDisconnect.addListener(() => {
          this.cancelPanelApproval();
          this.cancelPendingPasskeyPopup();
        });
      });
      browser.action.onClicked.addListener(tab => {
        const { windowId } = tab;
        if (!windowId) {
          console.warn(`[BrowserManager] No windowId available for tab ${tab.id}`);
          return;
        }
        this.openSidePanelInWindow(windowId);
      });
      const { uiMode } = await WalletSettings.get();
      await ApprovalWindowManager.setUiMode(uiMode);
    }

    static async setUiMode(mode, windowId) {
      if (isOpera() && mode === "sidepanel") mode = "popup";
      this.#pendingApproval?.cancel({ isApproved: false });
      this.cancelPendingPasskeyPopup();
      const usesSidePanel = mode === "sidepanel";
      if (usesSidePanel && windowId !== undefined) this.trackSidePanel(windowId, true);
      await browser.action.setPopup({ popup: usesSidePanel ? "" : "popup.html" });
      let updatedSettings;
      if (typeof browser.sidePanel !== "undefined") {
        [, , updatedSettings] = await Promise.all([
          browser.sidePanel.setOptions({ enabled: true }),
          browser.sidePanel.setPanelBehavior({ openPanelOnActionClick: false }),
          WalletSettings.update({ uiMode: mode })
        ]);
      } else {
        updatedSettings = await WalletSettings.update({ uiMode: mode });
      }
      await this.#restorePanels;
      if (mode === "popup" && this.#openPanelWindows.size > 0) {
        await Promise.all([...this.#openPanelWindows].map(id => this.closeSidePanelInWindow(id)));
        for (const id of [...this.#openPanelWindows]) this.trackSidePanel(id, false);
      }
      return {
        previous: updatedSettings.previous.uiMode,
        current: updatedSettings.current.uiMode
      };
    }

    static openSidePanelInWindow(windowId) {
      if (typeof browser.sidePanel !== "undefined") this.openSidePanelChrome(windowId);
      else if (browser.sidebarAction) this.openSidebarFirefox(windowId);
    }

    static cancelPanelApproval() {
      this.#pendingApproval?.outlivesPanel || this.#pendingApproval?.cancel({
        isApproved: false
      });
    }

    static openSidebarFirefox(windowId) {
      this.cancelPanelApproval();
      browser.sidebarAction.toggle()
        .then(() => browser.sidebarAction.isOpen({ windowId }))
        .then(isOpen => this.trackSidePanel(windowId, isOpen))
        .catch(() => console.warn("[BrowserManager] Firefox sidebar toggle failed"));
    }

    static openSidePanelChrome(windowId) {
      this.cancelPanelApproval();
      if (this.#openPanelWindows.has(windowId)) {
        this.closeSidePanelInWindow(windowId);
        this.trackSidePanel(windowId, false);
        return;
      }
      const wasOpen = this.#restorePanels.then(() => this.#openPanelWindows.has(windowId));
      browser.sidePanel.open({ windowId }).then(async () => {
        if (await wasOpen) {
          await this.closeSidePanelInWindow(windowId);
          this.trackSidePanel(windowId, false);
          return;
        }
        this.trackSidePanel(windowId, true);
      }).catch(error => {
        console.error(`[BrowserManager] Failed to open side panel in window ${windowId}:`, error);
      });
    }

    static async createContextWindow(path, windowId) {
      const inPanel = windowId === undefined ? await this.isSidePanelOpen() : await this.isSidePanelOpenInWindow(windowId);
      if (inPanel) {
        try {
          await RuntimeMessenger.sendMessage("tickerNavigationIntentReady", { path });
          return { ok: true, surface: "sidepanel" };
        } catch {
          // The panel may have closed before navigation completed.
        }
      }
      await navigationIntent.set(path);
      const ok = await this.tryOpenPopup();
      if (!ok) await navigationIntent.clear();
      return { ok, surface: "popup" };
    }

    static async tryOpenPopup() {
      try {
        await browser.action.openPopup();
        return true;
      } catch {}
      const originalPopup = await browser.action.getPopup({});
      await browser.action.setPopup({
        popup: "popup.html"
      });
      try {
        await browser.action.openPopup();
        return true;
      } catch {
        return false;
      } finally {
        await browser.action.setPopup({
          popup: originalPopup
        });
      }
    }

    static async promptForUserApproval({
      requestId, origin, path, timeoutSeconds = 300, forcePopup = false, validate, account,
    }) {
      this.#pendingApproval?.cancel({ isApproved: false });
      const { uiMode } = await WalletSettings.get();
      const canUseSidePanel = !forcePopup && uiMode === "sidepanel" && await this.isSidePanelOpen();
      const requiresPopupWhileLocked = canUseSidePanel && !isExtensionUrl(origin) && !(await WalletEncryption.get());
      const connection = account ? { requestId, account } : null;
      if (canUseSidePanel && !requiresPopupWhileLocked) try {
        await this.navigateSidePanel(requestId, origin, path, account);
        return this.waitForUserApprovalFromSidePanel(requestId, timeoutSeconds, validate, connection);
      } catch (error) {
        console.warn("[BrowserManager] Sidepanel navigation failed, using popup:", error);
      }
      const windowId = await this.createApprovalWindow(requestId, origin, path, account);
      return this.waitForUserApproval(requestId, windowId, timeoutSeconds, requiresPopupWhileLocked, validate, connection);
    }
  };
}
