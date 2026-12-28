import { AUTO_APPROVE_SESSION_MINUTES, DEFAULT_AUTO_APPROVE_SETTINGS } from "../shared/auto-approve-defaults.js";
import { html, nothing } from "./vendor/lit-html.js";
import { createComponent, createSignal } from "./runtime/solid-reactivity.js";
import { renderView, resolveView } from "./runtime/render-view.js";
import { setupCard } from "./onboarding/setup-card.js";
import { renderSettingsToggle } from "./settings-toggle.js";

const platforms = [
  {
    key: "jupiterAutoApprove",
    title: "Jupiter Auto Approve",
    description: "Automatically approve transactions made on Jupiter's applications (eg. jup.ag)",
  },
  {
    key: "meteoraAutoApprove",
    title: "Meteora Auto Approve",
    description: "Automatically approve transactions made on Meteora's applications (eg. meteora.ag)",
  },
  {
    key: "orbAutoApprove",
    title: "Orb Auto Approve",
    description: "Automatically approve transactions made on Orb (orbmarkets.io)",
  },
];

export function createAutoApprovePanel({
  useAutoApproveConfig, PlatformToggle, classNames, formatSpendingLimit,
}) {
  return function AutoApprovePanel(props) {
    const { query, update } = useAutoApproveConfig();
    const notificationsDisabled = () => platforms.every(({ key }) => !query.data[key]);
    const [sessionError, setSessionError] = createSignal("");
    const panel = document.createElement("div");

    async function changeDuration(event) {
      const select = event.currentTarget;
      setSessionError("");
      try {
        await update({ sessionMinutes: Number(select.value) });
      } catch {
        select.value = String(query.data.sessionMinutes ?? DEFAULT_AUTO_APPROVE_SETTINGS.sessionMinutes);
        setSessionError("Could not save the session duration.");
      }
    }
    const toggles = platforms.map(({ key, title, description }) => createComponent(PlatformToggle, {
      get checked() { return query.data[key]; },
      onChange: checked => update({ [key]: checked }),
      get cardClass() { return props.cardClass; },
      title,
      description,
    }));
    const notificationToggle = renderSettingsToggle({
      description: "Receive auto-approved transaction notifications",
      get cardClass() { return props.cardClass; },
      title: "Auto Approve Notifications",
      get checked() { return query.data.autoApproveNotifications; },
      onChange: checked => update({ autoApproveNotifications: checked }),
      get disabled() { return notificationsDisabled(); },
    }, classNames);

    function limitRow(title, description, amount, select) {
      return html`<wa-button class="settings-row" appearance="filled" @click=${select}>
        <span class="min-w-0 flex-1 space-y-1 leading-4">
          <span class="block font-medium">${title}</span>
          <span class="block text-sm leading-4 text-zinc-400">${description}</span>
        </span>
        <span class="text-sm">${formatSpendingLimit(amount)}</span>
      </wa-button>`;
    }

    return renderView(panel, () => {
      panel.className = classNames("space-y-3", props.class);
      const dailyLimit = query.data.dailyUsd === undefined ? DEFAULT_AUTO_APPROVE_SETTINGS.dailyUsd : query.data.dailyUsd;
      return html`
        <div class="space-y-2">${resolveView(toggles)}</div>
        <div class="space-y-2">
          ${notificationToggle}
          ${limitRow("Spending Limit", "Always require confirmation for transactions above the set limit",
            query.data.perTxUsd, () => props.onSpendingLimitClick())}
          ${props.onDailyLimitClick ? html`
            ${limitRow("Daily Spending Limit", "Total automatic spending per wallet each day",
              dailyLimit, props.onDailyLimitClick)}
            <wa-card class="setting-card">
              <div class="min-w-0 flex-1 space-y-1 leading-4">
                <div class="leading-4 font-medium" id="session-label">Session Duration</div>
                <div class="text-sm leading-4 text-zinc-400">Confirm the first eligible transaction on each site. Locking ends the session.</div>
              </div>
              <select aria-labelledby="session-label" class="session-duration text-sm" @change=${changeDuration}>
                ${AUTO_APPROVE_SESSION_MINUTES.map(minutes => html`<option value=${minutes}
                  ?selected=${minutes === (query.data.sessionMinutes ?? DEFAULT_AUTO_APPROVE_SETTINGS.sessionMinutes)}
                >${minutes < 60 ? "30 minutes" : minutes === 60 ? "1 hour" : minutes / 60 + " hours"}</option>`)}
              </select>
            </wa-card>
            ${sessionError() ? html`<div class="text-sm text-red-400" role="alert">${sessionError()}</div>` : nothing}
          ` : nothing}
        </div>
      `;
    });
  };
}

export function createRecommendedSettingsStep({
  useOnboarding, Header, AutoApprovePanel, spendingLimitStep, finalStep,
}) {
  return function RecommendedSettingsStep() {
    const { setStep } = useOnboarding();
    const heading = createComponent(Header, { title: "Recommended Settings" });
    const panel = createComponent(AutoApprovePanel, {
      cardClass: "bg-zinc-800",
      onSpendingLimitClick: () => setStep(spendingLimitStep),
    });
    return setupCard(() => html`
      ${heading}
      <p class="leading-5 text-zinc-400">Review the recommended settings. You can always change them later in your settings.</p>
      ${panel}
      <wa-button variant="brand" class="w-full"
        @click=${() => setStep(finalStep)}>Get Started</wa-button>
    `);
  };
}
