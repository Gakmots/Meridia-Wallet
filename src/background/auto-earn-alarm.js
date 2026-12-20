import { extensionBrowser } from "./runtime/browser.js";
import { Mutex } from "./vendor/concurrency.js";

export const AUTO_EARN_ALARM = "auto-earn-alarm";
const PERIOD_IN_MINUTES = 60;
const mutex = new Mutex();

export const AutoEarnAlarm = {
  async reset() {
    return mutex.runExclusive(async () => {
      await extensionBrowser.alarms.create(AUTO_EARN_ALARM, { periodInMinutes: PERIOD_IN_MINUTES });
    });
  },
};
