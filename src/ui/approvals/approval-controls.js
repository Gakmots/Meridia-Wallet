import { html, nothing } from "../vendor/lit-html.js";
import { renderView } from "../runtime/render-view.js";

const warningTitles = new Map([
  ["MALICIOUS_TOKEN_ACQUISITION", "You'd receive a token flagged as malicious"],
  ["SPAM_TOKEN_ACQUISITION", "You'd receive a token flagged as spam"],
  ["KNOWN_ATTACKER", "This transaction involves a known attacker"],
  ["TRANSFER_FARMING", "This transaction may send tokens to a malicious address"],
  ["UNFAIR_TRADE", "You may get far less than you give"],
]);

const activeStyle = "cursor-pointer bg-primary-200 active:bg-primary-200/80 text-zinc-950";
const disabledStyle = "cursor-not-allowed bg-zinc-900 text-zinc-500";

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
          <button class="transition-100 cursor-pointer rounded-xl bg-zinc-800 p-2.25 text-zinc-300 active:bg-zinc-800/75"
            type="reset" @click=${event => answer(event, props.onCancelClick)}>${props.cancelTitle ?? "Cancel"}</button>
          <button class="transition-100 flex h-10.5 items-center justify-center gap-2 rounded-xl ${enabled ? activeStyle : disabledStyle}"
            type="submit" @click=${event => answer(event, props.onApproveClick)} ?disabled=${!enabled}>
            ${props.isApproveLoading
              ? html`<div class="i-tabler:loader-2 size-5 animate-spin"></div>`
              : props.approveTitle ?? "Approve"}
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
  const box = document.createElement("div");
  box.className = "space-y-2 rounded-xl bg-red-900/15 px-4 py-3 text-sm text-red-400 ring-1 ring-red-800";
  return renderView(box, () => html`
    <div class="flex items-center gap-2">
      <div class="i-tabler:alert-triangle-filled size-6 flex-none animate-pulse"></div>
      <p class="font-bold">${warningTitles.get(props.reason) ?? `This ${props.subject} is likely malicious!`}</p>
    </div>
    ${props.warnings?.length
      ? warningList(props.warnings)
      : html`<p>Do not ${props.action ?? "proceed"} unless you know what you are doing.</p>`}
    <p>If you think this is a mistake, please <a class="underline" href="https://support.jup.ag" target="_blank">reach out to our support team</a>.</p>
  `);
}

export function RiskAdvisory(props) {
  const box = document.createElement("div");
  box.className = "space-y-2 rounded-xl bg-yellow-900/15 px-4 py-3 text-sm text-yellow-400 ring-1 ring-yellow-800";
  return renderView(box, () => html`
    <div class="flex items-center gap-2">
      <div class="i-tabler:alert-triangle-filled size-6 flex-none"></div>
      <p class="font-bold">${warningTitles.get(props.reason) ?? "Review this transaction before approving"}</p>
    </div>
    ${warningList(props.warnings)}
  `);
}
