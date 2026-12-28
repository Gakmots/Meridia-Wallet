import { t } from "../i18n/index.js";
import { html, nothing } from "../vendor/lit-html.js";
import { renderView } from "../runtime/render-view.js";

const warningTitles = new Map([
  ["MALICIOUS_TOKEN_ACQUISITION", t("You'd receive a token flagged as malicious")],
  ["SPAM_TOKEN_ACQUISITION", t("You'd receive a token flagged as spam")],
  ["KNOWN_ATTACKER", t("This transaction involves a known attacker")],
  ["TRANSFER_FARMING", t("This transaction may send tokens to a malicious address")],
  ["UNFAIR_TRADE", t("You may get far less than you give")],
]);

export function ApprovalButtons(props) {
  function answer(event, callback) {
    if (event.detail > 1) {
      event.preventDefault();
      return;
    }
    callback();
  }

  return renderView(document.createElement("div"), () => {
    const enabled = !props.isApproveDisabled && !props.isApproveLoading;
    return html`
      ${props.omitBottomSpacer ? nothing : html`<div class="h-14.5 w-full"></div>`}
      <div class="fixed bottom-0 left-0 z-1 flex w-full justify-center" data-bottom-bar="">
        <div class="flex grid w-full max-w-md grid-cols-2 items-center gap-4 border-t border-zinc-700 bg-zinc-950 p-4 font-semibold">
          <button class="wa-neutral wa-filled" type="reset" @click=${event => answer(event, props.onCancelClick)}>
            ${props.cancelTitle ?? t("Cancel")}
          </button>
          <button class="wa-brand" type="submit" @click=${event => answer(event, props.onApproveClick)}
            ?disabled=${!enabled} aria-busy=${String(!!props.isApproveLoading)}>
            ${props.isApproveLoading ? html`<wa-spinner label=${t("Processing")}></wa-spinner>` : props.approveTitle ?? t("Approve")}
          </button>
        </div>
      </div>
    `;
  });
}

function warningList(warnings) {
  return html`<div class="space-y-1">${[...new Set(warnings)].map(warning => html`<p>${warning}</p>`)}</div>`;
}

export function RiskWarning(props) {
  const box = document.createElement("wa-callout");
  box.variant = "danger";
  return renderView(box, () => html`
    <div class="flex items-center gap-2">
      <div class="i-tabler:alert-triangle-filled size-6 flex-none animate-pulse"></div>
      <p class="font-bold">${warningTitles.get(props.reason) ?? t`This ${props.subject} is likely malicious!`}</p>
    </div>
    ${props.warnings?.length
      ? warningList(props.warnings)
      : html`<p>${t("Do not")} ${props.action ?? t("proceed")} ${t("unless you know what you are doing.")}</p>`}
    <p>${t("If you think this is a mistake, please")} <a class="underline" href="https://support.jup.ag" target="_blank" rel="noopener noreferrer">${t("reach out to our support team")}</a>.</p>
  `);
}

export function RiskAdvisory(props) {
  const box = document.createElement("wa-callout");
  box.variant = "warning";
  return renderView(box, () => html`
    <div class="flex items-center gap-2">
      <div class="i-tabler:alert-triangle-filled size-6 flex-none"></div>
      <p class="font-bold">${warningTitles.get(props.reason) ?? t("Review this transaction before approving")}</p>
    </div>
    ${warningList(props.warnings)}
  `);
}
