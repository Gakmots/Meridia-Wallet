import solanaApp from "@keystonehq/hw-app-sol";
import { unwrapCommonJsDefault } from "../../shared/commonjs-interop.js";

export const KeystoneSolanaApp = unwrapCommonJsDefault(solanaApp);
export { TransportWebUSB } from "@keystonehq/hw-transport-webusb";
export { Buffer as KeystoneBuffer } from "buffer";
