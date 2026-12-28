import { t } from "../i18n/index.js";
import { html } from "../vendor/lit-html.js";
import { setupCard } from "./setup-card.js";
import { resolveView } from "../runtime/render-view.js";
import { createComponent } from "../runtime/solid-reactivity.js";
import { OnboardingHeading, useOnboarding } from "./onboarding-context.js";
import { OnboardingStep } from "./setup-state.js";

const choices = [
  { title: t("Mobile to Desktop"), description: t("Import wallets from Mobile to Desktop"), icon: "i-tabler:device-desktop-plus", step: OnboardingStep.JUPITER_SYNC_IMPORT },
  { title: t("Desktop to Mobile"), description: t("Export wallets from Desktop to Mobile"), icon: "i-tabler:device-mobile-plus", step: OnboardingStep.JUPITER_SYNC_EXPORT },
];

export function JupiterSyncOptions() {
  const { setStep } = useOnboarding();
  const header = createComponent(OnboardingHeading, { title: "Jupiter Sync", previousStep: OnboardingStep.MAIN });
  return setupCard(() => html`${resolveView(header)}
    <p class="leading-tight text-zinc-400">${t("Sync your wallets and keys securely with your Jupiter Mobile app.")}</p>
    ${choices.map(({ title, description, icon, step }) => html`
      <wa-button class="settings-row" appearance="filled" @click=${() => setStep(step)}>
        <span class="${icon} size-5 text-primary-200"></span>
        <span class="flex flex-col">${title}<span class="text-sm text-zinc-400">${description}</span></span>
      </wa-button>`)}`);
}
