import { t } from "../i18n/index.js";
import { html, nothing } from "../vendor/lit-html.js";
import { createMemo, createSignal } from "../runtime/solid-reactivity.js";
import { renderView, resolveView } from "../runtime/render-view.js";
import { renderSwitch } from "../settings-toggle.js";

const inputStyle = "transition-100 relative flex items-center gap-2 rounded-xl bg-zinc-800 px-3 py-2.5 ring-1";

function amountField(label, input, symbol, error, reserve = false) {
  const ring = error ? "ring-red-400" : "ring-zinc-800 focus-within:ring-primary-200";
  const spacing = reserve ? "pt-1.5" : "px-4 pb-3";
  return html`<div class="space-y-1.5 ${spacing}">
    <label class="text-sm text-zinc-400">${label}</label>
    <div class="${inputStyle} ${ring}">
      ${resolveView(input)}<span class="min-w-0 truncate text-sm text-zinc-400">${symbol}</span>
      <p class="absolute inset-x-0 top-full mt-0.75 text-xs leading-3 text-red-400">${error}</p>
    </div>
  </div>`;
}

export function createAutoEarnTokenCard({ NumberInput, TokenIcon }) {
  return function AutoEarnTokenCard(props) {
    const { token } = props;
    const [thresholdDraft, setThresholdDraft] = createSignal(null);
    const [reserveDraft, setReserveDraft] = createSignal(null);
    const tokenIcon = TokenIcon({ get src() { return token.icon; }, class: "size-8" });
    const toggle = renderSwitch({
      title: t`Auto Earn for ${token.symbol}`,
      get checked() { return props.enabled; },
      get disabled() { return !props.riskAccepted && !props.enabled; },
      onChange: props.onToggle,
    });
    const fields = createMemo(() => {
      if (!props.enabled) return;
      const threshold = NumberInput({
        class: "flex-1 bg-transparent text-sm outline-none",
        get placeholder() { return String(props.minimumThreshold); },
        get input() { return thresholdDraft() ?? props.threshold; },
        setInput: setThresholdDraft,
        onValue: value => props.onThresholdChange(value ?? ""),
        onBlur: () => setThresholdDraft(null),
      });
      const reserve = props.isNative ? NumberInput({
        class: "flex-1 bg-transparent text-sm outline-none",
        placeholder: String(props.minimumReserve),
        get input() { return reserveDraft() ?? props.reserve; },
        setInput: setReserveDraft,
        onValue: value => props.onReserveChange(value ?? ""),
        onBlur: () => setReserveDraft(null),
      }) : undefined;
      return { threshold, reserve };
    });
    const card = document.createElement("div");
    card.className = "overflow-hidden rounded-xl bg-zinc-900";

    return renderView(card, () => {
      const controls = fields();
      const { symbol, totalApy } = token;
      function explanation() {
        const hasErrors = props.errors.threshold || props.errors.reserve;
        if (props.isNative) return hasErrors
          ? t("Once over the threshold, everything above the amount to leave is deposited.")
          : t`Once your balance exceeds ${props.threshold} ${symbol}, everything above ${props.reserve} ${symbol} is deposited.`;
        return hasErrors
          ? t("Full balance is deposited once it exceeds this threshold.")
          : t`Full balance is deposited once it exceeds ${props.threshold} ${symbol}.`;
      }
      return html`<div class="flex items-center gap-3 px-4 py-3">
        ${resolveView(tokenIcon)}
        <div class="min-w-0 flex-1"><div class="truncate font-medium">${symbol}</div>
          <div class="text-sm text-green-400">${(totalApy * 100).toFixed(2)}${t("% APY")}</div>
        </div>
        ${toggle}
      </div>
      ${controls ? html`
        ${amountField(t("Deposit threshold"), controls.threshold, symbol, props.errors.threshold)}
        ${controls.reserve ? amountField(t("Leave after deposit"), controls.reserve, symbol, props.errors.reserve, true) : nothing}
        <div class="flex min-h-10.5 items-center gap-1.5 px-4 pb-3 pt-2.5 text-xs text-zinc-500">
          <div class="i-tabler:info-circle size-3.5 flex-none"></div><span>${explanation()}</span>
        </div>` : nothing}`;
    });
  };
}
