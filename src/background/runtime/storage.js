import { createExtensionStorage } from "../../shared/extension-storage.js";
import { Mutex } from "../vendor/concurrency.js";
import { extensionBrowser } from "./browser.js";

export const ExtensionStorage = createExtensionStorage(extensionBrowser, Mutex);

export const StoredChangelogVersion = ExtensionStorage.defineItem("local:last_seen_changelog_version", {
  fallback: null,
});
