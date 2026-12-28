// Public background API. Domain modules call one another through explicit imports.
import * as accountImport from "./account-import.js";
import * as walletAccess from "./wallet-access.js";
import * as signingPolicy from "./signing-policy.js";
import * as automaticApproval from "./automatic-approval.js";
import * as walletSession from "./wallet-session.js";
import * as siteConnections from "./site-connections.js";
import * as transactionSigning from "./transaction-signing.js";
import * as messageSigning from "./message-signing.js";
import * as walletPreferences from "./wallet-preferences.js";
import * as contacts from "./contacts.js";
import * as searchPreferences from "./search-preferences.js";
import * as orderCredentials from "./order-credentials.js";
import * as autoEarn from "./auto-earn.js";
import * as walletCache from "./wallet-cache.js";
import * as deviceRequests from "./device-requests.js";
import * as notifications from "./notifications.js";

export const WalletService = Object.freeze({
  ...accountImport,
  ...walletAccess,
  ...signingPolicy,
  ...automaticApproval,
  ...walletSession,
  ...siteConnections,
  ...transactionSigning,
  ...messageSigning,
  ...walletPreferences,
  ...contacts,
  ...searchPreferences,
  ...orderCredentials,
  ...autoEarn,
  ...walletCache,
  ...deviceRequests,
  ...notifications,
});
