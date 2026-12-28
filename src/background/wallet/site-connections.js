import { WalletState } from "../runtime/extension-and-solana.js";
import { extensionBrowser } from "../runtime/browser.js";
import { WalletSettings } from "./setup.js";
import { WalletRoute } from "../../shared/wallet-routes.js";
import { isJupiterHost, parseHostname } from "../services/site-policy.js";
import { AddressScreening } from "../services/address-screening.js";
import { ApprovalWindowManager } from "./account-and-request-state.js";
import { AutoApproveSessions, ConnectedSites } from "./settings-and-request-policy.js";
import { shouldAutoConnect } from "./automatic-approval.js";
import {
  assertSignerNotFlagged, getAccounts, getWalletState, listAccounts, toWalletStandardAccount,
} from "./wallet-access.js";

export async function connect(request, sender) {
  const { state } = await getWalletState({});
  const hostname = parseHostname(request.origin);
  const disableHardwareSignMessage = isJupiterHost(hostname);
  if (state === WalletState.CLEAN) {
    if (!request.silent) {
      await extensionBrowser.tabs.create({ url: `popup.html#${WalletRoute.ONBOARD}`, active: true });
    }
    return { accounts: [] };
  }
  const alreadyConnected = await ConnectedSites.validate(hostname ?? "") && sender.frameId === 0;
  if (!alreadyConnected && request.silent) return { accounts: [] };
  let approvedAddress;
  if (!alreadyConnected && !shouldAutoConnect(request.origin, sender)) {
    const { selectedAddress } = await getAccounts({});
    if (!selectedAddress) throw new Error("No wallet selected");
    const { isApproved, address } = await ApprovalWindowManager.promptForUserApproval({
      requestId: crypto.randomUUID(),
      origin: request.origin,
      path: WalletRoute.APPROVE_CONNECT,
      account: selectedAddress,
    });
    if (!isApproved || !address) throw new Error("User rejected the connection");
    approvedAddress = address;
  }
  const [{ accounts }, { selectedAccountIdx }] = await Promise.all([listAccounts(), WalletSettings.get()]);
  const standardAccounts = accounts.map(account => toWalletStandardAccount(account, disableHardwareSignMessage));
  const selectedAccount = standardAccounts[selectedAccountIdx];
  if (!selectedAccount || approvedAddress && approvedAddress !== selectedAccount.address) {
    throw new Error("The selected wallet changed. Review the connection again.");
  }
  const screening = AddressScreening.screen([selectedAccount.address]);
  if (!request.silent) {
    await assertSignerNotFlagged(request.origin, screening);
  } else if (await screening) {
    return { accounts: [] };
  }
  await ConnectedSites.append(hostname ?? "");
  const additionalAccounts = hostname === "jup.ag"
    ? standardAccounts.filter(account => account.address !== selectedAccount.address)
    : [];
  return { accounts: [selectedAccount, ...additionalAccounts] };
}

export async function disconnect(_request) {
  return {};
}

export async function getConnectedApps(_request) {
  return {
    domains: await ConnectedSites.list()
  };
}

export async function removeConnectedApps(request) {
  if (request.domains === "__ALL__") await ConnectedSites.reset();
  else await ConnectedSites.delete(request.domains);
  await AutoApproveSessions.clear();
  return {};
}
