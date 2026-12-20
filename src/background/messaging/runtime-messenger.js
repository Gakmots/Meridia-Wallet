import { browserApi } from "../../shared/browser-api.js";
import { createExtensionMessenger } from "../../shared/extension-messaging.js";

export { isOpera as detectOpera } from "../../shared/browser-environment.js";
export const RuntimeMessenger = createExtensionMessenger(browserApi);
export const TICKER_NAVIGATION_TTL_MS = 60_000;
