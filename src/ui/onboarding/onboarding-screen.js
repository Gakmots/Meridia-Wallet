import { html, nothing } from "../vendor/lit-html.js";
import { createComponent, createMemo } from "../runtime/solid-reactivity.js";
import { legacyView } from "../runtime/legacy-view.js";
import { renderView } from "../runtime/render-view.js";

export function createOnboardingScreen({
  Provider, useOnboarding, useSearchParams, steps, importTypes,
  BlockedImport, Progress, Footer, views,
}) {
  const stepsByName = new Map(views);

  function OnboardingSteps() {
    const { step, setStep, importForm } = useOnboarding();
    const [searchParams, setSearchParams] = useSearchParams();
    const blocked = createMemo(() => !!searchParams.blocked);
    const importSource = createMemo(() => {
      if (step() === steps.JUPITER_SYNC_IMPORT) return "sync";
      const { type } = importForm();
      if (type === importTypes.SEED_PHRASE || type === importTypes.EXISTING_SEED_PHRASE) return "seed";
      if (type === importTypes.LEDGER || type === importTypes.KEYSTONE || type === importTypes.TREZOR) return "device";
      return "address";
    });

    function goBack() {
      setSearchParams({ blocked: undefined }, { replace: true });
      setStep(steps.IMPORT_TYPE);
    }

    const selectedStep = createMemo(() => {
      if (blocked()) return nothing;
      const Component = stepsByName.get(step());
      return Component ? createComponent(Component, {}) : nothing;
    });
    const blockedImport = createMemo(() => blocked() ? createComponent(BlockedImport, {
      get address() { return searchParams.blocked; },
      get importing() { return importSource(); },
      action: { label: "Back", onClick: goBack },
    }) : nothing);
    const progress = createMemo(() => blocked() ? nothing : createComponent(Progress, {}));
    const footer = createComponent(Footer, {});
    const layout = document.createElement("div");
    layout.className = "meridia-onboard-layout flex flex-1 items-center justify-center gap-3 p-4";
    return renderView(layout, () => html`
      <div class="w-full">
        ${blocked()
          ? html`<div class="w-full rounded-xl bg-zinc-900 p-6">${legacyView(blockedImport())}</div>`
          : legacyView(selectedStep())}
        ${legacyView(progress())}
      </div>
      ${legacyView(footer)}
    `);
  }

  return function Onboarding() {
    return createComponent(Provider, {
      get children() { return createComponent(OnboardingSteps, {}); },
    });
  };
}
