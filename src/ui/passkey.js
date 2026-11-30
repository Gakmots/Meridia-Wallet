// Recovered from the supplied extension build. See README.md.
import { r as f, c as o, a, o as y, P as c, J as w, t as i, i as n, S as h, E as x } from "./extension-messenger.js";
var v = i('<div class="text-sm text-red-400">'),
  S = i('<div class="space-y-4 p-6 text-center"><div class="i-tabler:fingerprint text-primary-200 mx-auto size-12">'),
  k = i("<div class=text-zinc-300>");
const PasskeyRegistrationPopup = () => {
  const [l, u] = a("pending"),
    [d, p] = a("Waiting for biometrics..."),
    [m, g] = a(""),
    t = new URLSearchParams(window.location.search).get("requestId") ?? "";
  async function r(e) {
    await x.sendMessage("passkeyPopupResult", e);
  }
  return y(async () => {
    if (!t) {
      await r({
        requestId: t,
        success: !1,
        error: "Missing passkey parameters"
      });
      return;
    }
    try {
      const e = await c.register(s => {
        p(s === "registering" ? "Registering..." : "Verifying...");
      });
      try {
        await r({
          requestId: t,
          success: !0,
          credentialId: e.credentialId,
          kdfSalt: e.kdfSalt,
          prfOutput: w.marshalBase64(e.secret)
        });
      } finally {
        e.secret.fill(0);
      }
    } catch (e) {
      console.error("Biometric prompt failed", e);
      const s = e instanceof Error ? e.message : "Biometric prompt failed";
      g(s), u("error"), await r({
        requestId: t,
        success: !1,
        error: s,
        cancelled: c.isCancellation(e)
      });
    }
  }), (() => {
    var e = S();
    return e.firstChild, n(e, o(h, {
      get when() {
        return l() === "error";
      },
      get fallback() {
        return (() => {
          var s = k();
          return n(s, d), s;
        })();
      },
      get children() {
        var s = v();
        return n(s, m), s;
      }
    }), null), e;
  })();
};
f(() => o(PasskeyRegistrationPopup, {}), document.getElementById("root"));
