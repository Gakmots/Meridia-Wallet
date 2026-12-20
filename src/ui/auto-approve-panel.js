import { html } from "./vendor/lit-html.js";
import { createComponent } from "./runtime/solid-reactivity.js";
import { legacyView } from "./runtime/legacy-view.js";
import { renderView } from "./runtime/render-view.js";
import { renderSwitch } from "./settings-toggle.js";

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
    const panel = document.createElement("div");
    const toggles = platforms.map(({ key, title, description }) => createComponent(PlatformToggle, {
      get checked() { return query.data[key]; },
      onChange: checked => update({ [key]: checked }),
      get cardClass() { return props.cardClass; },
      title,
      description,
    }));
    const notificationToggle = renderSwitch({
      title: "Auto Approve Notifications",
      get checked() { return query.data.autoApproveNotifications; },
      onChange: checked => update({ autoApproveNotifications: checked }),
      get disabled() { return notificationsDisabled(); },
    });

    return renderView(panel, () => {
      panel.className = classNames("space-y-3", props.class);
      const notificationStyle = classNames(
        "px-4 py-3 rounded-xl bg-zinc-900 flex items-center gap-3 transition-100",
        { "opacity-50": notificationsDisabled() }, props.cardClass,
      );
      const limitStyle = classNames(
        "group flex items-center gap-3 w-full px-4 py-3 rounded-xl bg-zinc-900 transition-100 cursor-pointer text-left",
        !props.cardClass && "hover:bg-zinc-800/75", props.cardClass,
      );
      const valueStyle = classNames(
        "text-sm py-1 px-2 shadow rounded-md transition-100 group-hover:translate-x-1",
        props.cardClass ? "bg-zinc-700" : "bg-zinc-800",
      );
      return html`
        <div class="space-y-2">${legacyView(toggles)}</div>
        <div class="space-y-2">
          <div class=${notificationStyle}>
            <div class="min-w-0 flex-1 space-y-1 leading-4">
              <div class="leading-4 font-medium">Auto Approve Notifications</div>
              <div class="text-sm leading-4 text-zinc-400">Receive auto-approved transaction notifications</div>
            </div>
            ${notificationToggle}
          </div>
          <button type="button" class=${limitStyle} @click=${() => props.onSpendingLimitClick()}>
            <div class="min-w-0 flex-1 space-y-1 leading-4">
              <div class="leading-4 font-medium">Spending Limit</div>
              <div class="text-sm leading-4 text-zinc-400">Always require confirmation for transactions above the set limit</div>
            </div>
            <div class=${valueStyle}>${formatSpendingLimit(query.data.perTxUsd)}</div>
          </button>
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
    const step = document.createElement("div");
    step.className = "w-full space-y-3 rounded-xl bg-zinc-900 p-6";
    const heading = createComponent(Header, { title: "Recommended Settings" });
    const panel = createComponent(AutoApprovePanel, {
      cardClass: "bg-zinc-800",
      onSpendingLimitClick: () => setStep(spendingLimitStep),
    });
    return renderView(step, () => html`
      ${heading}
      <p class="leading-5 text-zinc-400">Review the recommended settings. You can always change them later in your settings.</p>
      ${panel}
      <button class="bg-primary-200 active:bg-primary-200/80 transition-100 w-full cursor-pointer rounded-xl p-2.5 font-semibold text-zinc-950"
        @click=${() => setStep(finalStep)}>Get Started</button>
    `);
  };
}
