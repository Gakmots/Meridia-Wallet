// Shared rendering, encoding, and extension APIs.
export {
  WebAuthnPrf,
} from "./webauthn-prf.js";
import "./runtime/module-preload.js";
export {
  Show,
  createSignal,
  useContext,
  createContext,
  runWithOwner,
  createMemo,
  getOwner,
  untrack,
  createRenderEffect,
  on,
  Match,
  Switch,
  Index,
  ErrorBoundary,
  createSelector,
  startTransition,
  batch,
  resetErrorBoundaries,
  children,
  mergeProps,
  createRoot,
  onCleanup,
  splitProps,
  $PROXY,
  $TRACK,
  getListener,
  createResource,
  createComputed,
  createEffect,
  createUniqueId,
  For,
  createComponent,
  onMount,
  on as onDependencies,
} from "./runtime/solid-reactivity.js";
export {
  setAttribute,
  style,
  addEventListener,
  isServer,
  memo,
  delegateEvents,
  spread,
  Dynamic,
  Portal,
  className,
  use,
  classList,
  insert,
  template,
} from "./runtime/wallet-dom.js";
export { Encoding } from "./runtime/codecs.js";
export {
  isOpera,
  browserGlobal,
  isFirefox,
} from "../shared/browser-environment.js";
export {
  unwrapCommonJsDefault,
  toCommonJsNamespace,
} from "../shared/commonjs-interop.js";
export {
  extensionMessenger,
} from "./runtime/extension-transport.js";
