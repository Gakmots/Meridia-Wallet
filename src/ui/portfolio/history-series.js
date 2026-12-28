import { dateLocale, t } from "../i18n/index.js";

const timeOfDay = new Intl.DateTimeFormat(dateLocale, { hour: "2-digit", minute: "2-digit" }).format;
const utcDate = new Intl.DateTimeFormat(dateLocale, { day: "numeric", month: "short", timeZone: "UTC" }).format;

export const historyRanges = {
  "24h": { label: t("1D"), slotMs: 900_000, slots: 96, formatSince: timeOfDay },
  "7d": { label: t("1W"), slotMs: 86_400_000, slots: 7, formatSince: utcDate },
  "30d": { label: t("1M"), slotMs: 86_400_000, slots: 30, formatSince: utcDate },
  "90d": { label: t("3M"), slotMs: 86_400_000, slots: 90, formatSince: utcDate },
};

export function interpolatePortfolioHistory(history, currentValue, { slotMs, slots }, now) {
  const lastTime = Math.floor(now.getTime() / slotMs) * slotMs;
  const firstTime = lastTime - (slots - 1) * slotMs;
  const points = Array.from({ length: slots }, (_, index) => ({
    time: firstTime + index * slotMs, value: undefined, isInterpolated: false,
  }));
  for (const entry of history) {
    const index = (Date.parse(entry.time) - firstTime) / slotMs;
    if (Number.isInteger(index) && index >= 0 && index < slots && Number.isFinite(entry.value)) {
      points[index].value = entry.value;
    }
  }
  points.at(-1).value = currentValue;

  let lastKnown;
  for (const [index, point] of points.entries()) {
    if (point.value === undefined) continue;
    if (lastKnown !== undefined) {
      const start = points[lastKnown];
      for (let gap = lastKnown + 1; gap < index; gap++) {
        const fraction = (gap - lastKnown) / (index - lastKnown);
        points[gap].value = start.value + (point.value - start.value) * fraction;
        points[gap].isInterpolated = true;
      }
    }
    lastKnown = index;
  }
  return points;
}
