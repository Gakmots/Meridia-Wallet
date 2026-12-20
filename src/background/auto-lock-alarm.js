export const AUTO_LOCK_ALARM = "auto-lock-alarm";

export function createAutoLockAlarm({ alarms, Mutex, walletSettings }) {
  const mutex = new Mutex();

  return {
    async reset() {
      return mutex.runExclusive(async () => {
        const { lockDelayMinutes } = await walletSettings.get();
        if (lockDelayMinutes <= 0) await alarms.clear(AUTO_LOCK_ALARM);
        else await alarms.create(AUTO_LOCK_ALARM, { delayInMinutes: lockDelayMinutes });
        return {};
      });
    },
  };
}
