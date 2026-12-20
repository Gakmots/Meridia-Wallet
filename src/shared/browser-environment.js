export const browserGlobal = globalThis;
export const isFirefox = () => globalThis.navigator?.userAgent.includes("Firefox") ?? false;
export const isOpera = () => globalThis.navigator?.userAgent.includes("OPR/") ?? false;
