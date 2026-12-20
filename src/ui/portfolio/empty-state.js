import { html, nothing } from "../vendor/lit-html.js";
import { renderView } from "../runtime/render-view.js";
import { WalletRoute } from "../wallet-routes.js";

const descriptions = {
  token: ["tokens", "Deposit or buy tokens", "i-tabler:currency-solana"],
  defi: ["DeFi positions", "Head to Jupiter Lend", "i-tabler:device-analytics"],
  nft: ["NFTs", "Deposit or buy NFTs", "i-tabler:photo-spark"],
  activity: ["activity", "Deposit or buy tokens", "i-tabler:list-details"],
  pnl: ["trades", "Swap or trade any token", "i-tabler:arrows-left-right"],
};
const mainButton = "bg-primary-200 active:bg-primary-200/80 transition-100 relative w-full cursor-pointer rounded-md py-2.5 font-semibold text-zinc-950";

export function createPortfolioEmptyState({ useNavigate, onRamp, lendUrl }) {
  return function PortfolioEmptyState(props) {
    const navigate = useNavigate();
    const receive = () => navigate(WalletRoute.RECEIVE);
    const buy = () => window.open(onRamp("empty_state_buy"), "_blank");

    function actions(type) {
      if (type === "token") return nothing;
      if (type === "defi") return html`<button class="${mainButton} group" @click=${() => window.open(lendUrl("empty_state_lend"), "_blank")}>
        <div>Jupiter Lend</div><div class="i-tabler:external-link transition-100 absolute top-1/2 right-3 size-5 -translate-y-1/2 group-hover:rotate-45"></div></button>`;
      if (type === "pnl") return html`<button class=${mainButton} @click=${() => navigate(WalletRoute.SWAP)}><div>Swap Now</div></button>`;
      if (type === "nft") return html`<button class=${mainButton} @click=${receive}><div>Receive NFT</div></button>`;
      return html`<button class=${mainButton} @click=${receive}><div>Receive SOL</div></button>
        <button class="transition-100 relative w-full cursor-pointer rounded-md py-2.5 font-semibold text-zinc-400 ring-1 ring-zinc-600 active:ring-zinc-500"
          @click=${buy}><div>Buy SOL</div></button>`;
    }

    const root = document.createElement("div");
    root.className = "flex flex-col items-center p-3";
    return renderView(root, () => {
      const [label, prompt, icon] = descriptions[props.type] ?? ["trades", "Deposit or buy tokens", ""];
      return html`<div class="my-4 flex size-20 items-center justify-center rounded-full bg-linear-to-b from-zinc-800 to-zinc-950">
        <div class="flex size-12 items-center justify-center rounded-full bg-zinc-700"><div class="size-7 text-zinc-400 ${icon}"></div></div></div>
        <div class="mb-2 font-medium">Your ${label} will appear here</div><div class="text-center text-sm leading-4 text-zinc-400">${prompt} to get started</div>
        ${props.type === "token" ? nothing : html`<div class="mt-8 w-full space-y-2">${actions(props.type)}</div>`}`;
    });
  };
}
