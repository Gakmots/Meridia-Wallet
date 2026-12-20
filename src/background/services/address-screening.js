import { ExtensionStorage } from "../runtime/storage.js";
import { Mutex } from "../vendor/concurrency.js";
import { DataApi } from "./datapi.js";

const FLAGGED_TTL_MS = 30 * 60 * 1000;
const UNFLAGGED_TTL_MS = 5 * 60 * 1000;
const FAILURE_COOLDOWN_MS = 60 * 1000;
const BATCH_SIZE = 64;

export class AddressScreening {
  static #mutex = new Mutex();
  static #store = ExtensionStorage.defineItem("session:chainalysis_verdicts", { fallback: {} });
  static #inFlight = new Map();
  static #lastFailure = new Map();

  static async screen(addresses) {
    for (let offset = 0; offset < addresses.length; offset += BATCH_SIZE) {
      const batch = addresses.slice(offset, offset + BATCH_SIZE);
      const cached = await this.getVerdicts();
      const flagged = batch.find(address => Object.hasOwn(cached, address) && cached[address].flagged);
      if (flagged) return flagged;

      const missing = batch.filter(address => !Object.hasOwn(cached, address));
      const verdicts = await Promise.all(missing.map(address => this.isFlagged(address)));
      const newlyFlagged = missing.find((address, index) => verdicts[index] === true);
      if (newlyFlagged) return newlyFlagged;
    }
    return null;
  }

  static isFlagged(address) {
    const existing = this.#inFlight.get(address);
    if (existing) return existing;
    if (Date.now() - (this.#lastFailure.get(address) ?? 0) < FAILURE_COOLDOWN_MS) return Promise.resolve(null);

    const lookup = this.fetchVerdict(address).then(async flagged => {
      if (flagged !== null) await this.cacheVerdict(address, flagged);
      return flagged;
    }).finally(() => this.#inFlight.delete(address));

    this.#inFlight.set(address, lookup);
    return lookup;
  }

  static async fetchVerdict(address) {
    try {
      const { risk } = await DataApi.getChainalysisRisk(address);
      return risk === "High" || risk === "Severe";
    } catch (error) {
      console.error("Chainalysis screening failed for", address, error);
      this.#lastFailure.set(address, Date.now());
      return null;
    }
  }

  static async cacheVerdict(address, flagged) {
    try {
      await this.#mutex.runExclusive(async () => {
        const checkedAt = Date.now();
        const cached = this.unexpired(await this.#store.getValue(), checkedAt);
        await this.#store.setValue({ ...cached, [address]: { flagged, checkedAt } });
      });
    } catch (error) {
      console.error("Failed to cache the Chainalysis verdict for", address, error);
    }
  }

  static async getVerdicts() {
    try {
      return this.unexpired(await this.#store.getValue(), Date.now());
    } catch (error) {
      console.error("Failed to read cached Chainalysis verdicts", error);
      return {};
    }
  }

  static unexpired(verdicts, now) {
    return Object.fromEntries(Object.entries(verdicts).filter(([, { flagged, checkedAt }]) =>
      now - checkedAt < (flagged ? FLAGGED_TTL_MS : UNFLAGGED_TTL_MS)));
  }
}
