// Some upstream CommonJS packages wrap their default export more than once.
export function unwrapCommonJsDefault(module) {
  return module?.__esModule && Object.hasOwn(module, "default") ? module.default : module;
}

export function toCommonJsNamespace(module) {
  if (Object.hasOwn(module, "__esModule")) return module;
  const defaultExport = module.default;
  let namespace = {};
  if (typeof defaultExport === "function") {
    namespace = function CommonJsNamespace(...args) {
      return new.target
        ? Reflect.construct(defaultExport, args, new.target)
        : defaultExport.apply(this, args);
    };
    namespace.prototype = defaultExport.prototype;
  }
  Object.defineProperty(namespace, "__esModule", { value: true });
  for (const name of Object.keys(module)) {
    const descriptor = Object.getOwnPropertyDescriptor(module, name);
    Object.defineProperty(namespace, name, descriptor.get ? descriptor : {
      enumerable: true,
      get: () => module[name],
    });
  }
  return namespace;
}
