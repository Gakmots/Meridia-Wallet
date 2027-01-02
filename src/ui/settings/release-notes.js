import { t } from "../i18n/index.js";

export const releaseNotes = [{
  version: "1.27.3",
  date: "2026-12-20",
  changed: [
    t("Appearance and Language now have their own selection pages in Settings."),
  ],
}, {
  version: "1.27.2",
  date: "2026-12-20",
  changed: [
    t("Refreshed the Meridia logo and matched both themes to its cyan blue accents."),
  ],
}, {
  version: "1.27.1",
  date: "2026-12-20",
  added: [
    t("Standard and dark themes with a system setting."),
    t("English, Simplified Chinese and Spanish with automatic browser language detection."),
  ],
}, {
  version: "1.27.0",
  date: "2026-12-20",
  added: [
    t("Choose Ledger Clear Signing for all requests or just the transaction under review."),
    t("Report incorrect site or transaction warnings directly from the approval screen."),
  ],
  fixed: [
    t("Typing a decimal comma now enters a decimal point. Ambiguous pasted amounts are rejected."),
    t("Ticker badges keep the same token when search rankings change."),
    t("Auto Approve checks simulation data more strictly and recognizes verified Meteora position closures."),
  ],
  changed: [
    t("Updated ticker integrations and transaction notifications. Sui is retired for Universal Deposit."),
    t("Added extra Solana v1 transaction checks."),
  ],
}, {
  version: "1.26.2",
  date: "2026-12-13",
  fixed: [
    "Restored the wallet menu icon and corrected account badges.",
    "Aligned DeFi balances and links across popup, side panel and expanded views.",
    "Opening a protocol link with Enter or Space no longer toggles the position.",
    "Token links now work independently of the token details button.",
  ],
  changed: ["Simplified the shared Web Awesome interface, wallet services and build process."],
}, {
  version: "1.26.1",
  date: "2026-12-13",
  changed: [
    "Fixed session duration layout, address copying and keyboard selection in Reclaim SOL.",
    "Improved search focus, settings cards and order controls in narrow side panels.",
    "Simplified shared Web Awesome components and added reproducible release packaging.",
  ],
}, {
  version: "1.26.0",
  date: "2026-12-13",
  changed: ["Updated the wallet interface with Web Awesome controls, a consistent dark theme and clearer keyboard focus."],
}, {
  version: "1.25.1",
  date: "2026-12-10",
  changed: ["Updated the Meridia Wallet logo across the extension and connected apps, including a gray-blue logo for the locked wallet."],
}, {
  version: "1.25.0",
  date: "2026-12-10",
  added: [
    "Verify Every Signature requires a passkey for software-wallet signing and pauses Auto Approve and Auto Earn.",
    "Auto Approve supports timed sessions per site and wallet, plus a daily spending limit. Jupiter, Meteora and Orb are supported.",
    "Supported Ledger devices use Clear Signing when available. Hardware Swap quotes can fall back to v0 while preserving the original minimum output.",
    "Ledger and Keystone have a dedicated reconnect page. Keystone can discover multiple addresses per device request.",
    "Reset Wallet in Settings requires the wallet password and an explicit confirmation phrase.",
  ],
  changed: [
    "The default auto-lock time is 10 minutes for new wallets. Existing preferences are preserved.",
    "New wallet names must be unique, and open wallet views follow a newly imported account.",
  ],
  fixed: [
    "Connection approvals stay bound to the displayed account.",
    "Swap and Send check ambiguous results using the same signed request and show an unconfirmed status when needed.",
    "Improved password changes, device response validation, and address import when balances are unavailable.",
  ]
}, {
  version: "1.24.0",
  date: "2026-12-10",
  changed: [
    "Both wallet stylesheets now build from maintained style modules and pinned open-source dependencies. The wallet keeps its existing appearance and interactions."
  ]
}, {
  version: "1.23.0",
  date: "2026-12-10",
  changed: [
    "Rebuilt the wallet as maintainable source modules. The extension can be built from source and pinned open-source dependencies, with two existing stylesheets retained as static assets."
  ],
  fixed: [
    "The Swap token picker now opens normally when the list includes tokens you do not hold."
  ]
}, {
  version: "1.22.2",
  date: "2026-11-29",
  added: ["Orb Auto Approve is available in Recommended Settings during onboarding"],
  changed: ["Auto Approve starts off for all platforms, with a $100 spending limit per transaction", "The onboarding welcome page links to Meridia on GitHub"]
}, {
  version: "1.22.1",
  date: "2026-11-29",
  fixed: ["The welcome screen after creating or importing a wallet fits wide and narrow windows without clipping its feature cards"]
}, {
  version: "1.22.0",
  date: "2026-11-29",
  added: ["Expand View opens a desktop portfolio with a wallet sidebar, balance history, token search, and Send and Swap shortcuts"]
}, {
  version: "1.21.4",
  date: "2026-11-27",
  changed: ["BIP-39 passphrase entry for signing now opens at the bottom of the active confirmation page"]
}, {
  version: "1.21.3",
  date: "2026-11-27",
  changed: ["Send analytics to Jupiter has its own Preferences page", "The Meridia logo now features an M inside a regular heptagon"]
}, {
  version: "1.21.2",
  date: "2026-11-27",
  changed: ["The Jupiter analytics switch is now in Preferences", "The source archive now uses the meridia-wallet folder name"]
}, {
  version: "1.21.1",
  date: "2026-11-27",
  fixed: ["Unlock and password recovery controls fit the space below the wallet header"],
  changed: ["The wallet header now reads SOLANA WALLET By GAKMOTS"]
}, {
  version: "1.21.0",
  date: "2026-11-26",
  added: ["BIP-39 imports with 12, 15, 18, 21, or 24 words and optional passphrases"],
  changed: ["Meridia Wallet branding", "Jupiter analytics are opt-in", "Passkey unlock uses WebAuthn PRF"]
}, {
  version: "1.20.3",
  date: "2026-11-13",
  added: ["Send to contacts, your wallets, or recipients from recent sends inside or outside the extension", "Universal Deposit supports HyperEVM", "Jupiter Baskets have their own badge in DeFi", "Transaction warnings explain risks like spam tokens or known attackers"],
  fixed: ["Auto Approve stays on for jup.ag and Meteora when only the token you receive is flagged", "Send keeps frozen tokens selected. Send and Swap explain why a token can't move", "Pending dapp requests stay available after you unlock", "Wallet lists and lock status stay in sync across open windows and side panels", "Wallet lists open at the selected wallet", "Wallet and address lists scroll as you drag to reorder", "Connect as Phantom works with the latest Phantom adapter", "Signing errors tell you when Ledger or Keystone is on the wrong account", "Clearer messages when sends expire or time out", "Reliability and security improvements"]
}, {
  version: "1.20.2",
  date: "2026-11-02",
  added: ["Empty wallets now show funding options on the home screen", "Universal Deposit fees are now shown on the Receive screen", "You can now choose how much SOL Auto Earn leaves in your wallet"],
  changed: ["Auto-lock now includes a 30-minute option, which is the default for new installs", "New installs now default to a $1,000 spending limit per auto-approved transaction", "With a spending limit enabled, Auto Approve now asks for confirmation when sending tokens with no known price"],
  fixed: ["Jupiter Reclaim is now more reliable with hardware wallets", "Corrected network-fee estimates for SOL swaps", "Transaction approvals now show NFT names and addresses more consistently", "Address fields now resolve .sns domains", "Ledger and Keystone imports now preselect the first account shown on the device", "Additional security hardening"]
}, {
  version: "1.20.1",
  date: "2026-10-19",
  added: ["Auto Earn now supports SOL", "Ticker widgets can now be turned off per site, right from their settings menu", "You can now switch wallets from a site's connect prompt", "Token pages are now reachable from in-app swaps", "You can now copy a transaction's signature without opening the explorer"],
  changed: ["Switching wallets now keeps you on the current screen", "Addresses can now be searched during seed phrase import"],
  fixed: ["Balances and DeFi positions now update right after a transaction", "Seed phrases pasted with line breaks or capital letters now import correctly", "Invalid custom derivation paths no longer load indefinitely", "Adding an account to an already-imported seed phrase no longer fails", "Limit orders no longer show a wrong To Buy amount after flipping the pair", "Additional security hardening"]
}, {
  version: "1.20.0",
  date: "2026-10-12",
  added: ["Home screen now shows the net worth history", "PnL page now shows a daily PnL calendar and win streaks", "Swaps with severe price impact now require confirmation", "Off-chain message signing is now supported on Trezor, including Wallet Limit Order and DCA authentication", "Biometric unlock can now be set up after importing wallets with Jupiter Sync"],
  changed: ["Home screen PnL now matches the selected chart range", "PnL page is now labeled Spot PnL Analysis to clarify that it covers token swaps", "Net worth changes are now animated", "Jupiter Sync is now more secure and shows received accounts for review before importing them", "Wallet name fields now stop at 20 characters, with a character counter and emoji support", "Tokens tab now marks active value filters and shows how much of your holdings is hidden"],
  fixed: ["Activity tab now shows an error and retry option when it fails to load", "Ticker widgets no longer open a popup next to an open side panel", "Net worth calculations are more accurate and no longer double-count wallet-held DeFi tokens", "DeFi positions containing only claimable rewards or unsettled assets now appear and count toward net worth", "PnL below one cent now shows $0.00 instead of a dash", "Incorrect passwords now show a red outline in biometric unlock settings", "Additional security hardening"]
}, {
  version: "1.19.2",
  date: "2026-10-01",
  added: ["You can now turn on biometric unlock directly from the unlock screen", "Transaction approvals now show a warning when a transaction looks risky but isn't flagged as malicious"],
  changed: ["Existing Seed Phrase is now easier to find when adding a wallet", "The review prompt has been simplified and shows up less often"],
  fixed: ["Going back after unlocking no longer lands on a blank page", "Transactions with many balance changes now scroll instead of overflowing the popup", "Text in amounts and token symbols is no longer cut off", "Ticker widget detection has been improved"]
}, {
  version: "1.19.1",
  date: "2026-09-24",
  added: ["Jupiter Reclaim now supports partial recovery of excess SOL. Each time Solana rent is reduced, you can reclaim that difference here!", "In-app swaps and Auto Earn now support Solana v1 transactions for hot wallets"],
  fixed: ["Sites now prompt you to reload when a wallet request fails after an update instead of silently losing connection", "The side panel no longer requires two clicks to open after idle durations", "Additional security hardening"]
}, {
  version: "1.19.0",
  date: "2026-09-16",
  added: ["Universal Deposit now allows you to deposit more than just USDC, and also supports BNB and Robinhood Chain", "Off-chain message signing is implemented for Wallet Limit Order and DCA on Ledger", "Tokenized stocks show the underlying stock's price and discount, plus issuer and redemption terms"],
  changed: ["Added a confirmation modal for Universal Deposit", "Biometric unlock is now more visible during onboarding step", "Batch approvals show breakdown for each transaction", "Recurring orders have been renamed to DCA"],
  fixed: ["Ledger message signing highlights when a Solana app update or blind signing is required", "Ticker widgets no longer match crypto symbols to unrelated tokenized stocks", "Token symbols and descriptions should no longer overflow or widen the popup", "Failed transaction simulations no longer leave approval previews loading indefinitely", "Additional validation for sign-in requests and message signatures"]
}, {
  version: "1.18.0",
  date: "2026-09-08",
  added: ["Ticker widget is now available on CoinMarketCap"],
  changed: ["Jupiter Sync is now more visible and accessible", "Solana v1 transactions are enabled for software wallets"],
  fixed: ["Token balances include all token accounts holding the same token", "Reclaim estimates have been updated to match reduced SOL amounts where relevant", "Ticker widgets stay in place while hovered", "Long search results no longer widen the popup", "Improved reliability for missing token and NFT images"]
}, {
  version: "1.17.3",
  date: "2026-09-02",
  added: ["Add support for v1 transactions", "Deeplinking is now supported for swap page's limit order or DCA order creation"],
  fixed: ["Failed RFQ transaction simulations are no longer shown as successful", "Ticker widgets stay on screen when space around a badge is limited", "Additional reliability and security hardening"]
}, {
  version: "1.17.2",
  date: "2026-08-29",
  added: ["Wallet balances now show in the accounts list, with the first five refreshed daily"]
}, {
  version: "1.17.1",
  date: "2026-08-24",
  added: ["Ticker widget is now live on Google AI Overview and AI Mode answers", "Ticker widgets now provide more contextual information for tokens"],
  fixed: ["Long token symbols no longer break wallet and ticker layouts", "Ticker widget bug fixes for ChatGPT, Gemini and Yahoo Finance", "Additional security hardening"]
}, {
  version: "1.17.0",
  date: "2026-08-19",
  added: ["Changelog on each release, visible in settings as well"],
  changed: ["Additional security hardening for Privy wallets"]
}, {
  version: "1.16.2",
  date: "2026-08-15",
  added: ["Ticker badges for token contract addresses, not just $cashtags"],
  fixed: ["Gemini ticker badges no longer require a page reload", "Ticker badges no longer miss tokens in streaming ChatGPT and Gemini responses", "Stablecoin popovers show major stablecoins instead of lookalike tokens"]
}, {
  version: "1.16.1",
  date: "2026-08-11",
  added: ["We now support bridging from Ethereum via Receive's Universal Deposit"],
  changed: ["Additional security hardening"],
  fixed: ["Fresh installs keep the verified-only ticker setting", "Global search settings persist through updates", "Canceled social logins can be started again"]
}, {
  version: "1.16.0",
  date: "2026-08-03",
  added: ["Off-chain message signing for dapps"]
}, {
  version: "1.15.1",
  date: "2026-07-07",
  added: ["Manage and cancel limit and DCA orders"]
}, {
  version: "1.14.0",
  date: "2026-06-24",
  added: ["NFT details and transfers", "Biometric unlock"]
}, {
  version: "1.13.0",
  date: "2026-06-05",
  added: ["Universal Deposit is now supported via Receive", "Approval previews for Jito bundles"],
  fixed: ["Jup Shield warnings no longer overflow"]
}, {
  version: "1.12.0",
  date: "2026-05-29",
  added: ["DeFi positions now provide links to token pages", "Active wallet is switched on import"],
  changed: ["Owned wallets no longer appear in address book suggestions"]
}, {
  version: "1.11.0",
  date: "2026-05-14",
  added: ["Spending limits for auto approve"],
  removed: ["In-app transaction review screen"]
}, {
  version: "1.10.6",
  date: "2026-05-06",
  added: ["Transaction details on activity tab now include a Swap again button and token links"],
  fixed: ["Long content no longer overflows the popup"]
}, {
  version: "1.10.5",
  date: "2026-04-24",
  added: ["Reference panel for tokenized stocks"]
}, {
  version: "1.10.4",
  date: "2026-04-22",
  changed: ["Ticker popovers hide suspicious tokens"],
  fixed: ["Ticker popovers no longer overflow the screen"]
}, {
  version: "1.10.3",
  date: "2026-04-11",
  added: ["Durable nonce transaction warning"],
  changed: ["Limit-order withdrawals with Ledger"]
}, {
  version: "1.10.2",
  date: "2026-04-07",
  added: ["Site mismatch warning for sign-in requests"],
  fixed: ["Similar tokens return to ticker popovers"]
}, {
  version: "1.10.1",
  date: "2026-04-02",
  added: ["Verified-only mode for the ticker widget"]
}, {
  version: "1.10.0",
  date: "2026-03-31",
  added: ["Ticker badges with prices and a swap shortcut on X, Google, ChatGPT, Claude, Gemini and Yahoo Finance"],
  fixed: ["Opera uses the popup instead of the side panel"]
}, {
  version: "1.9.0",
  date: "2026-03-06",
  added: ["Auto Earn deposits into Jupiter Lend", "SNS and SKR domain names on the send, watch and address book screens", "Toolbar icon shows when the wallet is locked", "Copy addresses from NFT pages", "Risk warnings before approving suspicious transactions"],
  changed: ["Additional Security hardening"],
  fixed: ["NFTs no longer appear among token holdings", "Balances keep loading when an RPC provider fails"]
}, {
  version: "1.8.0",
  date: "2026-01-28",
  added: ["Jup Reclaim to reclaim SOL rent from empty token accounts", "Airdrop checker"],
  fixed: ["Approval windows open even when window positioning is unavailable"]
}, {
  version: "1.7.0",
  date: "2026-01-16",
  added: ["Custom derivation paths for seed phrase imports", "All wallet accounts can connect to jup.ag", "Dapp connections open onboarding on fresh installs"],
  fixed: ["Switching home tabs scrolls them back to the top", "Brand-new wallets connect to dapps"]
}, {
  version: "1.6.0",
  date: "2025-12-23",
  added: ["Custom derivation paths for hardware wallets", "Scaled token amounts in swap and send", "Deleting the active wallet"]
}, {
  version: "1.5.0",
  date: "2025-12-10",
  added: ["Global search", "Auto approve for Orb", "BIP32 derivation paths"],
  changed: ["Ledger waits for the device to unlock and the Solana app to open"],
  fixed: ["Recipient addresses are validated in send and the address book", "The send amount is preserved when opening the address book", "Passwords can contain spaces"]
}, {
  version: "1.4.0",
  date: "2025-11-28",
  added: ["Address book for saved addresses", "Search and value filter for holdings", "Drag hints when reordering wallets", "Option to skip transaction review"],
  fixed: ["Ledger works across several tabs"]
}, {
  version: "1.3.3",
  date: "2025-11-20",
  added: ["One-step sign-and-send requests from dapps"]
}, {
  version: "1.3.2",
  date: "2025-11-19",
  added: ["Wallet names in the review screen"],
  fixed: ["Phantom-compatible dapps receive the expected public key"]
}, {
  version: "1.3.1",
  date: "2025-11-14",
  added: ["Sign in with Solana (SIWS)", "Copy address from the top navigation", "Approve several transactions at once"],
  fixed: ["Messages and transactions route correctly to the side panel", "Auto approve notifications only appear when auto approve is on"]
}, {
  version: "1.3.0",
  date: "2025-11-05",
  added: ["Phantom compatibility mode for dapps that only support Phantom", "Block explorer preference", "Auto approve for Meteora", "Copy button for truncated addresses"],
  changed: ["New settings design"],
  fixed: ["More seed phrase derivation paths are detected"]
}, {
  version: "1.2.0",
  date: "2025-10-22",
  added: ["DeFi positions tab on the home page", "Option to hide balances on the DeFi tab"],
  changed: ["New wallet management page", "Swap quotes refresh more often"],
  fixed: ["Deleting a wallet keeps the right account selected", "Sending an entire balance displays correctly", "Network fees are shown for gasless transfers"]
}, {
  version: "1.1.2",
  date: "2025-10-10",
  fixed: ["Auto-lock keeps working after the background process restarts", "NFT placeholder images keep their aspect ratio"]
}, {
  version: "1.1.0",
  date: "2025-10-08",
  added: ["First public release", "Seed phrase and private key imports", "Ledger, Trezor and Keystone hardware wallets", "Privy embedded wallets", "Swaps through Jupiter", "NFTs", "Transaction history", "Auto-lock"]
}];
