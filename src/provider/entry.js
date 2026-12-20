import { registerWallet } from "@wallet-standard/wallet";
import { ProviderMessenger } from "./provider-messenger.js";
import { SolanaWallet } from "./wallet-standard.js";
import { installPhantomAdapter } from "./phantom-compatibility.js";

async function startProvider() {
  ProviderMessenger.init();
  const wallet = new SolanaWallet();
  registerWallet(wallet);
  installPhantomAdapter(wallet);
}

globalThis.injected = startProvider();
