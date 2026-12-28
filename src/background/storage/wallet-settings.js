const AUTO_APPROVE_KEY = "local:auto_approve_config";

export function createWalletSettings({
  storage, Mutex, createId, createPasswordSalt, additionalDefaults = { jupiterTelemetry: false },
}) {
  const defaults = {
    id: createId(),
    uiMode: "popup",
    selectedAccountIdx: 0,
    passwordSalt: createPasswordSalt(),
    showBalances: true,
    lockDelayMinutes: 10,
    explorer: "solscan",
    phantomCompat: false,
    ledgerClearSignEnabled: true,
    holdingsValueFilter: 0,
    tickerWidget: "verified",
    tickerDisabledSites: [],
    ...additionalDefaults,
  };
  const mutex = new Mutex();
  const settings = storage.defineItem("local:user_settings", {
    init: () => defaults,
    version: 4,
    migrations: {
      2: ({ jupiterAutoApproveNotifications, ...record }) => ({
        ...record,
        autoApproveNotifications: jupiterAutoApproveNotifications ?? true,
      }),
      3: ({ tickerWidget, ...record }) => ({
        ...defaults,
        ...record,
        skipReviewStep: false,
        tickerWidget: tickerWidget ? "enable" : "disable",
      }),
      4: async record => {
        if (await storage.getItem(AUTO_APPROVE_KEY) == null) {
          await storage.setItem(AUTO_APPROVE_KEY, {
            jupiterAutoApprove: record.jupiterAutoApprove,
            meteoraAutoApprove: record.meteoraAutoApprove,
            orbAutoApprove: record.orbAutoApprove,
            autoApproveNotifications: record.autoApproveNotifications,
            perTxUsd: null,
          });
        }
        const {
          skipReviewStep, jupiterAutoApprove, meteoraAutoApprove, orbAutoApprove,
          autoApproveNotifications, ...walletSettings
        } = record;
        return walletSettings;
      },
    },
  });

  return {
    defaults,
    async get() {
      return mutex.runExclusive(async () => ({ ...defaults, ...await settings.getValue() }));
    },
    async update(changes) {
      return mutex.runExclusive(async () => {
        const previous = { ...defaults, ...await settings.getValue() };
        const current = { ...previous, ...(typeof changes === "function" ? changes(previous) : changes) };
        await settings.setValue(current);
        return { previous, current };
      });
    },
    async reset() {
      return mutex.runExclusive(async () => settings.setValue({ ...defaults, passwordSalt: createPasswordSalt() }));
    },
    async commitPasswordChange(passwordSalt, encryptedAccounts, passwordHash) {
      return mutex.runExclusive(async () => {
        const current = { ...defaults, ...await settings.getValue(), passwordSalt };
        await storage.setLocalItems({
          user_settings: current,
          encrypted_keys: encryptedAccounts,
          password_hash: passwordHash,
          prf_wrapped_encryption_key: null,
        });
      });
    },
  };
}
