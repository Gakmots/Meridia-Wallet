import { QrCode } from "../components/qr-code.js";
import { insert, template } from "../runtime/wallet-dom.js";
import { Show, createComponent } from "../runtime/solid-reactivity.js";

const qrFrame = template('<div class="flex items-center justify-center"><div class="flex size-64 items-center justify-center rounded-2xl bg-zinc-800"></div></div>');
const spinner = template('<div class="i-tabler:loader-2 size-12 animate-spin text-zinc-300"></div>');
const directions = template('<div class="mt-4 text-center leading-tight text-zinc-400"><p>On Jupiter Mobile, tap on</p><p><span class="font-medium text-zinc-300">Your Wallet</span> ➙ <span class="font-medium text-zinc-300">Settings</span> ➙ <span class="font-medium text-zinc-300">Jupiter Sync</span></p><p>and select <span class="font-medium text-zinc-300"></span></p></div>');

export function SyncQr({ readPayload, direction }) {
  const frame = qrFrame();
  insert(frame.firstElementChild, createComponent(Show, {
    get when() { return readPayload(); },
    get fallback() { return spinner(); },
    children: payload => createComponent(QrCode, {
      class: "size-full rounded-2xl bg-zinc-50 fill-zinc-950 p-4",
      get payload() { return payload(); },
      ecc: "low",
    }),
  }));
  const instructions = directions();
  instructions.lastElementChild.lastElementChild.textContent = direction;
  return [frame, instructions];
}
