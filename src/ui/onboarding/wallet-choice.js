import { t } from "../i18n/index.js";
import { html, nothing } from "../vendor/lit-html.js";
import { renderView } from "../runtime/render-view.js";
import { setupCard } from "./setup-card.js";

function choice(option, recommended) {
  return html`
    <wa-button class="settings-row" appearance="filled" ?disabled=${!!option.disabled} @click=${option.select}>
      <span class="bg-primary-200/10 flex size-10 flex-none rounded-full items-center justify-center">
        <span class="${option.icon} bg-primary-200 size-5 ${option.iconClass ?? ""}"></span>
      </span>
      <span class="flex flex-1 flex-col gap-1 text-left">
        <span class="font-medium">${option.title}</span>
        <span class="text-sm leading-tight text-zinc-400">${option.description}</span>
        ${recommended ? html`<wa-badge variant="brand" appearance="filled">${t("Recommended")}</wa-badge>` : nothing}
      </span>
    </wa-button>
  `;
}

export function renderWalletChoices({ heading, options, creation = false }) {
  return setupCard(() => html`
    ${heading}
    ${options.map((option, index) => choice(option, creation && index === 0))}
  `);
}

export function renderSeedPhraseWarning({ heading, continueToPhrase }) {
  return setupCard(() => html`
    ${heading}
    <p class="text-zinc-400">${t("Please read carefully before proceeding!")}</p>
    <div class="space-y-3 rounded-lg bg-yellow-900/10 p-3 text-yellow-400 ring-1 ring-yellow-800">
      <ul class="list-outside list-disc space-y-3 pl-4 leading-tight">
        <li>${t("If you lose or share your seed phrase, you will lose access to all your assets permanently")}</li>
        <li>${t("Your seed phrase is only stored on your device, Jupiter can never access it")}</li>
        <li>${t("If you uninstall this wallet without backing up your seed phrase, it cannot be recovered by Jupiter")}</li>
        <li>${t("View your seed phrase in a private area and do not let anyone see it")}</li>
      </ul>
    </div>
    <wa-button variant="brand" class="mt-2 w-full" @click=${continueToPhrase}>${t("Reveal Seed Phrase")}</wa-button>
  `);
}

export function renderNewSeedPhrase({ heading, phrase, copy, copied, continueToWallet }) {
  function copyPhrase(event) {
    event.stopImmediatePropagation();
    copy(phrase());
  }

  return setupCard(() => html`
    ${heading}
    <button class="grid w-full cursor-pointer grid-cols-3 gap-2 select-all" @click=${copyPhrase}>
      ${phrase().split(" ").map((word, index) => html`
        <div class="flex items-center rounded bg-zinc-950 px-2 py-1.5 ring-1 ring-zinc-800">
          <div class="w-6.5 tracking-tighter text-zinc-500 select-none">${index + 1}.</div>
          <div>${word}</div>
        </div>
      `)}
    </button>
    <wa-button class="w-full" appearance="outlined" @click=${copyPhrase}>
      ${copied() ? t("Copied") : t("Copy Seed Phrase")}
      <span slot="end" class="size-5.5 ${copied() ? "i-tabler:copy-check-filled" : "i-tabler:copy"}"></span>
    </wa-button>
    <wa-button variant="brand" class="w-full" @click=${continueToWallet}>
      ${t("Continue")} <span slot="end" class="i-tabler:arrow-right size-5.5"></span>
    </wa-button>
  `);
}

export function renderOnboardingHeading(props, selectStep) {
  const button = document.createElement("button");
  button.className = "group flex cursor-pointer items-center gap-3 pb-2";
  button.addEventListener("click", () => {
    if (props.previousStep) selectStep(props.previousStep);
  });
  return renderView(button, () => {
    const previousStep = props.previousStep;
    button.disabled = Boolean(props.disabled || !previousStep);
    return html`
      ${previousStep ? html`
        <div class="transition-100 -m-1.5 flex items-center justify-center rounded-lg p-1.5 text-zinc-500 group-hover:text-zinc-200">
          <div class="i-tabler:arrow-left size-6"></div>
        </div>` : nothing}
      <h1 class="text-lg leading-none font-semibold text-zinc-200">${props.title}</h1>
    `;
  });
}
