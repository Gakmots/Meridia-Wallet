// Existing router components sometimes expose Solid accessors or lists of accessors.
export function legacyView(value) {
  if (typeof value === "function") return legacyView(value());
  if (Array.isArray(value)) return value.map(legacyView);
  return typeof value === "boolean" ? null : value;
}
