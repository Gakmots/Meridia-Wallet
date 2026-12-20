import { mergeClasses } from "../vendor/classes.js";
import { className, spread } from "../runtime/dom-properties.js";
import { createComponent, createMemo, createRenderEffect, createSignal, mergeProps, Show } from "../runtime/solid-reactivity.js";

const directHosts = [
  /^https:\/\/wsrv\.nl\/.*/, /^https:\/\/i\.imgur\.com\/.*/, /^https:\/\/[^/]*\.irys\.xyz\/.*/,
  /^https:\/\/static\.coinall\.ltd\/.*/, /^https:\/\/token-metadata\.bridge\.xyz\/.*/, /^https:\/\/[^/]*\.ipfscdn\.io\/.*/,
];

function ipfsGateways(url) {
  if (url.hostname !== "ipfs.io" || !url.pathname.startsWith("/ipfs/")) return [];
  const [contentId, ...path] = url.pathname.slice(6).split("/");
  if (!contentId) return [];

  const pinata = new URL(url);
  pinata.hostname = "gateway.pinata.cloud";
  if (!/^[a-z0-9]+$/.test(contentId)) return [pinata.toString()];

  const dweb = new URL(url);
  dweb.hostname = `${contentId}.ipfs.dweb.link`;
  dweb.pathname = `/${path.join("/")}`;
  return [pinata.toString(), dweb.toString()];
}

function imageProxy(address, highResolution) {
  const proxy = new URL("https://wsrv.nl");
  const size = highResolution ? "384" : "32";
  proxy.searchParams.set("w", size);
  proxy.searchParams.set("h", size);
  proxy.searchParams.set("url", address);
  if (highResolution) {
    proxy.searchParams.set("n", "-1");
  } else {
    proxy.searchParams.set("dpr", "2");
    proxy.searchParams.set("quality", "80");
  }
  return proxy.toString();
}

function imageCandidates(input, highResolution) {
  let url;
  try {
    url = new URL(input);
  } catch {
    return [];
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return [];

  const address = url.toString();
  if (directHosts.some(pattern => pattern.test(address))) return [address, address];
  const alternatives = ipfsGateways(url);
  if (!alternatives.length) return [imageProxy(address, highResolution)];
  const finalGateway = alternatives.at(-1);
  return [...alternatives.map(candidate => imageProxy(candidate, highResolution)), finalGateway, finalGateway];
}

function defaultFallback(props) {
  const container = document.createElement("div");
  const icon = document.createElement("div");
  icon.className = "i-tabler:question-mark size-full text-zinc-300";
  container.append(icon);
  createRenderEffect(() => className(container, mergeClasses("size-8 shrink-0 rounded-full p-1 bg-zinc-700 ring-1 ring-zinc-800", props.class)));
  return container;
}

export function TokenImage(props) {
  const source = createMemo(() => props.src ?? "");
  const urls = createMemo(() => imageCandidates(source(), props.hd === true));
  const [failed, setFailed] = createSignal({ src: "", count: 0 });
  const retry = createMemo(() => {
    const attempt = failed();
    return attempt.src === source() ? attempt.count : 0;
  });
  const selected = createMemo(() => {
    const url = urls()[retry()];
    return url ? { src: source(), url } : undefined;
  });

  return createComponent(Show, {
    get when() { return selected(); },
    keyed: true,
    get fallback() {
      return createComponent(Show, {
        get when() { return props.fallback; },
        get fallback() { return defaultFallback(props); },
        children: fallback => fallback(),
      });
    },
    children: image => {
      const element = document.createElement("img");
      spread(element, mergeProps(props, {
        get src() { return image.url; },
        get class() { return mergeClasses("size-8 rounded-full ring-1 ring-zinc-800", props.class); },
        onError() {
          if (image.src === source()) setFailed({ src: source(), count: retry() + 1 });
        },
      }));
      return element;
    },
  });
}
