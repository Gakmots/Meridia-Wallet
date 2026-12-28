// Portfolio metadata may come from third parties. Only open absolute web URLs.
export function isWebLink(value) {
  if (typeof value !== "string" || !URL.canParse(value)) return false;
  const { protocol } = new URL(value);
  return protocol === "https:" || protocol === "http:";
}
