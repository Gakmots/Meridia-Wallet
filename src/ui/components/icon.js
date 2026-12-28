// Decorative icons inherit the accessible name of their owning control.
export function iconElement(name, size = "size-5") {
  const icon = document.createElement("span");
  icon.className = `${name} ${size}`;
  icon.setAttribute("aria-hidden", "true");
  return icon;
}
