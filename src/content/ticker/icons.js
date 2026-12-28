import { html, nothing, svg } from "../../ui/vendor/lit-html-source.js";
import { paths } from "./icon-paths.js";

function icon(name, className, onClick = nothing) {
  return html`<svg class=${className} @click=${onClick} aria-hidden="true"
    viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
    stroke-linecap="round" stroke-linejoin="round">
    ${paths[name].map(data => svg`<path d=${data}></path>`)}
  </svg>`;
}

export const verifiedIcon = icon("rosette-discount-check", "verified-icon");
export const shieldIcon = icon("shield-exclamation", "shield-icon");
export const settingsIcon = icon("settings", "settings-icon");
export const chevronIcon = open => icon("chevron-down", open ? "similar-chevron open" : "similar-chevron");
export const copyIcon = onClick => icon("copy", "copy-icon", onClick);
