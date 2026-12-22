import { getAddressCodec } from "../../shared/solana-kit.js";
import {
  Actions, CryptoKeypath, CryptoMultiAccounts, Curve, DerivationAlgorithm, KeyDerivation,
  KeyDerivationSchema, PathComponent, QRHardwareCall, QRHardwareCallType, QRHardwareCallVersion,
  StatusCode, URDecoder,
} from "../vendor/keystone.js";

const batchSize = 3;

function schemaFor(path) {
  const components = path.replace(/^m\//i, "").split("/").map(segment => {
    if (!/^\d+'?$/.test(segment)) throw new Error("Invalid Keystone derivation path");
    const index = Number.parseInt(segment, 10);
    if (index >= PathComponent.HARDENED_BIT) throw new Error("Invalid Keystone derivation index");
    return new PathComponent({ index, hardened: segment.endsWith("'") });
  });
  return new KeyDerivationSchema(new CryptoKeypath(components), Curve.ed25519, DerivationAlgorithm.slip10, "SOL");
}

async function deriveBatch(connection, paths) {
  const call = new QRHardwareCall(
    QRHardwareCallType.KeyDerivation, new KeyDerivation(paths.map(schemaFor)), "Meridia Wallet", QRHardwareCallVersion.V1,
  );
  const request = call.toUREncoder(Infinity).nextPart().toUpperCase();
  const { payload } = await connection.send(Actions.CMD_RESOLVE_UR, request);
  if (typeof payload !== "string") throw new Error("Keystone returned an invalid derivation response");
  const decoder = new URDecoder();
  decoder.receivePart(payload);
  if (!decoder.isSuccess()) throw new Error("Keystone returned an incomplete derivation response");
  const response = decoder.resultUR();
  if (response.type !== "crypto-multi-accounts") throw new Error("Unexpected Keystone derivation response");
  const accounts = CryptoMultiAccounts.fromCBOR(response.cbor);
  const fingerprint = accounts.getMasterFingerprint();
  if (fingerprint?.length !== 4) throw new Error("Keystone returned an invalid wallet fingerprint");
  const mfp = fingerprint.toString("hex");
  const addresses = new Map();
  for (const key of accounts.getKeys()) {
    const origin = key.getOrigin()?.getPath();
    const path = origin && "m/" + origin.replace(/^m\//i, "");
    if (!paths.includes(path) || addresses.has(path) || key.isPrivateKey() || key.getKey()?.length !== 32) {
      throw new Error("Keystone returned an unexpected account");
    }
    addresses.set(path, { address: getAddressCodec().decode(key.getKey()), path, mfp });
  }
  if (addresses.size !== paths.length) return null;
  return paths.map(path => addresses.get(path));
}

export async function deriveKeystoneAddresses({ transport, SolanaApp }, paths, onProgress) {
  const connection = await transport.connect({ timeout: 120_000 });
  const app = new SolanaApp(connection);
  const output = [];
  let supportsBatching = true;
  try {
    for (let index = 0; index < paths.length; index += batchSize) {
      const batch = paths.slice(index, index + batchSize);
      let accounts;
      if (supportsBatching && batch.length > 1) {
        try {
          accounts = await deriveBatch(connection, batch);
        } catch (error) {
          if (error?.transportErrorCode !== StatusCode.PRS_EXPORT_ADDRESS_INVALID_PARAMS) throw error;
        }
        supportsBatching = Boolean(accounts);
      }
      if (!accounts) {
        accounts = [];
        for (const path of batch) {
          const { address, mfp } = await app.getAddress(path);
          accounts.push({ address: getAddressCodec().decode(address), path, mfp });
        }
      }
      const fingerprint = output[0]?.mfp ?? accounts[0]?.mfp;
      if (!/^[a-f0-9]{8}$/i.test(fingerprint ?? "") || accounts.some(({ mfp }) => mfp !== fingerprint)) {
        throw new Error("The Keystone wallet changed during address discovery");
      }
      output.push(...accounts);
      onProgress?.(100 * output.length / paths.length);
    }
    return output;
  } finally {
    await connection.close().catch(() => {});
  }
}
