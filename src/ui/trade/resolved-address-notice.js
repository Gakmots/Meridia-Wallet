import { ShortAddress } from "../components/short-address.js";
import { className, createComponent, createRenderEffect, insert, template } from "../extension-messenger.js";
import { mergeClasses } from "../vendor/classes.js";

const resolvedAddressLayout = template('<div><div class="i-tabler:check size-4 shrink-0"></div><div class="flex flex-wrap items-baseline gap-x-1"><span>This domain resolves to');

const ResolvedAddress = props => (() => {
    var notice = resolvedAddressLayout(),
      icon = notice.firstChild,
      addressDetails = icon.nextSibling;

    insert(addressDetails, createComponent(ShortAddress, {
      get address() {
        return props.address;
      },
      class: "border-b border-dashed border-zinc-500 whitespace-nowrap"
    }), null);
    createRenderEffect(() => className(notice, mergeClasses("flex items-center gap-1 rounded-xl bg-green-900/15 px-4 py-3 text-sm text-green-400 ring-1 ring-green-800", props.class)));
    return notice;
  })();

export { ResolvedAddress };
