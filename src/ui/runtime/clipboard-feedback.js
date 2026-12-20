import { createSignal, onCleanup } from "./solid-reactivity.js";

async function writeToClipboard(value) {
  if (typeof value === "string") await navigator.clipboard.writeText(value);
  else await navigator.clipboard.write(value);
}

export function useClipboardFeedback() {
  const [showCheckmark, setShowCheckmark] = createSignal(false);
  let hideCheckmark;

  function copyToClipboard(value) {
    clearTimeout(hideCheckmark);
    writeToClipboard(value);
    setShowCheckmark(true);
    const timeout = setTimeout(() => setShowCheckmark(false), 2500);
    hideCheckmark = timeout;
    onCleanup(() => clearTimeout(timeout));
  }

  onCleanup(() => clearTimeout(hideCheckmark));
  return { copyToClipboard, showCheckmark };
}
