import "../vendor/web-awesome.js";
import { KeystoneWallet, LedgerWallet } from "../runtime/wallet-devices.js";

const device = new URLSearchParams(location.search).get("device");
const button = document.getElementById("connect");
const status = document.getElementById("status");
const instructions = document.getElementById("instructions");

if (device === "ledger" || device === "keystone") {
  const ledger = device === "ledger";
  const wallet = ledger ? LedgerWallet : KeystoneWallet;
  document.getElementById("title").textContent = ledger ? "Reconnect Ledger" : "Reconnect Keystone";
  instructions.textContent = ledger
    ? "Connect and unlock your Ledger, then open the Solana app."
    : "Connect and unlock your Keystone and keep it on its home screen.";
  button.disabled = false;
  button.addEventListener("click", async () => {
    button.disabled = true;
    status.textContent = "Waiting for device access…";
    try {
      await wallet.pairDevice();
      status.textContent = "Device access granted. Return to Meridia Wallet and select Retry.";
    } catch (error) {
      status.textContent = ledger ? wallet.extractErrorMessage(error) : error?.message ?? "Could not connect to Keystone.";
    } finally {
      button.disabled = false;
    }
  });
} else {
  status.textContent = "Open this page from a Ledger or Keystone approval.";
}
