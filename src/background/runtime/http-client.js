import { http as httpClient, HTTPError as HttpError, TimeoutError } from "../../shared/http.js";
import { extensionBrowser } from "./browser.js";

const walletHttpClient = httpClient.create({
  headers: { "x-extension-version": extensionBrowser.runtime.getManifest().version },
  retry: { statusCodes: [408, 413, 500, 502, 503] },
});

export { httpClient, HttpError, TimeoutError, walletHttpClient };
