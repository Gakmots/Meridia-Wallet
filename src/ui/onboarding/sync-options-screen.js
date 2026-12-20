import { For, createComponent } from "../runtime/solid-reactivity.js";
import { addEventListener, delegateEvents, insert, template } from "../runtime/wallet-dom.js";
import { OnboardingHeading, useOnboarding } from "./onboarding-context.js";
import { OnboardingStep } from "./setup-state.js";

const card = template('<div class="w-full space-y-3 rounded-xl bg-zinc-900 p-6"><p class="leading-tight text-zinc-400">Sync your wallets and keys securely with your Jupiter Mobile app.</p></div>');
const choice = template('<button class="hover:ring-primary-200 transition-100 flex w-full cursor-pointer items-center justify-center gap-3 rounded-xl bg-zinc-800 p-3 ring-1 ring-zinc-800"><div class="bg-primary-200/10 flex size-10 items-center justify-center rounded-full"></div><div class="flex flex-1 flex-col text-left"><h3 class="font-medium"></h3><p class="text-sm text-zinc-400"></p></div></button>');
const choices = [
  { title: "Mobile to Desktop", description: "Import wallets from Mobile to Desktop", icon: "device-desktop-plus", step: OnboardingStep.JUPITER_SYNC_IMPORT },
  { title: "Desktop to Mobile", description: "Export wallets from Desktop to Mobile", icon: "device-mobile-plus", step: OnboardingStep.JUPITER_SYNC_EXPORT },
];

export function JupiterSyncOptions() {
  const { setStep } = useOnboarding();
  delegateEvents(["click"]);
  const container = card();
  insert(container, createComponent(OnboardingHeading, { title: "Jupiter Sync", previousStep: OnboardingStep.MAIN }), container.firstElementChild);
  insert(container, createComponent(For, {
    each: choices,
    children({ title, description, icon, step }) {
      const button = choice();
      const [iconFrame, details] = button.children;
      const [heading, copy] = details.children;
      const image = document.createElement("div");
      image.className = `i-tabler:${icon} bg-primary-200 size-5`;
      addEventListener(button, "click", () => setStep(step), true);
      iconFrame.append(image);
      heading.textContent = title;
      copy.textContent = description;
      return button;
    },
  }), null);
  return container;
}
