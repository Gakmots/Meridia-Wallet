import { createComponent, createMemo, createSignal } from "../runtime/solid-reactivity.js";

export function createUnlockRouter({ UnlockScreen, ForgotPasswordScreen }) {
  return function UnlockRouter() {
    const [showReset, setShowReset] = createSignal(false);
    return createMemo(() => showReset()
      ? createComponent(ForgotPasswordScreen, { showUnlockView: () => setShowReset(false) })
      : createComponent(UnlockScreen, { showForgotPasswordView: () => setShowReset(true) }));
  };
}

export function createWalletRouter({ getRouter, history, Root, Route, routes }) {
  return function WalletRouter() {
    return createComponent(getRouter(), {
      root: Root,
      history,
      get children() {
        return routes.map(([getPath, Component]) => createComponent(Route, {
          get path() { return getPath(); },
          component: Component,
        }));
      },
    });
  };
}
