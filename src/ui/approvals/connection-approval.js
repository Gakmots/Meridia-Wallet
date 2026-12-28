import { t } from "../i18n/index.js";
import { scanFeedback } from "./scan-feedback.js";
import { html } from "../vendor/lit-html.js";
import { createComponent, createMemo, createSignal } from "../runtime/solid-reactivity.js";
import { renderView, resolveView } from "../runtime/render-view.js";

const allowed = [t("View your addresses"), t("View your balances"), t("View your on-chain activity")];
const disallowed = [t("Sign without your approval"), t("Steal your private keys")];

export function hostnameFromOrigin(origin) {
  if (typeof origin !== "string") return "unknown";
  try {
    return new URL(origin).host;
  } catch {
    return "unknown";
  }
}

function permissions(title, actions, color, icon) {
  return html`
    <div class="space-y-3 rounded bg-zinc-900 p-3">
      <div class="text-zinc-400">${title}</div>
      ${actions.map(action => html`
        <div class="flex items-center gap-3">
          <div class="flex size-6 items-center justify-center rounded-full ${color}">
            <div class="size-4 ${icon}"></div>
          </div>
          <div>${action}</div>
        </div>`)}
    </div>
  `;
}

export function createConnectionApproval({
  ApprovalAccountBoundary, ApprovalButtons, BrandMark, RiskWarning, WalletClient,
  cx, isExtensionUrl, useSearchParams, useSiteScan, useWallet,
}) {
  function SiteIcon(props) {
    const [loaded, setLoaded] = createSignal(true);
    const hostname = createMemo(() => {
      if (!props.domain.includes("://")) return props.domain;
      try {
        return new URL(props.domain).host;
      } catch {
        setLoaded(false);
        return "";
      }
    });
    const icon = document.createElement("div");
    return renderView(icon, () => {
      icon.className = cx("size-8 text-zinc-400", props.class);
      if (!loaded()) return html`<div class="i-tabler:world-question size-full"></div>`;
      const favicon = `https://www.google.com/s2/favicons?domain=${hostname()}&sz=64`;
      const src = `https://wsrv.nl/?w=128&h=128&url=${encodeURIComponent(favicon)}`;
      return html`<img class="size-full rounded" @error=${() => setLoaded(false)} src=${src}>`;
    });
  }

  function ApprovalHeader(props) {
    const [query] = useSearchParams();
    const origin = createMemo(() => typeof query.origin === "string" ? query.origin : "");
    const hostname = createMemo(() => hostnameFromOrigin(origin()));
    const isWallet = createMemo(() => isExtensionUrl(origin()));
    const icon = createMemo(() => isWallet()
      ? BrandMark({ class: "size-10" })
      : SiteIcon({ get domain() { return hostname(); }, class: "size-10" }));
    const header = document.createElement("div");
    header.className = "flex items-center gap-3";
    return renderView(header, () => html`
      ${icon()}
      <div class="space-y-1 py-1">
        <h1 class="text-lg leading-none font-semibold">${props.title}</h1>
        <h2 class="leading-none text-zinc-300">${isWallet() ? "Meridia Wallet" : hostname()}</h2>
      </div>
    `);
  }

  function ApproveConnectionScreen() {
    const [query] = useSearchParams();
    const requestId = createMemo(() => typeof query.id === "string" ? query.id || null : null);
    const origin = createMemo(() => typeof query.origin === "string" ? query.origin : "");
    const { scan, report } = useSiteScan(() => ({ site: origin() }));
    const { selectedAccount } = useWallet();

    function answer(isApproved) {
      return WalletClient.approve({
        id: requestId() || "", isApproved,
        ...(isApproved && { address: selectedAccount()?.address }),
      });
    }

    function Content() {
      const malicious = createMemo(() => scan.data?.result === "MALICIOUS" || scan.data?.verdict === "MALICIOUS");
      const feedback = scanFeedback(() => malicious() ? scan.data?.reportId : null, report);
      const warning = createMemo(() => malicious() ? RiskWarning({
        subject: t("website"),
        action: t("proceed to connect"),
        get warnings() { return scan.data?.warnings; },
      }) : null);
      const panel = document.createElement("div");
      panel.className = "flex flex-1 flex-col space-y-4 p-4";
      const header = ApprovalHeader({ title: t("Approve Connection") });
      const buttons = ApprovalButtons({
        onCancelClick: () => answer(false), onApproveClick: () => answer(true), approveTitle: t("Connect"),
      });
      return renderView(panel, () => html`
        ${header}
        ${warning() ?? [
          permissions(t("Connecting will allow the site to:"), allowed, "bg-green-500/10", "i-tabler:check text-green-500"),
          permissions(t("This will not allow the site to:"), disallowed, "bg-red-500/10", "i-tabler:x text-red-500"),
        ]}
        ${resolveView(feedback())}
        <div class="flex-1"></div>
        <div class="text-center text-zinc-500">${t("Only connect to websites you trust")}</div>
        ${buttons}
      `);
    }

    return createComponent(ApprovalAccountBoundary, {
      get address() { return selectedAccount()?.address; },
      get children() { return createComponent(Content, {}); },
    });
  }

  return { SiteIcon, ApprovalHeader, ApproveConnectionScreen };
}
