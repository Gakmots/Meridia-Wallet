import {
  getBase16Decoder, getBase16Encoder, getBase58Decoder, getBase58Encoder, getBase64Encoder,
} from "./solana-kit.js";

const BASE64_CHUNK_SIZE = 32768;

export class Encoding {
  static unmarshalBase64(value) {
    return getBase64Encoder().encode(value);
  }

  static marshalBase64(bytes) {
    if (!ArrayBuffer.isView(bytes) || Object.prototype.toString.call(bytes) !== "[object Uint8Array]") {
      throw new TypeError(`marshalBase64 value must be a Uint8Array, received ${typeof bytes}`);
    }
    let binary = "";
    for (let offset = 0; offset < bytes.length; offset += BASE64_CHUNK_SIZE) {
      binary += String.fromCharCode(...bytes.subarray(offset, offset + BASE64_CHUNK_SIZE));
    }
    return btoa(binary);
  }

  static unmarshalBase58(value) {
    return getBase58Encoder().encode(value);
  }

  static marshalBase58(bytes) {
    return getBase58Decoder().decode(bytes);
  }

  static unmarshalHex(value) {
    return getBase16Encoder().encode(value);
  }

  static marshalHex(bytes) {
    return getBase16Decoder().decode(bytes);
  }
}
