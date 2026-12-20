async function removeRetiredSessionSigners(storage) {
  return storage.removeItem("session:signers");
}

export function startBackground({
  browser,
  storage,
  autoLockAlarm,
  autoEarnAlarm,
  autoLockAlarmName,
  autoEarnAlarmName,
  changelogVersion,
  initializeCrypto,
  encryption,
  approvalWindows,
  messenger,
  metrics,
  wallet,
  lockedState,
}) {
  browser.alarms.onAlarm.addListener(alarm => {
    switch (alarm.name) {
      case autoLockAlarmName:
        wallet.lock({});
        break;
      case autoEarnAlarmName:
        wallet.runAutoEarnDeposits();
        break;
    }
  });

  browser.runtime.onInstalled.addListener(async ({ reason }) => {
    if (reason === "install") {
      try {
        await changelogVersion.setValue(browser.runtime.getManifest().version);
      } catch (error) {
        console.error("Failed to seed the changelog version", error);
      }
      if (!navigator.userAgent.includes("Firefox")) {
        browser.tabs.create({ url: "popup.html#/onboard" });
      }
    }
    autoLockAlarm.reset();
    autoEarnAlarm.reset();
  });

  initializeCrypto();
  removeRetiredSessionSigners(storage);
  encryption.clearLegacyPasskey().catch(() => {
    console.warn("Could not remove the retired passkey wrapper.");
  });
  approvalWindows.init();
  messenger.init();
  metrics.init();
  wallet.getWalletState({}).then(({ state }) => {
    approvalWindows.updateIcon(state === lockedState);
  });
}
