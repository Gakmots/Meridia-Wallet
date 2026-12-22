import { AUTO_APPROVE_SESSION_MINUTES, DEFAULT_AUTO_APPROVE_SETTINGS, isAutoApproveLimit } from "../../shared/auto-approve-defaults.js";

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

    static async #read() {
      const stored = { ...defaults, ...(await this.#settings.getValue()) };
      return {
        ...stored,
        perTxUsd: isAutoApproveLimit(stored.perTxUsd) ? stored.perTxUsd : defaults.perTxUsd,
        dailyUsd: isAutoApproveLimit(stored.dailyUsd) ? stored.dailyUsd : defaults.dailyUsd,
        sessionMinutes: AUTO_APPROVE_SESSION_MINUTES.includes(stored.sessionMinutes) ? stored.sessionMinutes : defaults.sessionMinutes,
      };
    }

    static async get() {
      return this.#mutex.runExclusive(() => this.#read());
    }

    static async update(changes) {
      return this.#mutex.runExclusive(async () => {
        const previous = await this.#read();
        for (const key of Object.keys(changes)) {
          if (!Object.hasOwn(defaults, key)) throw new Error("Unknown Auto Approve setting");
          if (typeof defaults[key] === "boolean" && typeof changes[key] !== "boolean") {
            throw new Error("Invalid Auto Approve preference");
          }
        }
        const current = { ...previous, ...changes };
        if (!isAutoApproveLimit(current.perTxUsd) || !isAutoApproveLimit(current.dailyUsd)) {
          throw new Error("Invalid Auto Approve limit");
        }
        if (!AUTO_APPROVE_SESSION_MINUTES.includes(current.sessionMinutes)) throw new Error("Invalid Auto Approve session duration");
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
