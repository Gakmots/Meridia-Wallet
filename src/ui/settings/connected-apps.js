import { t } from "../i18n/index.js";
import { html, nothing, repeat } from "../vendor/lit-html.js";
import { createComponent, For } from "../runtime/solid-reactivity.js";
import { renderView, resolveView } from "../runtime/render-view.js";
import { renderSettingsPage } from "./settings-layout.js";

export function createConnectedAppsSettings({ PageHeader, SiteIcon, WalletClient, useQuery }) {
  function useConnectedApps() {
    return useQuery(() => ({
      queryKey: ["apps"],
      queryFn: () => WalletClient.getConnectedApps({}),
      refetchInterval: 30_000,
    }));
  }

  function ConnectedAppsSettingsScreen() {
    const query = useConnectedApps();
    const rows = createComponent(For, {
      get each() { return query.data?.domains ?? []; },
      children: domain => {
        const row = document.createElement("div");
        row.className = "transition-100 group flex w-full items-center justify-between gap-4 rounded-xl bg-zinc-900 px-4 py-4 text-zinc-300";
        const siteIcon = createComponent(SiteIcon, { class: "my--1 size-7 flex-none", domain });
        return renderView(row, () => html`
          ${resolveView(siteIcon)}<div class="truncate font-medium">${domain}</div><div class="flex-1"></div>
          <button class="transition-100 m--2 cursor-pointer rounded-full p-2 text-zinc-500 hover:bg-red-300/10 hover:text-red-500"
            aria-label=${t`Revoke access for ${domain}`} @click=${() => revoke(domain)}><div class="i-tabler:x size-5"></div></button>
        `);
      },
    });

    async function revoke(domain) {
      await WalletClient.removeConnectedApps({ domains: domain === "__ALL__" ? "__ALL__" : [domain] });
      await query.refetch();
    }

    return renderSettingsPage(PageHeader, t("Connected Apps"), header => {
      const domains = query.data?.domains;
      return html`${header}
        ${domains?.length === 0 ? html`
          <div class="flex flex-col items-center p-3">
            <div class="my-6 flex size-20 items-center justify-center rounded-full bg-linear-to-b from-zinc-800 to-zinc-950">
              <div class="flex size-12 items-center justify-center rounded-full bg-zinc-700">
                <div class="i-tabler:layers-linked size-7 text-zinc-500"></div>
              </div>
            </div>
            <div class="mb-2 font-medium">${t("No connected apps yet")}</div>
            <div class="text-sm text-zinc-400">${t("Revoke access to connected apps here")}</div>
          </div>` : nothing}
        <div class="space-y-2">${repeat(rows(), row => row, row => row)}</div>`;
    });
  }

  return { ConnectedAppsSettingsScreen, useConnectedApps };
}
