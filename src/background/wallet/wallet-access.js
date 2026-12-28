import { WalletState } from "../runtime/extension-and-solana.js";
import { extensionBrowser } from "../runtime/browser.js";
import { WalletSettings } from "./setup.js";
import { AddressFlaggedError } from "./address-flagged-error.js";
import { WalletRoute } from "../../shared/wallet-routes.js";
import { isExtensionUrl, parseHostname } from "../services/site-policy.js";
import { AddressScreening } from "../services/address-screening.js";
import { ApprovalWindowManager, EncryptedAccountStore, WalletEncryption } from "./account-and-request-state.js";
import { ConnectedSites, JUPITER_ORIGIN } from "./settings-and-request-policy.js";
import { walletMutationMutex } from "./operation-state.js";

export async function assertIsInitialised() {
  const { state } = await getWalletState({});
  if (state === WalletState.CLEAN) throw new Error("A wallet must be created or imported first");
}

export async function assertIsUnlocked() {
  const { state } = await getWalletState({});
  if (state !== WalletState.UNLOCKED) throw new Error("unauthorized");
}

export async function assertIsConnectedOrigin(origin) {
  if (origin === new URL(extensionBrowser.runtime.getURL("")).origin) return;
  const hostname = parseHostname(origin);
  if (!hostname) throw new Error(`Invalid origin: ${origin}`);
  if (!(await ConnectedSites.validate(hostname))) throw new Error(`Wallet is not connected to ${origin}`);
}

export async function isSelectedSigner(address) {
  const [{ accounts }, { selectedAccountIdx }] = await Promise.all([listAccounts(), WalletSettings.get()]);
  return address === accounts[selectedAccountIdx]?.address;
}

export async function assertCanSignForAccount(origin, signerAddress) {
  const extensionOrigin = new URL(extensionBrowser.runtime.getURL("")).origin;
  if (origin === extensionOrigin || origin === JUPITER_ORIGIN) return;
  if (!await isSelectedSigner(signerAddress)) throw new Error("The requested signer is not the selected account");
}

export async function assertSignerNotFlagged(origin, screening) {
  const flaggedAddress = await screening;
  if (!flaggedAddress) return;
  if (isExtensionUrl(origin)) throw new AddressFlaggedError(flaggedAddress);
  await ApprovalWindowManager.promptForUserApproval({
    requestId: crypto.randomUUID(),
    origin,
    path: WalletRoute.APPROVE_BLOCKED(flaggedAddress),
  });
  throw new Error("unauthorized");
}

export async function assertNotFlagged(addresses) {
  const flaggedAddress = await AddressScreening.screen(addresses);
  if (flaggedAddress) throw new AddressFlaggedError(flaggedAddress);
}

export async function getWalletState(_request) {
  if (await WalletEncryption.get()) return { state: WalletState.UNLOCKED };
  const accounts = await EncryptedAccountStore.list();
  return { state: accounts.length ? WalletState.LOCKED : WalletState.CLEAN };
}

export function toWalletStandardAccount(account, disableHardwareSignMessage) {
  const {
    address,
    label
  } = account;
  switch (account.type) {
    case "ledger":
    case "trezor":
      return {
        address,
        label,
        ...(disableHardwareSignMessage && {
          supportsSignMessage: false
        }),
        supportsSignOffchainMessage: true
      };
    case "standalone":
    case "mnemonic":
      return {
        address,
        label,
        supportsSignOffchainMessage: true
      };
    case "keystone":
    case "readonly":
      return {
        address,
        label
      };
  }
}

export async function listAccounts() {
  const accounts = await EncryptedAccountStore.list();
  return {
    accounts: accounts.map(({ type, label, address, mfp, requiresPassphrase }) => ({
      type, label, address,
      ...(type === "mnemonic" && { mfp, ...(requiresPassphrase && { requiresPassphrase: true }) }),
    })),
  };
}

export async function getAccounts(_request) {
  return walletMutationMutex.runExclusive(async () => {
    const [{ accounts }, { selectedAccountIdx }] = await Promise.all([listAccounts(), WalletSettings.get()]);
    return { accounts, selectedAddress: accounts[selectedAccountIdx]?.address };
  });
}
