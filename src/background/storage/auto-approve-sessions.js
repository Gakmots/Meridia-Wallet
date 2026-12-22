const emptySessions = { revision: 0, grants: {} };
const emptyLedger = { day: "", generation: 0, spent: {} };

function localDay(timestamp) {
  const date = new Date(timestamp);
  return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
}

function sessionKey(origin, address) {
  return JSON.stringify([origin, address]);
}

function centsWithin(value, limit) {
  return limit === null || value <= Math.floor(limit * 100 + 1e-7);
}

export function createAutoApproveSessions(storage, Mutex, now = Date.now) {
  const sessions = storage.defineItem("session:meridia_auto_approve", { fallback: emptySessions });
  const ledger = storage.defineItem("local:meridia_auto_approve_spending", { fallback: emptyLedger });
  const mutex = new Mutex();

  return {
    async status(origin, address, minutes) {
      const { revision, grants } = await sessions.getValue();
      const grant = grants[sessionKey(origin, address)];
      return { revision, active: grant?.minutes === minutes && grant.expiresAt > now() };
    },

    async assess({ origin, address, revision, minutes, amount, perTxUsd, dailyUsd, start = false }) {
      const cents = Math.ceil(amount * 100);
      if (!Number.isSafeInteger(cents) || cents < 0 || !centsWithin(cents, perTxUsd)) return { mode: "manual" };
      return mutex.runExclusive(async () => {
        const [current, spending] = await Promise.all([sessions.getValue(), ledger.getValue()]);
        if (revision !== current.revision) return { mode: "manual" };
        const time = now();
        const day = localDay(time);
        const spent = spending.day === day ? spending.spent : {};
        const total = (spent[address] ?? 0) + cents;
        if (!Number.isSafeInteger(total) || !centsWithin(total, dailyUsd)) return { mode: "manual" };
        const key = sessionKey(origin, address);
        const grant = current.grants[key];
        const active = grant?.minutes === minutes && grant.expiresAt > time;
        if (!active && !start) return { mode: "offer" };

        const generation = spending.generation ?? 0;
        await ledger.setValue({ day, generation, spent: { ...spent, [address]: total } });
        if (!active) {
          const grants = Object.fromEntries(Object.entries(current.grants).filter(([, entry]) => entry.expiresAt > time));
          grants[key] = { minutes, expiresAt: time + minutes * 60_000 };
          await sessions.setValue({ revision, grants });
        }
        return { mode: "session", reservation: { day, generation, address, cents } };
      });
    },

    async release({ day, generation, address, cents }) {
      await mutex.runExclusive(async () => {
        const current = await ledger.getValue();
        if (day !== current.day || generation !== (current.generation ?? 0)) return;
        await ledger.setValue({
          ...current,
          spent: { ...current.spent, [address]: Math.max(0, (current.spent[address] ?? 0) - cents) },
        });
      });
    },

    async clear({ resetSpending = false } = {}) {
      await mutex.runExclusive(async () => {
        const current = await sessions.getValue();
        await sessions.setValue({ revision: current.revision + 1, grants: {} });
        if (resetSpending) {
          const { generation = 0 } = await ledger.getValue();
          await ledger.setValue({ ...emptyLedger, generation: generation + 1 });
        }
      });
    },
  };
}
