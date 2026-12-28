// Some upstream CommonJS packages wrap their default export more than once.
export function unwrapCommonJsDefault(module) {
  return module?.__esModule && Object.hasOwn(module, "default") ? module.default : module;
}
