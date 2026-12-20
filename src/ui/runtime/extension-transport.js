import { browserApi } from "../../shared/browser-api.js";
import { createExtensionMessenger } from "../../shared/extension-messaging.js";

export const extensionMessenger = createExtensionMessenger(browserApi);
