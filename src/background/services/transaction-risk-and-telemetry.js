import { Encoding } from "../../shared/solana-encoding.js";
import { isAddress } from "../../shared/solana-kit.js";
import { walletEvents } from "../../shared/wallet-metrics.js";
import { createWalletTelemetry } from "../../shared/wallet-telemetry.js";
import { extensionBrowser } from "../runtime/browser.js";
import { TimeoutError } from "../runtime/http-client.js";
import { WalletSettings } from "../wallet/setup.js";
import { tickerPageSurfaces } from "./site-policy.js";
import { WalletApi } from "./wallet-api.js";

const telemetry = createWalletTelemetry(extensionBrowser);

function assertTickerValue(value, allowed) {
  if (typeof value !== "string" || !allowed.includes(value)) throw new Error("invalid ticker metric");
}

export class WalletMetrics {
  static #reporter;

  static init() {
    this.#reporter = telemetry.createReporter(async () => (await WalletSettings.get()).id);
  }

  static sendEvent(event, data) {
    this.#reporter?.sendEvent(event, data);
  }

  static recordWalletAdded({ type, address, source }) {
    this.sendEvent(walletEvents.WALLET_ADDED, {
      "wallet.type": type,
      "wallet.address": address,
      ...(source === "jupiter_sync" && { source }),
    });
  }

  static async recordTransactionSigned(details) {
    if (!telemetry.enabled) return;
    try {
      const bytes = Encoding.unmarshalBase64(details.signedTransaction);
      const hash = await crypto.subtle.digest("SHA-256", bytes);
      this.sendEvent(walletEvents.TRANSACTION_SIGNED, {
        origin: details.origin,
        "wallet.type": details.walletType,
        "signer.address": details.signerAddress,
        signed_transaction_hash: Encoding.marshalHex(new Uint8Array(hash)),
        signing_batch_id: details.signingBatchId,
        ...(details.viewMode && { view_mode: details.viewMode }),
      });
    } catch (error) {
      console.error("Failed to fingerprint signed transaction metric", error);
    }
  }

  static recordMessageSigned(details) {
    this.sendEvent(walletEvents.MESSAGE_SIGNED, {
      origin: details.origin,
      "wallet.type": details.walletType,
      "signer.address": details.signerAddress,
      ...(details.viewMode && { view_mode: details.viewMode }),
    });
  }

  static async recordTickerWidgetMetric(metric, domain) {
    if (typeof metric.symbol !== "string" || !metric.symbol.length) throw new Error("invalid ticker metric");
    if (metric.pageSurface !== undefined) assertTickerValue(metric.pageSurface, tickerPageSurfaces);
    const fields = {
      symbol: metric.symbol,
      source_domain: domain,
      ...(metric.pageSurface && { page_surface: metric.pageSurface }),
    };

    switch (metric.event) {
      case "hovered":
        this.sendEvent(walletEvents.TICKER_WIDGET_HOVERED, fields);
        break;
      case "clicked":
        this.sendEvent(walletEvents.TICKER_WIDGET_CLICKED, fields);
        break;
      case "opened":
        assertTickerValue(metric.trigger, ["hover", "click"]);
        this.sendEvent(walletEvents.TICKER_WIDGET_OPENED, { ...fields, trigger: metric.trigger });
        break;
      case "cta_clicked":
        if (!metric.mint || !isAddress(metric.mint)) throw new Error("invalid ticker metric");
        assertTickerValue(metric.cta, ["swap", "similar_row", "token_page"]);
        this.sendEvent(walletEvents.TICKER_WIDGET_CTA_CLICKED, { ...fields, mint: metric.mint, cta: metric.cta });
        break;
      case "popover_result":
        assertTickerValue(metric.state, ["success", "not_found", "error"]);
        this.sendEvent(walletEvents.TICKER_WIDGET_POPOVER_RESULT, { ...fields, state: metric.state });
        break;
      case "popover_interaction":
        assertTickerValue(metric.action, ["copy_address", "expand_similar", "expand_warnings"]);
        this.sendEvent(walletEvents.TICKER_WIDGET_POPOVER_INTERACTION, { ...fields, action: metric.action });
        break;
      default:
        throw new Error(`unhandled variant: ${JSON.stringify(metric)}`);
    }
    return {};
  }
}

const SCAN_TIMEOUT = 2000;
const riskResults = { MALICIOUS: "malicious", NOT_MALICIOUS: "not_malicious", UNKNOWN: "unknown" };

export class AutomaticApprovalRisk {
  static async verdict(origin, transaction, account) {
    const started = performance.now();
    try {
      const response = await WalletApi.scan({
        site: origin, tx: transaction, account, scanTrustedSites: true,
      }, { timeout: SCAN_TIMEOUT });
      const { result, reason, warnings } = response;
      const outcome = result === "UNKNOWN" && warnings?.length ? "warning" : riskResults[result];
      this.recordOutcome(origin, outcome, started, reason);
      if (result === "MALICIOUS" || response.verdict === "MALICIOUS") return "malicious";
      if ((warnings != null && !Array.isArray(warnings)) ||
          (response.findings != null && !Array.isArray(response.findings))) return "unavailable";
      const clearVerdict = response.verdict === undefined ||
        ["NOT_MALICIOUS", "BENIGN", "SAFE", "CLEAR"].includes(response.verdict);
      const hasWarnings = warnings?.length || response.findings?.some(finding =>
        !["INFO", "INFORMATIONAL"].includes(finding?.severity));
      return result === "NOT_MALICIOUS" && clearVerdict && !hasWarnings ? "clear" : "unavailable";
    } catch (error) {
      console.error("Auto-approve scan guard: scan failed", error);
      this.recordOutcome(origin, error instanceof TimeoutError ? "timed_out" : "failed", started);
      return "unavailable";
    }
  }

  static recordOutcome(origin, outcome, started, reason) {
    WalletMetrics.sendEvent(walletEvents.AUTO_APPROVE_SCANNED, {
      origin, outcome, reason, duration_ms: Math.round(performance.now() - started),
    });
  }
}
