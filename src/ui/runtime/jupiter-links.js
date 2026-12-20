import { decorateJupiterUrl, JUPITER_BASE_URL } from "../../shared/jupiter-links.js";

const autoEarnPage = "https://jup.ag/lend/earn";

export const jupiterLinks = {
  BASE: JUPITER_BASE_URL,
  LANDING: surface => decorateJupiterUrl("https://jup.ag", { surface }),
  SWAP: surface => decorateJupiterUrl("https://jup.ag/swap", { surface }),
  ONRAMP: surface => decorateJupiterUrl("https://jup.ag/deposit/onramp", { surface }),
  PORTFOLIO: (address, surface) => decorateJupiterUrl(`https://jup.ag/portfolio/${address}`, { surface }),
  TOKENS: (mint, surface) => decorateJupiterUrl(`https://jup.ag/tokens/${mint}`, { surface }),
  FEEDBACK: () => decorateJupiterUrl("https://jup.ag", { surface: "settings_feedback", params: { support: "feedback" } }),
  CHROME_WEB_STORE_REVIEWS: "https://chromewebstore.google.com/detail/jupiter-wallet/iledlaeogohbilgbhmbgkgmpplbfboh/reviews",
  TERMS: "https://dev.jup.ag/docs/misc/terms-of-use",
  PRIVACY: "https://dev.jup.ag/docs/misc/privacy-policy",
  SUPPORT: "https://support.jup.ag/",
  LEND: surface => decorateJupiterUrl(autoEarnPage, { surface }),
  EARN_FAQ: "https://support.jup.ag/hc/en-us/articles/21558735612956-Earn-FAQ",
  LAUNCHPAD_METADATA: "https://jup.ag/metadata/launchpad.json",
  STOCK_ISSUER_METADATA: "https://jup.ag/metadata/stock-issuer.json",
};

export function isAutoEarnLink(url) {
  try {
    const { origin, pathname } = new URL(url);
    return origin + pathname === autoEarnPage;
  } catch (error) {
    console.error("Malformed token link", url, error);
    return false;
  }
}
