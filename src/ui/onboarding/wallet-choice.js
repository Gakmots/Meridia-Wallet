import { html, nothing } from "../vendor/lit-html.js";
import { renderView } from "../runtime/render-view.js";

const CARD_STYLE = "hover:ring-primary-200 transition-100 w-full cursor-pointer rounded-xl bg-zinc-800 p-3 ring-1 ring-zinc-800 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:ring-zinc-800";
const PANEL_STYLE = "w-full space-y-3 rounded-xl bg-zinc-900 p-6";
const CONTINUE_STYLE = "bg-primary-200 active:bg-primary-200/80 transition-100 w-full cursor-pointer rounded-xl py-2.5 font-semibold text-zinc-950";

function panel() {
  const element = document.createElement("div");
  element.className = PANEL_STYLE;
  return element;
}

function choice(option, index, creation) {
  const recommended = creation && index === 0;
  const layout = creation ? "relative" : "flex items-center justify-center gap-3";
  const descriptionStyle = creation ? "text-sm leading-tight text-zinc-400" : "text-sm text-zinc-400";
  const content = html`
    <div class="bg-primary-200/10 flex size-10 rounded-full items-center justify-center">
      <div class="${option.icon} bg-primary-200 size-5 ${option.iconClass ?? ""}"></div>
    </div>
    <div class="flex flex-1 flex-col text-left">
      <h3 class="font-medium">${option.title}</h3>
      <p class=${descriptionStyle}>${option.description}</p>
    </div>
  `;
  return html`
    <button class="${CARD_STYLE} ${layout}" ?disabled=${!!option.disabled} @click=${option.select}>
      ${creation ? html`
        <div>${recommended ? html`
          <div class="text-primary-200 bg-primary-200/10 absolute top-0 right-0 rounded-tr-xl rounded-bl-xl px-2 py-0.5 text-xs font-medium">
            Recommended
          </div>` : nothing}</div>
        <div class="flex items-center justify-center gap-3">${content}</div>
      ` : content}
    </button>
  `;
}

export function renderWalletChoices({ heading, options, creation = false }) {
  return renderView(panel(), () => html`
    ${heading}
    ${options.map((option, index) => choice(option, index, creation))}
  `);
}

export function renderSeedPhraseWarning({ heading, continueToPhrase }) {
  return renderView(panel(), () => html`
    ${heading}
    <p class="text-zinc-400">Please read carefully before proceeding!</p>
    <div class="space-y-3 rounded-lg bg-yellow-900/10 p-3 text-yellow-400 ring-1 ring-yellow-800">
      <ul class="list-outside list-disc space-y-3 pl-4 leading-tight">
        <li>If you lose or share your seed phrase, you will lose access to all your assets permanently</li>
        <li>Your seed phrase is only stored on your device, Jupiter can never access it</li>
        <li>If you uninstall this wallet without backing up your seed phrase, it cannot be recovered by Jupiter</li>
        <li>View your seed phrase in a private area and do not let anyone see it</li>
      </ul>
    </div>
    <button class="transition-100 active:bg-primary-200/80 bg-primary-200 mt-2 w-full cursor-pointer rounded-xl p-2.5 font-semibold text-zinc-950" @click=${continueToPhrase}>Reveal Seed Phrase</button>
  `);
}

export function renderNewSeedPhrase({ heading, phrase, copy, copied, continueToWallet }) {
  function copyPhrase(event) {
    event.stopImmediatePropagation();
    copy(phrase());
  }

  return renderView(panel(), () => html`
    ${heading}
    <button class="grid w-full cursor-pointer grid-cols-3 gap-2 select-all" @click=${copyPhrase}>
      ${phrase().split(" ").map((word, index) => html`
        <div class="flex items-center rounded bg-zinc-950 px-2 py-1.5 ring-1 ring-zinc-800">
          <div class="w-6.5 tracking-tighter text-zinc-500 select-none">${index + 1}.</div>
          <div>${word}</div>
        </div>
      `)}
    </button>
    <button class="transition-100 relative w-full cursor-pointer rounded-xl py-2.5 font-semibold text-zinc-400 ring-1 ring-zinc-600 active:ring-zinc-500"
      @click=${copyPhrase}>
      <div>${copied() ? "Copied" : "Copy Seed Phrase"}</div>
      <div class="absolute top-0 right-3 flex h-full items-center justify-center">
        <div class="size-5.5 ${copied() ? "i-tabler:copy-check-filled text-zinc-100" : "i-tabler:copy"}"></div>
      </div>
    </button>
    <button class="${CONTINUE_STYLE} relative" @click=${continueToWallet}>
      <div>Continue</div>
      <div class="absolute top-0 right-3 flex h-full items-center justify-center">
        <div class="i-tabler:arrow-right size-5.5"></div>
      </div>
    </button>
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
