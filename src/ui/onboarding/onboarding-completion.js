import { t } from "../i18n/index.js";
import { html, nothing } from "../vendor/lit-html.js";
import { createSignal, onCleanup, onMount } from "../runtime/solid-reactivity.js";
import { renderView } from "../runtime/render-view.js";

const features = [
  {
    title: t("DeFi Portfolio"),
    description: t("Track every single token, NFT, DeFi yield and position you own across all protocols, directly on Meridia Wallet."),
    icon: "i-tabler:chart-bar"
  },
  {
    title: t("Spot PnL"),
    description: t("View detailed performance metrics for all your spot trades, positions, and price movements in real-time."),
    icon: "i-tabler:trending-up"
  },
  {
    title: "Jupiter Sync",
    description: t("Sync all your wallets and keys with Jupiter Mobile securely and privately, simply by scanning a single QR code."),
    icon: "i-tabler:device-mobile-bolt"
  },
  {
    title: t("Auto Approve"),
    description: t("Choose whether to automatically approve eligible transactions on Jupiter, Meteora, and Orb."),
    icon: "i-tabler:checkup-list"
  },
  {
    title: t("Ultra Swaps"),
    description: t("Enjoy lightning fast swap execution with ultra low slippage and best-in-class MEV protection."),
    icon: "i-tabler:arrows-left-right"
  },
  {
    title: t("10x Lower Fees"),
    description: t("Enjoy all of the features mentioned, at up to 10x lower swap fees than any other wallet."),
    icon: "i-tabler:cash-banknote-plus"
  },
];
const pinArrowPath = [
  "M368.432,166.578c-23.256-19.584-42.84-42.84-63.648-64.872c-11.016-11.628-28.151-34.884-46.512-36.108",
  "c-1.224-1.836-3.06-3.06-7.344-2.448c-2.448,0.612-4.284,2.448-4.896,4.896c-3.672,14.076-3.06,28.764-3.06,43.452",
  "c-53.856-7.344-116.893,19.584-159.732,48.348C36.115,191.057-0.605,243.078,0.007,301.217c0,2.448,1.836,3.672,3.672,4.284",
  "c1.836,1.836,4.284,2.448,6.732,1.224c70.992-50.184,145.044-94.247,235.009-78.947h0.611c-5.508,17.748-6.119,37.943-6.119,56.304",
  "c0,5.508,4.896,7.344,8.567,6.732c1.836,2.447,6.12,4.283,9.18,1.224c40.393-33.66,84.456-71.604,111.385-117.503",
  "C370.88,172.698,370.88,168.414,368.432,166.578z M348.235,183.102c-10.403,15.3-23.868,28.764-37.332,42.228",
  "c-18.359,18.36-39.168,34.272-56.916,53.244c0-16.524-0.611-33.048,0.612-50.185c0-1.836-0.612-3.06-1.836-3.672",
  "c1.836-3.672,1.224-8.567-3.672-9.792c-88.741-18.972-170.749,23.256-239.292,77.112c9.18-53.856,41.004-94.248,86.904-124.848",
  "s93.637-36.72,146.269-42.84v0.612c-0.612,4.896,7.344,5.508,8.568,1.224c0-1.224,0.611-1.836,0.611-3.06",
  "c3.672-1.836,4.896-6.732,1.836-8.568c1.836-9.792,2.448-19.584,3.672-29.376c0-1.836,0.612-4.896,1.225-7.956",
  "c7.956,10.404,21.42,19.584,30.6,28.764c17.748,18.36,34.272,37.944,52.632,56.304",
  "C351.907,170.862,356.191,170.862,348.235,183.102z",
].join(" ");

function featureCard({ title, description, icon }, index) {
  return html`
    <li class="animate-[fadeInUp_0.5s_ease_backwards] rounded-2xl bg-zinc-900 p-5 ring ring-1 ring-zinc-800"
      style=${`animation-delay:${.1 + index * .05}s`}>
      <div class="mb-2 flex items-center gap-4">
        <div class="bg-primary-200/10 flex size-10 shrink-0 items-center justify-center rounded-xl">
          <div class="${icon} text-primary-200 size-5"></div>
        </div>
        <h2 class="text-lg font-semibold">${title}</h2>
      </div>
      <p class="pl-14 text-zinc-400">${description}</p>
    </li>
  `;
}

export function renderOnboardingCompletion({ BrandMark, getActionSettings }) {
  const [showPin, setShowPin] = createSignal(false);
  let active = true;
  onCleanup(() => { active = false; });
  onMount(async () => {
    const viewport = document.getElementById("root");
    if (viewport) viewport.scrollTop = 0;
    const actionSettings = await getActionSettings();
    if (active) setShowPin(actionSettings?.isOnToolbar === false);
  });

  const section = document.createElement("section");
  section.className = "meridia-onboard-complete";
  section.setAttribute("aria-labelledby", "meridia-onboard-complete-title");
  const logo = BrandMark({ class: "size-24 animate-[fadeInUp_0.5s_ease_backwards]" });
  renderView(section, () => html`
    ${logo}
    <h1 id="meridia-onboard-complete-title" class="mt-6 mb-2 animate-[fadeInUp_0.5s_ease_backwards] text-center text-3xl font-semibold">Meridia Wallet</h1>
    <p class="mb-2 animate-[fadeInUp_0.5s_ease_backwards] text-center text-lg text-zinc-50/50">${t("Your personal portal into Solana")}</p>
    <ul class="meridia-onboard-features" aria-label=${t("Wallet features")}>${features.map(featureCard)}</ul>
    <a href="https://github.com/gakmots/meridia-wallet"
      class="bg-primary-200 shadow-primary-200/20 group inline-flex animate-[fadeInUp_0.6s_ease_0.5s_backwards] items-center gap-2 rounded-full px-7 py-3 text-center text-base font-semibold text-zinc-950 shadow-lg">
      <span>${t("Star Meridia on GitHub")}</span>
      <span class="i-tabler:arrow-right transition-100 size-5 shrink-0 group-hover:translate-x-1.5" aria-hidden="true"></span>
    </a>
  `);
  return () => [section, showPin() ? html`
    <div class="meridia-onboard-pin fixed top-0 right-0 m-3 flex text-zinc-950">
      <div class="mr-2 flex items-center">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 370.353 370.353" class="h-14 rotate-250 fill-zinc-50">
          <g><path d=${pinArrowPath}></path></g>
        </svg>
      </div>
      <div class="rounded-xl bg-green-300 px-4 py-3">
        <div class="font-bold">${t("Pin the Meridia Wallet")}</div>
        <div class="flex items-center font-semibold opacity-70">
          ${t("First click")} <div class="i-tabler:puzzle mx-1 size-5"></div> ${t("then")} <div class="i-tabler:pinned mx-0.5 size-5"></div>
        </div>
      </div>
    </div>` : nothing];
}

export function renderOnboardingFooter({ version, terms, privacy, support }) {
  const footer = document.createElement("footer");
  footer.className = "flex w-full gap-3 py-3 text-xs font-medium text-zinc-500 uppercase";
  return renderView(footer, () => html`
    <div>Meridia Wallet V${version}</div>
    <div class="flex-1"></div>
    <a target="_blank" class="hover:text-zinc-50" href=${terms}>${t("Terms")}</a>
    <a target="_blank" class="hover:text-zinc-50" href=${privacy}>${t("Policy")}</a>
    <a target="_blank" class="hover:text-zinc-50" href=${support}>${t("Help Center")}</a>
  `);
}
