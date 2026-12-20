import { html, nothing } from "../vendor/lit-html.js";
import { createComponent, createMemo, onMount } from "../runtime/solid-reactivity.js";
import { legacyView } from "../runtime/legacy-view.js";
import { renderView } from "../runtime/render-view.js";
import { WalletRoute } from "../wallet-routes.js";

// The Token-2022 program can attach a non-transferable extension to the mint.
const tokenExtensionsProgram = "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb";

export function createCollectibleDetails({
  PageHeader, Image, ShortAddress, plainDescription, useAsset, useParams, useLocation, useNavigate,
  useWallet, useBlockExplorer, useClipboardFeedback,
}) {
  return function CollectibleDetailsScreen() {
    const params = useParams();
    const route = useLocation();
    const navigate = useNavigate();
    const { selectedAccount } = useWallet();
    const { openExplorer } = useBlockExplorer();
    const { copyToClipboard, showCheckmark } = useClipboardFeedback();
    const initialAsset = () => route.state?.nft;
    const { query } = useAsset(() => params.mint);
    const name = () => initialAsset()?.name || query.data?.name || "NFT";
    const image = () => initialAsset()?.image || query.data?.image || "";
    const description = createMemo(() => plainDescription(initialAsset()?.description || query.data?.description));
    const attributes = createMemo(() => {
      const items = initialAsset()?.attributes ?? query.data?.attributes ?? [];
      return query.data?.isNonTransferable ? [{ key: "Transferable", value: "No" }, ...items] : items;
    });
    const canSend = () => {
      if (selectedAccount()?.type === "readonly") return false;
      const program = initialAsset()?.tokenProgram ?? query.data?.tokenProgram;
      return program && program !== tokenExtensionsProgram || query.isSuccess && !query.data?.isNonTransferable;
    };

    onMount(() => window.scrollTo(0, 0));
    const header = PageHeader({
      get title() { return name(); },
      onBack: () => navigate(`${WalletRoute.HOME}?tab=NFTs`),
    });
    const preview = createComponent(Image, {
      get src() { return image(); },
      class: "aspect-square size-full rounded-xl object-cover ring-0",
      hd: true,
      get fallback() {
        const node = document.createElement("div");
        node.className = "flex aspect-square w-full items-center justify-center rounded-xl bg-zinc-800";
        return renderView(node, () => html`<div class="i-tabler:question-mark size-24 text-zinc-400"></div>`);
      },
    });
    const mint = createComponent(ShortAddress, { get address() { return params.mint; } });
    const showExplorer = () => openExplorer({ type: "address", value: params.mint });
    function send() {
      if (!canSend()) return;
      const search = new URLSearchParams({ mint: params.mint, name: name(), image: image() });
      navigate(`${WalletRoute.SEND_NFT}?${search}`);
    }

    function sendAction() {
      if (selectedAccount()?.type === "readonly") return nothing;
      if (canSend()) return html`<button class="bg-primary-200 active:bg-primary-200/80 transition-100 flex h-10.5 w-full cursor-pointer items-center justify-center gap-2 rounded-xl font-semibold text-zinc-950"
        @click=${send}><div class="i-tabler:send size-5"></div><div>Send</div></button>`;
      if (query.isError) return html`<div class="flex items-center justify-center gap-2 rounded-xl bg-zinc-800/50 py-3 text-center text-sm text-zinc-400">
        <span>Couldn't verify whether this NFT can be sent.</span>
        <button class="text-primary-200 hover:text-primary-100 transition-100 cursor-pointer font-medium" @click=${() => query.refetch()}>Retry</button></div>`;
      return nothing;
    }

    const page = document.createElement("div");
    page.className = "space-y-4 p-4";
    return renderView(page, () => html`${header}${legacyView(preview)}
      ${description() ? html`<div class="leading-tight break-words text-zinc-300">${description()}</div>` : nothing}
      <div class="flex items-center justify-between">
        <button class="transition-100 flex cursor-pointer items-center gap-1 text-sm text-zinc-400 hover:text-zinc-100"
          @click=${() => copyToClipboard(params.mint)}>${legacyView(mint)}<div class="size-4 ${showCheckmark() ? "i-tabler:copy-check-filled" : "i-tabler:copy"}"></div></button>
        <button class="text-primary-200 hover:text-primary-100 transition-100 flex cursor-pointer items-center gap-1 text-sm" @click=${showExplorer}>
          <div class="i-tabler:external-link size-4"></div><span>Explorer</span></button>
      </div>
      ${sendAction()}
      <div class="w-full border-b border-zinc-800"></div>
      <div><h3 class="decoration-primary-200 font-medium underline underline-offset-8">Attributes</h3>
        ${attributes().length ? html`<div class="mt-6 grid grid-cols-2 gap-4">${attributes().map(({ key, value }) => html`
          <div class="min-w-0"><div class="text-xs leading-tight font-medium break-words text-zinc-400 uppercase">${key}</div>
            <div class="text-sm leading-tight font-medium break-words">${value}</div></div>`)}</div>`
          : initialAsset() || !query.isLoading ? html`<div class="flex h-32 w-full items-center justify-center text-sm font-semibold tracking-wider text-zinc-500">NO ATTRIBUTES</div>` : nothing}
      </div>`);
  };
}
