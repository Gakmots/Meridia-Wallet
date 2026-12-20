import { html, nothing } from "../vendor/lit-html.js";
import { createComponent, createMemo, createSignal, Show } from "../runtime/solid-reactivity.js";
import { renderView } from "../runtime/render-view.js";

const warningColor = isSevere => isSevere ? "text-rose-400" : "text-amber-400";

function warningTitle(type) {
  return type.toLowerCase().split("_").map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(" ");
}

function warningMessage({ type, message, source }, severe) {
  return html`<div class="flex gap-2">
    <div class="i-tabler:info-circle size-4 flex-none ${severe ? "text-rose-400" : ""}"></div>
    <div class="min-w-0">
      <div class="flex items-center gap-1">
        <div class="leading-4 font-medium ${severe ? "text-rose-400" : ""}">${warningTitle(type)}</div>
        ${source ? html`<div class="rounded bg-zinc-500/30 px-1.5 pt-2.25 pb-1.75 text-xs leading-0 font-medium text-zinc-100/70">${source}</div>` : nothing}
      </div>
      <div class="mt-0.5 leading-4 break-words ${severe ? "text-rose-200" : "text-zinc-400"}">${message}.</div>
    </div>
  </div>`;
}

export function createTokenRisk({ Tooltip, ScrollArea, useQuery, fetchWarnings }) {
  return function TokenRisk(props) {
    const mint = () => props.asset?.id;
    const query = useQuery(() => ({
      queryKey: ["shield", mint()],
      async queryFn() {
        const id = mint();
        return id ? (await fetchWarnings([id])).warnings[id] ?? [] : [];
      },
      staleTime: 60_000,
    }));
    const severe = createMemo(() => query.data?.filter(({ severity }) => severity === "critical" || severity === "warning") ?? []);
    const info = createMemo(() => query.data?.filter(({ severity }) => severity === "info") ?? []);
    const label = () => (query.data?.length ?? 0) === 1 ? "1 Warning" : `${(query.data?.length ?? 0)} Warnings`;
    const [open, setOpen] = createSignal(false);
    const showTooltip = () => requestAnimationFrame(() => setOpen(true));

    return createComponent(Show, {
      get when() { return query.data?.length; },
      get children() {
        return createComponent(Tooltip, {
          openDelay: 0, closeDelay: 0, get open() { return open(); }, onOpenChange: setOpen,
          get children() {
            return [
              createComponent(Tooltip.Trigger, {
                class: "mt-1 flex cursor-pointer items-start gap-1",
                get classList() { return { [warningColor(severe().length > 0)]: true }; },
                onMouseDown: showTooltip, onMouseUp: showTooltip,
                get children() {
                  const node = document.createElement("span");
                  node.className = "contents";
                  return renderView(node, () => html`<div class="i-tabler:shield-exclamation size-4"></div>
                    <div class="underline-offset-4.5 underline-dashed text-xs font-medium underline">${label()}</div>`);
                },
              }),
              createComponent(Tooltip.Portal, {
                get children() {
                  return createComponent(Tooltip.Content, {
                    class: "w-95vw my-2 max-w-sm rounded-md bg-zinc-900 text-sm ring-1 ring-zinc-700",
                    get children() {
                      return createComponent(ScrollArea, {
                        class: "max-h-50vh space-y-3 p-3", gradientClass: "rounded-md",
                        get children() {
                          return renderView(document.createElement("div"), () => html`
                            <h1 class="font-semibold ${warningColor(severe().length > 0)}">${(query.data?.length ?? 0)} JupShield ${(query.data?.length ?? 0) === 1 ? "Warning" : "Warnings"}</h1>
                            ${severe().length ? html`<div class="mt-3 w-full space-y-3 rounded-md bg-rose-400/8 p-3">${severe().map(item => warningMessage(item, true))}</div>` : nothing}
                            ${info().length ? html`<div class="mt-3 w-full space-y-3 px-3">${info().map(item => warningMessage(item, false))}</div>` : nothing}`);
                        },
                      });
                    },
                  });
                },
              }),
            ];
          },
        });
      },
    });
  };
}
