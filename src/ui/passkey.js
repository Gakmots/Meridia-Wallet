import { encodeBase64 } from "../shared/passkey-prf.js";
import { extensionMessenger } from "./runtime/extension-transport.js";
import { WebAuthnPrf } from "./webauthn-prf.js";

const root = document.getElementById("root");
const panel = document.createElement("div");
panel.className = "space-y-4 p-6 text-center";

const icon = document.createElement("div");
icon.className = "i-tabler:fingerprint text-primary-200 mx-auto size-12";
const status = document.createElement("div");
status.className = "text-zinc-300";
status.textContent = "Waiting for biometrics...";
panel.append(icon, status);
root.append(panel);

const requestId = new URLSearchParams(window.location.search).get("requestId") ?? "";

function sendResult(result) {
  return extensionMessenger.sendMessage("passkeyPopupResult", { requestId, ...result });
}

async function registerPasskey() {
  if (!requestId) {
    await sendResult({ success: false, error: "Missing passkey parameters" });
    return;
  }

  try {
    const credential = await WebAuthnPrf.register(step => {
      status.textContent = step === "registering" ? "Registering..." : "Verifying...";
    });
    try {
      await sendResult({
        success: true,
        credentialId: credential.credentialId,
        kdfSalt: credential.kdfSalt,
        prfOutput: encodeBase64(credential.secret),
      });
    } finally {
      credential.secret.fill(0);
    }
  } catch (error) {
    console.error("Biometric prompt failed", error);
    const message = error instanceof Error ? error.message : "Biometric prompt failed";
    status.className = "text-sm text-red-400";
    status.textContent = message;
    await sendResult({ success: false, error: message, cancelled: WebAuthnPrf.isCancellation(error) });
  }
}

void registerPasskey();
