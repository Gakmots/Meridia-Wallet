import { createComponent, createContext, useContext } from "./solid-reactivity.js";

export function createFeatureContext(name, initialize) {
  const context = createContext();
  function Provider(props) {
    return createComponent(context.Provider, {
      value: initialize(),
      get children() { return props.children; },
    });
  }
  function useState() {
    const state = useContext(context);
    if (!state) throw new Error(`${name} must be used within its provider`);
    return state;
  }
  return [Provider, useState];
}
