export function createApprovalWindowManager({
  browser, storage: ExtensionStorage, messenger: RuntimeMessenger, WalletSettings, WalletEncryption,
  isExtensionUrl, isExtensionPage, isOpera, navigationIntent,
}) {
  const sidePanelWindowIds = ExtensionStorage.defineItem("session:side_panel_window_ids", {
      fallback: []
    }),
    browserWithSidebar = browser,
    APPROVAL_WIDTH = 400,
    APPROVAL_HEIGHT = 600,
    WINDOW_PADDING = 20,
    PASSKEY_WIDTH = 400,
    PASSKEY_HEIGHT = 200;

  return class ApprovalWindowManager {
    static #approvalWindowId;
    static #openPanelWindows = new Set();
    static #restorePanels = Promise.resolve();
    static #pendingApproval = null;
    static #finishPasskey = null;
    static #openingPasskey = !1;
    static isPasskeyPopupSender(sender) {
      return isExtensionPage(sender) && new URL(sender.url).pathname === "/passkey.html";
    }
    static async isSidePanelOpen() {
      return browser.runtime.getContexts ? (await browser.runtime.getContexts({
        contextTypes: ["SIDE_PANEL"]
      })).length > 0 : !1;
    }
    static persistsSidePanelWindowIds() {
      return typeof browser.sidePanel < "u" && browserWithSidebar.sidePanel.onClosed !== void 0;
    }
    static restoreSidePanelWindowIds() {
      this.persistsSidePanelWindowIds() && (this.#restorePanels = sidePanelWindowIds.getValue().catch(e => (console.error("Failed to restore side panel windows", e), [])).then(e => {
        e.forEach(n => this.#openPanelWindows.add(n));
      }));
    }
    static trackSidePanel(windowId, isOpen) {
      const updateTracking = () => isOpen ? this.#openPanelWindows.add(windowId) : this.#openPanelWindows.delete(windowId);
      updateTracking(), this.persistsSidePanelWindowIds() && this.#restorePanels.then(() => (updateTracking(), sidePanelWindowIds.setValue([...this.#openPanelWindows]))).catch(s => {
        console.error("Failed to persist side panel windows", s);
      });
    }
    static async isSidePanelOpenInWindow(windowId) {
      if (await this.#restorePanels, this.#openPanelWindows.has(windowId)) return !0;
      if (!browser.runtime.getContexts) return !1;
      try {
        return (await browser.runtime.getContexts({
          contextTypes: ["SIDE_PANEL"]
        })).some(r => r.windowId === windowId);
      } catch {
        return !1;
      }
    }
    static async navigateSidePanel(requestId, origin, path, account) {
      await RuntimeMessenger.sendMessage("navigateToApproval", {
        requestId: requestId,
        origin: origin,
        path: path,
        account,
      });
    }
    static async notifyApprovalCompletion(requestId) {
      try {
        await RuntimeMessenger.sendMessage("approvalCompleted", {
          requestId: requestId
        });
      } catch {}
    }
    static async notifyAutoEarnDeposit(address, mints) {
      try {
        await RuntimeMessenger.sendMessage("autoEarnDeposited", {
          address: address,
          mints: mints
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
        typeof browser.sidePanel < "u" && windowId !== void 0 ? await browserWithSidebar.sidePanel.close({
          windowId: windowId
        }) : browserWithSidebar.sidebarAction && (await browserWithSidebar.sidebarAction.close());
      } catch {}
    }
    static async createApprovalWindow(requestId, origin, path, account) {
      if (this.#approvalWindowId) try {
        await browser.windows.remove(this.#approvalWindowId);
      } catch {}
      const query = new URLSearchParams({
          id: requestId,
          origin: origin,
          ...(account && { account }),
        }).toString(),
        activeWindow = await browser.windows.getCurrent(),
        options = {
          url: `popup.html#${path}?${query}`,
          type: "popup",
          incognito: !1,
          focused: !0,
          width: APPROVAL_WIDTH + WINDOW_PADDING,
          height: APPROVAL_HEIGHT + WINDOW_PADDING
        };
      let popup;
      try {
        popup = await browser.windows.create({
          ...options,
          left: Math.max(0, (activeWindow.left ?? 0) + (activeWindow.width ?? 0) - APPROVAL_WIDTH)
        });
      } catch (c) {
        if (c instanceof Error && c.message.includes("Invalid value for bounds.")) popup = await browser.windows.create(options);else throw c;
      }
      if (!popup?.id) throw new Error("Failed to open popup for approval");
      return this.#approvalWindowId = popup.id, popup.id;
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
            isApproved: !1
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
            isApproved: !1
          });
        };
        browser.windows.onRemoved.addListener(onWindowRemoved);
        const removeApprovalHandler = RuntimeMessenger.onMessage(
          "approve", this.approvalHandler(requestId, "/sidepanel.html", validate, active.signal, finish, connection),
        );
        const timer = setTimeout(() => finish({ isApproved: false }), timeoutSeconds * 1e3);
        this.#pendingApproval = {
          cancel: finish,
          outlivesPanel: !1,
          connection
        };
      });
    }
    static async runPasskeyPopup({ verify = false } = {}) {
      if (this.#openingPasskey || this.#finishPasskey) return {
        success: !1,
        error: "A biometric popup is already in progress"
      };
      this.#openingPasskey = !0;
      try {
        const requestId = crypto.randomUUID(),
          query = new URLSearchParams({
            requestId: requestId,
            ...(verify && { mode: "verify" }),
          }),
          url = `${browser.runtime.getURL("/passkey.html")}?${query.toString()}`,
          activeWindow = await browser.windows.getCurrent(),
          options = {
            url: url,
            type: "popup",
            focused: !0,
            width: PASSKEY_WIDTH + WINDOW_PADDING,
            height: PASSKEY_HEIGHT + WINDOW_PADDING
          };
        let popup;
        try {
          popup = await browser.windows.create({
            ...options,
            left: Math.max(0, (activeWindow.left ?? 0) + (activeWindow.width ?? 0) - PASSKEY_WIDTH)
          });
        } catch (resolvePopup) {
          if (resolvePopup instanceof Error && resolvePopup.message.includes("Invalid value for bounds.")) popup = await browser.windows.create(options);else throw resolvePopup;
        }
        return popup?.id ? await new Promise(resolvePopup => {
          const finish = f => {
              this.#finishPasskey = null, removeResultHandler(), clearTimeout(timer), browser.windows.onRemoved.removeListener(onWindowRemoved), browser.windows.remove(popup.id).catch(p => {
                console.error("Failed to close passkey window", p);
              }), resolvePopup(f);
            },
            onWindowRemoved = f => {
              f === popup.id && finish({
                success: !1,
                error: "Biometric window was closed",
                cancelled: !0
              });
            };
          browser.windows.onRemoved.addListener(onWindowRemoved);
          const removeResultHandler = RuntimeMessenger.onMessage("passkeyPopupResult", ({
              data: data,
              sender: sender
            }) => {
              if (!this.isPasskeyPopupSender(sender) || data.requestId !== requestId ||
                  (sender.tab?.windowId !== undefined && sender.tab.windowId !== popup.id)) return {};
              const {
                requestId: y,
                ...g
              } = data;
              return finish(g), {};
            }),
            timer = setTimeout(() => {
              finish({
                success: !1,
                error: "Biometric prompt timed out"
              });
            }, 6e4);
          this.#finishPasskey = finish;
        }) : {
          success: !1,
          error: "Failed to open biometric window"
        };
      } finally {
        this.#openingPasskey = !1;
      }
    }
    static cancelPendingPasskeyPopup() {
      this.#finishPasskey && this.#finishPasskey({
        success: !1,
        error: "Biometric prompt cancelled",
        cancelled: !0
      });
    }
    static async updateIcon(locked) {
      locked ? await browser.action.setIcon({
        path: {
          16: "/icon/16-locked.png",
          32: "/icon/32-locked.png",
          48: "/icon/48-locked.png",
          128: "/icon/128-locked.png"
        }
      }) : await browser.action.setIcon({
        path: {
          16: "/icon/16.png",
          32: "/icon/32.png",
          48: "/icon/48.png",
          128: "/icon/128.png"
        }
      });
    }
    static async init() {
      this.restoreSidePanelWindowIds();
      browser.windows.onRemoved.addListener(windowId => this.trackSidePanel(windowId, false));
      if (typeof browser.sidePanel !== "undefined") {
        browserWithSidebar.sidePanel.onClosed?.addListener(({ windowId }) => this.trackSidePanel(windowId, false));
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
      else if (browserWithSidebar.sidebarAction) this.openSidebarFirefox(windowId);
    }
    static cancelPanelApproval() {
      this.#pendingApproval?.outlivesPanel || this.#pendingApproval?.cancel({
        isApproved: !1
      });
    }
    static openSidebarFirefox(windowId) {
      this.cancelPanelApproval();
      browserWithSidebar.sidebarAction.toggle()
        .then(() => browserWithSidebar.sidebarAction.isOpen({ windowId }))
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
      if (windowId !== void 0 ? await this.isSidePanelOpenInWindow(windowId) : await this.isSidePanelOpen()) try {
        return await RuntimeMessenger.sendMessage("tickerNavigationIntentReady", {
          path: path
        }), {
          ok: !0,
          surface: "sidepanel"
        };
      } catch {}
      return await navigationIntent.set(path), (await this.tryOpenPopup()) ? {
        ok: !0,
        surface: "popup"
      } : (await navigationIntent.clear(), {
        ok: !1,
        surface: "popup"
      });
    }
    static async tryOpenPopup() {
      try {
        return await browser.action.openPopup(), !0;
      } catch {}
      const originalPopup = await browser.action.getPopup({});
      await browser.action.setPopup({
        popup: "popup.html"
      });
      try {
        return await browser.action.openPopup(), !0;
      } catch {
        return !1;
      } finally {
        await browser.action.setPopup({
          popup: originalPopup
        });
      }
    }
    static async promptForUserApproval({
      requestId: requestId,
      origin: origin,
      path: path,
      timeoutSeconds: timeoutSeconds = 300,
      forcePopup: forcePopup = !1,
      validate,
      account
    }) {
      this.#pendingApproval?.cancel({
        isApproved: !1
      });
      const {
          uiMode: uiMode
        } = await WalletSettings.get(),
        canUseSidePanel = !forcePopup && uiMode === "sidepanel" && (await this.isSidePanelOpen()),
        requiresPopupWhileLocked = canUseSidePanel && !isExtensionUrl(origin) && !(await WalletEncryption.get());
      const connection = account ? { requestId, account } : null;
      if (canUseSidePanel && !requiresPopupWhileLocked) try {
        await this.navigateSidePanel(requestId, origin, path, account);
        return this.waitForUserApprovalFromSidePanel(requestId, timeoutSeconds, validate, connection);
      } catch (u) {
        console.warn("[BrowserManager] Sidepanel navigation failed, using popup:", u);
      }
      const windowId = await this.createApprovalWindow(requestId, origin, path, account);
      return this.waitForUserApproval(requestId, windowId, timeoutSeconds, requiresPopupWhileLocked, validate, connection);
    }
  };
}
