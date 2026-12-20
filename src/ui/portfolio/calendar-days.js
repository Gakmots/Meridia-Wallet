const DAY_MS = 86_400_000;

export function utcMonth(date) {
  return date.toISOString().slice(0, 7);
}

function monthStart(month) {
  const [year, oneBasedMonth] = month.split("-").map(Number);
  return Date.UTC(year, oneBasedMonth - 1, 1);
}

export function offsetMonth(month, offset) {
  const date = new Date(monthStart(month));
  date.setUTCMonth(date.getUTCMonth() + offset);
  return utcMonth(date);
}

export function monthsBetween(month, referenceMonth) {
  const [year, monthNumber] = month.split("-").map(Number);
  const [referenceYear, referenceNumber] = referenceMonth.split("-").map(Number);
  return (referenceYear - year) * 12 + referenceNumber - monthNumber;
}

export function calendarDays(month, entries, firstDayOfWeek, today) {
  const start = monthStart(month);
  const next = monthStart(offsetMonth(month, 1));
  const firstWeekday = new Date(start).getUTCDay() || 7;
  const leadingDays = (firstWeekday - firstDayOfWeek + 7) % 7;
  const entriesByDay = new Map(entries.map(entry => [entry.day, entry]));
  const days = Array(leadingDays).fill(null);
  for (let time = start; time < next; time += DAY_MS) {
    const day = new Date(time).toISOString().slice(0, 10);
    days.push({ day, entry: entriesByDay.get(day), isToday: day === today, isFuture: day > today });
  }
  const trailingDays = (7 - days.length % 7) % 7;
  return days.concat(Array(trailingDays).fill(null));
}

export function realisedPnlSeries(days) {
  return days.flatMap(day => day && !day.isFuture ? [{ day: day.day, pnl: day.entry?.pnlRealised ?? 0 }] : []);
}
