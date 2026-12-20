import { jupiterApi } from "./jupiter-api.js";
import { TickerSymbolPattern } from "./site-policy.js";

const DATA_PATH = "_datapi";
const RISK_LEVELS = ["Severe", "High", "Medium", "Low"];

export class DataApi {
  static async search(query, options = {}) {
    return jupiterApi.get(`${DATA_PATH}/v1/assets/search`, {
      searchParams: query,
      throwHttpErrors: options.throwHttpErrors ?? false,
      retry: options.retry,
    }).json();
  }

  static async getChart(query, signal) {
    const { mint, ...searchParams } = query;
    return jupiterApi.get(`${DATA_PATH}/v2/charts/${mint}`, { searchParams, throwHttpErrors: false, signal }).json();
  }

  static async getShield(mints) {
    return jupiterApi.get(`${DATA_PATH}/v1/shield`, {
      searchParams: { mints: mints.join(","), isJupiter: true },
    }).json();
  }

  static async getRwa(symbol) {
    if (!TickerSymbolPattern.test(symbol)) throw new Error("invalid rwa symbol");
    const reply = await jupiterApi.get(`${DATA_PATH}/v1/rwas/${encodeURIComponent(symbol)}`).json();
    const variants = reply?.variants;
    if (variants !== undefined && (!Array.isArray(variants) || variants.some(variant => typeof variant?.mint !== "string"))) {
      throw new Error("Invalid rwa response");
    }
    return reply;
  }

  static async getChainalysisRisk(address) {
    const reply = await jupiterApi.get(`${DATA_PATH}/v1/chainalysis/${address}`, { timeout: 5000, retry: 0 }).json();
    if (typeof reply !== "object" || reply === null || !("risk" in reply) || !RISK_LEVELS.some(risk => risk === reply.risk)) {
      throw new Error("Invalid chainalysis response");
    }
    return reply;
  }
}
