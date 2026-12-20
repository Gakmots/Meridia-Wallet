import { Encoding } from "../runtime/extension-and-solana.js";

function decodePrivateKey(input) {
  let privateKey;
  try {
    const values = JSON.parse(input.startsWith("[") && input.endsWith("]") ? input : `[${input}]`);
    if (Array.isArray(values) && values.every(value => typeof value === "number" && value >= 0 && value <= 255)) {
      const bytes = new Uint8Array(values);
      if (bytes.length === 32 || bytes.length === 64) privateKey = bytes;
    }
  } catch {}
  try { privateKey ??= Encoding.unmarshalHex(input); } catch {}
  try { privateKey ??= Encoding.unmarshalBase58(input); } catch {}
  try { privateKey ??= Encoding.unmarshalBase64(input); } catch {}
  if (privateKey?.length === 32 || privateKey?.length === 64) return privateKey.slice(0, 32);
}

export function formatPrivateKey64Bytes(privateKey, address) {
  const bytes = typeof privateKey === "string" ? decodePrivateKey(privateKey) : privateKey;
  if (bytes?.length !== 32) throw new Error("Invalid private key");
  return Encoding.marshalBase64(new Uint8Array([...bytes, ...Encoding.unmarshalBase58(address)]));
}
