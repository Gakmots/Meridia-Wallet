import { useQuery } from "../vendor/query.js";
import { WalletRoute } from "../wallet-routes.js";

const unscreenedRoutes = [
  WalletRoute.ONBOARD, WalletRoute.UNLOCK, WalletRoute.ACCOUNTS,
  WalletRoute.SETTINGS, WalletRoute.ADDRESS_BOOK, "/approve",
];

export function isScreenedRoute(path) {
  return !unscreenedRoutes.some(route => path === route || path.startsWith(`${route}/`));
}

export function screeningKey(address) {
  return ["address-screening", address];
}

export function createAddressScreening(client) {
  async function screenAddresses(addresses) {
    try {
      const { flagged } = await client.screenAddresses({ addresses });
      return flagged;
    } catch (error) {
      console.error("Failed to screen addresses", addresses, error);
      return null;
    }
  }

  function prefetchScreening(addresses) {
    if (addresses.length > 0) screenAddresses(addresses);
  }

  function useScreening(address) {
    return {
      query: useQuery(() => ({
        queryKey: screeningKey(address()),
        queryFn: async () => (await screenAddresses([address()])) !== null,
        enabled: !!address(),
        retry: false,
      })),
    };
  }

  return { screenAddresses, prefetchScreening, useScreening };
}
