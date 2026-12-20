import { DEFAULT_AUTO_APPROVE_SETTINGS } from "../../shared/auto-approve-defaults.js";

export function createAutoApproveSettings(storage, Mutex, walletSettings) {
  const defaults = DEFAULT_AUTO_APPROVE_SETTINGS;
  const storageKey = "local:auto_approve_config";

  return class AutoApproveSettings {
    static #mutex = new Mutex();
    static #settings = storage.defineItem(storageKey, {
      async init() {
        const legacy = await walletSettings.get();
        const stored = await storage.getItem(storageKey);
        if (stored != null) return stored;
        if (legacy.jupiterAutoApprove === undefined && legacy.meteoraAutoApprove === undefined &&
            legacy.orbAutoApprove === undefined && legacy.autoApproveNotifications === undefined) {
          return defaults;
        }
        return {
          jupiterAutoApprove: legacy.jupiterAutoApprove ?? defaults.jupiterAutoApprove,
          meteoraAutoApprove: legacy.meteoraAutoApprove ?? defaults.meteoraAutoApprove,
          orbAutoApprove: legacy.orbAutoApprove ?? defaults.orbAutoApprove,
          autoApproveNotifications: legacy.autoApproveNotifications ?? defaults.autoApproveNotifications,
          perTxUsd: null,
        };
      },
    });

    static async get() {
      return this.#mutex.runExclusive(async () => ({
        ...defaults,
        ...(await this.#settings.getValue()),
      }));
    }

    static async update(changes) {
      return this.#mutex.runExclusive(async () => {
        const previous = { ...defaults, ...(await this.#settings.getValue()) };
        const current = { ...previous, ...changes };
        if (current.perTxUsd !== null && !(Number.isFinite(current.perTxUsd) && current.perTxUsd > 0)) {
          throw new Error("Invalid auto-approve limit");
        }
        await this.#settings.setValue(current);
        return { previous, current };
      });
    }

    static async reset() {
      return this.#mutex.runExclusive(async () => {
        await this.#settings.setValue(defaults);
      });
    }
  };
}
