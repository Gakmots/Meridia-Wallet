import { t } from "../i18n/index.js";
import { html, nothing } from "../vendor/lit-html.js";
import { createMemo, createSignal } from "../runtime/solid-reactivity.js";
import { renderView, resolveView } from "../runtime/render-view.js";
import { ApprovalButtons } from "../approvals/approval-controls.js";

const maximumLimit = 999_999_999.99;

export function formatSpendingLimit(value) {
  return value == null ? t("No limit") : `$${value.toLocaleString("en-US", {
    minimumFractionDigits: 2, maximumFractionDigits: 2,
  })}`;
}

export function createSpendingLimit({
  PageHeader, NumberInput, OnboardingHeading, round, useAutoApproveConfig, useBack, useOnboarding,
}) {
  function parse(input, currentLimit) {
    if (input === null) return { value: currentLimit, invalid: false };
    const text = input.trim();
    if (!text) return { value: null, invalid: false };
    const value = round(Number(text), 2);
    const invalid = !Number.isFinite(value) || value <= 0 || value > maximumLimit;
    return { value: invalid ? null : value, invalid };
  }

  return function EditSpendingLimit(props) {
    const { query, update } = useAutoApproveConfig();
    const [input, setInput] = createSignal(null);
    const [saving, setSaving] = createSignal(false);
    const [error, setError] = createSignal(null);
    const field = props.field ?? "perTxUsd";
    const daily = field === "dailyUsd";
    const current = () => query.data[field];
    const parsed = createMemo(() => parse(input(), current()));
    const page = props.variant === "page";
    const disabled = () => parsed().invalid || saving() || (page && parsed().value === current());
    const background = page ? "bg-zinc-900" : "bg-zinc-800";
    const inputRing = page ? "ring-zinc-800" : "ring-zinc-700";
    const numberInput = NumberInput({
      max: maximumLimit, placeholder: t("No limit"),
      get class() {
        const ring = parsed().invalid ? "ring-red-500" : `${inputRing} focus:ring-primary-200`;
        return `ring-1 w-full rounded-xl p-3 text-zinc-100 outline-none transition-100 ${background} ${ring}`;
      },
      get input() { return input() ?? current()?.toString() ?? ""; },
      setInput,
    });

    async function save() {
      if (disabled()) return false;
      const { value } = parsed();
      if (value === current()) return true;
      setSaving(true);
      setError(null);
      try {
        await update({ [field]: value });
        return true;
      } catch (failure) {
        setError(failure instanceof Error ? failure.message : t("Failed to save"));
        setSaving(false);
        return false;
      }
    }

    function fields() {
      return html`
        <p class="leading-tight text-zinc-400">${daily
          ? t("Automatically approved transactions count toward this wallet’s daily USD limit. Leave blank to turn off the daily limit.")
          : t("When set, transactions exceeding the estimated outflow amount in USD will always require manual confirmation. Leave blank to disable the limit.")}</p>
        <div class="space-y-2">
          <div class="flex flex-col">
            <label class="text-zinc-400">${t("Current Limit (USD)")}</label>
            <div class="w-full rounded-xl p-3 text-zinc-400 cursor-not-allowed ${background}">${formatSpendingLimit(current())}</div>
          </div>
          <div class="flex flex-col">
            <label class="text-zinc-400">${t("New Limit (USD)")}</label>
            ${resolveView(numberInput)}
            ${parsed().invalid ? html`<span class="mt-1 text-xs text-red-400">${t("Enter a positive amount up to")} ${formatSpendingLimit(maximumLimit)}${t(", or leave blank for no limit.")}</span>` : nothing}
          </div>
        </div>
        ${error() ? html`<div class="rounded-xl bg-red-900/15 px-4 py-3 text-sm text-red-400 ring-1 ring-red-800">${error()}</div>` : nothing}
      `;
    }

    const container = document.createElement("div");
    if (page) {
      container.className = "flex flex-1 flex-col bg-zinc-950";
      const back = useBack();
      const header = PageHeader({ title: daily ? t("Daily Spending Limit") : t("Spending Limit") });
      const buttons = ApprovalButtons({
        onCancelClick: back, onApproveClick: () => {}, approveTitle: t("Save"),
        get isApproveLoading() { return saving(); },
        get isApproveDisabled() { return disabled(); },
      });
      async function submit(event) {
        event.preventDefault();
        if (await save()) back();
      }
      return renderView(container, () => html`<div class="space-y-4 p-4">${header}</div>
        <form class="flex flex-1 flex-col space-y-3 px-4 pb-4" @submit=${submit}>${fields()}<div class="flex-1"></div>${buttons}</form>`);
    }

    container.className = "w-full space-y-3 rounded-xl bg-zinc-900 p-6";
    const { setStep } = useOnboarding();
    const heading = OnboardingHeading({ title: t("Spending Limit"), get previousStep() { return props.previousStep; } });
    async function saveStep() {
      if (await save()) setStep(props.previousStep);
    }
    return renderView(container, () => html`${resolveView(heading)}${fields()}
      <wa-button variant="brand" class="w-full"
        ?disabled=${disabled()} @click=${saveStep}>${t("Save")}</wa-button>`);
  };
}
