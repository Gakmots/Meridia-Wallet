import { t } from "../i18n/index.js";
import { walletEvents } from "../../shared/wallet-metrics.js";
import { isFirefox } from "../../shared/browser-environment.js";
import { jupiterLinks } from "../runtime/jupiter-links.js";
import { onCleanup } from "../runtime/solid-reactivity.js";

const reminderDelayMs = 60 * 24 * 60 * 60 * 1000;

export function createReviewPrompt({ storage, useMetrics, useModal }) {
  const preferences = storage.defineItem("local:rate_prompt_shown", {
    fallback: { remindAt: 0, isFinalPrompt: false },
    version: 2,
    migrations: { 2: isFinalPrompt => ({ remindAt: 0, isFinalPrompt }) },
  });

  return function useReviewPrompt() {
    const { sendEvent } = useMetrics();
    const modal = useModal();
    let reading = false;
    let mounted = true;
    onCleanup(() => { mounted = false; });

    async function openReviews() {
      sendEvent(walletEvents.RATE_PROMPT_REVIEW_CLICKED);
      try {
        await preferences.setValue({ remindAt: null, isFinalPrompt: false });
      } catch (error) {
        console.error("Failed to stop rate prompt reminders", error);
      }
      window.open(jupiterLinks.CHROME_WEB_STORE_REVIEWS, "_blank", "noopener,noreferrer");
    }

    async function showRatePrompt() {
      if (isFirefox() || reading) return;
      reading = true;
      try {
        const { remindAt, isFinalPrompt } = await preferences.getValue();
        if (!mounted || remindAt === null || Date.now() < remindAt) return;
        await preferences.setValue({ remindAt: isFinalPrompt ? null : Date.now() + reminderDelayMs, isFinalPrompt: false });
        if (!mounted) return;

        let responded = false;
        modal.confirm({
          title: t("Enjoying Meridia Wallet?"),
          content: t("A quick review helps more people discover us. It only takes about 10 seconds."),
          cancelText: t("Maybe later"),
          cancelStyle: "text",
          confirmText: t("Leave a review"),
          onCancel() {
            responded = true;
            sendEvent(walletEvents.RATE_PROMPT_MAYBE_LATER_CLICKED);
          },
          onConfirm() {
            responded = true;
            return openReviews();
          },
          onClose() {
            if (!responded) sendEvent(walletEvents.RATE_PROMPT_DISMISSED);
          },
        });
        sendEvent(walletEvents.RATE_PROMPT_SHOWN);
      } catch (error) {
        console.error("Failed to update rate prompt state", error);
      } finally {
        reading = false;
      }
    }

    return { showRatePrompt };
  };
}
