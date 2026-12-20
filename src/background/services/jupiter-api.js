import { createSwapApi } from "../../shared/jupiter-swap-api.js";
import { httpClient } from "../runtime/http-client.js";

const publicApiKey = "jup_pub_e2624718e608581f4765271b48e3a0867afc6dc0247aa2be083bb22a0499e582".trim();
export const jupiterApi = httpClient.create({
  prefixUrl: "https://api.jup.ag",
  headers: publicApiKey ? { "x-api-key": publicApiKey } : {},
});

export const JupiterSwapApi = {
  ...createSwapApi(jupiterApi),
  autoEarnHeader: { "x-client-platform": "jupiter.extension.autoearn" },
};
