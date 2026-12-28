import { t } from "./locale.js";
import { html, nothing } from "../../ui/vendor/lit-html-source.js";
import { chevronIcon, copyIcon, settingsIcon, shieldIcon, verifiedIcon } from "./icons.js";
import { siteNames } from "./site-patterns.js";

const minus = "−";
const tone = value => value >= 0 ? "positive" : "negative";
const highRisk = warnings => warnings.some(warning => warning.severity !== "info");
const shortened = mint => mint.length <= 12 ? mint : `${mint.slice(0, 5)}…${mint.slice(-5)}`;
export const tickerLabel = symbol => `$${symbol.replace(/^\$+/, "")}`;

function price(value) {
  if (value === 0) return `$${minus}`;
  const absolute = Math.abs(value);
  if (absolute < 0.01) {
    const decimals = absolute.toLocaleString("en-US", { minimumSignificantDigits: 1, maximumSignificantDigits: 5 }).slice(2);
    const zeros = decimals.search(/[^0]/);
    return html`$0.0${zeros > 1 ? html`<sub class="subscript-zeros">${zeros}</sub>` : nothing}${decimals.slice(zeros)}`;
  }
  const options = absolute < 10
    ? { minimumSignificantDigits: 3, maximumSignificantDigits: 5 }
    : { minimumFractionDigits: 2, maximumFractionDigits: 2 };
  return `$${absolute.toLocaleString("en-US", options)}`;
}

function compactUsd(value) {
  const absolute = Math.abs(value);
  if (absolute < .01) return minus;
  const units = ["", "K", "M", "B", "T", "Q"];
  const exponent = Math.max(0, Math.min(units.length - 1, Math.floor(Math.log10(absolute) / 3)));
  return `$${(absolute / 1000 ** exponent).toLocaleString("en-US", {
    minimumSignificantDigits: 3, maximumSignificantDigits: 3,
  })}${units[exponent]}`;
}

function percent(value) {
  const absolute = Math.abs(value);
  return (value >= 0 ? "+" : minus) + (absolute >= 1000 ? `${Math.round(absolute / 100)}x` : `${absolute.toFixed(2)}%`);
}

function assetIcon(token, style) {
  return token.icon
    ? html`<img class=${style} src=${token.icon} alt=${token.symbol} @error=${event => { event.currentTarget.style.display = "none"; }}>`
    : html`<div class=${style}></div>`;
}

function stat(label, value, tip, valueTone) {
  return html`<div class="stat">
    <div class="stat-label ${tip ? "stat-label-tip" : ""}">${label}</div>
    <div class="stat-value ${valueTone ?? ""}">${value}</div>
    ${tip ? html`<div class="stat-tip">${tip}</div>` : nothing}
  </div>`;
}

function liquidity(token) {
  if (token.isRfq) return "RFQ";
  return token.liquidity ? compactUsd(token.liquidity) : minus;
}

function marketStats(token) {
  const ref = token.stockReference;
  const underlying = ref?.underlyingSymbol ? ` ($${ref.underlyingSymbol})` : "";
  return html`<div class="stats-row">
    ${ref?.marketCap ? stat(t("Stock MCap"), compactUsd(ref.marketCap), "Market cap of the underlying stock" + underlying) : stat(t("Market Cap"), compactUsd(token.mcap))}
    ${ref ? [
      stat(t("Mark Price"), price(ref.markPrice), html`<div><b>${t("Mark Price:")}</b> ${t("Price of underlying asset")}${underlying}</div><div><b>${t("Price:")}</b> ${t("Last traded price of token on Solana")}</div>`),
      stat(t("Discount"), percent(ref.discountPct), html`<b>${t("Discount:")}</b> ${t("Percentage discount compared to mark price")}`, tone(ref.discountPct)),
    ] : nothing}
    ${token.issuer ? stat(t("Liquidity"), liquidity(token)) : stat(t("Volume (24H)"), compactUsd(token.volume))}
  </div>`;
}

function similarTable(state, actions) {
  const stockMode = !!state.token.issuer;
  const headers = stockMode ? [t("Issuer"), t("Liquidity"), t("Price")] : [t("Price"), "24h", t("Market Cap"), t("Volume")];
  return html`<div>
    <button class="similar-toggle" type="button" aria-expanded=${state.similarOpen} @click=${actions.toggleSimilar}>
      <span>${t("Similar Tokens (")}${state.similar.length})</span>${chevronIcon(state.similarOpen)}
    </button>
    ${state.similarOpen ? html`<div class="similar-table ${stockMode ? "stock-mode" : ""}">
      <div class="similar-header"><span class="similar-cell token-col">${t("Token")}</span>
        ${headers.map(header => html`<span class="similar-cell ${header === "Issuer" ? "issuer-col" : ""}">${header}</span>`)}
      </div>
      ${state.similar.map(token => {
        const warnings = state.warnings[token.id] ?? [];
        return html`<div class="similar-row" @click=${event => actions.openSwap(event, token, "similar_row")}>
          <span class="similar-cell token-col">${assetIcon(token, "similar-icon")}
            <div class="similar-token-info">
              <div class="similar-symbol-row"><span class="similar-symbol">${token.symbol}</span>${token.isVerified ? verifiedIcon : nothing}
                ${warnings.length ? html`<span class=${highRisk(warnings) ? "high-risk" : ""}>${shieldIcon}</span>` : nothing}
              </div>
              <span class="similar-address">${shortened(token.id)}</span>
            </div>
          </span>
          ${stockMode ? html`
            <span class="similar-cell issuer-col"><span>${token.issuer ?? minus}</span>
              ${token.redemption ? html`<span class="similar-redemption">${token.redemption}</span>` : nothing}
            </span>
            <span class="similar-cell">${liquidity(token)}</span><span class="similar-cell">${price(token.price)}</span>
          ` : html`
            <span class="similar-cell">${price(token.price)}</span>
            <span class="similar-cell ${tone(token.priceChange)}">${percent(token.priceChange)}</span>
            <span class="similar-cell">${compactUsd(token.mcap)}</span><span class="similar-cell">${compactUsd(token.volume)}</span>
          `}
        </div>`;
      })}
    </div>` : nothing}
  </div>`;
}

function shieldSection(warnings, open, onToggle) {
  const formatType = type => type.toLowerCase().split("_").map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(" ");
  return html`<div class="shield-section ${highRisk(warnings) ? "high-risk" : ""}">
    <button class="shield-toggle" type="button" aria-expanded=${open} @click=${onToggle}>
      ${shieldIcon}<span>${warnings.length} JupShield ${warnings.length === 1 ? t("Warning") : t("Warnings")}</span>${chevronIcon(open)}
    </button>
    ${open ? html`<div class="shield-warnings">${warnings.map(warning => html`
      <div class="shield-warning-item ${["critical", "warning"].includes(warning.severity) ? "critical" : ""}">
        <div class="shield-warning-type">${formatType(warning.type)}</div><div class="shield-warning-message">${warning.message}.</div>
      </div>`)}</div>` : nothing}
  </div>`;
}

function settingsSwitch(title, subtitle, checked, onToggle, warning) {
  return html`<div class="settings-row">
    <div class="settings-text"><div class="settings-title">${title}</div>
      ${warning ? html`<div class="settings-subtitle warning">${warning}</div>` : nothing}
      <div class="settings-subtitle">${subtitle}</div>
    </div>
    <input class="switch" type="checkbox" role="switch" aria-label=${title} .checked=${checked}
      @change=${event => {
        event.currentTarget.checked = checked;
        onToggle(!checked);
      }}>
  </div>`;
}

function footer(state, site, actions, message) {
  const { settings, settingsOpen } = state;
  return html`<div class="footer-row"><div class="footer-spacer"></div><div class="footer-message">${message}</div>
    <div class="settings"><button class="settings-gear ${settingsOpen ? "open" : ""}" type="button" aria-label=${t("Ticker settings")}
      aria-expanded=${settingsOpen} @click=${actions.toggleSettings}>${settingsIcon}</button>
      ${settingsOpen && settings ? html`<div class="settings-menu" @click=${event => event.stopPropagation()}>
        ${settingsSwitch(t`Badges on ${siteNames[site]}`, t("Takes effect after you reload"), settings.siteEnabled, enabled => actions.updateSetting("siteEnabled", enabled))}
        ${settings.verifiedOnly === null ? nothing
          : settingsSwitch(t("Verified tokens only"), t("Applies to every site"), settings.verifiedOnly,
            enabled => actions.updateSetting("verifiedOnly", enabled), t("Unverified tokens can be scams"))}
      </div>` : nothing}
    </div>
  </div>`;
}

const statusFields = {
  loading: ["loading", "Loading..."],
  error: ["error", "Failed to load token"],
  not_found: ["not-found", "No Solana token matches this ticker"],
};

export function popoverView(state, { actions, site, chartHost }) {
  if (state.status !== "success") {
    const [style, message] = statusFields[state.status];
    const text = t(message);
    return footer(state, site, actions, html`<div class=${style}>${text}</div>`);
  }
  const { token, hover } = state;
  const warnings = state.warnings[token.id] ?? [];
  return html`<div class="content">
    <div class="token-header">${assetIcon(token, "token-icon")}
      <div class="token-info">
        <div class="token-symbol-row"><span class="token-symbol">${token.symbol}</span>${token.isVerified ? verifiedIcon : nothing}</div>
        <div class="address-row"><span class="token-address" title=${t("Click to copy address")} @click=${actions.copyAddress}>
          ${state.copied ? t("Copied!") : shortened(token.id)}</span>${copyIcon(actions.copyAddress)}</div>
        ${token.issuer ? html`<div class="token-issuer">${[token.issuer, token.redemption].filter(Boolean).join(" · ")}</div>` : nothing}
      </div>
      <div class="price-section"><div class="price">${price(token.price)}</div>
        <div class="price-change-row"><span class="price-label">24h</span><span class="price-change ${tone(token.priceChange)}">${percent(token.priceChange)}</span></div>
      </div>
    </div>
    ${token.chartData.length > 1 ? html`<div><div class="chart-tooltip">${hover ? html`
      <div class="chart-tooltip-time"><span class="tooltip-pair"><span class="tooltip-symbol">${token.symbol}</span>/USD</span>
        <span class="tooltip-dot"></span><span>${hover.time.toLocaleDateString(undefined, { day: "numeric", month: "short" })}
        ${hover.time.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })}</span></div><div>${price(hover.value)}</div>
    ` : nothing}</div>${chartHost}</div>` : nothing}
    ${marketStats(token)}
    ${state.similar.length ? similarTable(state, actions) : nothing}
    ${warnings.length ? shieldSection(warnings, state.warningsOpen, actions.toggleWarnings) : nothing}
    <div class="buttons-container"><div class="cta-row">
      <button class="token-page-btn wa-neutral wa-filled" type="button" @click=${actions.openTokenPage}>${t("View on Jupiter")}<span class="arrow-icon">↗</span></button>
      <button class="swap-btn wa-brand" type="button" @click=${event => actions.openSwap(event, token, "swap")}><span class="cta-label">${t("Buy")} ${tickerLabel(token.symbol)}</span><span class="arrow-icon">→</span></button>
    </div>${footer(state, site, actions, html`<div class="disclaimer">${t("Always verify the contract address before buying.")}</div>`)}</div>
  </div>`;
}
