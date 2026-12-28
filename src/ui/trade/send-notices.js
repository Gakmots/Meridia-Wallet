import { t } from "../i18n/index.js";
import { html } from "../vendor/lit-html.js";
import { renderView } from "../runtime/render-view.js";
import { CompactNumber } from "../components/compact-number.js";
import { createComponent, createMemo, createSignal, onMount, Show } from "../runtime/solid-reactivity.js";
import { jupiterLinks } from "../runtime/jupiter-links.js";
import { walletStorage } from "../runtime/wallet-environment.js";
import { createTokenAccountWarning } from "./token-account.js";

const reviewNoticeStorage = walletStorage.defineItem("local:skip_review_prompt_dismissed", { fallback: false });

export function AdditionalNotices() {
  const [visible, setVisible] = createSignal(false);
  onMount(async () => setVisible(!await reviewNoticeStorage.getValue()));
  function dismiss() {
    setVisible(false);
    reviewNoticeStorage.setValue(true);
  }
  return createComponent(Show, {
    get when() { return visible(); },
    get children() {
      const notice = document.createElement("wa-callout");
      notice.variant = "warning";
      return renderView(notice, () => html`<div class="flex items-center gap-2">
        <span class="i-tabler:info-circle size-4 flex-none"></span>
        <span class="flex-1">${t("Transactions now execute immediately. No more review page.")}</span>
        <button type="button" aria-label=${t("Dismiss")} class="i-tabler:x size-4 flex-none cursor-pointer" @click=${dismiss}></button>
      </div>`);
    },
  });
}

export function useAssetRisk(tokens) {
  return { isVisible: createMemo(() => tokens().some(token => token?.tags?.includes("jup-lend-earn"))) };
}

export function AssetRiskWarning(props) {
  const { isVisible } = useAssetRisk(() => props.tokens);
  return createComponent(Show, {
    get when() { return isVisible(); },
    get children() {
      const notice = document.createElement("wa-callout");
      notice.variant = "warning";
      return renderView(notice, () => props.type === "send"
        ? t("You will not be able to withdraw your Jupiter Lend position if you transfer this token away.")
        : html`${t("Use")} <a class="font-medium underline" href=${jupiterLinks.LEND("juplend_prompt")}
            target="_blank" rel="noopener noreferrer">Jupiter Lend</a> ${t("to open or close your positions for more optimal prices.")}`);
    },
  });
}

export const TokenAccountWarning = createTokenAccountWarning({ Amount: CompactNumber });
