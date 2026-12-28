import { getKeystoneDevices, KeystoneBuffer, KeystoneSolanaApp, TransportWebUSB } from "../vendor/keystone.js";
import {
  DeviceManagementKitBuilder, SignMessageVersion, SignerSolanaBuilder,
  UserInteractionRequired, isSolanaAppError, webHidTransportFactory,
} from "../vendor/ledger.js";
import { deriveKeystoneAddresses } from "./keystone-derivation.js";
import { createKeystoneWallet } from "./keystone-wallet.js";
import { ed25519 } from "../../background/vendor/key-derivation.js";
import { Encoding } from "../../shared/solana-encoding.js";
import { createLedgerWallet } from "./ledger-wallet.js";

export { UserInteractionRequired as LedgerAction };

function verifySignature(signature, message, signerAddress) {
  if (signature?.length !== 64 ||
      !ed25519.verify(new Uint8Array(signature), new Uint8Array(message), Encoding.unmarshalBase58(signerAddress))) {
    throw new Error("The device did not sign the requested transaction with this wallet’s key");
  }
}

export function createWalletDevices({ validator, transactions, checkVersions }) {
  const KeystoneWallet = createKeystoneWallet({
    transport: TransportWebUSB,
    getDevices: getKeystoneDevices,
    SolanaApp: KeystoneSolanaApp,
    deriveAddresses: (paths, progress) => deriveKeystoneAddresses(
      { transport: TransportWebUSB, SolanaApp: KeystoneSolanaApp }, paths, progress,
    ),
    // CBOR identifies Buffers by constructor, so use the one bundled with the Keystone SDK.
    toBuffer: (...input) => KeystoneBuffer.from(...input),
    validator,
    transactions,
    checkVersions,
    verifySignature,
  });

  const manager = new DeviceManagementKitBuilder().addTransport(webHidTransportFactory).build();
  const LedgerWallet = createLedgerWallet({
    manager,
    createSigner: (sessionId, clearSigning) => new SignerSolanaBuilder({
      dmk: manager, sessionId, originToken: undefined,
      ...(clearSigning === false && { disabledFeatures: ["transactionChecks", "genericClearSign"] }),
    }).build(),
    action: UserInteractionRequired,
    messageVersion: SignMessageVersion.V1,
    isDeviceError: isSolanaAppError,
    validator,
    transactions,
    checkVersions,
    verifySignature,
  });
  return { KeystoneWallet, LedgerWallet };
}
