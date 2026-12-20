import { base58 } from "@scure/base";

const BASE64_CHUNK_SIZE = 32768;

export const Encoding = {
  marshalBase58: base58.encode,
  unmarshalBase58: base58.decode,

  marshalBase64(bytes) {
    if (!ArrayBuffer.isView(bytes) || Object.prototype.toString.call(bytes) !== "[object Uint8Array]") {
      throw new TypeError(`marshalBase64 value must be a Uint8Array, received ${typeof bytes}`);
    }
    let binary = "";
    for (let offset = 0; offset < bytes.length; offset += BASE64_CHUNK_SIZE) {
      binary += String.fromCharCode(...bytes.subarray(offset, offset + BASE64_CHUNK_SIZE));
    }
    return btoa(binary);
  },

  unmarshalBase64(value) {
    return Uint8Array.from(atob(value), character => character.charCodeAt(0));
  },
};
