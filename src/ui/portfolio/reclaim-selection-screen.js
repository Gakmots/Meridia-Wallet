import { ApprovalButtons } from "../approvals/approval-controls.js";
import { BalanceAmount } from "../components/amount-display.js";
import { CompactNumber } from "../components/compact-number.js";
import { ShortAddress } from "../components/short-address.js";
import { TokenImage } from "../components/token-image.js";
import { classList, createComponent, createRenderEffect, delegateEvents, For, insert, Match, onMount, Show, Switch, template } from "../extension-messenger.js";
import { PageHeader } from "../router/wallet-header.js";
import { useBack } from "../runtime/wallet-environment.js";
import { Collapsible } from "../vendor/overlay-primitives.js";
import { useReclaim } from "./reclaim-context.js";
import { reclaimViews } from "./reclaim-selection.js";

const errorNotice = template('<div class="space-y-3 p-4 text-center text-sm text-zinc-400"><div></div><button class="text-primary-200 cursor-pointer">Try again');

const loadingIndicator = template('<div class="flex items-center justify-center p-8"><div class="i-tabler:loader-2 size-8 animate-spin text-zinc-500">');

const emptyNotice = template('<div class="flex flex-col items-center p-3"><div class="my-4 flex size-20 items-center justify-center rounded-full bg-linear-to-b from-zinc-800 to-zinc-950"><div class="flex size-12 items-center justify-center rounded-full bg-zinc-700"><div class="i-tabler:recycle size-7 text-zinc-400"></div></div></div><div class="mb-2 font-medium">Your eligible token accounts will appear here!</div><div class="text-center text-sm text-zinc-400">No SOL available to reclaim from your token accounts');

const eligibleTokensSummary = template('<div class="flex w-full items-center gap-3"><button class="size-5 cursor-pointer"></button><div class=space-y-0.5><div class="text-sm leading-none font-semibold">Eligible Tokens</div><div class="text-sm leading-none text-zinc-400"> token<!> with reclaimable SOL</div></div><div class=flex-1></div><div class="w-24 space-y-0.5 text-right"><div class="text-sm font-semibold"></div></div><div class="i-tabler:chevron-down ui-expanded:rotate-180 size-5 text-zinc-500 transition-transform">');

const selectionLayout = template('<div class="relative flex-1 bg-zinc-950"><div class="absolute inset-0 flex flex-col"><div class="min-h-0 flex-1 overflow-y-auto"><div class=p-4></div><div class="mb-4 px-4 text-sm leading-tight text-zinc-400">Recover SOL by closing eligible empty token accounts or reclaiming excess SOL from accounts that stay open. Your tokens stay in your wallet.</div><div></div></div><div class="space-y-4 px-4 py-3"><div class="flex items-center justify-between"><div><div class="leading-none font-medium">Estimated Reclaim</div><div class="text-sm text-zinc-400"> token<!> selected</div></div><div><div class="text-right leading-none font-medium"></div><div class="text-right text-zinc-400">');

const verifiedIcon = template('<div class="i-tabler:rosette-discount-check text-primary-200 size-3.5 shrink-0">');

const tokenRow = template('<button class="flex h-12 w-full cursor-pointer items-center gap-3 pr-4 pl-8 text-left hover:bg-zinc-900"><div class="size-5 shrink-0"></div><div class="min-w-0 space-y-0.5"><div class="flex items-center gap-1"><div class="truncate text-sm font-semibold text-zinc-300"></div></div><div class="text-xs text-zinc-400"></div></div><div class=flex-1></div><div class="text-sm font-medium text-zinc-400">');

export function ReclaimSelection() {
  const goBack = useBack();
  const selection = useReclaim();
  const { holdings, reclaimableTokens, selectedTokens } = selection;
  onMount(() => selection.selectAll());

  const screen = selectionLayout();
  const body = screen.firstChild;
  const scrollArea = body.firstChild;
  const heading = scrollArea.firstChild;
  const opportunities = heading.nextSibling.nextSibling;
  const footer = scrollArea.nextSibling;
  const estimate = footer.firstChild;
  const estimateLabel = estimate.firstChild;
  const selectedCount = estimateLabel.firstChild.nextSibling;
  const countText = selectedCount.firstChild;
  const countMarker = countText.nextSibling;
  const amounts = estimateLabel.nextSibling;
  const estimatedSol = amounts.firstChild;
  const estimatedUsd = estimatedSol.nextSibling;

  insert(heading, createComponent(PageHeader, { title: "Reclaim SOL" }));
  insert(opportunities, createComponent(Switch, {
    get children() {
      return [
        createComponent(Match, {
          get when() { return holdings.isError || holdings.data?.reclaimError; },
          get children() {
            const notice = errorNotice();
            const message = notice.firstChild;
            insert(message, () => holdings.data?.reclaimError ?? "Unable to load reclaim opportunities. Please try again.");
            message.nextSibling.$$click = () => holdings.refetch();
            return notice;
          }
        }),
        createComponent(Match, {
          get when() { return !holdings.data; },
          get children() { return loadingIndicator(); }
        }),
        createComponent(Match, {
          get when() { return reclaimableTokens().length === 0; },
          get children() { return emptyNotice(); }
        }),
        createComponent(Match, {
          when: true,
          get children() { return createComponent(EligibleTokens, { selection }); }
        })
      ];
    }
  }));
  insert(selectedCount, () => selectedTokens().length, countText);
  insert(selectedCount, () => selectedTokens().length > 1 ? "s" : "", countMarker);
  insert(estimatedSol, reclaimBalance(selection.estimatedReclaimAmount));
  insert(estimatedUsd, createComponent(CompactNumber, {
    class: "text-sm",
    type: "compact",
    get value() { return selection.estimatedReclaimAmount() * selection.solPrice(); },
    prefix: "$"
  }));
  insert(footer, createComponent(ApprovalButtons, {
    onCancelClick: () => goBack(),
    onApproveClick: () => selection.setView(reclaimViews.REVIEW),
    approveTitle: "Review",
    get isApproveDisabled() {
      return selectedTokens().length === 0 || holdings.isError || !!holdings.data?.reclaimError;
    }
  }), null);
  return screen;
}

function EligibleTokens({ selection }) {
  const { reclaimableTokens, isAllSelected } = selection;
  return createComponent(Collapsible, {
    defaultOpen: true,
    get children() {
      return [
        createComponent(Collapsible.Trigger, {
          class: "flex h-15 w-full flex-1 cursor-pointer items-center gap-3 px-4 text-left hover:bg-zinc-900",
          get children() {
            const summary = eligibleTokensSummary();
            const toggle = summary.firstChild;
            const countColumn = toggle.nextSibling;
            const countLabel = countColumn.firstChild.nextSibling;
            const countText = countLabel.firstChild;
            const countMarker = countText.nextSibling;
            const amountLabel = countColumn.nextSibling.nextSibling.firstChild;
            toggle.$$click = event => {
              event.stopPropagation();
              if (isAllSelected()) selection.deselectAll();
              else selection.selectAll();
            };
            insert(countLabel, () => reclaimableTokens().length, countText);
            insert(countLabel, () => reclaimableTokens().length > 1 ? "s" : "", countMarker);
            insert(amountLabel, reclaimBalance(() =>
              reclaimableTokens().reduce((sum, token) => sum + Number(token.reclaimableLamports ?? 0), 0) / 1e9
            ));
            renderCheckbox(toggle, isAllSelected);
            return summary;
          }
        }),
        createComponent(Collapsible.Content, {
          class: "ui-expanded:animate-[collapsible-slide-down_100ms] animate-[collapsible-slide-up_100ms] overflow-hidden bg-zinc-900/30",
          get children() {
            return createComponent(For, {
              get each() { return reclaimableTokens(); },
              children: token => renderReclaimToken(token, selection)
            });
          }
        })
      ];
    }
  });
}

function renderReclaimToken(token, selection) {
  const { icon, id: mint, symbol, reclaimableLamports, isVerified } = token;
  const row = tokenRow();
  const checkbox = row.firstChild;
  const details = checkbox.nextSibling;
  const name = details.firstChild;
  const symbolLabel = name.firstChild;
  const addressLabel = name.nextSibling;
  const amount = details.nextSibling.nextSibling;

  row.$$click = () => selection.toggleToken(mint);
  insert(row, createComponent(TokenImage, { src: icon, class: "size-6" }), details);
  insert(symbolLabel, () => symbol || mint.slice(0, 4));
  insert(name, createComponent(Show, {
    when: isVerified,
    get children() { return verifiedIcon(); }
  }), null);
  insert(addressLabel, createComponent(ShortAddress, { address: mint }));
  insert(amount, reclaimBalance(() => Number(reclaimableLamports ?? 0) / 1e9));
  renderCheckbox(checkbox, () => selection.selectedTokenIds().includes(mint));
  return row;
}

function reclaimBalance(value) {
  return createComponent(BalanceAmount, {
    get value() { return value(); },
    suffix: " SOL",
    showZero: true,
    override: { minimumFractionDigits: 3, maximumFractionDigits: 3 }
  });
}

function renderCheckbox(element, isSelected) {
  createRenderEffect(previous => classList(element, {
    "i-tabler:square-check-filled text-primary-200": isSelected(),
    "i-tabler:square text-zinc-400": !isSelected()
  }, previous));
}

delegateEvents(["click"]);
