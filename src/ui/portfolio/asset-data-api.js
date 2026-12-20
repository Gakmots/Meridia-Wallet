const assetBase = "_datapi/v1";
const stockSymbolPattern = /^[A-Za-z0-9][A-Za-z0-9.-]{0,15}$/;

export function scaledTokenMultiplier(config) {
  if (config) return new Date() >= new Date(config.newMultiplierEffectiveAt) ? config.newMultiplier : config.multiplier;
}

export function createAssetDataApi(client) {
  return {
    search(searchParams, { throwHttpErrors = false, retry } = {}) {
      return client.get(`${assetBase}/assets/search`, { searchParams, throwHttpErrors, retry }).json();
    },
    getChart({ mint, ...searchParams }, signal) {
      return client.get(`_datapi/v2/charts/${mint}`, { searchParams, throwHttpErrors: false, signal }).json();
    },
    getDescription(mint) {
      return client.get(`${assetBase}/assets/${mint}/description`).json();
    },
    getShield(mints) {
      return client.get(`${assetBase}/shield`, { searchParams: { mints: mints.join(","), isJupiter: true } }).json();
    },
    async getStockVariants(symbol) {
      if (!stockSymbolPattern.test(symbol)) throw new Error("invalid rwa symbol");
      const reply = await client.get(`${assetBase}/rwas/${encodeURIComponent(symbol)}`).json();
      const { variants } = reply ?? {};
      if (variants !== undefined && (!Array.isArray(variants) || variants.some(variant => typeof variant?.mint !== "string"))) {
        throw new Error("Invalid rwa response");
      }
      return reply;
    },
  };
}
