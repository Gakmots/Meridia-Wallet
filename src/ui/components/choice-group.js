import { html } from "../vendor/lit-html.js";

// Use the current route or draft as the single source of selection state.
export function choiceGroup(label, options, selected, choose) {
  return html`<wa-button-group label=${label}>
    ${options.map(([value, caption]) => html`
      <wa-button size="s" appearance=${selected === value ? "filled" : "plain"}
        variant=${selected === value ? "brand" : "neutral"} aria-pressed=${String(selected === value)}
        @click=${() => choose(value)}>${caption}</wa-button>`)}
  </wa-button-group>`;
}
