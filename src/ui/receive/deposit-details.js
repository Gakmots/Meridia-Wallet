import { html, nothing } from "../vendor/lit-html.js";
import { createComponent, createMemo, For, Show } from "../runtime/solid-reactivity.js";
import { legacyView } from "../runtime/legacy-view.js";
import { renderView } from "../runtime/render-view.js";

function icon(className, label) {
  const node = document.createElement("div");
  node.className = className;
  if (label) node.setAttribute("aria-label", label);
  return node;
}

const tokenFallback = () => icon("i-tabler:coin size-4.5 shrink-0 text-zinc-400");
const moneyPrecision = { minimumFractionDigits: 2, maximumFractionDigits: 2 };
const infoIcon = "i-tabler:info-circle size-3.5 flex-none text-zinc-400";
const popupStyle = "mt-1.5 max-w-3xs rounded-md bg-zinc-900 px-2.5 py-1.5 text-xs leading-snug ring-1 ring-zinc-700";

export function createDepositDetails({ ChainIcon, Menu, TokenIcon, Tooltip, ShortAddress, QrCode, FormattedNumber }) {
  function acceptedToken(props, onSelect) {
    return createComponent(Menu.Item, {
      as: "div",
      textValue: props.token.symbol,
      class: "transition-100 flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 hover:bg-zinc-800",
      get classList() { return { "text-zinc-50": props.selected, "text-zinc-400": !props.selected }; },
      onSelect,
      onPointerMove(event) {
        const row = event.currentTarget.getBoundingClientRect();
        const list = event.currentTarget.parentElement?.getBoundingClientRect();
        if (list && (row.top < list.top || row.bottom > list.bottom)) event.preventDefault();
      },
      get children() {
        const label = document.createElement("span");
        label.className = "min-w-0 flex-1 truncate text-left";
        label.textContent = props.token.symbol;
        const address = document.createElement("div");
        address.className = "shrink-0";
        address.addEventListener("keydown", event => {
          if (event.key === "Enter" || event.key === " ") event.stopPropagation();
        });
        address.addEventListener("pointerup", event => event.stopPropagation());
        const shortAddress = ShortAddress({
          address: props.token.address,
          class: "cursor-pointer border-b border-dashed border-zinc-500 text-xs text-zinc-400",
          copyOnTriggerClick: true,
        });
        const selected = document.createElement("div");
        selected.className = "size-4 shrink-0";
        return [
          TokenIcon({ src: props.token.iconUrl ?? undefined, class: "size-4.5", get fallback() { return tokenFallback(); } }),
          label,
          renderView(address, () => legacyView(shortAddress)),
          renderView(selected, () => props.selected ? html`<div class="i-tabler:check text-primary-200 size-full"></div>` : nothing),
        ];
      },
    });
  }

  function tokenLabel(props) {
    const tokenIcon = TokenIcon({ get src() { return props.token?.iconUrl ?? undefined; },
      class: "size-4.5", get fallback() { return tokenFallback(); } });
    const symbol = document.createElement("span");
    return [tokenIcon, renderView(symbol, () => props.token?.symbol ?? props.chain?.tokenSymbol ?? "—")];
  }

  function tokenChooser(props) {
    return createComponent(Show, {
      get when() { return props.tokens.length > 0; },
      get fallback() {
        const display = document.createElement("div");
        display.className = "flex items-center gap-1.5 font-medium text-zinc-50";
        const label = tokenLabel(props);
        return renderView(display, () => html`${legacyView(label)}${props.tokensLoading
          ? html`<div class="i-tabler:loader-2 size-4 shrink-0 animate-spin text-zinc-400"></div>` : nothing}`);
      },
      get children() {
        return createComponent(Menu.Root, {
          placement: "bottom-end",
          gutter: 12,
          get children() {
            return [createComponent(Menu.Trigger, {
              class: "transition-100 flex items-center gap-1.5 font-medium cursor-pointer text-zinc-50 hover:text-zinc-300",
              get children() { return [...tokenLabel(props), icon("i-tabler:chevron-down size-4 shrink-0 text-zinc-500")]; },
            }), createComponent(Menu.Portal, {
              get children() {
                return createComponent(Menu.Content, {
                  class: "z-100 max-h-62 w-72 max-w-[calc(100vw-2rem)] overflow-y-auto rounded-xl bg-zinc-900 p-1 text-base ring-1 ring-zinc-700",
                  get children() {
                    return createComponent(For, {
                      get each() { return props.tokens; },
                      children: token => acceptedToken({
                        token, get selected() { return props.token?.address === token.address; },
                      }, () => props.onSelectToken(token.address)),
                    });
                  },
                });
              },
            })];
          },
        });
      },
    });
  }

  function tooltip(content, { label, warning = false } = {}) {
    return Tooltip({
      get trigger() {
        return warning ? icon("i-tabler:alert-circle size-4 flex-none text-yellow-400") : icon(infoIcon, label);
      },
      get content() {
        const popup = document.createElement("div");
        popup.className = warning ? `${popupStyle} text-yellow-400` : popupStyle;
        return renderView(popup, content);
      },
    });
  }

  return function DepositDetails(props) {
    const degraded = () => props.chain?.degraded && props.revealed;
    const fee = () => props.chain?.feeSchedule;

    const qr = createMemo(() => {
      if (!props.revealed) return;
      return [
        QrCode({ get payload() { return props.address; }, ecc: "high", class: "size-40 rounded-2xl bg-zinc-50 fill-zinc-950" }),
        ChainIcon({ get src() { return props.chainIconUrl; }, get native() { return props.isNative; }, class: "size-6" }),
      ];
    });
    const shortAddress = ShortAddress({
      get address() { return props.address; },
      startLength: 7, class: "cursor-pointer border-b border-dashed border-zinc-500 font-medium",
      copyOnTriggerClick: true, onCopyAddress: () => props.onCopy(), showCheckmark: props.showCheckmark,
    });
    const chooser = tokenChooser(props);
    // This tooltip's icon represents information. Its content uses the warning color.
    const tokenInfo = Tooltip({
      get trigger() { return icon(infoIcon, "Accepted token information"); },
      get content() {
        const popup = document.createElement("div");
        popup.className = `${popupStyle} text-yellow-400`;
        return renderView(popup, () => `Only send a listed token on ${props.label}. Other tokens or networks can result in permanent loss of funds.`);
      },
    });
    const incompleteInfo = createMemo(() => props.revealed && props.tokensIncomplete ? tooltip(
      () => "Some tokens could not be loaded. Only the tokens shown are currently verified.", { warning: true },
    ) : undefined);
    const minimumInfo = tooltip(() => `${props.token?.symbol ?? props.chain?.tokenSymbol ?? "Token"} deposits below the minimum accumulate until the minimum is reached.`);
    const slippageInfo = tooltip(() => "Applies to the swap only. Fees are separate.");
    function baseFee() {
      return FormattedNumber({
        prefix: "$", get value() { return Number(fee()?.baseUsd); }, showZero: true, override: moneyPrecision,
      });
    }
    const feeInfo = tooltip(() =>
      html`${fee()?.stableBps / 100}% for stablecoins, ${fee()?.otherBps / 100}% for other tokens, min ${legacyView(minimumFee)}. Gas and swap cost extra.`,
    );
    const minimumFee = baseFee();
    const displayFee = baseFee();

    const body = document.createElement("div");
    body.className = "flex flex-1 flex-col items-center";
    return renderView(body, () => {
      const proof = qr();
      const copyIcon = props.showCheckmark() ? "i-tabler:copy-check-filled" : "i-tabler:copy";
      return html`
        ${proof ? html`<div class="relative">${proof[0]}
          <div class="pointer-events-none absolute inset-0 flex items-center justify-center"><div class="rounded-full bg-zinc-950 p-1.5">${proof[1]}</div></div>
        </div>` : html`<div class="size-40 rounded-2xl bg-zinc-800"></div>`}
        ${degraded() ? html`<div class="mt-4 w-full rounded-xl bg-yellow-900/15 px-3 py-2 text-xs text-yellow-400 ring-1 ring-yellow-800">Deposits may be delayed</div>` : nothing}
        ${props.isNative ? html`
          <div class="mt-4 flex flex-col items-center justify-center">
            <div class="text-base text-zinc-400">${props.label} deposit address:</div>
            <button class="mt-1 max-w-3xs cursor-pointer text-center leading-5 font-medium break-all select-all"
              @click=${props.onCopy}>${props.address}<div class="ml-1.5 inline-block size-4 align-text-bottom text-zinc-400 ${copyIcon}"></div></button>
          </div>` : html`
          <div class="w-full divide-y divide-zinc-800 rounded-xl bg-zinc-900 text-sm ring-1 ring-zinc-700 ${degraded() ? "mt-2" : "mt-4"}">
            <div class="transition-100 flex h-11 cursor-pointer items-center justify-between rounded-t-xl px-4 hover:bg-zinc-800" @click=${props.onCopy}>
              <span class="text-zinc-400">Deposit Address</span>
              <div class="flex items-center gap-1.5">${legacyView(shortAddress)}<div class="size-4 flex-none text-zinc-400 ${copyIcon}"></div></div>
            </div>
            <div class="flex h-11 items-center justify-between px-4">
              <div class="flex items-center gap-1.5"><span class="text-zinc-400">Accepted Tokens</span>${legacyView(tokenInfo)}</div>
              <div class="flex items-center gap-1.5">${legacyView(incompleteInfo())}${legacyView(chooser)}</div>
            </div>
            <div class="flex h-11 items-center justify-between px-4">
              <div class="flex items-center gap-1.5"><span class="text-zinc-400">Minimum Deposit</span>${legacyView(minimumInfo)}</div>
              ${props.chain?.minDeposit ? html`<span class="font-medium">$${props.chain.minDeposit}</span>`
                : html`<span class="text-zinc-400">Unavailable</span>`}
            </div>
            ${Number.isFinite(props.token?.slippageBps) ? html`
              <div class="flex h-11 items-center justify-between px-4">
                <div class="flex items-center gap-1.5"><span class="text-zinc-400">Max Slippage</span>${legacyView(slippageInfo)}</div>
                <span class="font-medium">${props.token.slippageBps / 100}%</span>
              </div>` : nothing}
            ${fee()?.model === "maxBaseBps" ? html`
              <div class="flex h-11 items-center justify-between px-4">
                <div class="flex items-center gap-1.5"><span class="text-zinc-400">Fees</span>${legacyView(feeInfo)}</div>
                <span class="font-medium">From ${legacyView(displayFee)}</span>
              </div>` : nothing}
          </div>`}`;
    });
  };
}
