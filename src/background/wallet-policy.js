const walletAccountTypes = new Set([
  "mnemonic", "mnemonic_existing", "standalone",
  "ledger", "keystone", "trezor", "readonly",
]);

const extensionOnlyFields = [
  "skipApproval",
  "forcePopup",
  "refreshBlockhash",
  "devicePrepared",
];

function unauthorized() {
  return new Error("unauthorized");
}

/**
 * Derive the security context from Chrome's sender metadata. The origin inside
 * the message is a claim that must match the sender's URL.
 */
export function authorizeWalletRequest(request, sender, runtime) {
  if (!sender?.url || sender.id !== runtime.id) throw unauthorized();

  let url;
  try {
    url = new URL(sender.url);
  } catch {
    throw unauthorized();
  }
  if (request?.origin !== url.origin) throw unauthorized();

  const extensionUrl = new URL(runtime.getURL(""));
  const isExtensionPage =
    url.protocol === extensionUrl.protocol && url.host === extensionUrl.host;
  if (Object.hasOwn(request, "signingPassphrase")) {
    const isWalletView = ["/popup.html", "/sidepanel.html", "/wallet.html"].includes(url.pathname);
    if (!isExtensionPage || !isWalletView || request.skipApproval !== true ||
        typeof request.signingPassphrase !== "string") throw unauthorized();
  }
  if (!isExtensionPage) {
    const isWebPage = url.protocol === "http:" || url.protocol === "https:";
    if (!isWebPage || sender.tab?.id === undefined) throw unauthorized();
    if (extensionOnlyFields.some(field => field in request)) throw unauthorized();
  }

  return {
    tabId: sender.tab?.id ?? 0,
    frameId: sender.frameId ?? -1,
  };
}

export function assertImportableAccount(type) {
  if (!walletAccountTypes.has(type)) throw new Error("Unsupported wallet account type");
}
