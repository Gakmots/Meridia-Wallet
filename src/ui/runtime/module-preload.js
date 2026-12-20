// Vite module-preload fallback, evaluated before the shared UI runtime.
const preloadLinks = document.createElement("link").relList;
if (!(preloadLinks && preloadLinks.supports && preloadLinks.supports("modulepreload"))) {
  for (const link of document.querySelectorAll('link[rel="modulepreload"]')) preload(link);
  new MutationObserver(records => {
    for (const record of records) {
      if (record.type !== "childList") continue;
      for (const node of record.addedNodes) {
        if (node.tagName === "LINK" && node.rel === "modulepreload") preload(node);
      }
    }
  }).observe(document, { childList: true, subtree: true });
}

function preload(link) {
  if (link.ep) return;
  link.ep = true;
  const options = {};
  if (link.integrity) options.integrity = link.integrity;
  if (link.referrerPolicy) options.referrerPolicy = link.referrerPolicy;
  options.credentials = link.crossOrigin === "use-credentials" ? "include"
    : link.crossOrigin === "anonymous" ? "omit" : "same-origin";
  fetch(link.href, options);
}
