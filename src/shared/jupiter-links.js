export const JUPITER_BASE_URL = "https://jup.ag";

export function decorateJupiterUrl(url, { surface, params } = {}) {
  const target = new URL(url, JUPITER_BASE_URL);
  if (target.hostname !== "jup.ag") return url;

  const query = {
    connect: "jupiter-extension",
    utm_source: "jupiter-extension",
    utm_medium: "referral",
    ...(surface && { utm_content: surface }),
    ...params,
  };
  for (const [key, value] of Object.entries(query)) target.searchParams.set(key, value);
  return target.toString();
}
