// Only native WA styles enter the closed shadow tree. Never register custom
// elements or attach a global stylesheet in a connected website.
import tickerStyles from "../../../assets/ticker.css";

export const badgeStyles = `
  .wa-dark { color-scheme: dark; }
  .wa-light { color-scheme: light; }
  .badge {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 4px 10px;
    background: light-dark(#d6f3fa, #163d52);
    border-radius: 8px;
    font-size: 12px;
    font-weight: 600;
    color: light-dark(#00667a, #7adbe7);
    cursor: pointer;
    font-family: 'Inter Variable', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    transition: background 0.15s ease;
  }
  .badge:hover {
    background: light-dark(#c9eaf4, #214e63);
  }
  .badge-label {
    max-width: 160px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .arrow {
    font-size: 10px;
    transition: transform 0.15s ease;
  }
  .badge:hover .arrow {
    transform: translateX(2px);
  }
`;

export const popoverStyles = tickerStyles + `
  .popover.wa-dark { color-scheme: dark; }
  .popover.wa-light { color-scheme: light; }
  .popover {
    background: light-dark(#ffffff, #0b1a2b);
    border: 1px solid light-dark(rgba(16, 41, 64, 0.1), rgba(255, 255, 255, 0.1));
    backdrop-filter: blur(24px);
    -webkit-backdrop-filter: blur(24px);
    border-radius: 12px;
    padding: 16px;
    width: min(420px, calc(100vw - 50px));
    font-family: 'Inter Variable', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  }
  .content {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .loading, .error, .not-found {
    color: light-dark(rgba(16, 41, 64, 0.5), rgba(255, 255, 255, 0.5));
    font-size: 12px;
    text-align: center;
    padding: 8px;
  }
  .token-header {
    display: flex;
    align-items: flex-start;
    gap: 8px;
  }
  .token-icon {
    width: 36px;
    height: 36px;
    border-radius: 50%;
    background: light-dark(rgba(16, 41, 64, 0.1), rgba(255, 255, 255, 0.1));
    flex-shrink: 0;
  }
  .token-info {
    flex: 1;
    min-width: 0;
  }
  .token-symbol-row {
    display: flex;
    align-items: center;
    gap: 4px;
  }
  .token-symbol {
    font-size: 18px;
    font-weight: 600;
    color: light-dark(#102940, #fff);
    line-height: 20px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .verified-icon {
    width: 20px;
    height: 20px;
    color: var(--wa-color-brand-fill-loud);
    flex-shrink: 0;
  }
  .address-row {
    display: flex;
    align-items: center;
    gap: 4px;
    margin-top: 2px;
  }
  .token-address {
    font-size: 14px;
    color: light-dark(#425c72, #a1a1aa);
    line-height: 16px;
    cursor: pointer;
    transition: color 0.15s ease;
  }
  .token-address:hover {
    color: light-dark(#102940, #f4f4f5);
  }
  .copy-icon {
    width: 16px;
    height: 16px;
    color: light-dark(#425c72, #a1a1aa);
    cursor: pointer;
    transition: color 0.15s ease;
  }
  .copy-icon:hover {
    color: light-dark(#102940, #f4f4f5);
  }
  .price-section {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    flex-shrink: 0;
  }
  .price {
    font-size: 18px;
    font-weight: 500;
    color: light-dark(#102940, #fff);
    line-height: 20px;
  }
  .price-change-row {
    display: flex;
    align-items: center;
    gap: 4px;
    margin-top: 2px;
  }
  .price-label {
    font-size: 14px;
    color: light-dark(#425c72, #a1a1aa);
    line-height: 16px;
  }
  .price-change {
    font-size: 14px;
    font-weight: 400;
    color: light-dark(#425c72, #a1a1aa);
    line-height: 16px;
  }
  .price-change.positive {
    color: light-dark(#00693e, #10b981);
  }
  .price-change.negative {
    color: light-dark(#ad1a37, #f43f5e);
  }
  .chart-tooltip {
    font-size: 12px;
    color: light-dark(#425c72, #a1a1aa);
    line-height: 1.4;
    min-height: 34px;
  }
  .chart-tooltip-time {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 11px;
    color: light-dark(#52667c, #71717a);
  }
  .tooltip-pair {
    display: flex;
  }
  .tooltip-symbol {
    max-width: 160px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .tooltip-dot {
    width: 4px;
    height: 4px;
    border-radius: 50%;
    background: light-dark(#becddb, #52525b);
    flex-shrink: 0;
  }
  .chart-container {
    height: 140px;
    overflow: hidden;
  }
  .stats-row {
    display: flex;
    gap: 12px;
  }
  .stat {
    flex: 1;
    min-width: 0;
    position: relative;
  }
  .stat-label {
    font-size: 14px;
    color: light-dark(#425c72, #a1a1aa);
    line-height: 1;
    margin-bottom: 4px;
  }
  .stat-label-tip {
    text-decoration: underline dotted light-dark(rgba(16, 41, 64, 0.3), rgba(255, 255, 255, 0.3));
    text-underline-offset: 3px;
  }
  .stat:hover .stat-label-tip {
    text-decoration-color: currentColor;
  }
  .stat-value {
    font-size: 14px;
    font-weight: 500;
    color: light-dark(#102940, #fff);
    line-height: 1;
  }
  .stat-value.positive {
    color: light-dark(#00693e, #10b981);
  }
  .stat-value.negative {
    color: light-dark(#ad1a37, #f43f5e);
  }
  .stat-tip {
    display: none;
    position: absolute;
    bottom: 100%;
    left: 50%;
    transform: translateX(-50%);
    width: max-content;
    max-width: 280px;
    margin-bottom: 8px;
    padding: 8px 10px;
    border: 1px solid light-dark(rgba(16, 41, 64, 0.1), rgba(255, 255, 255, 0.1));
    border-radius: 8px;
    background: light-dark(#e6eef6, #18181b);
    font-size: 11px;
    line-height: 1.4;
    color: light-dark(#425c72, #a1a1aa);
    pointer-events: none;
    z-index: 1;
  }
  /* A 280px tip against a 96px cell: only the middle cells can stay centred. */
  .stat:first-child .stat-tip {
    left: 0;
    transform: none;
  }
  .stat-tip b {
    font-weight: 500;
    color: light-dark(#102940, #fff);
  }
  .stat:hover .stat-tip {
    display: block;
  }

  .similar-toggle {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
    margin: 0;
    padding: 4px 0;
    background: none;
    border: none;
    color: light-dark(#425c72, #a1a1aa);
    font-size: 12px;
    font-weight: 500;
    cursor: pointer;
    font-family: inherit;
    transition: color 0.15s ease;
  }
  .similar-toggle:hover {
    color: light-dark(#102940, #f4f4f5);
  }
  .similar-chevron {
    width: 16px;
    height: 16px;
    transition: transform 0.15s ease;
  }
  .similar-chevron.open {
    transform: rotate(180deg);
  }
  .similar-table {
    margin-top: 4px;
  }
  .similar-header {
    display: flex;
    gap: 8px;
    padding: 6px 0;
    border-bottom: 1px solid light-dark(rgba(16, 41, 64, 0.06), rgba(255, 255, 255, 0.06));
  }
  .similar-header .similar-cell {
    font-size: 11px;
    color: light-dark(#52667c, #71717a);
    font-weight: 500;
  }
  .similar-row {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 8px 0;
    border-bottom: 1px solid light-dark(rgba(16, 41, 64, 0.03), rgba(255, 255, 255, 0.03));
    cursor: pointer;
    transition: background 0.1s ease;
  }
  .similar-row:last-child {
    border-bottom: none;
  }
  .similar-row:hover {
    background: light-dark(rgba(16, 41, 64, 0.03), rgba(255, 255, 255, 0.03));
  }
  .similar-cell {
    flex: 1;
    font-size: 12px;
    color: light-dark(#102940, #fff);
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .similar-cell.token-col {
    flex: 1.8;
    display: flex;
    align-items: center;
    gap: 6px;
  }
  /* The redemption sub-line is the widest thing in the row, so it sets the split. */
  .similar-table.stock-mode .similar-cell.token-col {
    flex: 1.4;
  }
  .similar-cell.issuer-col {
    flex: 1.7;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
  }
  .similar-redemption {
    font-size: 10px;
    color: light-dark(#52667c, #71717a);
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .token-issuer {
    font-size: 11px;
    color: light-dark(#52667c, #71717a);
    margin-top: 2px;
  }
  .similar-icon {
    width: 20px;
    height: 20px;
    border-radius: 50%;
    background: light-dark(rgba(16, 41, 64, 0.1), rgba(255, 255, 255, 0.1));
    flex-shrink: 0;
  }
  .similar-token-info {
    min-width: 0;
  }
  .similar-symbol-row {
    display: flex;
    align-items: center;
    gap: 2px;
  }
  .similar-symbol {
    font-size: 12px;
    font-weight: 600;
    color: light-dark(#102940, #fff);
    line-height: 14px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .similar-symbol-row .verified-icon {
    width: 12px;
    height: 12px;
  }
  .similar-address {
    font-size: 10px;
    color: light-dark(#52667c, #71717a);
    line-height: 12px;
  }
  .similar-cell.positive {
    color: light-dark(#00693e, #10b981);
  }
  .similar-cell.negative {
    color: light-dark(#ad1a37, #f43f5e);
  }
  .buttons-container {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .cta-row {
    display: flex;
    gap: 8px;
  }
  .cta-row button {
    flex: 1;
    min-width: 0;
    gap: 6px;
    font: inherit;
    font-size: 14px;
    font-weight: 600;
  }
  .popover button:not(.wa-brand, .wa-neutral) {
    height: auto;
    white-space: normal;
  }
  .cta-label {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .arrow-icon {
    flex-shrink: 0;
    font-size: 14px;
  }
  .shield-toggle {
    display: flex;
    align-items: center;
    width: 100%;
    gap: 4px;
    margin: 0;
    padding: 4px 0;
    background: none;
    border: none;
    color: light-dark(#834900, #fbbf24);
    font-size: 11px;
    font-weight: 500;
    cursor: pointer;
    font-family: inherit;
    transition: color 0.15s ease;
  }
  .shield-section.high-risk .shield-toggle {
    color: light-dark(#b31840, #fb7185);
  }
  .shield-toggle:hover {
    opacity: 0.8;
  }
  .shield-toggle .similar-chevron {
    margin-left: auto;
  }
  .shield-icon {
    width: 12px;
    height: 12px;
    flex-shrink: 0;
  }
  .shield-warnings {
    margin-top: 4px;
    padding-left: 16px;
  }
  .shield-warning-item {
    padding: 4px 0;
    font-size: 11px;
    line-height: 1.3;
  }
  .shield-warning-item.critical {
    color: light-dark(#9a1237, #fecdd3);
  }
  .shield-warning-item.critical .shield-warning-type {
    color: light-dark(#b31840, #fb7185);
  }
  .shield-warning-item:not(.critical) {
    color: light-dark(#52667c, #737373);
  }
  .shield-warning-item:not(.critical) .shield-warning-type {
    color: light-dark(#2f4556, #d4d4d4);
  }
  .shield-warning-message {
    margin-top: 1px;
  }
  .similar-symbol-row .shield-icon {
    width: 10px;
    height: 10px;
    color: light-dark(#834900, #fbbf24);
  }
  .similar-symbol-row .high-risk .shield-icon {
    color: light-dark(#b31840, #fb7185);
  }
  .disclaimer {
    font-size: 11px;
    color: light-dark(#52667c, #71717a);
    text-align: center;
    line-height: 14px;
  }
  .subscript-zeros {
    font-size: 0.7em;
    vertical-align: baseline;
    position: relative;
    bottom: -0.15em;
  }
  .footer-row {
    display: flex;
    align-items: center;
  }
  .footer-message {
    flex: 1;
    min-width: 0;
  }
  .footer-spacer, .settings {
    width: 24px;
    flex-shrink: 0;
  }
  .settings {
    position: relative;
  }
  .settings-gear {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 24px;
    height: 24px;
    margin: 0;
    padding: 0;
    background: none;
    border: none;
    border-radius: 6px;
    color: light-dark(#52667c, #71717a);
    cursor: pointer;
    transition: color 0.15s ease, background 0.15s ease;
  }
  .settings-gear:hover, .settings-gear.open {
    color: light-dark(#102940, #f4f4f5);
    background: light-dark(rgba(16, 41, 64, 0.06), rgba(255, 255, 255, 0.06));
  }
  .settings-icon {
    width: 16px;
    height: 16px;
  }
  .settings-menu {
    position: absolute;
    right: 0;
    bottom: calc(100% + 8px);
    width: 260px;
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    gap: 12px;
    padding: 12px;
    background: light-dark(#e6eef6, #18181b);
    border: 1px solid light-dark(rgba(16, 41, 64, 0.1), rgba(255, 255, 255, 0.1));
    border-radius: 10px;
    box-shadow: 0 12px 32px rgba(0, 0, 0, 0.5);
    z-index: 2;
  }
  .settings-menu.below {
    top: calc(100% + 8px);
    bottom: auto;
  }
  .settings-row {
    display: flex;
    align-items: center;
    gap: 12px;
  }
  .settings-text {
    flex: 1;
    min-width: 0;
  }
  .settings-title {
    font-size: 13px;
    font-weight: 500;
    color: light-dark(#102940, #f4f4f5);
    line-height: 16px;
  }
  .settings-subtitle {
    margin-top: 2px;
    font-size: 11px;
    color: light-dark(#52667c, #71717a);
    line-height: 14px;
  }
  .settings-subtitle.warning {
    color: light-dark(#834900, #fbbf24);
  }
  .switch { flex-shrink: 0; }
`;
