import { spread, template } from "../runtime/wallet-dom.js";

export function createSvgIcon(markup) {
  const clone = template(markup);
  return function SvgIcon(props) {
    const icon = clone();
    spread(icon, props, true, true);
    return icon;
  };
}
