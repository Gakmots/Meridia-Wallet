import { KeystoneBuffer, KeystoneSolanaApp, TransportWebUSB } from "../vendor/keystone.js";
import {
  DeviceManagementKitBuilder, SignMessageVersion, SignerSolanaBuilder,
  UserInteractionRequired, isSolanaAppError, webHidTransportFactory,
} from "../vendor/ledger.js";
import { createKeystoneWallet } from "./keystone-wallet.js";
import { createLedgerWallet } from "./ledger-wallet.js";

export { UserInteractionRequired as LedgerAction };

export function createWalletDevices({ validator, transactions, checkVersions }) {
  const KeystoneWallet = createKeystoneWallet({
    transport: TransportWebUSB,
    SolanaApp: KeystoneSolanaApp,
    // CBOR identifies Buffers by constructor, so use the one bundled with the Keystone SDK.
    toBuffer: (...input) => KeystoneBuffer.from(...input),
    validator,
    transactions,
    checkVersions,
  });

  const manager = new DeviceManagementKitBuilder().addTransport(webHidTransportFactory).build();
  const LedgerWallet = createLedgerWallet({
    manager,
    createSigner: sessionId => new SignerSolanaBuilder({ dmk: manager, sessionId, originToken: "NA" }).build(),
    action: UserInteractionRequired,
    messageVersion: SignMessageVersion.V1,
    isDeviceError: isSolanaAppError,
    validator,
    transactions,
    checkVersions,
  });
  return { KeystoneWallet, LedgerWallet };
}
