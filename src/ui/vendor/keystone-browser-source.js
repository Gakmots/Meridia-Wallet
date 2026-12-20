// The USB SDK's CBOR dependencies expect these browser equivalents of Node globals.
export { Buffer } from "buffer";
export { default as process } from "process/browser.js";
