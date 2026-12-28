import { t } from "../i18n/index.js";
import { createEffect, onCleanup } from "./solid-reactivity.js";

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

function shortDuration(milliseconds) {
  const duration = Math.abs(milliseconds);
  const days = Math.round(duration / DAY);
  if (days > 120) return t`${Math.round(days / 30)}mo`;
  if (days > 0) return t`${days}d`;
  const hours = Math.round(duration / HOUR);
  if (hours) return t`${hours}h`;
  const minutes = Math.round(duration / MINUTE);
  return minutes ? t`${minutes}m` : t`${Math.round(duration / SECOND)}s`;
}

export function RelativeTime(props) {
  const element = document.createElement("time");
  createEffect(() => {
    const date = props.date;
    const withoutSuffix = props.withoutSuffix;
    element.dateTime = date.toISOString();
    element.className = props.class ?? "";
    let timer;
    function tick() {
      const age = Date.now() - date.getTime();
      const duration = shortDuration(age);
      element.textContent = withoutSuffix ? duration + " " : t`${duration} ago`;
      timer = setTimeout(tick, age > 2 * MINUTE ? 20 * SECOND : SECOND);
    }
    tick();
    onCleanup(() => clearTimeout(timer));
  });
  return element;
}
