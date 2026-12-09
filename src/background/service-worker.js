// Recovered from the supplied extension build. See README.md.
import { authorizeWalletRequest, assertImportableAccount } from "./wallet-policy.js";
import { PasswordCipher } from "./vault-cipher.js";
import { PassphraseSession } from "./passphrase-session.js";
import { PassphrasePopup } from "./passphrase-popup.js";
import { PASSPHRASE_MISMATCH, PASSPHRASE_REQUIRED, SigningPassphraseError } from "../shared/signing-passphrase.js";
import { deriveMnemonicSeed, normalizeMnemonic, normalizePassphrase } from "../shared/bip39.js";
import { decodeCredentialId, derivePasskeyWrappingKey } from "../shared/passkey-prf.js";
import { createJupiterTelemetry, createTelemetryReporter } from "../shared/jupiter-telemetry.js";
var background = function () {
  "use strict";

  function th(t) {
    return t == null || typeof t == "function" ? {
      main: t
    } : t;
  }
  const browserApi = globalThis.browser?.runtime?.id ? globalThis.browser : globalThis.chrome,
    $ = browserApi; /*! noble-ed25519 - MIT License (c) 2019 Paul Miller (paulmillr.com) */
  const da = Object.freeze({
      p: 0x7fffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffedn,
      n: 0x1000000000000000000000000000000014def9dea2f79cd65812631a5cf5d3edn,
      h: 8n,
      a: 0x7fffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffecn,
      d: 0x52036cee2b6ffe738cc740797779e89800700a4d4141d8ab75eb4dca135978a3n,
      Gx: 0x216936d3cd6e53fec0a4e231fdd6dc5c692cc7609525a7b2c9562d608f25d51an,
      Gy: 0x6666666666666666666666666666666666666666666666666666666666666658n
    }),
    {
      p: er,
      n: tr,
      Gx: ha,
      Gy: fa,
      a: Ms,
      d: Ps,
      h: nh
    } = da,
    je = 32,
    rh = (...t) => {
      "captureStackTrace" in Error && typeof Error.captureStackTrace == "function" && Error.captureStackTrace(...t);
    },
    we = (t = "") => {
      const e = new Error(t);
      throw rh(e, we), e;
    },
    sh = t => typeof t == "bigint",
    ih = t => typeof t == "string",
    oh = t => t instanceof Uint8Array || ArrayBuffer.isView(t) && t.constructor.name === "Uint8Array" && "BYTES_PER_ELEMENT" in t && t.BYTES_PER_ELEMENT === 1,
    Re = (t, e, n = "") => {
      const r = oh(t),
        s = t?.length,
        i = e !== void 0;
      if (!r || i && s !== e) {
        const o = n && `"${n}" `,
          a = i ? ` of length ${e}` : "",
          c = r ? `length=${s}` : `type=${typeof t}`,
          l = o + "expected Uint8Array" + a + ", got " + c;
        throw r ? new RangeError(l) : new TypeError(l);
      }
      return t;
    },
    nr = t => new Uint8Array(t),
    Bs = t => Uint8Array.from(t),
    ga = (t, e) => t.toString(16).padStart(e, "0"),
    pa = t => Array.from(Re(t)).map(e => ga(e, 2)).join(""),
    rt = {
      _0: 48,
      _9: 57,
      A: 65,
      F: 70,
      a: 97,
      f: 102
    },
    ma = t => {
      if (t >= rt._0 && t <= rt._9) return t - rt._0;
      if (t >= rt.A && t <= rt.F) return t - (rt.A - 10);
      if (t >= rt.a && t <= rt.f) return t - (rt.a - 10);
    },
    wa = t => {
      const e = "hex invalid";
      if (!ih(t)) return we(e);
      const n = t.length,
        r = n / 2;
      if (n % 2) return we(e);
      const s = nr(r);
      for (let i = 0, o = 0; i < r; i++, o += 2) {
        const a = ma(t.charCodeAt(o)),
          c = ma(t.charCodeAt(o + 1));
        if (a === void 0 || c === void 0) return we(e);
        s[i] = a * 16 + c;
      }
      return s;
    },
    ya = () => globalThis?.crypto,
    ah = () => ya()?.subtle ?? we("crypto.subtle must be defined, consider polyfill"),
    rn = (...t) => {
      let e = 0;
      for (const s of t) e += Re(s).length;
      const n = nr(e);
      let r = 0;
      return t.forEach(s => {
        n.set(s, r), r += s.length;
      }), n;
    },
    ch = (t = je) => ya().getRandomValues(nr(t)),
    rr = BigInt,
    Dt = (t, e, n, r = "bad number: out of range") => {
      if (!sh(t)) throw new TypeError(r);
      if (e <= t && t < n) return t;
      throw new RangeError(r);
    },
    re = (t, e = er) => {
      const n = t % e;
      return n >= 0n ? n : e + n;
    },
    ba = (1n << 255n) - 1n,
    D = t => {
      t < 0n && we("negative coordinate");
      let e = (t >> 255n) * 19n + (t & ba);
      return e = (e >> 255n) * 19n + (e & ba), e % er;
    },
    va = t => re(t, tr),
    lh = (t, e) => {
      (t === 0n || e <= 0n) && we("no inverse n=" + t + " mod=" + e);
      let n = re(t, e),
        r = e,
        s = 0n,
        i = 1n;
      for (; n !== 0n;) {
        const o = r / n,
          a = r % n,
          c = s - i * o;
        r = n, n = a, s = i, i = c;
      }
      return r === 1n ? re(s, e) : we("no inverse");
    },
    Ea = t => {
      const e = bh[t];
      return typeof e != "function" && we("hashes." + t + " not set"), e;
    },
    Aa = t => Re(t, 64, "digest"),
    Ls = t => t instanceof Ut ? t : we("Point expected"),
    Ds = 2n ** 256n;
  let Ut = class nn {
    static BASE;
    static ZERO;
    X;
    Y;
    Z;
    T;
    constructor(e, n, r, s) {
      const i = Ds;
      this.X = Dt(e, 0n, i), this.Y = Dt(n, 0n, i), this.Z = Dt(r, 1n, i), this.T = Dt(s, 0n, i), Object.freeze(this);
    }
    static CURVE() {
      return da;
    }
    static fromAffine(e) {
      return new nn(e.x, e.y, 1n, D(e.x * e.y));
    }
    static fromBytes(e, n = !1) {
      const r = Ps,
        s = Bs(Re(e, je)),
        i = e[31];
      s[31] = i & -129;
      const o = Us(s);
      Dt(o, 0n, n ? Ds : er);
      const c = D(o * o),
        l = re(c - 1n),
        u = D(r * c + 1n);
      let {
        isValid: d,
        value: h
      } = dh(l, u);
      d || we("bad point: y not sqrt");
      const f = (h & 1n) === 1n,
        p = (i & 128) !== 0;
      return !n && h === 0n && p && we("bad point: x==0, isLastByteOdd"), p !== f && (h = re(-h)), new nn(h, o, 1n, D(h * o));
    }
    static fromHex(e, n) {
      return nn.fromBytes(wa(e), n);
    }
    get x() {
      return this.toAffine().x;
    }
    get y() {
      return this.toAffine().y;
    }
    assertValidity() {
      const e = Ms,
        n = Ps,
        r = this;
      if (r.is0()) return we("bad point: ZERO");
      const {
          X: s,
          Y: i,
          Z: o,
          T: a
        } = r,
        c = D(s * s),
        l = D(i * i),
        u = D(o * o),
        d = D(u * u),
        h = D(c * e),
        f = D(u * (h + l)),
        p = re(d + D(n * D(c * l)));
      if (f !== p) return we("bad point: equation left != right (1)");
      const y = D(s * i),
        g = D(o * a);
      return y !== g ? we("bad point: equation left != right (2)") : this;
    }
    equals(e) {
      const {
          X: n,
          Y: r,
          Z: s
        } = this,
        {
          X: i,
          Y: o,
          Z: a
        } = Ls(e),
        c = D(n * a),
        l = D(i * s),
        u = D(r * a),
        d = D(o * s);
      return c === l && u === d;
    }
    is0() {
      return this.equals($t);
    }
    negate() {
      return new nn(re(-this.X), this.Y, this.Z, re(-this.T));
    }
    double() {
      const {
          X: e,
          Y: n,
          Z: r
        } = this,
        s = Ms,
        i = D(e * e),
        o = D(n * n),
        a = D(2n * r * r),
        c = D(s * i),
        l = re(e + n),
        u = re(D(l * l) - i - o),
        d = re(c + o),
        h = re(d - a),
        f = re(c - o),
        p = D(u * h),
        y = D(d * f),
        g = D(u * f),
        b = D(h * d);
      return new nn(p, y, b, g);
    }
    add(e) {
      const {
          X: n,
          Y: r,
          Z: s,
          T: i
        } = this,
        {
          X: o,
          Y: a,
          Z: c,
          T: l
        } = Ls(e),
        u = Ms,
        d = Ps,
        h = D(n * o),
        f = D(r * a),
        p = D(D(i * d) * l),
        y = D(s * c),
        g = re(D(re(n + r) * re(o + a)) - h - f),
        b = re(y - p),
        A = re(y + p),
        x = re(f - D(u * h)),
        E = D(g * b),
        m = D(A * x),
        w = D(g * x),
        v = D(b * A);
      return new nn(E, m, v, w);
    }
    subtract(e) {
      return this.add(Ls(e).negate());
    }
    multiply(e, n = !0) {
      if (!n && e === 0n || (Dt(e, 1n, tr), !n && this.is0())) return $t;
      if (e === 1n) return this;
      if (this.equals(mt)) return Ah(e).p;
      let r = $t,
        s = mt;
      for (let i = this; e > 0n; i = i.double(), e >>= 1n) e & 1n ? r = r.add(i) : n && (s = s.add(i));
      return r;
    }
    multiplyUnsafe(e) {
      return this.multiply(e, !1);
    }
    toAffine() {
      const {
        X: e,
        Y: n,
        Z: r
      } = this;
      if (this.equals($t)) return {
        x: 0n,
        y: 1n
      };
      const s = lh(r, er);
      D(r * s) !== 1n && we("invalid inverse");
      const i = D(e * s),
        o = D(n * s);
      return {
        x: i,
        y: o
      };
    }
    toBytes() {
      const {
          x: e,
          y: n
        } = this.toAffine(),
        r = Sa(n);
      return r[31] |= e & 1n ? 128 : 0, r;
    }
    toHex() {
      return pa(this.toBytes());
    }
    clearCofactor() {
      return this.multiply(rr(nh), !1);
    }
    isSmallOrder() {
      return this.clearCofactor().is0();
    }
    isTorsionFree() {
      let e = this.multiply(tr / 2n, !1).double();
      return tr % 2n && (e = e.add(this)), e.is0();
    }
  };
  const mt = new Ut(ha, fa, 1n, re(ha * fa)),
    $t = new Ut(0n, 1n, 1n, 0n);
  Ut.BASE = mt, Ut.ZERO = $t;
  const Sa = t => wa(ga(Dt(t, 0n, Ds), 64)).reverse(),
    Us = t => rr("0x" + pa(Bs(Re(t)).reverse())),
    He = (t, e) => {
      let n = t;
      for (; e-- > 0n;) n = D(n * n);
      return n;
    },
    uh = t => {
      const e = D(t * t),
        n = D(e * t),
        r = D(He(n, 2n) * n),
        s = D(He(r, 1n) * t),
        i = D(He(s, 5n) * s),
        o = D(He(i, 10n) * i),
        a = D(He(o, 20n) * o),
        c = D(He(a, 40n) * a),
        l = D(He(c, 80n) * c),
        u = D(He(l, 80n) * c),
        d = D(He(u, 10n) * i);
      return {
        pow_p_5_8: D(He(d, 2n) * t),
        b2: n
      };
    },
    _a = 0x2b8324804fc1df0b2b4d00993dfbd7a72f431806ad2fe478c4ee1b274a0ea0b0n,
    dh = (t, e) => {
      const n = D(e * D(e * e)),
        r = D(D(n * n) * e),
        s = uh(D(t * r)).pow_p_5_8;
      let i = D(t * D(n * s));
      const o = D(e * D(i * i)),
        a = i,
        c = D(i * _a),
        l = o === t,
        u = o === re(-t),
        d = o === re(-t * _a);
      return l && (i = a), (u || d) && (i = c), (re(i) & 1n) === 1n && (i = re(-i)), {
        isValid: l || u,
        value: i
      };
    },
    sr = t => va(Us(t)),
    $s = (...t) => Promise.resolve(Ea("sha512Async")(rn(...t))).then(Aa),
    hh = (...t) => Aa(Ea("sha512")(rn(...t))),
    xa = t => {
      const e = Bs(t),
        n = e.slice(0, 32);
      n[0] &= 248, n[31] &= 127, n[31] |= 64;
      const r = e.slice(32, 64),
        s = sr(n),
        i = mt.multiply(s),
        o = i.toBytes();
      return {
        head: n,
        prefix: r,
        scalar: s,
        point: i,
        pointBytes: o
      };
    },
    zs = t => $s(Re(t, je)).then(xa),
    fh = t => xa(hh(Re(t, je))),
    gh = t => zs(t).then(e => e.pointBytes),
    Ia = t => $s(t.hashable).then(t.finish),
    ph = (t, e, n) => {
      const {
          pointBytes: r,
          scalar: s
        } = t,
        i = sr(e),
        o = mt.multiply(i).toBytes();
      return {
        hashable: rn(o, r, n),
        finish: l => {
          const u = va(i + sr(l) * s);
          return Re(rn(o, Sa(u)), 64);
        }
      };
    },
    mh = async (t, e) => {
      const n = Re(t),
        r = await zs(e),
        s = await $s(r.prefix, n);
      return Ia(ph(r, s, n));
    },
    Ta = {
      zip215: !0
    },
    wh = (t, e, n, r = Ta) => {
      t = Re(t, 64), e = Re(e), n = Re(n, je);
      const {
          zip215: s = !0
        } = r,
        i = t.subarray(0, je),
        o = Us(t.subarray(je, je * 2));
      let a,
        c,
        l,
        u = Uint8Array.of(),
        d = !1;
      try {
        a = Ut.fromBytes(n, s), c = Ut.fromBytes(i, s), l = mt.multiply(o, !1), u = rn(i, n, e), d = !0;
      } catch {}
      return {
        hashable: u,
        finish: f => {
          if (!d || !s && a.isSmallOrder()) return !1;
          const p = sr(f);
          return c.add(a.multiply(p, !1)).subtract(l).clearCofactor().is0();
        }
      };
    },
    yh = async (t, e, n, r = Ta) => Ia(wh(t, e, n, r)),
    bh = {
      sha512Async: async t => {
        const e = ah(),
          n = rn(t);
        return nr(await e.digest("SHA-512", n.buffer));
      },
      sha512: void 0
    },
    vh = Object.freeze({
      getExtendedPublicKeyAsync: zs,
      getExtendedPublicKey: fh,
      randomSecretKey: t => (t = t === void 0 ? ch(je) : t, Re(t, je))
    }),
    ir = 8,
    ka = Math.ceil(256 / ir) + 1,
    Fs = 2 ** (ir - 1),
    Eh = () => {
      const t = [];
      let e = mt,
        n = e;
      for (let r = 0; r < ka; r++) {
        n = e, t.push(n);
        for (let s = 1; s < Fs; s++) n = n.add(e), t.push(n);
        e = n.double();
      }
      return t;
    };
  let Ca;
  const Oa = (t, e) => {
      const n = e.negate();
      return t ? n : e;
    },
    Ah = t => {
      const e = Ca || (Ca = Eh());
      let n = $t,
        r = mt;
      const s = 2 ** ir,
        i = s,
        o = rr(s - 1),
        a = rr(ir);
      for (let c = 0; c < ka; c++) {
        let l = Number(t & o);
        t >>= a, l > Fs && (l -= i, t += 1n);
        const u = c * Fs,
          d = u,
          h = u + Math.abs(l) - 1,
          f = c % 2 !== 0,
          p = l < 0;
        l === 0 ? r = r.add(Oa(f, e[d])) : n = n.add(Oa(p, e[h]));
      }
      return t !== 0n && we("invalid wnaf"), {
        p: n,
        f: r
      };
    };
  var Ra = new Set(["decrypt", "deriveBits", "deriveKey", "encrypt", "unwrapKey", "wrapKey"]),
    or = [48, 46, 2, 1, 0, 48, 5, 6, 3, 43, 101, 112, 4, 34, 4, 32];
  function _n(t) {
    return t instanceof Uint8Array ? t : new Uint8Array(ArrayBuffer.isView(t) ? t.buffer : t);
  }
  var xn, ar;
  function Sh(t, e, n) {
    const r = _h(e, n),
      s = xn ||= new WeakMap();
    return s.set(r.privateKey, t), s.set(r.publicKey, t), r;
  }
  function _h(t, e) {
    if (e.length === 0) throw new DOMException("Usages cannot be empty when creating a key.", "SyntaxError");
    if (e.some(i => Ra.has(i))) throw new DOMException("Unsupported key usage for an Ed25519 key.", "SyntaxError");
    const n = {
        [Symbol.toStringTag]: "CryptoKey",
        algorithm: Object.freeze({
          name: "Ed25519"
        })
      },
      r = {
        ...n,
        extractable: t,
        type: "private",
        usages: Object.freeze(e.filter(i => i === "sign"))
      },
      s = {
        ...n,
        extractable: !0,
        type: "public",
        usages: Object.freeze(e.filter(i => i === "verify"))
      };
    return Object.freeze({
      privateKey: Object.freeze(r),
      publicKey: Object.freeze(s)
    });
  }
  function cr(t) {
    const e = xn?.get(t);
    if (e === void 0) throw new Error("Could not find secret key material associated with this `CryptoKey`");
    return e;
  }
  async function Ks(t) {
    const e = ar ||= new WeakMap(),
      n = e.get(t);
    if (n) return n;
    const r = await gh(cr(t));
    return e.set(t, r), r;
  }
  function Na(t) {
    return btoa(Array.from(t, e => String.fromCharCode(e)).join("")).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  function Ma(t) {
    const e = t.length % 4,
      n = t.replace(/-/g, "+").replace(/_/g, "/").padEnd(t.length + (e === 0 ? 0 : 4 - e), "=");
    return Uint8Array.from(atob(n), r => r.charCodeAt(0));
  }
  async function xh(t, e) {
    if (e.extractable === !1) throw new DOMException("key is not extractable", "InvalidAccessException");
    switch (t) {
      case "raw":
        {
          if (e.type !== "public") throw new DOMException(`Unable to export a raw Ed25519 ${e.type} key`, "InvalidAccessError");
          return (await Ks(e)).buffer;
        }
      case "pkcs8":
        {
          if (e.type !== "private") throw new DOMException(`Unable to export a pkcs8 Ed25519 ${e.type} key`, "InvalidAccessError");
          const n = cr(e),
            r = new Uint8Array(or.length + n.length);
          return r.set(or, 0), r.set(n, or.length), r.buffer;
        }
      case "jwk":
        {
          const n = await Ks(e),
            r = {
              crv: "Ed25519",
              ext: e.extractable,
              key_ops: e.usages,
              kty: "OKP",
              x: Na(n)
            };
          if (e.type === "private") {
            const s = cr(e);
            return Object.freeze({
              ...r,
              d: Na(s)
            });
          }
          return Object.freeze({
            ...r
          });
        }
      default:
        throw new Error(`Exporting polyfilled Ed25519 keys in the "${t}" format is unimplemented`);
    }
  }
  function Ih(t, e) {
    const n = vh.randomSecretKey();
    return Sh(n, t, e);
  }
  function Vs(t) {
    return !!xn?.has(t) || !!ar?.has(t);
  }
  async function Th(t, e) {
    if (t.type !== "private" || !t.usages.includes("sign")) throw new DOMException("Unable to use this key to sign", "InvalidAccessError");
    const n = cr(t),
      r = _n(e);
    return (await mh(r, n)).buffer;
  }
  async function kh(t, e, n) {
    if (t.type !== "public" || !t.usages.includes("verify")) throw new DOMException("Unable to use this key to verify", "InvalidAccessError");
    const r = await Ks(t);
    try {
      return await yh(_n(e), _n(n), r);
    } catch {
      return !1;
    }
  }
  function js(t, e) {
    const n = new Set([...(e === "private" ? ["verify"] : ["sign"]), ...Ra]);
    if (t.some(r => n.has(r))) throw new DOMException("Unsupported key usage for a Ed25519 key", "SyntaxError");
  }
  function Ch(t, e, n, r) {
    if (t === "raw") {
      const s = _n(e);
      if (js(r, "public"), s.length !== 32) throw new DOMException("Ed25519 raw keys must be exactly 32-bytes", "DataError");
      const i = {
        [Symbol.toStringTag]: "CryptoKey",
        algorithm: Object.freeze({
          name: "Ed25519"
        }),
        extractable: n,
        type: "public",
        usages: Object.freeze(r.filter(a => a === "verify"))
      };
      return (ar ||= new WeakMap()).set(i, s), i;
    }
    if (t === "pkcs8") {
      const s = _n(e);
      if (js(r, "private"), s.length !== 48) throw new DOMException("Invalid keyData", "DataError");
      if (!s.slice(0, 16).every((l, u) => l === or[u])) throw new DOMException("Invalid keyData", "DataError");
      const o = s.slice(16),
        a = {
          [Symbol.toStringTag]: "CryptoKey",
          algorithm: Object.freeze({
            name: "Ed25519"
          }),
          extractable: n,
          type: "private",
          usages: Object.freeze(r.filter(l => l === "sign"))
        };
      return (xn ||= new WeakMap()).set(a, o), a;
    }
    if (t === "jwk") {
      const s = e,
        i = "d" in s ? "private" : "public";
      js(r, i);
      const o = new Set(s.key_ops ?? []),
        a = r.length === o.size && [...r].every(u => o.has(u));
      if (s.kty !== "OKP" || s.crv !== "Ed25519" || s.ext !== n || !a) throw new DOMException("Invalid Ed25519 JWK", "DataError");
      if (i === "public" && !s.x) throw new DOMException("Ed25519 JWK is missing public key coordinates", "DataError");
      if (i === "private" && !s.d) throw new DOMException("Ed25519 JWK is missing private key coordinates", "DataError");
      const c = i === "public" ? "verify" : "sign",
        l = Object.freeze({
          [Symbol.toStringTag]: "CryptoKey",
          algorithm: Object.freeze({
            name: "Ed25519"
          }),
          extractable: n,
          type: i,
          usages: Object.freeze(r.filter(u => u === c))
        });
      return i === "public" ? (ar ||= new WeakMap()).set(l, Ma(s.x)) : (xn ||= new WeakMap()).set(l, Ma(s.d)), l;
    }
    throw new Error(`Importing Ed25519 keys in the "${t}" format is unimplemented`);
  }
  function Pa(t) {
    return (typeof t == "string" ? t : t.name).localeCompare("Ed25519", "en-US", {
      sensitivity: "base"
    }) === 0;
  }
  function Oh() {
    if (globalThis.isSecureContext) {
      const t = globalThis.crypto ||= {},
        e = t.subtle ||= {},
        n = e.exportKey;
      e.exportKey = async (...l) => {
        const [u, d] = l;
        if (Vs(d)) return await xh(...l);
        if (n) return await n.apply(e, l);
        throw new TypeError("No native `exportKey` function exists to handle this call");
      };
      const r = e.generateKey;
      let s;
      e.generateKey = async (...l) => {
        const [u] = l;
        if (!Pa(u)) {
          if (r) return await r.apply(e, l);
          throw new TypeError("No native `generateKey` function exists to handle this call");
        }
        let d;
        if (s === void 0 && (s = new Promise(h => {
          if (!r) {
            h(s = !1);
            return;
          }
          r.apply(e, l).then(f => {
            e.generateKey !== r && (e.generateKey = r), d = f, h(s = !0);
          }).catch(() => {
            h(s = !1);
          });
        })), typeof s == "boolean" ? s : await s) {
          if (d) return d;
          if (r) return await r.apply(e, l);
          throw new TypeError("No native `generateKey` function exists to handle this call");
        } else {
          const [h, f, p] = l;
          return Ih(f, p);
        }
      };
      const i = e.sign;
      e.sign = async (...l) => {
        const [u, d] = l;
        if (Vs(d)) {
          const [h, ...f] = l;
          return await Th(...f);
        } else {
          if (i) return await i.apply(e, l);
          throw new TypeError("No native `sign` function exists to handle this call");
        }
      };
      const o = e.verify;
      e.verify = async (...l) => {
        const [u, d] = l;
        if (Vs(d)) {
          const [h, ...f] = l;
          return await kh(...f);
        } else {
          if (o) return await o.apply(e, l);
          throw new TypeError("No native `verify` function exists to handle this call");
        }
      };
      const a = e.importKey;
      let c;
      e.importKey = async (...l) => {
        const [u, d, h] = l;
        if (!Pa(h)) {
          if (a) return await a.apply(e, l);
          throw new TypeError("No native `importKey` function exists to handle this call");
        }
        let f;
        if (c === void 0 && (c = new Promise(p => {
          if (!a) {
            p(c = !1);
            return;
          }
          a.apply(e, l).then(y => {
            e.importKey !== a && (e.importKey = a), f = y, p(c = !0);
          }).catch(() => {
            p(c = !1);
          });
        })), typeof a == "boolean" ? c : await c) {
          if (f) return f;
          if (a) return await a.apply(e, l);
          throw new TypeError("No native `importKey` function exists to handle this call");
        } else {
          const [p, y, g, b, A] = l;
          return Ch(u, d, b, A);
        }
      };
    }
  }
  const Ne = {
      CLEAN: "CLEAN",
      LOCKED: "LOCKED",
      UNLOCKED: "UNLOCKED"
    },
    In = "User rejected the signing of the transaction";
  function Ba(t) {
    return t && t.__esModule && Object.prototype.hasOwnProperty.call(t, "default") ? t.default : t;
  }
  var Hs, La;
  function Rh() {
    if (La) return Hs;
    La = 1;
    class t {
      constructor(r) {
        this.data = r;
      }
    }
    class e {
      constructor() {
        this.length = 0;
      }
      enqueue(r) {
        const s = new t(r);
        return s.prev = this.tail, this.tail ? this.tail.next = s : this.head = s, this.tail = s, this.length++, s;
      }
      dequeue() {
        if (!this.head) return;
        const {
          data: r
        } = this.head;
        return this.remove(this.head), r;
      }
      remove(r) {
        r.prev ? r.prev.next = r.next : this.head = r.next, r.next ? r.next.prev = r.prev : this.tail = r.prev, this.length--;
      }
      size() {
        return this.length;
      }
    }
    return Hs = (n = 1) => {
      const r = new e(),
        s = () => {
          ++n;
          const a = r.dequeue();
          if (a) return a.acquire();
        },
        i = a => {
          --n, a(s);
        },
        o = a => new Promise(c => {
          if (a?.aborted) return c(null);
          if (!o.isLocked()) return i(c);
          const l = {
              acquire: () => i(c)
            },
            u = r.enqueue(l);
          if (a !== void 0) {
            const d = () => {
              r.remove(u), c(null);
            };
            l.acquire = () => {
              a.removeEventListener("abort", d), i(c);
            }, a.addEventListener("abort", d, {
              once: !0
            });
          }
        });
      return o.isLocked = () => n === 0, o.awaiting = () => r.size(), o;
    }, Hs;
  }
  var Ws, Da;
  function Nh() {
    if (Da) return Ws;
    Da = 1;
    const t = Rh();
    return Ws = {
      withLock: n => {
        const r = t(n),
          s = async (i, o) => {
            const a = await r(o);
            if (a) try {
              return await i();
            } finally {
              a();
            }
          };
        return s.isLocked = r.isLocked, s.awaiting = r.awaiting, s;
      },
      createLock: t
    }, Ws;
  }
  var Mh = Nh(),
    Ua = Object.prototype.hasOwnProperty;
  function Gs(t, e) {
    var n, r;
    if (t === e) return !0;
    if (t && e && (n = t.constructor) === e.constructor) {
      if (n === Date) return t.getTime() === e.getTime();
      if (n === RegExp) return t.toString() === e.toString();
      if (n === Array) {
        if ((r = t.length) === e.length) for (; r-- && Gs(t[r], e[r]););
        return r === -1;
      }
      if (!n || typeof t == "object") {
        r = 0;
        for (n in t) if (Ua.call(t, n) && ++r && !Ua.call(e, n) || !(n in e) || !Gs(t[n], e[n])) return !1;
        return Object.keys(e).length === r;
      }
    }
    return t !== t && e !== e;
  }
  const ExtensionStorage = Ph();
  function Ph() {
    const t = {
        local: lr("local"),
        session: lr("session"),
        sync: lr("sync"),
        managed: lr("managed")
      },
      e = p => {
        const y = t[p];
        if (y == null) {
          const g = Object.keys(t).join(", ");
          throw Error(`Invalid area "${p}". Options: ${g}`);
        }
        return y;
      },
      n = p => {
        const y = p.indexOf(":"),
          g = p.substring(0, y),
          b = p.substring(y + 1);
        if (b == null) throw Error(`Storage key should be in the form of "area:key", but received "${p}"`);
        return {
          driverArea: g,
          driverKey: b,
          driver: e(g)
        };
      },
      r = p => p + "$",
      s = (p, y) => {
        const g = {
          ...p
        };
        return Object.entries(y).forEach(([b, A]) => {
          A == null ? delete g[b] : g[b] = A;
        }), g;
      },
      i = (p, y) => p ?? y ?? null,
      o = p => typeof p == "object" && !Array.isArray(p) ? p : {},
      a = async (p, y, g) => i(await p.getItem(y), g?.fallback ?? g?.defaultValue),
      c = async (p, y) => {
        const g = r(y);
        return o(await p.getItem(g));
      },
      l = async (p, y, g) => {
        await p.setItem(y, g ?? null);
      },
      u = async (p, y, g) => {
        const b = r(y),
          A = o(await p.getItem(b));
        await p.setItem(b, s(A, g));
      },
      d = async (p, y, g) => {
        if (await p.removeItem(y), g?.removeMeta) {
          const b = r(y);
          await p.removeItem(b);
        }
      },
      h = async (p, y, g) => {
        const b = r(y);
        if (g == null) await p.removeItem(b);else {
          const A = o(await p.getItem(b));
          [g].flat().forEach(x => delete A[x]), await p.setItem(b, A);
        }
      },
      f = (p, y, g) => p.watch(y, g);
    return {
      getItem: async (p, y) => {
        const {
          driver: g,
          driverKey: b
        } = n(p);
        return await a(g, b, y);
      },
      getItems: async p => {
        const y = new Map(),
          g = new Map(),
          b = [];
        p.forEach(x => {
          let E, m;
          typeof x == "string" ? E = x : "getValue" in x ? (E = x.key, m = {
            fallback: x.fallback
          }) : (E = x.key, m = x.options), b.push(E);
          const {
              driverArea: w,
              driverKey: v
            } = n(E),
            _ = y.get(w) ?? [];
          y.set(w, _.concat(v)), g.set(E, m);
        });
        const A = new Map();
        return await Promise.all(Array.from(y.entries()).map(async ([x, E]) => {
          (await t[x].getItems(E)).forEach(m => {
            const w = `${x}:${m.key}`,
              v = g.get(w),
              _ = i(m.value, v?.fallback ?? v?.defaultValue);
            A.set(w, _);
          });
        })), b.map(x => ({
          key: x,
          value: A.get(x)
        }));
      },
      getMeta: async p => {
        const {
          driver: y,
          driverKey: g
        } = n(p);
        return await c(y, g);
      },
      getMetas: async p => {
        const y = p.map(A => {
            const x = typeof A == "string" ? A : A.key,
              {
                driverArea: E,
                driverKey: m
              } = n(x);
            return {
              key: x,
              driverArea: E,
              driverKey: m,
              driverMetaKey: r(m)
            };
          }),
          g = y.reduce((A, x) => (A[x.driverArea] ??= [], A[x.driverArea].push(x), A), {}),
          b = {};
        return await Promise.all(Object.entries(g).map(async ([A, x]) => {
          const E = await browserApi.storage[A].get(x.map(m => m.driverMetaKey));
          x.forEach(m => {
            b[m.key] = E[m.driverMetaKey] ?? {};
          });
        })), y.map(A => ({
          key: A.key,
          meta: b[A.key]
        }));
      },
      setItem: async (p, y) => {
        const {
          driver: g,
          driverKey: b
        } = n(p);
        await l(g, b, y);
      },
      setItems: async p => {
        const y = {};
        p.forEach(g => {
          const {
            driverArea: b,
            driverKey: A
          } = n("key" in g ? g.key : g.item.key);
          y[b] ??= [], y[b].push({
            key: A,
            value: g.value
          });
        }), await Promise.all(Object.entries(y).map(async ([g, b]) => {
          await e(g).setItems(b);
        }));
      },
      setMeta: async (p, y) => {
        const {
          driver: g,
          driverKey: b
        } = n(p);
        await u(g, b, y);
      },
      setMetas: async p => {
        const y = {};
        p.forEach(g => {
          const {
            driverArea: b,
            driverKey: A
          } = n("key" in g ? g.key : g.item.key);
          y[b] ??= [], y[b].push({
            key: A,
            properties: g.meta
          });
        }), await Promise.all(Object.entries(y).map(async ([g, b]) => {
          const A = e(g),
            x = b.map(({
              key: v
            }) => r(v)),
            E = await A.getItems(x),
            m = Object.fromEntries(E.map(({
              key: v,
              value: _
            }) => [v, o(_)])),
            w = b.map(({
              key: v,
              properties: _
            }) => {
              const T = r(v);
              return {
                key: T,
                value: s(m[T] ?? {}, _)
              };
            });
          await A.setItems(w);
        }));
      },
      removeItem: async (p, y) => {
        const {
          driver: g,
          driverKey: b
        } = n(p);
        await d(g, b, y);
      },
      removeItems: async p => {
        const y = {};
        p.forEach(g => {
          let b, A;
          typeof g == "string" ? b = g : "getValue" in g ? b = g.key : "item" in g ? (b = g.item.key, A = g.options) : (b = g.key, A = g.options);
          const {
            driverArea: x,
            driverKey: E
          } = n(b);
          y[x] ??= [], y[x].push(E), A?.removeMeta && y[x].push(r(E));
        }), await Promise.all(Object.entries(y).map(async ([g, b]) => {
          await e(g).removeItems(b);
        }));
      },
      clear: async p => {
        await e(p).clear();
      },
      removeMeta: async (p, y) => {
        const {
          driver: g,
          driverKey: b
        } = n(p);
        await h(g, b, y);
      },
      snapshot: async (p, y) => {
        const g = await e(p).snapshot();
        return y?.excludeKeys?.forEach(b => {
          delete g[b], delete g[r(b)];
        }), g;
      },
      restoreSnapshot: async (p, y) => {
        await e(p).restoreSnapshot(y);
      },
      watch: (p, y) => {
        const {
          driver: g,
          driverKey: b
        } = n(p);
        return f(g, b, y);
      },
      unwatch() {
        Object.values(t).forEach(p => {
          p.unwatch();
        });
      },
      defineItem: (p, y) => {
        const {
            driver: g,
            driverKey: b
          } = n(p),
          {
            version: A = 1,
            migrations: x = {},
            onMigrationComplete: E,
            debug: m = !1
          } = y ?? {};
        if (A < 1) throw Error("Storage item version cannot be less than 1. Initial versions should be set to 1, not 0.");
        let w = !1;
        const v = async () => {
            const O = r(b),
              [{
                value: S
              }, {
                value: k
              }] = await g.getItems([b, O]);
            if (w = S == null && k?.v == null && !!A, S == null) return;
            const I = k?.v ?? 1;
            if (I > A) throw Error(`Version downgrade detected (v${I} -> v${A}) for "${p}"`);
            if (I === A) return;
            m && console.debug(`[@wxt-dev/storage] Running storage migration for ${p}: v${I} -> v${A}`);
            const M = Array.from({
              length: A - I
            }, (B, z) => I + z + 1);
            let P = S;
            for (const B of M) try {
              P = (await x?.[B]?.(P)) ?? P, m && console.debug(`[@wxt-dev/storage] Storage migration processed for version: v${B}`);
            } catch (z) {
              throw new Bh(p, B, {
                cause: z
              });
            }
            await g.setItems([{
              key: b,
              value: P
            }, {
              key: O,
              value: {
                ...k,
                v: A
              }
            }]), m && console.debug(`[@wxt-dev/storage] Storage migration completed for ${p} v${A}`, {
              migratedValue: P
            }), E?.(P, A);
          },
          _ = y?.migrations == null ? Promise.resolve() : v().catch(O => {
            console.error(`[@wxt-dev/storage] Migration failed for ${p}`, O);
          }),
          T = Mh.withLock(),
          C = () => y?.fallback ?? y?.defaultValue ?? null,
          U = () => T(async () => {
            const O = await g.getItem(b);
            if (O != null || y?.init == null) return O;
            const S = await y.init();
            return await g.setItem(b, S), O == null && A > 1 && (await u(g, b, {
              v: A
            })), S;
          });
        return _.then(U), {
          key: p,
          get defaultValue() {
            return C();
          },
          get fallback() {
            return C();
          },
          getValue: async () => (await _, y?.init ? await U() : await a(g, b, y)),
          getMeta: async () => (await _, await c(g, b)),
          setValue: async O => {
            await _, w ? (w = !1, await Promise.all([l(g, b, O), u(g, b, {
              v: A
            })])) : await l(g, b, O);
          },
          setMeta: async O => (await _, await u(g, b, O)),
          removeValue: async O => (await _, await d(g, b, O)),
          removeMeta: async O => (await _, await h(g, b, O)),
          watch: O => f(g, b, (S, k) => O(S ?? C(), k ?? C())),
          migrate: v
        };
      }
    };
  }
  function lr(t) {
    const e = () => {
        if (browserApi.runtime == null) throw Error(`'wxt/storage' must be loaded in a web extension environment

 - If thrown during a build, see https://github.com/wxt-dev/wxt/issues/371
 - If thrown during tests, mock 'wxt/browser' correctly. See https://wxt.dev/guide/go-further/testing.html
`);
        if (browserApi.storage == null) throw Error("You must add the 'storage' permission to your manifest to use 'wxt/storage'");
        const r = browserApi.storage[t];
        if (r == null) throw Error(`"browser.storage.${t}" is undefined`);
        return r;
      },
      n = new Set();
    return {
      getItem: async r => (await e().get(r))[r],
      getItems: async r => {
        const s = await e().get(r);
        return r.map(i => ({
          key: i,
          value: s[i] ?? null
        }));
      },
      setItem: async (r, s) => {
        s == null ? await e().remove(r) : await e().set({
          [r]: s
        });
      },
      setItems: async r => {
        const s = r.reduce((i, {
          key: o,
          value: a
        }) => (i[o] = a, i), {});
        await e().set(s);
      },
      removeItem: async r => {
        await e().remove(r);
      },
      removeItems: async r => {
        await e().remove(r);
      },
      clear: async () => {
        await e().clear();
      },
      snapshot: async () => await e().get(),
      restoreSnapshot: async r => {
        await e().set(r);
      },
      watch(r, s) {
        const i = o => {
          const a = o[r];
          a == null || Gs(a.newValue, a.oldValue) || s(a.newValue ?? null, a.oldValue ?? null);
        };
        return e().onChanged.addListener(i), n.add(i), () => {
          e().onChanged.removeListener(i), n.delete(i);
        };
      },
      unwatch() {
        n.forEach(r => {
          e().onChanged.removeListener(r);
        }), n.clear();
      }
    };
  }
  var Bh = class extends Error {
    constructor(t, e, n) {
      super(`v${e} migration failed for "${t}"`, n), this.key = t, this.version = e;
    }
  };
  const Lh = ExtensionStorage.defineItem("local:last_seen_changelog_version", {
      fallback: null
    }),
    Dh = new Error("request for lock canceled");
  var Uh = function (t, e, n, r) {
    function s(i) {
      return i instanceof n ? i : new n(function (o) {
        o(i);
      });
    }
    return new (n || (n = Promise))(function (i, o) {
      function a(u) {
        try {
          l(r.next(u));
        } catch (d) {
          o(d);
        }
      }
      function c(u) {
        try {
          l(r.throw(u));
        } catch (d) {
          o(d);
        }
      }
      function l(u) {
        u.done ? i(u.value) : s(u.value).then(a, c);
      }
      l((r = r.apply(t, e || [])).next());
    });
  };
  class Zs {
    constructor(e, n = Dh) {
      this._value = e, this._cancelError = n, this._queue = [], this._weightedWaiters = [];
    }
    acquire(e = 1, n = 0) {
      if (e <= 0) throw new Error(`invalid weight ${e}: must be positive`);
      return new Promise((r, s) => {
        const i = {
            resolve: r,
            reject: s,
            weight: e,
            priority: n
          },
          o = $a(this._queue, a => n <= a.priority);
        o === -1 && e <= this._value ? this._dispatchItem(i) : this._queue.splice(o + 1, 0, i);
      });
    }
    runExclusive(e) {
      return Uh(this, arguments, void 0, function* (n, r = 1, s = 0) {
        const [i, o] = yield this.acquire(r, s);
        try {
          return yield n(i);
        } finally {
          o();
        }
      });
    }
    waitForUnlock(e = 1, n = 0) {
      if (e <= 0) throw new Error(`invalid weight ${e}: must be positive`);
      return this._couldLockImmediately(e, n) ? Promise.resolve() : new Promise(r => {
        this._weightedWaiters[e - 1] || (this._weightedWaiters[e - 1] = []), $h(this._weightedWaiters[e - 1], {
          resolve: r,
          priority: n
        });
      });
    }
    isLocked() {
      return this._value <= 0;
    }
    getValue() {
      return this._value;
    }
    setValue(e) {
      this._value = e, this._dispatchQueue();
    }
    release(e = 1) {
      if (e <= 0) throw new Error(`invalid weight ${e}: must be positive`);
      this._value += e, this._dispatchQueue();
    }
    cancel() {
      this._queue.forEach(e => e.reject(this._cancelError)), this._queue = [];
    }
    _dispatchQueue() {
      for (this._drainUnlockWaiters(); this._queue.length > 0 && this._queue[0].weight <= this._value;) this._dispatchItem(this._queue.shift()), this._drainUnlockWaiters();
    }
    _dispatchItem(e) {
      const n = this._value;
      this._value -= e.weight, e.resolve([n, this._newReleaser(e.weight)]);
    }
    _newReleaser(e) {
      let n = !1;
      return () => {
        n || (n = !0, this.release(e));
      };
    }
    _drainUnlockWaiters() {
      if (this._queue.length === 0) for (let e = this._value; e > 0; e--) {
        const n = this._weightedWaiters[e - 1];
        n && (n.forEach(r => r.resolve()), this._weightedWaiters[e - 1] = []);
      } else {
        const e = this._queue[0].priority;
        for (let n = this._value; n > 0; n--) {
          const r = this._weightedWaiters[n - 1];
          if (!r) continue;
          const s = r.findIndex(i => i.priority <= e);
          (s === -1 ? r : r.splice(0, s)).forEach(i => i.resolve());
        }
      }
    }
    _couldLockImmediately(e, n) {
      return (this._queue.length === 0 || this._queue[0].priority < n) && e <= this._value;
    }
  }
  function $h(t, e) {
    const n = $a(t, r => e.priority <= r.priority);
    t.splice(n + 1, 0, e);
  }
  function $a(t, e) {
    for (let n = t.length - 1; n >= 0; n--) if (e(t[n])) return n;
    return -1;
  }
  var zh = function (t, e, n, r) {
    function s(i) {
      return i instanceof n ? i : new n(function (o) {
        o(i);
      });
    }
    return new (n || (n = Promise))(function (i, o) {
      function a(u) {
        try {
          l(r.next(u));
        } catch (d) {
          o(d);
        }
      }
      function c(u) {
        try {
          l(r.throw(u));
        } catch (d) {
          o(d);
        }
      }
      function l(u) {
        u.done ? i(u.value) : s(u.value).then(a, c);
      }
      l((r = r.apply(t, e || [])).next());
    });
  };
  class fe {
    constructor(e) {
      this._semaphore = new Zs(1, e);
    }
    acquire() {
      return zh(this, arguments, void 0, function* (e = 0) {
        const [, n] = yield this._semaphore.acquire(1, e);
        return n;
      });
    }
    runExclusive(e, n = 0) {
      return this._semaphore.runExclusive(() => e(), 1, n);
    }
    isLocked() {
      return this._semaphore.isLocked();
    }
    waitForUnlock(e = 0) {
      return this._semaphore.waitForUnlock(1, e);
    }
    release() {
      this._semaphore.isLocked() && this._semaphore.release();
    }
    cancel() {
      return this._semaphore.cancel();
    }
  }
  const za = "auto-earn-alarm",
    Fh = 60;
  class ur {
    static #e = new fe();
    static async reset() {
      return this.#e.runExclusive(async () => {
        await $.alarms.create(za, {
          periodInMinutes: Fh
        });
      });
    }
  }
  const ye = [];
  for (let t = 0; t < 256; ++t) ye.push((t + 256).toString(16).slice(1));
  function Kh(t, e = 0) {
    return (ye[t[e + 0]] + ye[t[e + 1]] + ye[t[e + 2]] + ye[t[e + 3]] + "-" + ye[t[e + 4]] + ye[t[e + 5]] + "-" + ye[t[e + 6]] + ye[t[e + 7]] + "-" + ye[t[e + 8]] + ye[t[e + 9]] + "-" + ye[t[e + 10]] + ye[t[e + 11]] + ye[t[e + 12]] + ye[t[e + 13]] + ye[t[e + 14]] + ye[t[e + 15]]).toLowerCase();
  }
  let Ys;
  const Vh = new Uint8Array(16);
  function jh() {
    if (!Ys) {
      if (typeof crypto > "u" || !crypto.getRandomValues) throw new Error("crypto.getRandomValues() not supported. See https://github.com/uuidjs/uuid#getrandomvalues-not-supported");
      Ys = crypto.getRandomValues.bind(crypto);
    }
    return Ys(Vh);
  }
  const Xs = {};
  function Hh(t, e, n) {
    let r;
    {
      const s = Date.now(),
        i = jh();
      Wh(Xs, s, i), r = Gh(i, Xs.msecs, Xs.seq, e, n);
    }
    return Kh(r);
  }
  function Wh(t, e, n) {
    return t.msecs ??= -1 / 0, t.seq ??= 0, e > t.msecs ? (t.seq = n[6] << 23 | n[7] << 16 | n[8] << 8 | n[9], t.msecs = e) : (t.seq = t.seq + 1 | 0, t.seq === 0 && t.msecs++), t;
  }
  function Gh(t, e, n, r, s = 0) {
    if (t.length < 16) throw new Error("Random bytes length must be >= 16");
    if (!r) r = new Uint8Array(16), s = 0;else if (s < 0 || s + 16 > r.length) throw new RangeError(`UUID byte range ${s}:${s + 15} is out of buffer bounds`);
    return e ??= Date.now(), n ??= t[6] * 127 << 24 | t[7] << 16 | t[8] << 8 | t[9], r[s++] = e / 1099511627776 & 255, r[s++] = e / 4294967296 & 255, r[s++] = e / 16777216 & 255, r[s++] = e / 65536 & 255, r[s++] = e / 256 & 255, r[s++] = e & 255, r[s++] = 112 | n >>> 28 & 15, r[s++] = n >>> 20 & 255, r[s++] = 128 | n >>> 14 & 63, r[s++] = n >>> 6 & 255, r[s++] = n << 2 & 255 | t[10] & 3, r[s++] = t[11], r[s++] = t[12], r[s++] = t[13], r[s++] = t[14], r[s++] = t[15], r;
  }
  var Xh = 28e5,
    Jh = 2800001,
    qh = 2800003,
    Qh = 361e4,
    ef = 3610003,
    tf = 3610005,
    nf = 3610007,
    rf = 3704001,
    sf = 5607005,
    of = 5607006,
    af = 5607009,
    cf = 5607014,
    lf = 5607016,
    uf = 5663004,
    df = 5663015,
    hf = 5663016,
    Fa = 5663017,
    dr = 5663021,
    ff = 5663023,
    gf = 5663024,
    pf = 5663025,
    mf = 5663026,
    wf = 5663027,
    yf = 5663028,
    bf = 7050018,
    vf = 8078e3,
    Ef = 8078001,
    Af = 8078002,
    Sf = 8078004,
    _f = 8078005,
    xf = 8078006,
    If = 8078007,
    Tf = 8078011,
    sn = 8078012,
    kf = 8078013,
    Cf = 8078014,
    Of = 8078017,
    Rf = 8078024,
    Nf = 8078025;
  function Ka(t) {
    return Array.isArray(t) ? "%5B" + t.map(Ka).join("%2C%20") + "%5D" : typeof t == "bigint" ? `${t}n` : encodeURIComponent(String(t != null && Object.getPrototypeOf(t) === null ? {
      ...t
    } : t));
  }
  function Mf([t, e]) {
    return `${t}=${Ka(e)}`;
  }
  function Pf(t) {
    const e = Object.entries(t).map(Mf).join("&");
    return btoa(e);
  }
  function Bf(t, e = {}) {
    {
      let n = `Solana error #${t}; Decode this error by running \`npx @solana/errors decode -- ${t}`;
      return Object.keys(e).length && (n += ` '${Pf(e)}'`), `${n}\``;
    }
  }
  var V = class extends Error {
    cause = this.cause;
    context;
    constructor(...[t, e]) {
      let n, r;
      e && Object.entries(Object.getOwnPropertyDescriptors(e)).forEach(([i, o]) => {
        i === "cause" ? r = {
          cause: o.value
        } : (n === void 0 && (n = {
          __code: t
        }), Object.defineProperty(n, i, o));
      });
      const s = Bf(t, n);
      super(s, r), this.context = Object.freeze(n === void 0 ? {
        __code: t
      } : n), this.name = "SolanaError";
    }
  };
  function Lf(t, e) {
    if (t.length >= e) return t;
    const n = new Uint8Array(e).fill(0);
    return n.set(t), n;
  }
  var Df = (t, e) => Lf(t.length <= e ? t : t.slice(0, e), e);
  function Uf(t, e) {
    return t.length === e.length && t.every((n, r) => n === e[r]);
  }
  function wt(t, e) {
    return "fixedSize" in e ? e.fixedSize : e.getSizeFromValue(t);
  }
  function de(t) {
    return Object.freeze({
      ...t,
      encode: e => {
        const n = new Uint8Array(wt(e, t));
        return t.write(e, n, 0), n;
      }
    });
  }
  function se(t) {
    return Object.freeze({
      ...t,
      decode: (e, n = 0) => t.read(e, n)[0]
    });
  }
  function ce(t) {
    return "fixedSize" in t && typeof t.fixedSize == "number";
  }
  function $f(t) {
    if (!ce(t)) throw new V(Af);
  }
  function zf(t) {
    return !ce(t);
  }
  function Ff(t, e) {
    if (ce(t) !== ce(e)) throw new V(Sf);
    if (ce(t) && ce(e) && t.fixedSize !== e.fixedSize) throw new V(_f, {
      decoderFixedSize: e.fixedSize,
      encoderFixedSize: t.fixedSize
    });
    if (!ce(t) && !ce(e) && t.maxSize !== e.maxSize) throw new V(xf, {
      decoderMaxSize: e.maxSize,
      encoderMaxSize: t.maxSize
    });
    return {
      ...e,
      ...t,
      decode: e.decode,
      encode: t.encode,
      read: e.read,
      write: t.write
    };
  }
  function Kf(t, e, n = 0) {
    if (e.length - n <= 0) throw new V(vf, {
      codecDescription: t
    });
  }
  function qs(t, e, n, r = 0) {
    const s = n.length - r;
    if (s < e) throw new V(Ef, {
      bytesLength: s,
      codecDescription: t,
      expected: e
    });
  }
  function Va(t, e, n) {
    if (e < 0 || e > n) throw new V(Cf, {
      bytesLength: n,
      codecDescription: t,
      offset: e
    });
  }
  function Vf(t, e) {
    const n = (o, a, c) => {
      const l = t.encode(o);
      return c = e.write(l.length, a, c), a.set(l, c), c + l.length;
    };
    if (ce(e) && ce(t)) return de({
      ...t,
      fixedSize: e.fixedSize + t.fixedSize,
      write: n
    });
    const r = ce(e) ? e.fixedSize : e.maxSize ?? null,
      s = ce(t) ? t.fixedSize : t.maxSize ?? null,
      i = r !== null && s !== null ? r + s : null;
    return de({
      ...t,
      ...(i !== null ? {
        maxSize: i
      } : {}),
      getSizeFromValue: o => {
        const a = wt(o, t);
        return wt(a, e) + a;
      },
      write: n
    });
  }
  function jf(t, e) {
    const n = (o, a) => {
      const [c, l] = e.read(o, a),
        u = Number(c);
      return a = l, (a > 0 || o.length > u) && (o = o.slice(a, a + u)), qs("addDecoderSizePrefix", u, o), [t.decode(o), a + u];
    };
    if (ce(e) && ce(t)) return se({
      ...t,
      fixedSize: e.fixedSize + t.fixedSize,
      read: n
    });
    const r = ce(e) ? e.fixedSize : e.maxSize ?? null,
      s = ce(t) ? t.fixedSize : t.maxSize ?? null,
      i = r !== null && s !== null ? r + s : null;
    return se({
      ...t,
      ...(i !== null ? {
        maxSize: i
      } : {}),
      read: n
    });
  }
  function ja(t, e, n) {
    let r = t.byteOffset + (e ?? 0);
    const s = n ?? t.byteLength;
    let i;
    return typeof SharedArrayBuffer > "u" ? i = t.buffer : t.buffer instanceof SharedArrayBuffer ? (i = new ArrayBuffer(t.length), new Uint8Array(i).set(new Uint8Array(t)), r = e ?? 0) : i = t.buffer, (r === 0 || r === -i.byteLength) && s === i.byteLength ? i : i.slice(r, r + s);
  }
  function Tn(t, e) {
    return de({
      fixedSize: e,
      write: (n, r, s) => {
        const i = t.encode(n),
          o = i.length > e ? i.slice(0, e) : i;
        return r.set(o, s), s + e;
      }
    });
  }
  function kn(t, e) {
    return se({
      fixedSize: e,
      read: (n, r) => {
        qs("fixCodecSize", e, n, r), (r > 0 || n.length > e) && (n = n.slice(r, r + e)), ce(t) && (n = Df(n, t.fixedSize));
        const [s] = t.read(n, 0);
        return [s, r + e];
      }
    });
  }
  function Hf(t, e) {
    return se({
      ...t,
      read: (n, r) => {
        const s = l => Wf(l, n.length),
          i = e.preOffset ? e.preOffset({
            bytes: n,
            preOffset: r,
            wrapBytes: s
          }) : r;
        Va("offsetDecoder", i, n.length);
        const [o, a] = t.read(n, i),
          c = e.postOffset ? e.postOffset({
            bytes: n,
            newPreOffset: i,
            postOffset: a,
            preOffset: r,
            wrapBytes: s
          }) : a;
        return Va("offsetDecoder", c, n.length), [o, c];
      }
    });
  }
  function Wf(t, e) {
    return e === 0 ? 0 : (t % e + e) % e;
  }
  function Gf(t, e) {
    if (ce(t)) {
      const n = e(t.fixedSize);
      if (n < 0) throw new V(kf, {
        bytesLength: n,
        codecDescription: "resizeDecoder"
      });
      return se({
        ...t,
        fixedSize: n
      });
    }
    return t;
  }
  function Zf(t, e) {
    return Hf(Gf(t, n => n + e), {
      postOffset: ({
        postOffset: n
      }) => n + e
    });
  }
  function he(t, e) {
    return de({
      ...(zf(t) ? {
        ...t,
        getSizeFromValue: n => t.getSizeFromValue(e(n))
      } : t),
      write: (n, r, s) => t.write(e(n), r, s)
    });
  }
  function yt(t, e) {
    return se({
      ...t,
      read: (n, r) => {
        const [s, i] = t.read(n, r);
        return [e(s, n, r), i];
      }
    });
  }
  function Yf(t, e, n = e) {
    if (!e.match(new RegExp(`^[${t}]*$`))) throw new V(sn, {
      alphabet: t,
      base: t.length,
      value: n
    });
  }
  var Xf = t => de({
      getSizeFromValue: e => {
        const [n, r] = Ha(e, t[0]);
        if (!r) return e.length;
        const s = Wa(r, t);
        return n.length + Math.ceil(s.toString(16).length / 2);
      },
      write(e, n, r) {
        if (Yf(t, e), e === "") return r;
        const [s, i] = Ha(e, t[0]);
        if (!i) return n.set(new Uint8Array(s.length).fill(0), r), r + s.length;
        let o = Wa(i, t);
        const a = [];
        for (; o > 0n;) a.unshift(Number(o % 256n)), o /= 256n;
        const c = [...Array(s.length).fill(0), ...a];
        return n.set(c, r), r + c.length;
      }
    }),
    Jf = t => se({
      read(e, n) {
        const r = n === 0 || n <= -e.byteLength ? e : e.slice(n);
        if (r.length === 0) return ["", e.length];
        let s = r.findIndex(c => c !== 0);
        s = s === -1 ? r.length : s;
        const i = t[0].repeat(s);
        if (s === r.length) return [i, e.length];
        const o = r.slice(s).reduce((c, l) => c * 256n + BigInt(l), 0n),
          a = qf(o, t);
        return [i + a, e.length];
      }
    });
  function Ha(t, e) {
    const [n, r] = t.split(new RegExp(`((?!${e}).*)`));
    return [n, r];
  }
  function Wa(t, e) {
    const n = BigInt(e.length);
    let r = 0n;
    for (const s of t) r *= n, r += BigInt(e.indexOf(s));
    return r;
  }
  function qf(t, e) {
    const n = BigInt(e.length),
      r = [];
    for (; t > 0n;) r.unshift(e[Number(t % n)]), t /= n;
    return r.join("");
  }
  var Ga = {
    alphabet: "0123456789abcdef",
    base: 16
  };
  function Qs(t) {
    if (t >= 48 && t <= 57) return t - 48;
    if (t >= 65 && t <= 70) return t - 55;
    if (t >= 97 && t <= 102) return t - 87;
  }
  var Qf = () => de({
      getSizeFromValue: t => Math.ceil(t.length / 2),
      write(t, e, n) {
        const r = t.length,
          s = r / 2;
        if (r === 1) {
          const o = t.charCodeAt(0),
            a = Qs(o);
          if (a === void 0) throw new V(sn, {
            ...Ga,
            value: t
          });
          return e.set([a], n), 1 + n;
        }
        const i = new Uint8Array(s);
        for (let o = 0, a = 0; o < s; o++) {
          const c = t.charCodeAt(a++),
            l = t.charCodeAt(a++),
            u = Qs(c),
            d = Qs(l);
          if (u === void 0 || d === void 0 && !Number.isNaN(l)) throw new V(sn, {
            ...Ga,
            value: t
          });
          i[o] = Number.isNaN(l) ? u : u << 4 | (d ?? 0);
        }
        return e.set(i, n), i.length + n;
      }
    }),
    eg = () => se({
      read(t, e) {
        return [t.slice(e).reduce((r, s) => r + s.toString(16).padStart(2, "0"), ""), t.length];
      }
    }),
    Za = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz",
    ei = () => Xf(Za),
    Ya = () => Jf(Za),
    Xa = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/",
    Ja = 32768;
  function tg(t) {
    let e = "";
    for (let n = 0; n < t.length; n += Ja) e += String.fromCharCode(...t.subarray(n, n + Ja));
    return e;
  }
  var ng = () => de({
      getSizeFromValue: t => {
        try {
          return atob(t).length;
        } catch {
          throw new V(sn, {
            alphabet: Xa,
            base: 64,
            value: t
          });
        }
      },
      write(t, e, n) {
        try {
          const r = atob(t).split("").map(s => s.charCodeAt(0));
          return e.set(r, n), r.length + n;
        } catch {
          throw new V(sn, {
            alphabet: Xa,
            base: 64,
            value: t
          });
        }
      }
    }),
    qa = () => se({
      read(t, e = 0) {
        return [btoa(tg(t.subarray(e))), t.length];
      }
    }),
    rg = t => t.replace(/\u0000/g, ""),
    sg = globalThis.TextDecoder,
    Qa = globalThis.TextEncoder,
    hr = () => {
      let t;
      return de({
        getSizeFromValue: e => (t ||= new Qa()).encode(e).length,
        write: (e, n, r) => {
          const s = (t ||= new Qa()).encode(e);
          return n.set(s, r), r + s.length;
        }
      });
    },
    Cn = () => {
      let t;
      return se({
        read(e, n) {
          const r = (t ||= new sg()).decode(e.slice(n));
          return [rg(r), e.length];
        }
      });
    };
  function ec() {
    if (!globalThis.isSecureContext) throw new V(Qh);
  }
  function tc() {
    if (ec(), typeof globalThis.crypto > "u" || typeof globalThis.crypto.subtle?.exportKey != "function") throw new V(ef);
  }
  function ig() {
    if (ec(), typeof globalThis.crypto > "u" || typeof globalThis.crypto.subtle?.sign != "function") throw new V(tf);
  }
  var ti, ni;
  function ri() {
    return ti || (ti = ei()), ti;
  }
  function og() {
    return ni || (ni = Ya()), ni;
  }
  function ve(t) {
    if (t.length < 32 || t.length > 44) return !1;
    const e = ri();
    try {
      return e.encode(t).byteLength === 32;
    } catch {
      return !1;
    }
  }
  function ag(t) {
    if (t.length < 32 || t.length > 44) throw new V(Jh, {
      actualLength: t.length
    });
    const r = ri().encode(t).byteLength;
    if (r !== 32) throw new V(Xh, {
      actualLength: r
    });
  }
  function bt(t) {
    return ag(t), t;
  }
  function On() {
    return he(Tn(ri(), 32), t => bt(t));
  }
  function zt() {
    return kn(og(), 32);
  }
  async function nc(t) {
    if (tc(), t.type !== "public" || t.algorithm.name !== "Ed25519") throw new V(qh);
    const e = await crypto.subtle.exportKey("raw", t);
    return zt().decode(new Uint8Array(e));
  }
  function rc(t, e, n, r) {
    if (r < e || r > n) throw new V(Tf, {
      codecDescription: t,
      max: n,
      min: e,
      value: r
    });
  }
  function sc(t) {
    return t?.endian !== 1;
  }
  function fr(t) {
    return de({
      fixedSize: t.size,
      write(e, n, r) {
        t.range && rc(t.name, t.range[0], t.range[1], e);
        const s = new ArrayBuffer(t.size);
        return t.set(new DataView(s), e, sc(t.config)), n.set(new Uint8Array(s), r), r + t.size;
      }
    });
  }
  function gr(t) {
    return se({
      fixedSize: t.size,
      read(e, n = 0) {
        Kf(t.name, e, n), qs(t.name, t.size, e, n);
        const r = new DataView(ja(e, n, t.size));
        return [t.get(r, sc(t.config)), n + t.size];
      }
    });
  }
  var st = () => de({
      getSizeFromValue: t => t <= 127 ? 1 : t <= 16383 ? 2 : 3,
      maxSize: 3,
      write: (t, e, n) => {
        rc("shortU16", 0, 65535, t);
        const r = [0];
        for (let s = 0;; s += 1) {
          const i = Number(t) >> s * 7;
          if (i === 0) break;
          const o = 127 & i;
          r[s] = o, s > 0 && (r[s - 1] |= 128);
        }
        return e.set(r, n), n + r.length;
      }
    }),
    We = () => se({
      maxSize: 3,
      read: (t, e) => {
        let n = 0,
          r = 0;
        for (; ++r;) {
          const s = r - 1,
            i = t[e + s],
            o = 127 & i;
          if (n |= o << s * 7, (i & 128) === 0) break;
        }
        return [n, e + r];
      }
    }),
    cg = (t = {}) => fr({
      config: t,
      name: "u16",
      range: [0, +"0xffff"],
      set: (e, n, r) => e.setUint16(0, Number(n), r),
      size: 2
    }),
    lg = (t = {}) => gr({
      config: t,
      get: (e, n) => e.getUint16(0, n),
      name: "u16",
      size: 2
    }),
    si = (t = {}) => fr({
      config: t,
      name: "u32",
      range: [0, +"0xffffffff"],
      set: (e, n, r) => e.setUint32(0, Number(n), r),
      size: 4
    }),
    ii = (t = {}) => gr({
      config: t,
      get: (e, n) => e.getUint32(0, n),
      name: "u32",
      size: 4
    }),
    ug = (t = {}) => fr({
      config: t,
      name: "u64",
      range: [0n, BigInt("0xffffffffffffffff")],
      set: (e, n, r) => e.setBigUint64(0, BigInt(n), r),
      size: 8
    }),
    dg = (t = {}) => gr({
      config: t,
      get: (e, n) => e.getBigUint64(0, n),
      name: "u64",
      size: 8
    }),
    Me = () => fr({
      name: "u8",
      range: [0, +"0xff"],
      set: (t, e) => t.setUint8(0, Number(e)),
      size: 1
    }),
    Ge = () => gr({
      get: t => t.getUint8(0),
      name: "u8",
      size: 1
    });
  function ic(t, e, n) {
    if (e !== n) throw new V(If, {
      actual: n,
      codecDescription: t,
      expected: e
    });
  }
  function hg(t) {
    return t.reduce((e, n) => e === null || n === null ? null : Math.max(e, n), 0);
  }
  function vt(t) {
    return t.reduce((e, n) => e === null || n === null ? null : e + n, 0);
  }
  function on(t) {
    return ce(t) ? t.fixedSize : null;
  }
  function Ft(t) {
    return ce(t) ? t.fixedSize : t.maxSize ?? null;
  }
  function _e(t, e = {}) {
    const n = e.size ?? si(),
      r = pr(n, on(t)),
      s = pr(n, Ft(t)) ?? void 0;
    return de({
      ...(r !== null ? {
        fixedSize: r
      } : {
        getSizeFromValue: i => (typeof n == "object" ? wt(i.length, n) : 0) + [...i].reduce((a, c) => a + wt(c, t), 0),
        maxSize: s
      }),
      write: (i, o, a) => (typeof n == "number" && ic(e.description ?? "array", n, i.length), typeof n == "object" && (a = n.write(i.length, o, a)), i.forEach(c => {
        a = t.write(c, o, a);
      }), a)
    });
  }
  function ke(t, e = {}) {
    const n = e.size ?? ii(),
      r = on(t),
      s = pr(n, r),
      i = pr(n, Ft(t)) ?? void 0;
    return se({
      ...(s !== null ? {
        fixedSize: s
      } : {
        maxSize: i
      }),
      read: (o, a) => {
        const c = [];
        if (typeof n == "object" && a >= o.length) return [c, a];
        if (n === "remainder") {
          for (; a < o.length;) {
            const [d, h] = t.read(o, a);
            a = h, c.push(d);
          }
          return [c, a];
        }
        const [l, u] = typeof n == "number" ? [n, a] : n.read(o, a);
        a = u;
        for (let d = 0; d < l; d += 1) {
          const [h, f] = t.read(o, a);
          a = f, c.push(h);
        }
        return [c, a];
      }
    });
  }
  function pr(t, e) {
    return typeof t != "number" ? null : t === 0 ? 0 : e === null ? null : e * t;
  }
  function fg(t = {}) {
    return he(t.size ?? Me(), e => e ? 1 : 0);
  }
  function Kt() {
    return de({
      getSizeFromValue: t => t.length,
      write: (t, e, n) => (e.set(t, n), n + t.length)
    });
  }
  function Rn() {
    return se({
      read: (t, e) => {
        const n = t.slice(e);
        return [n, e + n.length];
      }
    });
  }
  function oc(t) {
    return de({
      fixedSize: t.length,
      write: (e, n, r) => (n.set(t, r), r + t.length)
    });
  }
  function mr(t, e) {
    const n = vt(t.map(on)),
      r = vt(t.map(Ft)) ?? void 0;
    return de({
      ...(n === null ? {
        getSizeFromValue: s => t.map((i, o) => wt(s[o], i)).reduce((i, o) => i + o, 0),
        maxSize: r
      } : {
        fixedSize: n
      }),
      write: (s, i, o) => (ic("tuple", t.length, s.length), t.forEach((a, c) => {
        o = a.write(s[c], i, o);
      }), o)
    });
  }
  function ac(t) {
    const e = vt(t.map(on)),
      n = vt(t.map(Ft)) ?? void 0;
    return se({
      ...(e === null ? {
        maxSize: n
      } : {
        fixedSize: e
      }),
      read: (r, s) => {
        const i = [];
        return t.forEach(o => {
          const [a, c] = o.read(r, s);
          i.push(a), s = c;
        }), [i, s];
      }
    });
  }
  function oi(t, e) {
    const n = lc(t),
      r = (i, o, a) => {
        const c = e(i);
        return ai(t, c), t[c].write(i, o, a);
      };
    if (n !== null) return de({
      fixedSize: n,
      write: r
    });
    const s = uc(t);
    return de({
      ...(s !== null ? {
        maxSize: s
      } : {}),
      getSizeFromValue: i => {
        const o = e(i);
        return ai(t, o), wt(i, t[o]);
      },
      write: r
    });
  }
  function cc(t, e) {
    const n = lc(t),
      r = (i, o) => {
        const a = e(i, o);
        return ai(t, a), t[a].read(i, o);
      };
    if (n !== null) return se({
      fixedSize: n,
      read: r
    });
    const s = uc(t);
    return se({
      ...(s !== null ? {
        maxSize: s
      } : {}),
      read: r
    });
  }
  function ai(t, e) {
    if (typeof t[e] > "u") throw new V(Of, {
      maxRange: t.length - 1,
      minRange: 0,
      variant: e
    });
  }
  function lc(t) {
    if (t.length === 0) return 0;
    if (!ce(t[0])) return null;
    const e = t[0].fixedSize;
    return t.every(r => ce(r) && r.fixedSize === e) ? e : null;
  }
  function uc(t) {
    return hg(t.map(e => Ft(e)));
  }
  function gg(t, e) {
    return he(mr([...e, t]), n => [...e.map(() => {}), n]);
  }
  function ci() {
    return de({
      fixedSize: 0,
      write: (t, e, n) => n
    });
  }
  function pg() {
    return se({
      fixedSize: 0,
      read: (t, e) => [void 0, e]
    });
  }
  function mg(t, e = {}) {
    const n = e.prefix === null ? he(ci(), s => {}) : fg({
        size: e.prefix ?? Me()
      }),
      r = e.noneValue === "zeroes" ? ($f(t), Tn(ci(), t.fixedSize)) : e.noneValue ? oc(e.noneValue) : ci();
    return oi([he(mr([n, r]), s => [!1, void 0]), he(mr([n, t]), s => [!0, s])], s => +(s !== null));
  }
  function dc(t) {
    return oi(t.map(([, e]) => e), e => {
      const n = t.findIndex(([r]) => r(e));
      if (n === -1) throw new V(Rf);
      return n;
    });
  }
  function wg(t) {
    return cc(t.map(([, e]) => e), e => {
      const n = t.findIndex(([r]) => r(e));
      if (n === -1) throw new V(Nf, {
        bytes: e
      });
      return n;
    });
  }
  function yg(t, e, n) {
    return oi([e, n], r => t(r) ? 0 : 1);
  }
  function bg(t, e, n) {
    return cc([e, n], r => t(r) ? 0 : 1);
  }
  function Le(t) {
    const e = t.map(([, s]) => s),
      n = vt(e.map(on)),
      r = vt(e.map(Ft)) ?? void 0;
    return de({
      ...(n === null ? {
        getSizeFromValue: s => t.map(([i, o]) => wt(s[i], o)).reduce((i, o) => i + o, 0),
        maxSize: r
      } : {
        fixedSize: n
      }),
      write: (s, i, o) => (t.forEach(([a, c]) => {
        o = c.write(s[a], i, o);
      }), o)
    });
  }
  function it(t) {
    const e = t.map(([, s]) => s),
      n = vt(e.map(on)),
      r = vt(e.map(Ft)) ?? void 0;
    return se({
      ...(n === null ? {
        maxSize: r
      } : {
        fixedSize: n
      }),
      read: (s, i) => {
        const o = {};
        return t.forEach(([a, c]) => {
          const [l, u] = c.read(s, i);
          i = u, o[a] = l;
        }), [o, i];
      }
    });
  }
  function vg(t) {
    return ve(t);
  }
  var li = 1,
    ui;
  function di() {
    return ui || (ui = Me()), ui;
  }
  var hi;
  function fi() {
    return hi || (hi = Ge()), hi;
  }
  function gi() {
    return Le([["numSignerAccounts", di()], ["numReadonlySignerAccounts", di()], ["numReadonlyNonSignerAccounts", di()]]);
  }
  function pi() {
    return it([["numSignerAccounts", fi()], ["numReadonlySignerAccounts", fi()], ["numReadonlyNonSignerAccounts", fi()]]);
  }
  var mi;
  function hc() {
    return mi || (mi = he(Le([["programAddressIndex", Me()], ["accountIndices", _e(Me(), {
      size: st()
    })], ["data", Vf(Kt(), st())]]), t => t.accountIndices !== void 0 && t.data !== void 0 ? t : {
      ...t,
      accountIndices: t.accountIndices ?? [],
      data: t.data ?? new Uint8Array(0)
    })), mi;
  }
  var wi;
  function fc() {
    return wi || (wi = yt(it([["programAddressIndex", Ge()], ["accountIndices", ke(Ge(), {
      size: We()
    })], ["data", jf(Rn(), We())]]), t => {
      if (t.accountIndices.length && t.data.byteLength) return t;
      const {
        accountIndices: e,
        data: n,
        ...r
      } = t;
      return {
        ...r,
        ...(e.length ? {
          accountIndices: e
        } : null),
        ...(n.byteLength ? {
          data: n
        } : null)
      };
    })), wi;
  }
  function Eg(t, e, n = e) {
    if (!e.match(new RegExp(`^[${t}]*$`))) throw new V(sn, {
      alphabet: t,
      base: t.length,
      value: n
    });
  }
  var Ag = t => de({
      getSizeFromValue: e => {
        const [n, r] = gc(e, t[0]);
        if (!r) return e.length;
        const s = pc(r, t);
        return n.length + Math.ceil(s.toString(16).length / 2);
      },
      write(e, n, r) {
        if (Eg(t, e), e === "") return r;
        const [s, i] = gc(e, t[0]);
        if (!i) return n.set(new Uint8Array(s.length).fill(0), r), r + s.length;
        let o = pc(i, t);
        const a = [];
        for (; o > 0n;) a.unshift(Number(o % 256n)), o /= 256n;
        const c = [...Array(s.length).fill(0), ...a];
        return n.set(c, r), r + c.length;
      }
    }),
    Sg = t => se({
      read(e, n) {
        const r = n === 0 || n <= -e.byteLength ? e : e.slice(n);
        if (r.length === 0) return ["", e.length];
        let s = r.findIndex(c => c !== 0);
        s = s === -1 ? r.length : s;
        const i = t[0].repeat(s);
        if (s === r.length) return [i, e.length];
        const o = r.slice(s).reduce((c, l) => c * 256n + BigInt(l), 0n),
          a = _g(o, t);
        return [i + a, e.length];
      }
    });
  function gc(t, e) {
    const [n, r] = t.split(new RegExp(`((?!${e}).*)`));
    return [n, r];
  }
  function pc(t, e) {
    const n = BigInt(e.length);
    let r = 0n;
    for (const s of t) r *= n, r += BigInt(e.indexOf(s));
    return r;
  }
  function _g(t, e) {
    const n = BigInt(e.length),
      r = [];
    for (; t > 0n;) r.unshift(e[Number(t % n)]), t /= n;
    return r.join("");
  }
  var mc = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz",
    xg = () => Ag(mc),
    Ig = () => Sg(mc);
  function yi() {
    return he(mg(Tn(xg(), 32), {
      noneValue: "zeroes",
      prefix: null
    }), t => t ?? null);
  }
  function bi() {
    return kn(Ig(), 32);
  }
  function Tg() {
    return he(Le([["header", gi()], ["staticAccounts", _e(On(), {
      size: st()
    })], ["lifetimeToken", yi()], ["instructions", _e(hc(), {
      size: st()
    })]]), t => ({
      ...t,
      lifetimeToken: "lifetimeToken" in t ? t.lifetimeToken : void 0
    }));
  }
  function kg() {
    return yt(it([["header", pi()], ["staticAccounts", ke(zt(), {
      size: We()
    })], ["lifetimeToken", bi()], ["instructions", ke(fc(), {
      size: We()
    })]]), t => ({
      ...t,
      version: "legacy"
    }));
  }
  var vi = 128;
  function wc() {
    return de({
      getSizeFromValue: t => t === "legacy" ? 0 : 1,
      maxSize: 1,
      write: (t, e, n) => {
        if (t === "legacy") return n;
        if (t < 0 || t > 127) throw new V(uf, {
          actualVersion: t
        });
        if (t > li) throw new V(dr, {
          unsupportedVersion: t
        });
        return e.set([t | vi], n), n + 1;
      }
    });
  }
  function Nn() {
    return se({
      maxSize: 1,
      read: (t, e) => {
        const n = t[e];
        if ((n & vi) === 0) return ["legacy", e];
        {
          const r = n ^ vi;
          if (r > li) throw new V(dr, {
            unsupportedVersion: r
          });
          return [r, e + 1];
        }
      }
    });
  }
  var Ei;
  function Cg() {
    if (!Ei) {
      const t = _e(Me(), {
        size: st()
      });
      Ei = Le([["lookupTableAddress", On()], ["writableIndexes", t], ["readonlyIndexes", t]]);
    }
    return Ei;
  }
  var Ai;
  function Og() {
    if (!Ai) {
      const t = ke(Ge(), {
        size: We()
      });
      Ai = it([["lookupTableAddress", zt()], ["writableIndexes", t], ["readonlyIndexes", t]]);
    }
    return Ai;
  }
  function Rg() {
    return he(Le([["version", wc()], ["header", gi()], ["staticAccounts", _e(On(), {
      size: st()
    })], ["lifetimeToken", yi()], ["instructions", _e(hc(), {
      size: st()
    })], ["addressTableLookups", _e(Cg(), {
      size: st()
    })]]), t => ({
      ...t,
      addressTableLookups: t.addressTableLookups ?? [],
      lifetimeToken: "lifetimeToken" in t ? t.lifetimeToken : void 0
    }));
  }
  function Ng() {
    return yt(it([["version", Nn()], ["header", pi()], ["staticAccounts", ke(zt(), {
      size: We()
    })], ["lifetimeToken", bi()], ["instructions", ke(fc(), {
      size: We()
    })], ["addressTableLookups", ke(Og(), {
      size: We()
    })]]), ({
      addressTableLookups: t,
      ...e
    }) => t?.length ? {
      ...e,
      addressTableLookups: t,
      version: 0
    } : {
      ...e,
      version: 0
    });
  }
  var yc = 3,
    Mg = 4,
    Pg = 8,
    Bg = 16;
  function Lg(t) {
    const e = t & yc;
    if (e === 1 || e === 2) throw new V(yf, {
      mask: t
    });
    return e === yc;
  }
  function Dg(t) {
    return (t & Mg) !== 0;
  }
  function Ug(t) {
    return (t & Pg) !== 0;
  }
  function $g(t) {
    return (t & Bg) !== 0;
  }
  function zg() {
    return dc([[t => t.kind === "u32", he(Le([["value", si()]]), t => t)], [t => t.kind === "u64", he(Le([["value", ug()]]), t => t)]]);
  }
  function Fg() {
    return _e(zg(), {
      size: "remainder"
    });
  }
  function Kg(t) {
    const e = Lg(t),
      n = Dg(t),
      r = Ug(t),
      s = $g(t),
      i = yt(ii(), c => ({
        kind: "u32",
        value: c
      })),
      o = yt(dg(), c => ({
        kind: "u64",
        value: c
      })),
      a = pg();
    return yt(ac([e ? o : a, n ? i : a, r ? i : a, s ? i : a]), c => c.filter(Boolean));
  }
  function Vg() {
    return Le([["programAccountIndex", Me()], ["numInstructionAccounts", Me()], ["numInstructionDataBytes", cg()]]);
  }
  function jg() {
    return it([["programAccountIndex", Ge()], ["numInstructionAccounts", Ge()], ["numInstructionDataBytes", lg()]]);
  }
  function Hg() {
    return Le([["instructionAccountIndices", _e(Me(), {
      size: "remainder"
    })], ["instructionData", Kt()]]);
  }
  function Wg(t) {
    return it([["instructionAccountIndices", ke(Ge(), {
      size: t.numInstructionAccounts
    })], ["instructionData", kn(Rn(), t.numInstructionDataBytes)]]);
  }
  function Gg() {
    return he(Le([["version", wc()], ["header", gi()], ["configMask", si()], ["lifetimeToken", yi()], ["numInstructions", Me()], ["numStaticAccounts", Me()], ["staticAccounts", _e(On(), {
      size: "remainder"
    })], ["configValues", Fg()], ["instructionHeaders", _e(Vg(), {
      size: "remainder"
    })], ["instructionPayloads", _e(Hg(), {
      size: "remainder"
    })]]), t => ({
      ...t,
      lifetimeToken: "lifetimeToken" in t ? t.lifetimeToken : void 0
    }));
  }
  function Zg() {
    return se({
      read(t, e) {
        const [{
          header: n,
          configMask: r,
          lifetimeToken: s,
          numInstructions: i,
          numStaticAccounts: o
        }, a] = it([["version", Nn()], ["header", pi()], ["configMask", ii()], ["lifetimeToken", bi()], ["numInstructions", Ge()], ["numStaticAccounts", Ge()]]).read(t, e);
        let c = a;
        const [l, u] = ke(zt(), {
          size: o
        }).read(t, c);
        c = u;
        const [d, h] = Kg(r).read(t, c);
        c = h;
        const [f, p] = ke(jg(), {
          size: i
        }).read(t, c);
        c = p;
        const y = [];
        for (const b of f) {
          const [A, x] = Wg(b).read(t, c);
          y.push(A), c = x;
        }
        return [{
          configMask: r,
          configValues: d,
          header: n,
          instructionHeaders: f,
          instructionPayloads: y,
          lifetimeToken: s,
          numInstructions: i,
          numStaticAccounts: o,
          staticAccounts: l,
          version: 1
        }, c];
      }
    });
  }
  function bc() {
    return he(dc([[t => t.version === "legacy", Tg()], [t => t.version === 0, Rg()], [t => t.version === 1, Gg()]]), t => {
      if (t.version !== "legacy" && t.version > li) throw new V(dr, {
        unsupportedVersion: t.version
      });
      return t;
    });
  }
  function Si() {
    return se({
      read(t, e) {
        const [n] = Nn().read(t, e);
        return wg([[() => n === "legacy", kg()], [() => n === 0, Ng()], [() => n === 1, Zg()]]).read(t, e);
      }
    });
  }
  function Yg() {
    return Ff(bc(), Si());
  }
  var vc = Object.freeze({
    name: "Ed25519"
  });
  function Xg(t) {
    return new Uint8Array([48, 46, 2, 1, 0, 48, 5, 6, 3, 43, 101, 112, 4, 34, 4, 32, ...t]);
  }
  async function Ec(t, e = !1) {
    const n = t.byteLength;
    if (n !== 32) throw new V(rf, {
      actualLength: n
    });
    const r = Xg(t);
    return await crypto.subtle.importKey("pkcs8", r, vc, e, ["sign"]);
  }
  async function Jg(t, e = !1) {
    if (tc(), t.extractable === !1) throw new V(nf, {
      key: t
    });
    const n = await crypto.subtle.exportKey("jwk", t);
    return await crypto.subtle.importKey("jwk", {
      crv: "Ed25519",
      ext: e,
      key_ops: ["verify"],
      kty: "OKP",
      x: n.x
    }, "Ed25519", e, ["verify"]);
  }
  var _i;
  function qg(t) {
    if (_i || (_i = ei()), t.length < 64 || t.length > 88) return !1;
    const e = _i.encode(t);
    return Qg(e);
  }
  function Qg(t) {
    return t.byteLength === 64;
  }
  async function Ac(t, e) {
    ig();
    const n = await crypto.subtle.sign(vc, t, ja(e));
    return new Uint8Array(n);
  }
  async function ep(t, e = !1) {
    const n = Ec(t, e),
      [r, s] = await Promise.all([(e ? n : Ec(t, !0)).then(async i => await Jg(i, !0)), n]);
    return {
      privateKey: s,
      publicKey: r
    };
  }
  function Sc(t) {
    const e = Object.values(t);
    if (e.length === 0) throw new V(hf);
    return e.map(n => n || new Uint8Array(64).fill(0));
  }
  function tp() {
    return he(_e(Tn(Kt(), 64), {
      size: st()
    }), Sc);
  }
  function np(t) {
    return he(_e(Tn(Kt(), 64), {
      description: "signatures",
      size: t
    }), Sc);
  }
  var rp = 128,
    sp = 127;
  function ip(t) {
    if (t.length === 0) throw new V(gf);
    return Nn().decode(t) === 1 ? "messageFirst" : "signaturesFirst";
  }
  function op(t) {
    if (t.length === 0) throw new V(pf);
    const e = t[0];
    if ((e & rp) === 0) return "signaturesFirst";
    const n = e & sp;
    if (n === 0) throw new V(mf, {
      firstByte: e,
      transactionBytes: t
    });
    if (n === 1) return "messageFirst";
    throw new V(dr, {
      unsupportedVersion: n
    });
  }
  function xi() {
    return yg(t => ip(t.messageBytes) === "signaturesFirst", ap(), cp());
  }
  function ap() {
    return Le([["signatures", tp()], ["messageBytes", Kt()]]);
  }
  function Ii(t, e) {
    if (t.length < e + 2) throw new V(ff, {
      messageBytes: t
    });
    return t[e + 1];
  }
  function cp() {
    const t = Kt();
    return de({
      getSizeFromValue: e => {
        const n = Ii(e.messageBytes, 0);
        return e.messageBytes.length + n * 64;
      },
      write: (e, n, r) => {
        r = t.write(e.messageBytes, n, r);
        const s = Ii(e.messageBytes, 0);
        return r = np(s).write(e.signatures, n, r), r;
      }
    });
  }
  function Ti() {
    return bg(t => op(t) === "signaturesFirst", lp(), up());
  }
  function lp() {
    return yt(it([["signatures", ke(kn(Rn(), 64), {
      size: We()
    })], ["messageBytes", Rn()]]), hp);
  }
  function up() {
    return yt(dp(), fp);
  }
  function dp() {
    return se({
      read(t, e) {
        const n = Ii(t, e),
          r = n * 64,
          s = t.length - e - r;
        if (s < 0) throw new V(wf, {
          numExpectedSignatures: n,
          transactionBytes: t.subarray(e),
          transactionBytesLength: t.length - e
        });
        const i = t.subarray(e, e + s),
          [o, a] = ke(kn(Rn(), 64), {
            size: n
          }).read(t, e + s);
        return [{
          messageBytes: i,
          signatures: o
        }, a];
      }
    });
  }
  function hp(t) {
    const {
        messageBytes: e,
        signatures: n
      } = t,
      r = ac([Nn(), Zf(Ge(), 2), ke(zt(), {
        size: We()
      })]),
      [s, i, o] = r.decode(e),
      a = o.slice(0, i);
    if (a.length !== n.length) throw new V(Fa, {
      numRequiredSignatures: i,
      signaturesLength: n.length,
      signerAddresses: a
    });
    const c = _c(a, n);
    return {
      messageBytes: e,
      signatures: Object.freeze(c)
    };
  }
  function fp(t) {
    const {
        messageBytes: e,
        signatures: n
      } = t,
      r = e[1],
      i = ke(zt(), {
        size: r
      }).decode(e, 42);
    if (i.length !== n.length) throw new V(Fa, {
      numRequiredSignatures: r,
      signaturesLength: n.length,
      signerAddresses: i
    });
    const o = _c(i, n);
    return {
      messageBytes: e,
      signatures: o
    };
  }
  function _c(t, e) {
    const n = {};
    return t.forEach((r, s) => {
      const i = e[s];
      i.every(o => o === 0) ? n[r] = null : n[r] = i;
    }), Object.freeze(n);
  }
  async function xc(t, e) {
    let n, r;
    if (await Promise.all(t.map(async s => {
      const i = await nc(s.publicKey),
        o = e.signatures[i];
      if (o === void 0) {
        r ||= new Set(), r.add(i);
        return;
      }
      if (r) return;
      const a = await Ac(s.privateKey, e.messageBytes);
      o !== null && Uf(a, o) || (n ||= {}, n[i] = a);
    })), r && r.size > 0) {
      const s = Object.keys(e.signatures);
      throw new V(df, {
        expectedAddresses: s,
        unexpectedAddresses: [...r]
      });
    }
    return n ? Object.freeze({
      ...e,
      signatures: Object.freeze({
        ...e.signatures,
        ...n
      })
    }) : e;
  }
  function gp(t) {
    const e = xi().encode(t);
    return qa().decode(e);
  }
  var pp = 1232,
    mp = 4096;
  function wp(t) {
    const r = t.messageBytes[0];
    return (r & 128) !== 0 && (r & 127) === 1 ? mp : pp;
  }
  var yp = new Uint8Array([255, 115, 111, 108, 97, 110, 97, 32, 111, 102, 102, 99, 104, 97, 105, 110]);
  function bp() {
    return oc(yp);
  }
  function vp(...t) {
    return gg(Le(t), [bp()]);
  }
  function Ep(t) {
    return e => {
      if (e > 1) throw new V(of, {
        unsupportedVersion: e
      });
      if (e !== t) throw new V(cf, {
        actualVersion: e,
        expectedVersion: t
      });
      return e;
    };
  }
  function Ap(t, ...e) {
    return vp(["version", he(Me(), Ep(t))], ...e);
  }
  function Sp() {
    return (t, e) => {
      if (t.length !== e.length) return t.length < e.length ? -1 : 1;
      for (let n = 0; n < t.length; n++) if (t[n] !== e[n]) return t[n] < e[n] ? -1 : 1;
      return 0;
    };
  }
  function _p() {
    return Ap(1, ["requiredSignatories", he(he(_e(Kt(), {
      size: Me()
    }), t => t.toSorted(Sp())), t => {
      if (t.length === 0) throw new V(sf);
      const e = new Set();
      for (const {
        address: r
      } of t) {
        if (e.has(r)) throw new V(lf);
        e.add(r);
      }
      const n = On();
      return t.map(({
        address: r
      }) => n.encode(r));
    })]);
  }
  function Ic() {
    return he(mr([_p(), hr()]), t => {
      const {
        content: e,
        ...n
      } = t;
      if (e.length === 0) throw new V(af);
      return [n, e];
    });
  }
  function xp(t, e) {
    const n = e.encode(t),
      r = {};
    for (const {
      address: s
    } of t.requiredSignatories) r[s] = null;
    return Object.freeze({
      content: n,
      signatures: Object.freeze(r)
    });
  }
  function ki(t) {
    return xp(t, Ic());
  }
  async function Ip(t) {
    const e = await nc(t.publicKey);
    return Object.freeze({
      address: e,
      keyPair: t,
      signMessages: r => Promise.all(r.map(async s => Object.freeze({
        [e]: await Ac(t.privateKey, s.content)
      }))),
      signTransactions: r => Promise.all(r.map(async s => {
        const i = await xc([t], s);
        return Object.freeze({
          [e]: i.signatures[e]
        });
      }))
    });
  }
  async function Tp(t, e) {
    return await Ip(await ep(t, e));
  }
  var kp = globalThis.TextEncoder;
  function Cp(t, e = {}) {
    return Object.freeze({
      content: typeof t == "string" ? new kp().encode(t) : t,
      signatures: Object.freeze({
        ...e
      })
    });
  }
  class Encoding {
    static unmarshalBase64(e) {
      return ng().encode(e);
    }
    static marshalBase64(e) {
      if (!ArrayBuffer.isView(e) || Object.prototype.toString.call(e) !== "[object Uint8Array]") throw new TypeError(`marshalBase64 value must be a Uint8Array, received ${typeof e}`);
      return qa().decode(e);
    }
    static unmarshalBase58(e) {
      return ei().encode(e);
    }
    static marshalBase58(e) {
      return Ya().decode(e);
    }
    static unmarshalHex(e) {
      return Qf().encode(e);
    }
    static marshalHex(e) {
      return eg().decode(e);
    }
  }
  const Mn = {
    id: Hh(),
    uiMode: "popup",
    selectedAccountIdx: 0,
    passwordSalt: Encoding.marshalBase64(PasswordCipher.generateSalt()),
    showBalances: !0,
    lockDelayMinutes: 30,
    explorer: "solscan",
    phantomCompat: !1,
    holdingsValueFilter: 0,
    tickerWidget: "verified",
    tickerDisabledSites: [],
    jupiterTelemetry: false
  };
  class WalletSettings {
    static mutex = new fe();
    static #e = ExtensionStorage.defineItem("local:user_settings", {
      init: () => Mn,
      version: 4,
      migrations: {
        2: e => {
          const {
            jupiterAutoApproveNotifications: n,
            ...r
          } = e;
          return {
            ...r,
            autoApproveNotifications: n ?? !0
          };
        },
        3: e => {
          const {
            tickerWidget: n,
            ...r
          } = e;
          return {
            ...Mn,
            ...r,
            skipReviewStep: !1,
            tickerWidget: n ? "enable" : "disable"
          };
        },
        4: async e => {
          (await ExtensionStorage.getItem("local:auto_approve_config")) == null && (await ExtensionStorage.setItem("local:auto_approve_config", {
            jupiterAutoApprove: e.jupiterAutoApprove,
            meteoraAutoApprove: e.meteoraAutoApprove,
            orbAutoApprove: e.orbAutoApprove,
            autoApproveNotifications: e.autoApproveNotifications,
            perTxUsd: null
          }));
          const {
            skipReviewStep: r,
            jupiterAutoApprove: s,
            meteoraAutoApprove: i,
            orbAutoApprove: o,
            autoApproveNotifications: a,
            ...c
          } = e;
          return c;
        }
      }
    });
    static async get() {
      return this.mutex.runExclusive(async () => {
        const e = await this.#e.getValue();
        return {
          ...Mn,
          ...e
        };
      });
    }
    static async update(e) {
      return this.mutex.runExclusive(async () => {
        const n = await this.#e.getValue(),
          r = {
            ...Mn,
            ...n
          },
          s = {
            ...r,
            ...(typeof e == "function" ? e(r) : e)
          };
        return await this.#e.setValue(s), {
          previous: r,
          current: s
        };
      });
    }
    static async reset() {
      return this.mutex.runExclusive(async () => this.#e.setValue({
        ...Mn,
        passwordSalt: Encoding.marshalBase64(PasswordCipher.generateSalt())
      }));
    }
  }
  const Ci = "auto-lock-alarm";
  class AutoLockAlarm {
    static #e = new fe();
    static async reset() {
      return this.#e.runExclusive(async () => {
        const {
          lockDelayMinutes: e
        } = await WalletSettings.get();
        return e <= 0 ? await $.alarms.clear(Ci) : await $.alarms.create(Ci, {
          delayInMinutes: e
        }), {};
      });
    }
  }
  const an = typeof globalThis == "object" && "crypto" in globalThis ? globalThis.crypto : void 0; /*! noble-hashes - MIT License (c) 2022 Paul Miller (paulmillr.com) */
  function Tc(t) {
    return t instanceof Uint8Array || ArrayBuffer.isView(t) && t.constructor.name === "Uint8Array";
  }
  function Vt(t) {
    if (!Number.isSafeInteger(t) || t < 0) throw new Error("positive integer expected, got " + t);
  }
  function ze(t, ...e) {
    if (!Tc(t)) throw new Error("Uint8Array expected");
    if (e.length > 0 && !e.includes(t.length)) throw new Error("Uint8Array expected of length " + e + ", got length=" + t.length);
  }
  function kc(t) {
    if (typeof t != "function" || typeof t.create != "function") throw new Error("Hash should be wrapped by utils.createHasher");
    Vt(t.outputLen), Vt(t.blockLen);
  }
  function wr(t, e = !0) {
    if (t.destroyed) throw new Error("Hash instance has been destroyed");
    if (e && t.finished) throw new Error("Hash#digest() has already been called");
  }
  function Op(t, e) {
    ze(t);
    const n = e.outputLen;
    if (t.length < n) throw new Error("digestInto() expects output buffer of length at least " + n);
  }
  function ot(...t) {
    for (let e = 0; e < t.length; e++) t[e].fill(0);
  }
  function cn(t) {
    return new DataView(t.buffer, t.byteOffset, t.byteLength);
  }
  function Ze(t, e) {
    return t << 32 - e | t >>> e;
  }
  function yr(t, e) {
    return t << e | t >>> 32 - e >>> 0;
  }
  const Cc = typeof Uint8Array.from([]).toHex == "function" && typeof Uint8Array.fromHex == "function",
    Rp = Array.from({
      length: 256
    }, (t, e) => e.toString(16).padStart(2, "0"));
  function Ye(t) {
    if (ze(t), Cc) return t.toHex();
    let e = "";
    for (let n = 0; n < t.length; n++) e += Rp[t[n]];
    return e;
  }
  const at = {
    _0: 48,
    _9: 57,
    A: 65,
    F: 70,
    a: 97,
    f: 102
  };
  function Oc(t) {
    if (t >= at._0 && t <= at._9) return t - at._0;
    if (t >= at.A && t <= at.F) return t - (at.A - 10);
    if (t >= at.a && t <= at.f) return t - (at.a - 10);
  }
  function Ri(t) {
    if (typeof t != "string") throw new Error("hex string expected, got " + typeof t);
    if (Cc) return Uint8Array.fromHex(t);
    const e = t.length,
      n = e / 2;
    if (e % 2) throw new Error("hex string expected, got unpadded hex of length " + e);
    const r = new Uint8Array(n);
    for (let s = 0, i = 0; s < n; s++, i += 2) {
      const o = Oc(t.charCodeAt(i)),
        a = Oc(t.charCodeAt(i + 1));
      if (o === void 0 || a === void 0) {
        const c = t[i] + t[i + 1];
        throw new Error('hex string expected, got non-hex character "' + c + '" at index ' + i);
      }
      r[s] = o * 16 + a;
    }
    return r;
  }
  function Ni(t) {
    if (typeof t != "string") throw new Error("string expected");
    return new Uint8Array(new TextEncoder().encode(t));
  }
  function Mi(t) {
    return typeof t == "string" && (t = Ni(t)), ze(t), t;
  }
  function Rc(t) {
    return typeof t == "string" && (t = Ni(t)), ze(t), t;
  }
  function br(...t) {
    let e = 0;
    for (let r = 0; r < t.length; r++) {
      const s = t[r];
      ze(s), e += s.length;
    }
    const n = new Uint8Array(e);
    for (let r = 0, s = 0; r < t.length; r++) {
      const i = t[r];
      n.set(i, s), s += i.length;
    }
    return n;
  }
  function Np(t, e) {
    if (e !== void 0 && {}.toString.call(e) !== "[object Object]") throw new Error("options should be object or undefined");
    return Object.assign(t, e);
  }
  class Nc {}
  function Pi(t) {
    const e = r => t().update(Mi(r)).digest(),
      n = t();
    return e.outputLen = n.outputLen, e.blockLen = n.blockLen, e.create = () => t(), e;
  }
  function Mc(t = 32) {
    if (an && typeof an.getRandomValues == "function") return an.getRandomValues(new Uint8Array(t));
    if (an && typeof an.randomBytes == "function") return Uint8Array.from(an.randomBytes(t));
    throw new Error("crypto.getRandomValues must be defined");
  }
  function Mp(t, e, n, r) {
    if (typeof t.setBigUint64 == "function") return t.setBigUint64(e, n, r);
    const s = BigInt(32),
      i = BigInt(4294967295),
      o = Number(n >> s & i),
      a = Number(n & i),
      c = r ? 4 : 0,
      l = r ? 0 : 4;
    t.setUint32(e + c, o, r), t.setUint32(e + l, a, r);
  }
  function Pp(t, e, n) {
    return t & e ^ ~t & n;
  }
  function Bp(t, e, n) {
    return t & e ^ t & n ^ e & n;
  }
  let Bi = class extends Nc {
    constructor(e, n, r, s) {
      super(), this.finished = !1, this.length = 0, this.pos = 0, this.destroyed = !1, this.blockLen = e, this.outputLen = n, this.padOffset = r, this.isLE = s, this.buffer = new Uint8Array(e), this.view = cn(this.buffer);
    }
    update(e) {
      wr(this), e = Mi(e), ze(e);
      const {
          view: n,
          buffer: r,
          blockLen: s
        } = this,
        i = e.length;
      for (let o = 0; o < i;) {
        const a = Math.min(s - this.pos, i - o);
        if (a === s) {
          const c = cn(e);
          for (; s <= i - o; o += s) this.process(c, o);
          continue;
        }
        r.set(e.subarray(o, o + a), this.pos), this.pos += a, o += a, this.pos === s && (this.process(n, 0), this.pos = 0);
      }
      return this.length += e.length, this.roundClean(), this;
    }
    digestInto(e) {
      wr(this), Op(e, this), this.finished = !0;
      const {
        buffer: n,
        view: r,
        blockLen: s,
        isLE: i
      } = this;
      let {
        pos: o
      } = this;
      n[o++] = 128, ot(this.buffer.subarray(o)), this.padOffset > s - o && (this.process(r, 0), o = 0);
      for (let d = o; d < s; d++) n[d] = 0;
      Mp(r, s - 8, BigInt(this.length * 8), i), this.process(r, 0);
      const a = cn(e),
        c = this.outputLen;
      if (c % 4) throw new Error("_sha2: outputLen should be aligned to 32bit");
      const l = c / 4,
        u = this.get();
      if (l > u.length) throw new Error("_sha2: outputLen bigger than state");
      for (let d = 0; d < l; d++) a.setUint32(4 * d, u[d], i);
    }
    digest() {
      const {
        buffer: e,
        outputLen: n
      } = this;
      this.digestInto(e);
      const r = e.slice(0, n);
      return this.destroy(), r;
    }
    _cloneInto(e) {
      e || (e = new this.constructor()), e.set(...this.get());
      const {
        blockLen: n,
        buffer: r,
        length: s,
        finished: i,
        destroyed: o,
        pos: a
      } = this;
      return e.destroyed = o, e.finished = i, e.length = s, e.pos = a, s % n && e.buffer.set(r), e;
    }
    clone() {
      return this._cloneInto();
    }
  };
  const Et = Uint32Array.from([1779033703, 3144134277, 1013904242, 2773480762, 1359893119, 2600822924, 528734635, 1541459225]),
    Ee = Uint32Array.from([1779033703, 4089235720, 3144134277, 2227873595, 1013904242, 4271175723, 2773480762, 1595750129, 1359893119, 2917565137, 2600822924, 725511199, 528734635, 4215389547, 1541459225, 327033209]),
    vr = BigInt(2 ** 32 - 1),
    Pc = BigInt(32);
  function Lp(t, e = !1) {
    return e ? {
      h: Number(t & vr),
      l: Number(t >> Pc & vr)
    } : {
      h: Number(t >> Pc & vr) | 0,
      l: Number(t & vr) | 0
    };
  }
  function Dp(t, e = !1) {
    const n = t.length;
    let r = new Uint32Array(n),
      s = new Uint32Array(n);
    for (let i = 0; i < n; i++) {
      const {
        h: o,
        l: a
      } = Lp(t[i], e);
      [r[i], s[i]] = [o, a];
    }
    return [r, s];
  }
  const Bc = (t, e, n) => t >>> n,
    Lc = (t, e, n) => t << 32 - n | e >>> n,
    ln = (t, e, n) => t >>> n | e << 32 - n,
    un = (t, e, n) => t << 32 - n | e >>> n,
    Er = (t, e, n) => t << 64 - n | e >>> n - 32,
    Ar = (t, e, n) => t >>> n - 32 | e << 64 - n;
  function ct(t, e, n, r) {
    const s = (e >>> 0) + (r >>> 0);
    return {
      h: t + n + (s / 4294967296 | 0) | 0,
      l: s | 0
    };
  }
  const Up = (t, e, n) => (t >>> 0) + (e >>> 0) + (n >>> 0),
    $p = (t, e, n, r) => e + n + r + (t / 2 ** 32 | 0) | 0,
    zp = (t, e, n, r) => (t >>> 0) + (e >>> 0) + (n >>> 0) + (r >>> 0),
    Fp = (t, e, n, r, s) => e + n + r + s + (t / 2 ** 32 | 0) | 0,
    Kp = (t, e, n, r, s) => (t >>> 0) + (e >>> 0) + (n >>> 0) + (r >>> 0) + (s >>> 0),
    Vp = (t, e, n, r, s, i) => e + n + r + s + i + (t / 2 ** 32 | 0) | 0,
    jp = Uint32Array.from([1116352408, 1899447441, 3049323471, 3921009573, 961987163, 1508970993, 2453635748, 2870763221, 3624381080, 310598401, 607225278, 1426881987, 1925078388, 2162078206, 2614888103, 3248222580, 3835390401, 4022224774, 264347078, 604807628, 770255983, 1249150122, 1555081692, 1996064986, 2554220882, 2821834349, 2952996808, 3210313671, 3336571891, 3584528711, 113926993, 338241895, 666307205, 773529912, 1294757372, 1396182291, 1695183700, 1986661051, 2177026350, 2456956037, 2730485921, 2820302411, 3259730800, 3345764771, 3516065817, 3600352804, 4094571909, 275423344, 430227734, 506948616, 659060556, 883997877, 958139571, 1322822218, 1537002063, 1747873779, 1955562222, 2024104815, 2227730452, 2361852424, 2428436474, 2756734187, 3204031479, 3329325298]),
    At = new Uint32Array(64);
  class Hp extends Bi {
    constructor(e = 32) {
      super(64, e, 8, !1), this.A = Et[0] | 0, this.B = Et[1] | 0, this.C = Et[2] | 0, this.D = Et[3] | 0, this.E = Et[4] | 0, this.F = Et[5] | 0, this.G = Et[6] | 0, this.H = Et[7] | 0;
    }
    get() {
      const {
        A: e,
        B: n,
        C: r,
        D: s,
        E: i,
        F: o,
        G: a,
        H: c
      } = this;
      return [e, n, r, s, i, o, a, c];
    }
    set(e, n, r, s, i, o, a, c) {
      this.A = e | 0, this.B = n | 0, this.C = r | 0, this.D = s | 0, this.E = i | 0, this.F = o | 0, this.G = a | 0, this.H = c | 0;
    }
    process(e, n) {
      for (let d = 0; d < 16; d++, n += 4) At[d] = e.getUint32(n, !1);
      for (let d = 16; d < 64; d++) {
        const h = At[d - 15],
          f = At[d - 2],
          p = Ze(h, 7) ^ Ze(h, 18) ^ h >>> 3,
          y = Ze(f, 17) ^ Ze(f, 19) ^ f >>> 10;
        At[d] = y + At[d - 7] + p + At[d - 16] | 0;
      }
      let {
        A: r,
        B: s,
        C: i,
        D: o,
        E: a,
        F: c,
        G: l,
        H: u
      } = this;
      for (let d = 0; d < 64; d++) {
        const h = Ze(a, 6) ^ Ze(a, 11) ^ Ze(a, 25),
          f = u + h + Pp(a, c, l) + jp[d] + At[d] | 0,
          y = (Ze(r, 2) ^ Ze(r, 13) ^ Ze(r, 22)) + Bp(r, s, i) | 0;
        u = l, l = c, c = a, a = o + f | 0, o = i, i = s, s = r, r = f + y | 0;
      }
      r = r + this.A | 0, s = s + this.B | 0, i = i + this.C | 0, o = o + this.D | 0, a = a + this.E | 0, c = c + this.F | 0, l = l + this.G | 0, u = u + this.H | 0, this.set(r, s, i, o, a, c, l, u);
    }
    roundClean() {
      ot(At);
    }
    destroy() {
      this.set(0, 0, 0, 0, 0, 0, 0, 0), ot(this.buffer);
    }
  }
  const Dc = Dp(["0x428a2f98d728ae22", "0x7137449123ef65cd", "0xb5c0fbcfec4d3b2f", "0xe9b5dba58189dbbc", "0x3956c25bf348b538", "0x59f111f1b605d019", "0x923f82a4af194f9b", "0xab1c5ed5da6d8118", "0xd807aa98a3030242", "0x12835b0145706fbe", "0x243185be4ee4b28c", "0x550c7dc3d5ffb4e2", "0x72be5d74f27b896f", "0x80deb1fe3b1696b1", "0x9bdc06a725c71235", "0xc19bf174cf692694", "0xe49b69c19ef14ad2", "0xefbe4786384f25e3", "0x0fc19dc68b8cd5b5", "0x240ca1cc77ac9c65", "0x2de92c6f592b0275", "0x4a7484aa6ea6e483", "0x5cb0a9dcbd41fbd4", "0x76f988da831153b5", "0x983e5152ee66dfab", "0xa831c66d2db43210", "0xb00327c898fb213f", "0xbf597fc7beef0ee4", "0xc6e00bf33da88fc2", "0xd5a79147930aa725", "0x06ca6351e003826f", "0x142929670a0e6e70", "0x27b70a8546d22ffc", "0x2e1b21385c26c926", "0x4d2c6dfc5ac42aed", "0x53380d139d95b3df", "0x650a73548baf63de", "0x766a0abb3c77b2a8", "0x81c2c92e47edaee6", "0x92722c851482353b", "0xa2bfe8a14cf10364", "0xa81a664bbc423001", "0xc24b8b70d0f89791", "0xc76c51a30654be30", "0xd192e819d6ef5218", "0xd69906245565a910", "0xf40e35855771202a", "0x106aa07032bbd1b8", "0x19a4c116b8d2d0c8", "0x1e376c085141ab53", "0x2748774cdf8eeb99", "0x34b0bcb5e19b48a8", "0x391c0cb3c5c95a63", "0x4ed8aa4ae3418acb", "0x5b9cca4f7763e373", "0x682e6ff3d6b2b8a3", "0x748f82ee5defb2fc", "0x78a5636f43172f60", "0x84c87814a1f0ab72", "0x8cc702081a6439ec", "0x90befffa23631e28", "0xa4506cebde82bde9", "0xbef9a3f7b2c67915", "0xc67178f2e372532b", "0xca273eceea26619c", "0xd186b8c721c0c207", "0xeada7dd6cde0eb1e", "0xf57d4f7fee6ed178", "0x06f067aa72176fba", "0x0a637dc5a2c898a6", "0x113f9804bef90dae", "0x1b710b35131c471b", "0x28db77f523047d84", "0x32caab7b40c72493", "0x3c9ebe0a15c9bebc", "0x431d67c49c100d4c", "0x4cc5d4becb3e42b6", "0x597f299cfc657e2a", "0x5fcb6fab3ad6faec", "0x6c44198c4a475817"].map(t => BigInt(t))),
    Wp = Dc[0],
    Gp = Dc[1],
    St = new Uint32Array(80),
    _t = new Uint32Array(80);
  class Zp extends Bi {
    constructor(e = 64) {
      super(128, e, 16, !1), this.Ah = Ee[0] | 0, this.Al = Ee[1] | 0, this.Bh = Ee[2] | 0, this.Bl = Ee[3] | 0, this.Ch = Ee[4] | 0, this.Cl = Ee[5] | 0, this.Dh = Ee[6] | 0, this.Dl = Ee[7] | 0, this.Eh = Ee[8] | 0, this.El = Ee[9] | 0, this.Fh = Ee[10] | 0, this.Fl = Ee[11] | 0, this.Gh = Ee[12] | 0, this.Gl = Ee[13] | 0, this.Hh = Ee[14] | 0, this.Hl = Ee[15] | 0;
    }
    get() {
      const {
        Ah: e,
        Al: n,
        Bh: r,
        Bl: s,
        Ch: i,
        Cl: o,
        Dh: a,
        Dl: c,
        Eh: l,
        El: u,
        Fh: d,
        Fl: h,
        Gh: f,
        Gl: p,
        Hh: y,
        Hl: g
      } = this;
      return [e, n, r, s, i, o, a, c, l, u, d, h, f, p, y, g];
    }
    set(e, n, r, s, i, o, a, c, l, u, d, h, f, p, y, g) {
      this.Ah = e | 0, this.Al = n | 0, this.Bh = r | 0, this.Bl = s | 0, this.Ch = i | 0, this.Cl = o | 0, this.Dh = a | 0, this.Dl = c | 0, this.Eh = l | 0, this.El = u | 0, this.Fh = d | 0, this.Fl = h | 0, this.Gh = f | 0, this.Gl = p | 0, this.Hh = y | 0, this.Hl = g | 0;
    }
    process(e, n) {
      for (let x = 0; x < 16; x++, n += 4) St[x] = e.getUint32(n), _t[x] = e.getUint32(n += 4);
      for (let x = 16; x < 80; x++) {
        const E = St[x - 15] | 0,
          m = _t[x - 15] | 0,
          w = ln(E, m, 1) ^ ln(E, m, 8) ^ Bc(E, m, 7),
          v = un(E, m, 1) ^ un(E, m, 8) ^ Lc(E, m, 7),
          _ = St[x - 2] | 0,
          T = _t[x - 2] | 0,
          C = ln(_, T, 19) ^ Er(_, T, 61) ^ Bc(_, T, 6),
          U = un(_, T, 19) ^ Ar(_, T, 61) ^ Lc(_, T, 6),
          O = zp(v, U, _t[x - 7], _t[x - 16]),
          S = Fp(O, w, C, St[x - 7], St[x - 16]);
        St[x] = S | 0, _t[x] = O | 0;
      }
      let {
        Ah: r,
        Al: s,
        Bh: i,
        Bl: o,
        Ch: a,
        Cl: c,
        Dh: l,
        Dl: u,
        Eh: d,
        El: h,
        Fh: f,
        Fl: p,
        Gh: y,
        Gl: g,
        Hh: b,
        Hl: A
      } = this;
      for (let x = 0; x < 80; x++) {
        const E = ln(d, h, 14) ^ ln(d, h, 18) ^ Er(d, h, 41),
          m = un(d, h, 14) ^ un(d, h, 18) ^ Ar(d, h, 41),
          w = d & f ^ ~d & y,
          v = h & p ^ ~h & g,
          _ = Kp(A, m, v, Gp[x], _t[x]),
          T = Vp(_, b, E, w, Wp[x], St[x]),
          C = _ | 0,
          U = ln(r, s, 28) ^ Er(r, s, 34) ^ Er(r, s, 39),
          O = un(r, s, 28) ^ Ar(r, s, 34) ^ Ar(r, s, 39),
          S = r & i ^ r & a ^ i & a,
          k = s & o ^ s & c ^ o & c;
        b = y | 0, A = g | 0, y = f | 0, g = p | 0, f = d | 0, p = h | 0, {
          h: d,
          l: h
        } = ct(l | 0, u | 0, T | 0, C | 0), l = a | 0, u = c | 0, a = i | 0, c = o | 0, i = r | 0, o = s | 0;
        const I = Up(C, O, k);
        r = $p(I, T, U, S), s = I | 0;
      }
      ({
        h: r,
        l: s
      } = ct(this.Ah | 0, this.Al | 0, r | 0, s | 0)), {
        h: i,
        l: o
      } = ct(this.Bh | 0, this.Bl | 0, i | 0, o | 0), {
        h: a,
        l: c
      } = ct(this.Ch | 0, this.Cl | 0, a | 0, c | 0), {
        h: l,
        l: u
      } = ct(this.Dh | 0, this.Dl | 0, l | 0, u | 0), {
        h: d,
        l: h
      } = ct(this.Eh | 0, this.El | 0, d | 0, h | 0), {
        h: f,
        l: p
      } = ct(this.Fh | 0, this.Fl | 0, f | 0, p | 0), {
        h: y,
        l: g
      } = ct(this.Gh | 0, this.Gl | 0, y | 0, g | 0), {
        h: b,
        l: A
      } = ct(this.Hh | 0, this.Hl | 0, b | 0, A | 0), this.set(r, s, i, o, a, c, l, u, d, h, f, p, y, g, b, A);
    }
    roundClean() {
      ot(St, _t);
    }
    destroy() {
      ot(this.buffer), this.set(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0);
    }
  }
  const Uc = Pi(() => new Hp()),
    Sr = Pi(() => new Zp()); /*! noble-curves - MIT License (c) 2022 Paul Miller (paulmillr.com) */
  const Li = BigInt(0),
    Di = BigInt(1);
  function Ui(t, e) {
    if (typeof e != "boolean") throw new Error(t + " boolean expected, got " + e);
  }
  function $c(t) {
    if (typeof t != "string") throw new Error("hex string expected, got " + typeof t);
    return t === "" ? Li : BigInt("0x" + t);
  }
  function Yp(t) {
    return $c(Ye(t));
  }
  function _r(t) {
    return ze(t), $c(Ye(Uint8Array.from(t).reverse()));
  }
  function zc(t, e) {
    return Ri(t.toString(16).padStart(e * 2, "0"));
  }
  function $i(t, e) {
    return zc(t, e).reverse();
  }
  function lt(t, e, n) {
    let r;
    if (typeof e == "string") try {
      r = Ri(e);
    } catch (i) {
      throw new Error(t + " must be hex string or Uint8Array, cause: " + i);
    } else if (Tc(e)) r = Uint8Array.from(e);else throw new Error(t + " must be hex string or Uint8Array");
    const s = r.length;
    if (typeof n == "number" && s !== n) throw new Error(t + " of length " + n + " expected, got " + s);
    return r;
  }
  function zi(t, e) {
    if (t.length !== e.length) return !1;
    let n = 0;
    for (let r = 0; r < t.length; r++) n |= t[r] ^ e[r];
    return n === 0;
  }
  const Fi = t => typeof t == "bigint" && Li <= t;
  function Xp(t, e, n) {
    return Fi(t) && Fi(e) && Fi(n) && e <= t && t < n;
  }
  function Pn(t, e, n, r) {
    if (!Xp(e, n, r)) throw new Error("expected valid " + t + ": " + n + " <= n < " + r + ", got " + e);
  }
  function Jp(t) {
    let e;
    for (e = 0; t > Li; t >>= Di, e += 1);
    return e;
  }
  const Ki = t => (Di << BigInt(t)) - Di;
  function Vi(t, e, n = {}) {
    if (!t || typeof t != "object") throw new Error("expected valid options object");
    function r(s, i, o) {
      const a = t[s];
      if (o && a === void 0) return;
      const c = typeof a;
      if (c !== i || a === null) throw new Error(`param "${s}" is invalid: expected ${i}, got ${c}`);
    }
    Object.entries(e).forEach(([s, i]) => r(s, i, !1)), Object.entries(n).forEach(([s, i]) => r(s, i, !0));
  }
  function Fc(t) {
    const e = new WeakMap();
    return (n, ...r) => {
      const s = e.get(n);
      if (s !== void 0) return s;
      const i = t(n, ...r);
      return e.set(n, i), i;
    };
  } /*! noble-curves - MIT License (c) 2022 Paul Miller (paulmillr.com) */
  const Ce = BigInt(0),
    xe = BigInt(1),
    jt = BigInt(2),
    qp = BigInt(3),
    Kc = BigInt(4),
    Vc = BigInt(5),
    jc = BigInt(8);
  function pe(t, e) {
    const n = t % e;
    return n >= Ce ? n : e + n;
  }
  function Xe(t, e, n) {
    let r = t;
    for (; e-- > Ce;) r *= r, r %= n;
    return r;
  }
  function Hc(t, e) {
    if (t === Ce) throw new Error("invert: expected non-zero number");
    if (e <= Ce) throw new Error("invert: expected positive modulus, got " + e);
    let n = pe(t, e),
      r = e,
      s = Ce,
      i = xe;
    for (; n !== Ce;) {
      const a = r / n,
        c = r % n,
        l = s - i * a;
      r = n, n = c, s = i, i = l;
    }
    if (r !== xe) throw new Error("invert: does not exist");
    return pe(s, e);
  }
  function Wc(t, e) {
    const n = (t.ORDER + xe) / Kc,
      r = t.pow(e, n);
    if (!t.eql(t.sqr(r), e)) throw new Error("Cannot find square root");
    return r;
  }
  function Qp(t, e) {
    const n = (t.ORDER - Vc) / jc,
      r = t.mul(e, jt),
      s = t.pow(r, n),
      i = t.mul(e, s),
      o = t.mul(t.mul(i, jt), s),
      a = t.mul(i, t.sub(o, t.ONE));
    if (!t.eql(t.sqr(a), e)) throw new Error("Cannot find square root");
    return a;
  }
  function em(t) {
    if (t < BigInt(3)) throw new Error("sqrt is not defined for small field");
    let e = t - xe,
      n = 0;
    for (; e % jt === Ce;) e /= jt, n++;
    let r = jt;
    const s = xr(t);
    for (; Zc(s, r) === 1;) if (r++ > 1e3) throw new Error("Cannot find square root: probably non-prime P");
    if (n === 1) return Wc;
    let i = s.pow(r, e);
    const o = (e + xe) / jt;
    return function (c, l) {
      if (c.is0(l)) return l;
      if (Zc(c, l) !== 1) throw new Error("Cannot find square root");
      let u = n,
        d = c.mul(c.ONE, i),
        h = c.pow(l, e),
        f = c.pow(l, o);
      for (; !c.eql(h, c.ONE);) {
        if (c.is0(h)) return c.ZERO;
        let p = 1,
          y = c.sqr(h);
        for (; !c.eql(y, c.ONE);) if (p++, y = c.sqr(y), p === u) throw new Error("Cannot find square root");
        const g = xe << BigInt(u - p - 1),
          b = c.pow(d, g);
        u = p, d = c.sqr(b), h = c.mul(h, d), f = c.mul(f, b);
      }
      return f;
    };
  }
  function tm(t) {
    return t % Kc === qp ? Wc : t % jc === Vc ? Qp : em(t);
  }
  const nm = (t, e) => (pe(t, e) & xe) === xe,
    rm = ["create", "isValid", "is0", "neg", "inv", "sqrt", "sqr", "eql", "add", "sub", "mul", "pow", "div", "addN", "subN", "mulN", "sqrN"];
  function sm(t) {
    const e = {
        ORDER: "bigint",
        MASK: "bigint",
        BYTES: "number",
        BITS: "number"
      },
      n = rm.reduce((r, s) => (r[s] = "function", r), e);
    return Vi(t, n), t;
  }
  function im(t, e, n) {
    if (n < Ce) throw new Error("invalid exponent, negatives unsupported");
    if (n === Ce) return t.ONE;
    if (n === xe) return e;
    let r = t.ONE,
      s = e;
    for (; n > Ce;) n & xe && (r = t.mul(r, s)), s = t.sqr(s), n >>= xe;
    return r;
  }
  function Gc(t, e, n = !1) {
    const r = new Array(e.length).fill(n ? t.ZERO : void 0),
      s = e.reduce((o, a, c) => t.is0(a) ? o : (r[c] = o, t.mul(o, a)), t.ONE),
      i = t.inv(s);
    return e.reduceRight((o, a, c) => t.is0(a) ? o : (r[c] = t.mul(o, r[c]), t.mul(o, a)), i), r;
  }
  function Zc(t, e) {
    const n = (t.ORDER - xe) / jt,
      r = t.pow(e, n),
      s = t.eql(r, t.ONE),
      i = t.eql(r, t.ZERO),
      o = t.eql(r, t.neg(t.ONE));
    if (!s && !i && !o) throw new Error("invalid Legendre symbol result");
    return s ? 1 : i ? 0 : -1;
  }
  function om(t, e) {
    e !== void 0 && Vt(e);
    const n = e !== void 0 ? e : t.toString(2).length,
      r = Math.ceil(n / 8);
    return {
      nBitLength: n,
      nByteLength: r
    };
  }
  function xr(t, e, n = !1, r = {}) {
    if (t <= Ce) throw new Error("invalid field: expected ORDER > 0, got " + t);
    let s, i;
    if (typeof e == "object" && e != null) {
      if (r.sqrt || n) throw new Error("cannot specify opts in two arguments");
      const u = e;
      u.BITS && (s = u.BITS), u.sqrt && (i = u.sqrt), typeof u.isLE == "boolean" && (n = u.isLE);
    } else typeof e == "number" && (s = e), r.sqrt && (i = r.sqrt);
    const {
      nBitLength: o,
      nByteLength: a
    } = om(t, s);
    if (a > 2048) throw new Error("invalid field: expected ORDER of <= 2048 bytes");
    let c;
    const l = Object.freeze({
      ORDER: t,
      isLE: n,
      BITS: o,
      BYTES: a,
      MASK: Ki(o),
      ZERO: Ce,
      ONE: xe,
      create: u => pe(u, t),
      isValid: u => {
        if (typeof u != "bigint") throw new Error("invalid field element: expected bigint, got " + typeof u);
        return Ce <= u && u < t;
      },
      is0: u => u === Ce,
      isValidNot0: u => !l.is0(u) && l.isValid(u),
      isOdd: u => (u & xe) === xe,
      neg: u => pe(-u, t),
      eql: (u, d) => u === d,
      sqr: u => pe(u * u, t),
      add: (u, d) => pe(u + d, t),
      sub: (u, d) => pe(u - d, t),
      mul: (u, d) => pe(u * d, t),
      pow: (u, d) => im(l, u, d),
      div: (u, d) => pe(u * Hc(d, t), t),
      sqrN: u => u * u,
      addN: (u, d) => u + d,
      subN: (u, d) => u - d,
      mulN: (u, d) => u * d,
      inv: u => Hc(u, t),
      sqrt: i || (u => (c || (c = tm(t)), c(l, u))),
      toBytes: u => n ? $i(u, a) : zc(u, a),
      fromBytes: u => {
        if (u.length !== a) throw new Error("Field.fromBytes: expected " + a + " bytes, got " + u.length);
        return n ? _r(u) : Yp(u);
      },
      invertBatch: u => Gc(l, u),
      cmov: (u, d, h) => h ? d : u
    });
    return Object.freeze(l);
  } /*! noble-curves - MIT License (c) 2022 Paul Miller (paulmillr.com) */
  const Ir = BigInt(0),
    ji = BigInt(1);
  function Hi(t, e) {
    const n = e.negate();
    return t ? n : e;
  }
  function am(t, e, n) {
    const r = o => o.ez,
      s = Gc(t.Fp, n.map(r));
    return n.map((o, a) => o.toAffine(s[a])).map(t.fromAffine);
  }
  function Yc(t, e) {
    if (!Number.isSafeInteger(t) || t <= 0 || t > e) throw new Error("invalid window size, expected [1.." + e + "], got W=" + t);
  }
  function Wi(t, e) {
    Yc(t, e);
    const n = Math.ceil(e / t) + 1,
      r = 2 ** (t - 1),
      s = 2 ** t,
      i = Ki(t),
      o = BigInt(t);
    return {
      windows: n,
      windowSize: r,
      mask: i,
      maxNumber: s,
      shiftBy: o
    };
  }
  function Xc(t, e, n) {
    const {
      windowSize: r,
      mask: s,
      maxNumber: i,
      shiftBy: o
    } = n;
    let a = Number(t & s),
      c = t >> o;
    a > r && (a -= i, c += ji);
    const l = e * r,
      u = l + Math.abs(a) - 1,
      d = a === 0,
      h = a < 0,
      f = e % 2 !== 0;
    return {
      nextN: c,
      offset: u,
      isZero: d,
      isNeg: h,
      isNegF: f,
      offsetF: l
    };
  }
  function cm(t, e) {
    if (!Array.isArray(t)) throw new Error("array expected");
    t.forEach((n, r) => {
      if (!(n instanceof e)) throw new Error("invalid point at index " + r);
    });
  }
  function lm(t, e) {
    if (!Array.isArray(t)) throw new Error("array of scalars expected");
    t.forEach((n, r) => {
      if (!e.isValid(n)) throw new Error("invalid scalar at index " + r);
    });
  }
  const Gi = new WeakMap(),
    Jc = new WeakMap();
  function Zi(t) {
    return Jc.get(t) || 1;
  }
  function qc(t) {
    if (t !== Ir) throw new Error("invalid wNAF");
  }
  function um(t, e) {
    return {
      constTimeNegate: Hi,
      hasPrecomputes(n) {
        return Zi(n) !== 1;
      },
      unsafeLadder(n, r, s = t.ZERO) {
        let i = n;
        for (; r > Ir;) r & ji && (s = s.add(i)), i = i.double(), r >>= ji;
        return s;
      },
      precomputeWindow(n, r) {
        const {
            windows: s,
            windowSize: i
          } = Wi(r, e),
          o = [];
        let a = n,
          c = a;
        for (let l = 0; l < s; l++) {
          c = a, o.push(c);
          for (let u = 1; u < i; u++) c = c.add(a), o.push(c);
          a = c.double();
        }
        return o;
      },
      wNAF(n, r, s) {
        let i = t.ZERO,
          o = t.BASE;
        const a = Wi(n, e);
        for (let c = 0; c < a.windows; c++) {
          const {
            nextN: l,
            offset: u,
            isZero: d,
            isNeg: h,
            isNegF: f,
            offsetF: p
          } = Xc(s, c, a);
          s = l, d ? o = o.add(Hi(f, r[p])) : i = i.add(Hi(h, r[u]));
        }
        return qc(s), {
          p: i,
          f: o
        };
      },
      wNAFUnsafe(n, r, s, i = t.ZERO) {
        const o = Wi(n, e);
        for (let a = 0; a < o.windows && s !== Ir; a++) {
          const {
            nextN: c,
            offset: l,
            isZero: u,
            isNeg: d
          } = Xc(s, a, o);
          if (s = c, !u) {
            const h = r[l];
            i = i.add(d ? h.negate() : h);
          }
        }
        return qc(s), i;
      },
      getPrecomputes(n, r, s) {
        let i = Gi.get(r);
        return i || (i = this.precomputeWindow(r, n), n !== 1 && (typeof s == "function" && (i = s(i)), Gi.set(r, i))), i;
      },
      wNAFCached(n, r, s) {
        const i = Zi(n);
        return this.wNAF(i, this.getPrecomputes(i, n, s), r);
      },
      wNAFCachedUnsafe(n, r, s, i) {
        const o = Zi(n);
        return o === 1 ? this.unsafeLadder(n, r, i) : this.wNAFUnsafe(o, this.getPrecomputes(o, n, s), r, i);
      },
      setWindowSize(n, r) {
        Yc(r, e), Jc.set(n, r), Gi.delete(n);
      }
    };
  }
  function dm(t, e, n, r) {
    cm(n, t), lm(r, e);
    const s = n.length,
      i = r.length;
    if (s !== i) throw new Error("arrays of points and scalars must have equal length");
    const o = t.ZERO,
      a = Jp(BigInt(s));
    let c = 1;
    a > 12 ? c = a - 3 : a > 4 ? c = a - 2 : a > 0 && (c = 2);
    const l = Ki(c),
      u = new Array(Number(l) + 1).fill(o),
      d = Math.floor((e.BITS - 1) / c) * c;
    let h = o;
    for (let f = d; f >= 0; f -= c) {
      u.fill(o);
      for (let y = 0; y < i; y++) {
        const g = r[y],
          b = Number(g >> BigInt(f) & l);
        u[b] = u[b].add(n[y]);
      }
      let p = o;
      for (let y = u.length - 1, g = o; y > 0; y--) g = g.add(u[y]), p = p.add(g);
      if (h = h.add(p), f !== 0) for (let y = 0; y < c; y++) h = h.double();
    }
    return h;
  }
  function Qc(t, e) {
    if (e) {
      if (e.ORDER !== t) throw new Error("Field.ORDER must match order: Fp == p, Fn == n");
      return sm(e), e;
    } else return xr(t);
  }
  function hm(t, e, n = {}) {
    if (!e || typeof e != "object") throw new Error(`expected valid ${t} CURVE object`);
    for (const a of ["p", "n", "h"]) {
      const c = e[a];
      if (!(typeof c == "bigint" && c > Ir)) throw new Error(`CURVE.${a} must be positive bigint`);
    }
    const r = Qc(e.p, n.Fp),
      s = Qc(e.n, n.Fn),
      o = ["Gx", "Gy", "a", "d"];
    for (const a of o) if (!r.isValid(e[a])) throw new Error(`CURVE.${a} must be valid field element of CURVE.Fp`);
    return {
      Fp: r,
      Fn: s
    };
  } /*! noble-curves - MIT License (c) 2022 Paul Miller (paulmillr.com) */
  const Je = BigInt(0),
    Ie = BigInt(1),
    Yi = BigInt(2),
    fm = BigInt(8),
    gm = {
      zip215: !0
    };
  function pm(t, e, n, r) {
    const s = t.sqr(n),
      i = t.sqr(r),
      o = t.add(t.mul(e.a, s), i),
      a = t.add(t.ONE, t.mul(e.d, t.mul(s, i)));
    return t.eql(o, a);
  }
  function mm(t, e = {}) {
    const {
        Fp: n,
        Fn: r
      } = hm("edwards", t, e),
      {
        h: s,
        n: i
      } = t;
    Vi(e, {}, {
      uvRatio: "function"
    });
    const o = Yi << BigInt(r.BYTES * 8) - Ie,
      a = y => n.create(y),
      c = e.uvRatio || ((y, g) => {
        try {
          return {
            isValid: !0,
            value: n.sqrt(n.div(y, g))
          };
        } catch {
          return {
            isValid: !1,
            value: Je
          };
        }
      });
    if (!pm(n, t, t.Gx, t.Gy)) throw new Error("bad curve params: generator point");
    function l(y, g, b = !1) {
      const A = b ? Ie : Je;
      return Pn("coordinate " + y, g, A, o), g;
    }
    function u(y) {
      if (!(y instanceof f)) throw new Error("ExtendedPoint expected");
    }
    const d = Fc((y, g) => {
        const {
            ex: b,
            ey: A,
            ez: x
          } = y,
          E = y.is0();
        g == null && (g = E ? fm : n.inv(x));
        const m = a(b * g),
          w = a(A * g),
          v = a(x * g);
        if (E) return {
          x: Je,
          y: Ie
        };
        if (v !== Ie) throw new Error("invZ was invalid");
        return {
          x: m,
          y: w
        };
      }),
      h = Fc(y => {
        const {
          a: g,
          d: b
        } = t;
        if (y.is0()) throw new Error("bad point: ZERO");
        const {
            ex: A,
            ey: x,
            ez: E,
            et: m
          } = y,
          w = a(A * A),
          v = a(x * x),
          _ = a(E * E),
          T = a(_ * _),
          C = a(w * g),
          U = a(_ * a(C + v)),
          O = a(T + a(b * a(w * v)));
        if (U !== O) throw new Error("bad point: equation left != right (1)");
        const S = a(A * x),
          k = a(E * m);
        if (S !== k) throw new Error("bad point: equation left != right (2)");
        return !0;
      });
    class f {
      constructor(g, b, A, x) {
        this.ex = l("x", g), this.ey = l("y", b), this.ez = l("z", A, !0), this.et = l("t", x), Object.freeze(this);
      }
      get x() {
        return this.toAffine().x;
      }
      get y() {
        return this.toAffine().y;
      }
      static fromAffine(g) {
        if (g instanceof f) throw new Error("extended point not allowed");
        const {
          x: b,
          y: A
        } = g || {};
        return l("x", b), l("y", A), new f(b, A, Ie, a(b * A));
      }
      static normalizeZ(g) {
        return am(f, "ez", g);
      }
      static msm(g, b) {
        return dm(f, r, g, b);
      }
      _setWindowSize(g) {
        this.precompute(g);
      }
      precompute(g = 8, b = !0) {
        return p.setWindowSize(this, g), b || this.multiply(Yi), this;
      }
      assertValidity() {
        h(this);
      }
      equals(g) {
        u(g);
        const {
            ex: b,
            ey: A,
            ez: x
          } = this,
          {
            ex: E,
            ey: m,
            ez: w
          } = g,
          v = a(b * w),
          _ = a(E * x),
          T = a(A * w),
          C = a(m * x);
        return v === _ && T === C;
      }
      is0() {
        return this.equals(f.ZERO);
      }
      negate() {
        return new f(a(-this.ex), this.ey, this.ez, a(-this.et));
      }
      double() {
        const {
            a: g
          } = t,
          {
            ex: b,
            ey: A,
            ez: x
          } = this,
          E = a(b * b),
          m = a(A * A),
          w = a(Yi * a(x * x)),
          v = a(g * E),
          _ = b + A,
          T = a(a(_ * _) - E - m),
          C = v + m,
          U = C - w,
          O = v - m,
          S = a(T * U),
          k = a(C * O),
          I = a(T * O),
          M = a(U * C);
        return new f(S, k, M, I);
      }
      add(g) {
        u(g);
        const {
            a: b,
            d: A
          } = t,
          {
            ex: x,
            ey: E,
            ez: m,
            et: w
          } = this,
          {
            ex: v,
            ey: _,
            ez: T,
            et: C
          } = g,
          U = a(x * v),
          O = a(E * _),
          S = a(w * A * C),
          k = a(m * T),
          I = a((x + E) * (v + _) - U - O),
          M = k - S,
          P = k + S,
          B = a(O - b * U),
          z = a(I * M),
          F = a(P * B),
          j = a(I * B),
          G = a(M * P);
        return new f(z, F, G, j);
      }
      subtract(g) {
        return this.add(g.negate());
      }
      multiply(g) {
        const b = g;
        Pn("scalar", b, Ie, i);
        const {
          p: A,
          f: x
        } = p.wNAFCached(this, b, f.normalizeZ);
        return f.normalizeZ([A, x])[0];
      }
      multiplyUnsafe(g, b = f.ZERO) {
        const A = g;
        return Pn("scalar", A, Je, i), A === Je ? f.ZERO : this.is0() || A === Ie ? this : p.wNAFCachedUnsafe(this, A, f.normalizeZ, b);
      }
      isSmallOrder() {
        return this.multiplyUnsafe(s).is0();
      }
      isTorsionFree() {
        return p.wNAFCachedUnsafe(this, i).is0();
      }
      toAffine(g) {
        return d(this, g);
      }
      clearCofactor() {
        return s === Ie ? this : this.multiplyUnsafe(s);
      }
      static fromBytes(g, b = !1) {
        return ze(g), this.fromHex(g, b);
      }
      static fromHex(g, b = !1) {
        const {
            d: A,
            a: x
          } = t,
          E = n.BYTES;
        g = lt("pointHex", g, E), Ui("zip215", b);
        const m = g.slice(),
          w = g[E - 1];
        m[E - 1] = w & -129;
        const v = _r(m),
          _ = b ? o : n.ORDER;
        Pn("pointHex.y", v, Je, _);
        const T = a(v * v),
          C = a(T - Ie),
          U = a(A * T - x);
        let {
          isValid: O,
          value: S
        } = c(C, U);
        if (!O) throw new Error("Point.fromHex: invalid y coordinate");
        const k = (S & Ie) === Ie,
          I = (w & 128) !== 0;
        if (!b && S === Je && I) throw new Error("Point.fromHex: x=0 and x_0=1");
        return I !== k && (S = a(-S)), f.fromAffine({
          x: S,
          y: v
        });
      }
      static fromPrivateScalar(g) {
        return f.BASE.multiply(g);
      }
      toBytes() {
        const {
            x: g,
            y: b
          } = this.toAffine(),
          A = $i(b, n.BYTES);
        return A[A.length - 1] |= g & Ie ? 128 : 0, A;
      }
      toRawBytes() {
        return this.toBytes();
      }
      toHex() {
        return Ye(this.toBytes());
      }
      toString() {
        return `<Point ${this.is0() ? "ZERO" : this.toHex()}>`;
      }
    }
    f.BASE = new f(t.Gx, t.Gy, Ie, a(t.Gx * t.Gy)), f.ZERO = new f(Je, Ie, Ie, Je), f.Fp = n, f.Fn = r;
    const p = um(f, r.BYTES * 8);
    return f;
  }
  function wm(t, e) {
    Vi(e, {
      hash: "function"
    }, {
      adjustScalarBytes: "function",
      randomBytes: "function",
      domain: "function",
      prehash: "function",
      mapToCurve: "function"
    });
    const {
        prehash: n,
        hash: r
      } = e,
      {
        BASE: s,
        Fp: i,
        Fn: o
      } = t,
      a = o.ORDER,
      c = e.randomBytes || Mc,
      l = e.adjustScalarBytes || (m => m),
      u = e.domain || ((m, w, v) => {
        if (Ui("phflag", v), w.length || v) throw new Error("Contexts/pre-hash are not supported");
        return m;
      });
    function d(m) {
      return o.create(m);
    }
    function h(m) {
      return d(_r(m));
    }
    function f(m) {
      const w = i.BYTES;
      m = lt("private key", m, w);
      const v = lt("hashed private key", r(m), 2 * w),
        _ = l(v.slice(0, w)),
        T = v.slice(w, 2 * w),
        C = h(_);
      return {
        head: _,
        prefix: T,
        scalar: C
      };
    }
    function p(m) {
      const {
          head: w,
          prefix: v,
          scalar: _
        } = f(m),
        T = s.multiply(_),
        C = T.toBytes();
      return {
        head: w,
        prefix: v,
        scalar: _,
        point: T,
        pointBytes: C
      };
    }
    function y(m) {
      return p(m).pointBytes;
    }
    function g(m = Uint8Array.of(), ...w) {
      const v = br(...w);
      return h(r(u(v, lt("context", m), !!n)));
    }
    function b(m, w, v = {}) {
      m = lt("message", m), n && (m = n(m));
      const {
          prefix: _,
          scalar: T,
          pointBytes: C
        } = p(w),
        U = g(v.context, _, m),
        O = s.multiply(U).toBytes(),
        S = g(v.context, O, C, m),
        k = d(U + S * T);
      Pn("signature.s", k, Je, a);
      const I = i.BYTES,
        M = br(O, $i(k, I));
      return lt("result", M, I * 2);
    }
    const A = gm;
    function x(m, w, v, _ = A) {
      const {
          context: T,
          zip215: C
        } = _,
        U = i.BYTES;
      m = lt("signature", m, 2 * U), w = lt("message", w), v = lt("publicKey", v, U), C !== void 0 && Ui("zip215", C), n && (w = n(w));
      const O = _r(m.slice(U, 2 * U));
      let S, k, I;
      try {
        S = t.fromHex(v, C), k = t.fromHex(m.slice(0, U), C), I = s.multiplyUnsafe(O);
      } catch {
        return !1;
      }
      if (!C && S.isSmallOrder()) return !1;
      const M = g(T, k.toBytes(), S.toBytes(), w);
      return k.add(S.multiplyUnsafe(M)).subtract(I).clearCofactor().is0();
    }
    return s.precompute(8), {
      getPublicKey: y,
      sign: b,
      verify: x,
      utils: {
        getExtendedPublicKey: p,
        randomPrivateKey: () => c(i.BYTES),
        precompute(m = 8, w = t.BASE) {
          return w.precompute(m, !1);
        }
      },
      Point: t
    };
  }
  function ym(t) {
    const e = {
        a: t.a,
        d: t.d,
        p: t.Fp.ORDER,
        n: t.n,
        h: t.h,
        Gx: t.Gx,
        Gy: t.Gy
      },
      n = t.Fp,
      r = xr(e.n, t.nBitLength, !0),
      s = {
        Fp: n,
        Fn: r,
        uvRatio: t.uvRatio
      },
      i = {
        hash: t.hash,
        randomBytes: t.randomBytes,
        adjustScalarBytes: t.adjustScalarBytes,
        domain: t.domain,
        prehash: t.prehash,
        mapToCurve: t.mapToCurve
      };
    return {
      CURVE: e,
      curveOpts: s,
      eddsaOpts: i
    };
  }
  function bm(t, e) {
    return Object.assign({}, e, {
      ExtendedPoint: e.Point,
      CURVE: t
    });
  }
  function vm(t) {
    const {
        CURVE: e,
        curveOpts: n,
        eddsaOpts: r
      } = ym(t),
      s = mm(e, n),
      i = wm(s, r);
    return bm(t, i);
  } /*! noble-curves - MIT License (c) 2022 Paul Miller (paulmillr.com) */
  BigInt(0);
  const Em = BigInt(1),
    el = BigInt(2);
  BigInt(3);
  const Am = BigInt(5),
    Sm = BigInt(8),
    Tr = {
      p: BigInt("0x7fffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffed"),
      n: BigInt("0x1000000000000000000000000000000014def9dea2f79cd65812631a5cf5d3ed"),
      h: Sm,
      a: BigInt("0x7fffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffec"),
      d: BigInt("0x52036cee2b6ffe738cc740797779e89800700a4d4141d8ab75eb4dca135978a3"),
      Gx: BigInt("0x216936d3cd6e53fec0a4e231fdd6dc5c692cc7609525a7b2c9562d608f25d51a"),
      Gy: BigInt("0x6666666666666666666666666666666666666666666666666666666666666658")
    };
  function _m(t) {
    const e = BigInt(10),
      n = BigInt(20),
      r = BigInt(40),
      s = BigInt(80),
      i = Tr.p,
      a = t * t % i * t % i,
      c = Xe(a, el, i) * a % i,
      l = Xe(c, Em, i) * t % i,
      u = Xe(l, Am, i) * l % i,
      d = Xe(u, e, i) * u % i,
      h = Xe(d, n, i) * d % i,
      f = Xe(h, r, i) * h % i,
      p = Xe(f, s, i) * f % i,
      y = Xe(p, s, i) * f % i,
      g = Xe(y, e, i) * u % i;
    return {
      pow_p_5_8: Xe(g, el, i) * t % i,
      b2: a
    };
  }
  function xm(t) {
    return t[0] &= 248, t[31] &= 127, t[31] |= 64, t;
  }
  const tl = BigInt("19681161376707505956807079304988542015446066515923890162744021073123829784752");
  function Im(t, e) {
    const n = Tr.p,
      r = pe(e * e * e, n),
      s = pe(r * r * e, n),
      i = _m(t * s).pow_p_5_8;
    let o = pe(t * r * i, n);
    const a = pe(e * o * o, n),
      c = o,
      l = pe(o * tl, n),
      u = a === t,
      d = a === pe(-t, n),
      h = a === pe(-t * tl, n);
    return u && (o = c), (d || h) && (o = l), nm(o, n) && (o = pe(-o, n)), {
      isValid: u || d,
      value: o
    };
  }
  const Tm = xr(Tr.p, void 0, !0),
    km = {
      ...Tr,
      Fp: Tm,
      hash: Sr,
      adjustScalarBytes: xm,
      uvRatio: Im
    },
    Ht = vm(km),
    Cm = "(?<domain>[^\\n]+?) wants you to sign in with your Solana account:\\n",
    Om = "(?<address>[^\\n]+)(?:\\n|$)",
    Rm = "(?:\\n(?<statement>[\\S\\s]*?)(?:\\n|$))??",
    Nm = "(?:\\nURI: (?<uri>[^\\n]+))?(?:\\nVersion: (?<version>[^\\n]+))?(?:\\nChain ID: (?<chainId>[^\\n]+))?(?:\\nNonce: (?<nonce>[^\\n]+))?(?:\\nIssued At: (?<issuedAt>[^\\n]+))?(?:\\nExpiration Time: (?<expirationTime>[^\\n]+))?(?:\\nNot Before: (?<notBefore>[^\\n]+))?(?:\\nRequest ID: (?<requestId>[^\\n]+))?(?:\\nResources:(?<resources>(?:\\n- [^\\n]+)*))?",
    Mm = new RegExp(`^${Cm}${Om}${Rm}${Nm}\\n*$`);
  function Pm(t) {
    const e = Mm.exec(t);
    if (!e) return null;
    const n = e.groups;
    return n ? {
      domain: n.domain,
      address: n.address,
      statement: n.statement,
      uri: n.uri,
      version: n.version,
      nonce: n.nonce,
      chainId: n.chainId,
      issuedAt: n.issuedAt,
      expirationTime: n.expirationTime,
      notBefore: n.notBefore,
      requestId: n.requestId,
      resources: n.resources?.split(`
- `).slice(1)
    } : null;
  }
  function Bm(t) {
    const e = Lm(t);
    return new TextEncoder().encode(e);
  }
  function Lm(t) {
    let e = `${t.domain} wants you to sign in with your Solana account:
`;
    e += `${t.address}`, t.statement && (e += `

${t.statement}`);
    const n = [];
    if (t.uri && n.push(`URI: ${t.uri}`), t.version && n.push(`Version: ${t.version}`), t.chainId && n.push(`Chain ID: ${t.chainId}`), t.nonce && n.push(`Nonce: ${t.nonce}`), t.issuedAt && n.push(`Issued At: ${t.issuedAt}`), t.expirationTime && n.push(`Expiration Time: ${t.expirationTime}`), t.notBefore && n.push(`Not Before: ${t.notBefore}`), t.requestId && n.push(`Request ID: ${t.requestId}`), t.resources) {
      n.push("Resources:");
      for (const r of t.resources) n.push(`- ${r}`);
    }
    return n.length && (e += `

${n.join(`
`)}`), e;
  }
  class nl extends Nc {
    constructor(e, n) {
      super(), this.finished = !1, this.destroyed = !1, kc(e);
      const r = Mi(n);
      if (this.iHash = e.create(), typeof this.iHash.update != "function") throw new Error("Expected instance of class which extends utils.Hash");
      this.blockLen = this.iHash.blockLen, this.outputLen = this.iHash.outputLen;
      const s = this.blockLen,
        i = new Uint8Array(s);
      i.set(r.length > s ? e.create().update(r).digest() : r);
      for (let o = 0; o < i.length; o++) i[o] ^= 54;
      this.iHash.update(i), this.oHash = e.create();
      for (let o = 0; o < i.length; o++) i[o] ^= 106;
      this.oHash.update(i), ot(i);
    }
    update(e) {
      return wr(this), this.iHash.update(e), this;
    }
    digestInto(e) {
      wr(this), ze(e, this.outputLen), this.finished = !0, this.iHash.digestInto(e), this.oHash.update(e), this.oHash.digestInto(e), this.destroy();
    }
    digest() {
      const e = new Uint8Array(this.oHash.outputLen);
      return this.digestInto(e), e;
    }
    _cloneInto(e) {
      e || (e = Object.create(Object.getPrototypeOf(this), {}));
      const {
        oHash: n,
        iHash: r,
        finished: s,
        destroyed: i,
        blockLen: o,
        outputLen: a
      } = this;
      return e = e, e.finished = s, e.destroyed = i, e.blockLen = o, e.outputLen = a, e.oHash = n._cloneInto(e.oHash), e.iHash = r._cloneInto(e.iHash), e;
    }
    clone() {
      return this._cloneInto();
    }
    destroy() {
      this.destroyed = !0, this.oHash.destroy(), this.iHash.destroy();
    }
  }
  const kr = (t, e, n) => new nl(t, e).update(n).digest();
  kr.create = (t, e) => new nl(t, e);
  class Cr extends Error {
    constructor(e) {
      super("This address has been flagged as high-risk."), this.address = e;
    }
    name = "AddressFlaggedError";
    static from(e) {
      if (typeof e != "object" || e === null) return null;
      const {
        name: n,
        address: r
      } = e;
      return n !== "AddressFlaggedError" || typeof r != "string" || !ve(r) ? null : new Cr(r);
    }
  } /*! noble-hashes - MIT License (c) 2022 Paul Miller (paulmillr.com) */
  function Xi(t) {
    return t instanceof Uint8Array || ArrayBuffer.isView(t) && t.constructor.name === "Uint8Array";
  }
  function Wt(t, e = "") {
    if (!Number.isSafeInteger(t) || t < 0) {
      const n = e && `"${e}" `;
      throw new Error(`${n}expected integer >= 0, got ${t}`);
    }
  }
  function te(t, e, n = "") {
    const r = Xi(t),
      s = t?.length,
      i = e !== void 0;
    if (!r || i && s !== e) {
      const o = n && `"${n}" `,
        a = i ? ` of length ${e}` : "",
        c = r ? `length=${s}` : `type=${typeof t}`;
      throw new Error(o + "expected Uint8Array" + a + ", got " + c);
    }
    return t;
  }
  function rl(t) {
    if (typeof t != "function" || typeof t.create != "function") throw new Error("Hash must wrapped by utils.createHasher");
    Wt(t.outputLen), Wt(t.blockLen);
  }
  function Or(t, e = !0) {
    if (t.destroyed) throw new Error("Hash instance has been destroyed");
    if (e && t.finished) throw new Error("Hash#digest() has already been called");
  }
  function Dm(t, e) {
    te(t, void 0, "digestInto() output");
    const n = e.outputLen;
    if (t.length < n) throw new Error('"digestInto() output" expected to be of length >=' + n);
  }
  function xt(...t) {
    for (let e = 0; e < t.length; e++) t[e].fill(0);
  }
  function dn(t) {
    return new DataView(t.buffer, t.byteOffset, t.byteLength);
  }
  function qe(t, e) {
    return t << 32 - e | t >>> e;
  }
  function Rr(t, e) {
    return t << e | t >>> 32 - e >>> 0;
  }
  const sl = typeof Uint8Array.from([]).toHex == "function" && typeof Uint8Array.fromHex == "function",
    Um = Array.from({
      length: 256
    }, (t, e) => e.toString(16).padStart(2, "0"));
  function Nr(t) {
    if (te(t), sl) return t.toHex();
    let e = "";
    for (let n = 0; n < t.length; n++) e += Um[t[n]];
    return e;
  }
  const ut = {
    _0: 48,
    _9: 57,
    A: 65,
    F: 70,
    a: 97,
    f: 102
  };
  function il(t) {
    if (t >= ut._0 && t <= ut._9) return t - ut._0;
    if (t >= ut.A && t <= ut.F) return t - (ut.A - 10);
    if (t >= ut.a && t <= ut.f) return t - (ut.a - 10);
  }
  function Mr(t) {
    if (typeof t != "string") throw new Error("hex string expected, got " + typeof t);
    if (sl) return Uint8Array.fromHex(t);
    const e = t.length,
      n = e / 2;
    if (e % 2) throw new Error("hex string expected, got unpadded hex of length " + e);
    const r = new Uint8Array(n);
    for (let s = 0, i = 0; s < n; s++, i += 2) {
      const o = il(t.charCodeAt(i)),
        a = il(t.charCodeAt(i + 1));
      if (o === void 0 || a === void 0) {
        const c = t[i] + t[i + 1];
        throw new Error('hex string expected, got non-hex character "' + c + '" at index ' + i);
      }
      r[s] = o * 16 + a;
    }
    return r;
  }
  function De(...t) {
    let e = 0;
    for (let r = 0; r < t.length; r++) {
      const s = t[r];
      te(s), e += s.length;
    }
    const n = new Uint8Array(e);
    for (let r = 0, s = 0; r < t.length; r++) {
      const i = t[r];
      n.set(i, s), s += i.length;
    }
    return n;
  }
  function Ji(t, e = {}) {
    const n = (s, i) => t(i).update(s).digest(),
      r = t(void 0);
    return n.outputLen = r.outputLen, n.blockLen = r.blockLen, n.create = s => t(s), Object.assign(n, e), Object.freeze(n);
  }
  function ol(t = 32) {
    const e = typeof globalThis == "object" ? globalThis.crypto : null;
    if (typeof e?.getRandomValues != "function") throw new Error("crypto.getRandomValues must be defined");
    return e.getRandomValues(new Uint8Array(t));
  }
  const al = t => ({
    oid: Uint8Array.from([6, 9, 96, 134, 72, 1, 101, 3, 4, 2, t])
  });
  function $m(t, e, n) {
    return t & e ^ ~t & n;
  }
  function zm(t, e, n) {
    return t & e ^ t & n ^ e & n;
  }
  class qi {
    blockLen;
    outputLen;
    padOffset;
    isLE;
    buffer;
    view;
    finished = !1;
    length = 0;
    pos = 0;
    destroyed = !1;
    constructor(e, n, r, s) {
      this.blockLen = e, this.outputLen = n, this.padOffset = r, this.isLE = s, this.buffer = new Uint8Array(e), this.view = dn(this.buffer);
    }
    update(e) {
      Or(this), te(e);
      const {
          view: n,
          buffer: r,
          blockLen: s
        } = this,
        i = e.length;
      for (let o = 0; o < i;) {
        const a = Math.min(s - this.pos, i - o);
        if (a === s) {
          const c = dn(e);
          for (; s <= i - o; o += s) this.process(c, o);
          continue;
        }
        r.set(e.subarray(o, o + a), this.pos), this.pos += a, o += a, this.pos === s && (this.process(n, 0), this.pos = 0);
      }
      return this.length += e.length, this.roundClean(), this;
    }
    digestInto(e) {
      Or(this), Dm(e, this), this.finished = !0;
      const {
        buffer: n,
        view: r,
        blockLen: s,
        isLE: i
      } = this;
      let {
        pos: o
      } = this;
      n[o++] = 128, xt(this.buffer.subarray(o)), this.padOffset > s - o && (this.process(r, 0), o = 0);
      for (let d = o; d < s; d++) n[d] = 0;
      r.setBigUint64(s - 8, BigInt(this.length * 8), i), this.process(r, 0);
      const a = dn(e),
        c = this.outputLen;
      if (c % 4) throw new Error("_sha2: outputLen must be aligned to 32bit");
      const l = c / 4,
        u = this.get();
      if (l > u.length) throw new Error("_sha2: outputLen bigger than state");
      for (let d = 0; d < l; d++) a.setUint32(4 * d, u[d], i);
    }
    digest() {
      const {
        buffer: e,
        outputLen: n
      } = this;
      this.digestInto(e);
      const r = e.slice(0, n);
      return this.destroy(), r;
    }
    _cloneInto(e) {
      e ||= new this.constructor(), e.set(...this.get());
      const {
        blockLen: n,
        buffer: r,
        length: s,
        finished: i,
        destroyed: o,
        pos: a
      } = this;
      return e.destroyed = o, e.finished = i, e.length = s, e.pos = a, s % n && e.buffer.set(r), e;
    }
    clone() {
      return this._cloneInto();
    }
  }
  const It = Uint32Array.from([1779033703, 3144134277, 1013904242, 2773480762, 1359893119, 2600822924, 528734635, 1541459225]),
    Ae = Uint32Array.from([1779033703, 4089235720, 3144134277, 2227873595, 1013904242, 4271175723, 2773480762, 1595750129, 1359893119, 2917565137, 2600822924, 725511199, 528734635, 4215389547, 1541459225, 327033209]),
    Pr = BigInt(2 ** 32 - 1),
    cl = BigInt(32);
  function Fm(t, e = !1) {
    return e ? {
      h: Number(t & Pr),
      l: Number(t >> cl & Pr)
    } : {
      h: Number(t >> cl & Pr) | 0,
      l: Number(t & Pr) | 0
    };
  }
  function Km(t, e = !1) {
    const n = t.length;
    let r = new Uint32Array(n),
      s = new Uint32Array(n);
    for (let i = 0; i < n; i++) {
      const {
        h: o,
        l: a
      } = Fm(t[i], e);
      [r[i], s[i]] = [o, a];
    }
    return [r, s];
  }
  const ll = (t, e, n) => t >>> n,
    ul = (t, e, n) => t << 32 - n | e >>> n,
    hn = (t, e, n) => t >>> n | e << 32 - n,
    fn = (t, e, n) => t << 32 - n | e >>> n,
    Br = (t, e, n) => t << 64 - n | e >>> n - 32,
    Lr = (t, e, n) => t >>> n - 32 | e << 64 - n;
  function dt(t, e, n, r) {
    const s = (e >>> 0) + (r >>> 0);
    return {
      h: t + n + (s / 4294967296 | 0) | 0,
      l: s | 0
    };
  }
  const Vm = (t, e, n) => (t >>> 0) + (e >>> 0) + (n >>> 0),
    jm = (t, e, n, r) => e + n + r + (t / 2 ** 32 | 0) | 0,
    Hm = (t, e, n, r) => (t >>> 0) + (e >>> 0) + (n >>> 0) + (r >>> 0),
    Wm = (t, e, n, r, s) => e + n + r + s + (t / 2 ** 32 | 0) | 0,
    Gm = (t, e, n, r, s) => (t >>> 0) + (e >>> 0) + (n >>> 0) + (r >>> 0) + (s >>> 0),
    Zm = (t, e, n, r, s, i) => e + n + r + s + i + (t / 2 ** 32 | 0) | 0,
    Ym = Uint32Array.from([1116352408, 1899447441, 3049323471, 3921009573, 961987163, 1508970993, 2453635748, 2870763221, 3624381080, 310598401, 607225278, 1426881987, 1925078388, 2162078206, 2614888103, 3248222580, 3835390401, 4022224774, 264347078, 604807628, 770255983, 1249150122, 1555081692, 1996064986, 2554220882, 2821834349, 2952996808, 3210313671, 3336571891, 3584528711, 113926993, 338241895, 666307205, 773529912, 1294757372, 1396182291, 1695183700, 1986661051, 2177026350, 2456956037, 2730485921, 2820302411, 3259730800, 3345764771, 3516065817, 3600352804, 4094571909, 275423344, 430227734, 506948616, 659060556, 883997877, 958139571, 1322822218, 1537002063, 1747873779, 1955562222, 2024104815, 2227730452, 2361852424, 2428436474, 2756734187, 3204031479, 3329325298]),
    Tt = new Uint32Array(64);
  class Xm extends qi {
    constructor(e) {
      super(64, e, 8, !1);
    }
    get() {
      const {
        A: e,
        B: n,
        C: r,
        D: s,
        E: i,
        F: o,
        G: a,
        H: c
      } = this;
      return [e, n, r, s, i, o, a, c];
    }
    set(e, n, r, s, i, o, a, c) {
      this.A = e | 0, this.B = n | 0, this.C = r | 0, this.D = s | 0, this.E = i | 0, this.F = o | 0, this.G = a | 0, this.H = c | 0;
    }
    process(e, n) {
      for (let d = 0; d < 16; d++, n += 4) Tt[d] = e.getUint32(n, !1);
      for (let d = 16; d < 64; d++) {
        const h = Tt[d - 15],
          f = Tt[d - 2],
          p = qe(h, 7) ^ qe(h, 18) ^ h >>> 3,
          y = qe(f, 17) ^ qe(f, 19) ^ f >>> 10;
        Tt[d] = y + Tt[d - 7] + p + Tt[d - 16] | 0;
      }
      let {
        A: r,
        B: s,
        C: i,
        D: o,
        E: a,
        F: c,
        G: l,
        H: u
      } = this;
      for (let d = 0; d < 64; d++) {
        const h = qe(a, 6) ^ qe(a, 11) ^ qe(a, 25),
          f = u + h + $m(a, c, l) + Ym[d] + Tt[d] | 0,
          y = (qe(r, 2) ^ qe(r, 13) ^ qe(r, 22)) + zm(r, s, i) | 0;
        u = l, l = c, c = a, a = o + f | 0, o = i, i = s, s = r, r = f + y | 0;
      }
      r = r + this.A | 0, s = s + this.B | 0, i = i + this.C | 0, o = o + this.D | 0, a = a + this.E | 0, c = c + this.F | 0, l = l + this.G | 0, u = u + this.H | 0, this.set(r, s, i, o, a, c, l, u);
    }
    roundClean() {
      xt(Tt);
    }
    destroy() {
      this.set(0, 0, 0, 0, 0, 0, 0, 0), xt(this.buffer);
    }
  }
  class Jm extends Xm {
    A = It[0] | 0;
    B = It[1] | 0;
    C = It[2] | 0;
    D = It[3] | 0;
    E = It[4] | 0;
    F = It[5] | 0;
    G = It[6] | 0;
    H = It[7] | 0;
    constructor() {
      super(32);
    }
  }
  const dl = Km(["0x428a2f98d728ae22", "0x7137449123ef65cd", "0xb5c0fbcfec4d3b2f", "0xe9b5dba58189dbbc", "0x3956c25bf348b538", "0x59f111f1b605d019", "0x923f82a4af194f9b", "0xab1c5ed5da6d8118", "0xd807aa98a3030242", "0x12835b0145706fbe", "0x243185be4ee4b28c", "0x550c7dc3d5ffb4e2", "0x72be5d74f27b896f", "0x80deb1fe3b1696b1", "0x9bdc06a725c71235", "0xc19bf174cf692694", "0xe49b69c19ef14ad2", "0xefbe4786384f25e3", "0x0fc19dc68b8cd5b5", "0x240ca1cc77ac9c65", "0x2de92c6f592b0275", "0x4a7484aa6ea6e483", "0x5cb0a9dcbd41fbd4", "0x76f988da831153b5", "0x983e5152ee66dfab", "0xa831c66d2db43210", "0xb00327c898fb213f", "0xbf597fc7beef0ee4", "0xc6e00bf33da88fc2", "0xd5a79147930aa725", "0x06ca6351e003826f", "0x142929670a0e6e70", "0x27b70a8546d22ffc", "0x2e1b21385c26c926", "0x4d2c6dfc5ac42aed", "0x53380d139d95b3df", "0x650a73548baf63de", "0x766a0abb3c77b2a8", "0x81c2c92e47edaee6", "0x92722c851482353b", "0xa2bfe8a14cf10364", "0xa81a664bbc423001", "0xc24b8b70d0f89791", "0xc76c51a30654be30", "0xd192e819d6ef5218", "0xd69906245565a910", "0xf40e35855771202a", "0x106aa07032bbd1b8", "0x19a4c116b8d2d0c8", "0x1e376c085141ab53", "0x2748774cdf8eeb99", "0x34b0bcb5e19b48a8", "0x391c0cb3c5c95a63", "0x4ed8aa4ae3418acb", "0x5b9cca4f7763e373", "0x682e6ff3d6b2b8a3", "0x748f82ee5defb2fc", "0x78a5636f43172f60", "0x84c87814a1f0ab72", "0x8cc702081a6439ec", "0x90befffa23631e28", "0xa4506cebde82bde9", "0xbef9a3f7b2c67915", "0xc67178f2e372532b", "0xca273eceea26619c", "0xd186b8c721c0c207", "0xeada7dd6cde0eb1e", "0xf57d4f7fee6ed178", "0x06f067aa72176fba", "0x0a637dc5a2c898a6", "0x113f9804bef90dae", "0x1b710b35131c471b", "0x28db77f523047d84", "0x32caab7b40c72493", "0x3c9ebe0a15c9bebc", "0x431d67c49c100d4c", "0x4cc5d4becb3e42b6", "0x597f299cfc657e2a", "0x5fcb6fab3ad6faec", "0x6c44198c4a475817"].map(t => BigInt(t))),
    qm = dl[0],
    Qm = dl[1],
    kt = new Uint32Array(80),
    Ct = new Uint32Array(80);
  class ew extends qi {
    constructor(e) {
      super(128, e, 16, !1);
    }
    get() {
      const {
        Ah: e,
        Al: n,
        Bh: r,
        Bl: s,
        Ch: i,
        Cl: o,
        Dh: a,
        Dl: c,
        Eh: l,
        El: u,
        Fh: d,
        Fl: h,
        Gh: f,
        Gl: p,
        Hh: y,
        Hl: g
      } = this;
      return [e, n, r, s, i, o, a, c, l, u, d, h, f, p, y, g];
    }
    set(e, n, r, s, i, o, a, c, l, u, d, h, f, p, y, g) {
      this.Ah = e | 0, this.Al = n | 0, this.Bh = r | 0, this.Bl = s | 0, this.Ch = i | 0, this.Cl = o | 0, this.Dh = a | 0, this.Dl = c | 0, this.Eh = l | 0, this.El = u | 0, this.Fh = d | 0, this.Fl = h | 0, this.Gh = f | 0, this.Gl = p | 0, this.Hh = y | 0, this.Hl = g | 0;
    }
    process(e, n) {
      for (let x = 0; x < 16; x++, n += 4) kt[x] = e.getUint32(n), Ct[x] = e.getUint32(n += 4);
      for (let x = 16; x < 80; x++) {
        const E = kt[x - 15] | 0,
          m = Ct[x - 15] | 0,
          w = hn(E, m, 1) ^ hn(E, m, 8) ^ ll(E, m, 7),
          v = fn(E, m, 1) ^ fn(E, m, 8) ^ ul(E, m, 7),
          _ = kt[x - 2] | 0,
          T = Ct[x - 2] | 0,
          C = hn(_, T, 19) ^ Br(_, T, 61) ^ ll(_, T, 6),
          U = fn(_, T, 19) ^ Lr(_, T, 61) ^ ul(_, T, 6),
          O = Hm(v, U, Ct[x - 7], Ct[x - 16]),
          S = Wm(O, w, C, kt[x - 7], kt[x - 16]);
        kt[x] = S | 0, Ct[x] = O | 0;
      }
      let {
        Ah: r,
        Al: s,
        Bh: i,
        Bl: o,
        Ch: a,
        Cl: c,
        Dh: l,
        Dl: u,
        Eh: d,
        El: h,
        Fh: f,
        Fl: p,
        Gh: y,
        Gl: g,
        Hh: b,
        Hl: A
      } = this;
      for (let x = 0; x < 80; x++) {
        const E = hn(d, h, 14) ^ hn(d, h, 18) ^ Br(d, h, 41),
          m = fn(d, h, 14) ^ fn(d, h, 18) ^ Lr(d, h, 41),
          w = d & f ^ ~d & y,
          v = h & p ^ ~h & g,
          _ = Gm(A, m, v, Qm[x], Ct[x]),
          T = Zm(_, b, E, w, qm[x], kt[x]),
          C = _ | 0,
          U = hn(r, s, 28) ^ Br(r, s, 34) ^ Br(r, s, 39),
          O = fn(r, s, 28) ^ Lr(r, s, 34) ^ Lr(r, s, 39),
          S = r & i ^ r & a ^ i & a,
          k = s & o ^ s & c ^ o & c;
        b = y | 0, A = g | 0, y = f | 0, g = p | 0, f = d | 0, p = h | 0, {
          h: d,
          l: h
        } = dt(l | 0, u | 0, T | 0, C | 0), l = a | 0, u = c | 0, a = i | 0, c = o | 0, i = r | 0, o = s | 0;
        const I = Vm(C, O, k);
        r = jm(I, T, U, S), s = I | 0;
      }
      ({
        h: r,
        l: s
      } = dt(this.Ah | 0, this.Al | 0, r | 0, s | 0)), {
        h: i,
        l: o
      } = dt(this.Bh | 0, this.Bl | 0, i | 0, o | 0), {
        h: a,
        l: c
      } = dt(this.Ch | 0, this.Cl | 0, a | 0, c | 0), {
        h: l,
        l: u
      } = dt(this.Dh | 0, this.Dl | 0, l | 0, u | 0), {
        h: d,
        l: h
      } = dt(this.Eh | 0, this.El | 0, d | 0, h | 0), {
        h: f,
        l: p
      } = dt(this.Fh | 0, this.Fl | 0, f | 0, p | 0), {
        h: y,
        l: g
      } = dt(this.Gh | 0, this.Gl | 0, y | 0, g | 0), {
        h: b,
        l: A
      } = dt(this.Hh | 0, this.Hl | 0, b | 0, A | 0), this.set(r, s, i, o, a, c, l, u, d, h, f, p, y, g, b, A);
    }
    roundClean() {
      xt(kt, Ct);
    }
    destroy() {
      xt(this.buffer), this.set(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0);
    }
  }
  class tw extends ew {
    Ah = Ae[0] | 0;
    Al = Ae[1] | 0;
    Bh = Ae[2] | 0;
    Bl = Ae[3] | 0;
    Ch = Ae[4] | 0;
    Cl = Ae[5] | 0;
    Dh = Ae[6] | 0;
    Dl = Ae[7] | 0;
    Eh = Ae[8] | 0;
    El = Ae[9] | 0;
    Fh = Ae[10] | 0;
    Fl = Ae[11] | 0;
    Gh = Ae[12] | 0;
    Gl = Ae[13] | 0;
    Hh = Ae[14] | 0;
    Hl = Ae[15] | 0;
    constructor() {
      super(64);
    }
  }
  const Qi = Ji(() => new Jm(), al(1)),
    hl = Ji(() => new tw(), al(3)); /*! noble-curves - MIT License (c) 2022 Paul Miller (paulmillr.com) */
  const eo = BigInt(0),
    to = BigInt(1);
  function Dr(t, e = "") {
    if (typeof t != "boolean") {
      const n = e && `"${e}" `;
      throw new Error(n + "expected boolean, got type=" + typeof t);
    }
    return t;
  }
  function fl(t) {
    if (typeof t == "bigint") {
      if (!zr(t)) throw new Error("positive bigint expected, got " + t);
    } else Wt(t);
    return t;
  }
  function Ur(t) {
    const e = fl(t).toString(16);
    return e.length & 1 ? "0" + e : e;
  }
  function gl(t) {
    if (typeof t != "string") throw new Error("hex string expected, got " + typeof t);
    return t === "" ? eo : BigInt("0x" + t);
  }
  function $r(t) {
    return gl(Nr(t));
  }
  function pl(t) {
    return gl(Nr(nw(te(t)).reverse()));
  }
  function no(t, e) {
    Wt(e), t = fl(t);
    const n = Mr(t.toString(16).padStart(e * 2, "0"));
    if (n.length !== e) throw new Error("number too large");
    return n;
  }
  function ml(t, e) {
    return no(t, e).reverse();
  }
  function nw(t) {
    return Uint8Array.from(t);
  }
  const zr = t => typeof t == "bigint" && eo <= t;
  function rw(t, e, n) {
    return zr(t) && zr(e) && zr(n) && e <= t && t < n;
  }
  function sw(t, e, n, r) {
    if (!rw(e, n, r)) throw new Error("expected valid " + t + ": " + n + " <= n < " + r + ", got " + e);
  }
  function iw(t) {
    let e;
    for (e = 0; t > eo; t >>= to, e += 1);
    return e;
  }
  const ro = t => (to << BigInt(t)) - to;
  function ow(t, e, n) {
    if (Wt(t, "hashLen"), Wt(e, "qByteLen"), typeof n != "function") throw new Error("hmacFn must be a function");
    const r = g => new Uint8Array(g),
      s = Uint8Array.of(),
      i = Uint8Array.of(0),
      o = Uint8Array.of(1),
      a = 1e3;
    let c = r(t),
      l = r(t),
      u = 0;
    const d = () => {
        c.fill(1), l.fill(0), u = 0;
      },
      h = (...g) => n(l, De(c, ...g)),
      f = (g = s) => {
        l = h(i, g), c = h(), g.length !== 0 && (l = h(o, g), c = h());
      },
      p = () => {
        if (u++ >= a) throw new Error("drbg: tried max amount of iterations");
        let g = 0;
        const b = [];
        for (; g < e;) {
          c = h();
          const A = c.slice();
          b.push(A), g += c.length;
        }
        return De(...b);
      };
    return (g, b) => {
      d(), f(g);
      let A;
      for (; !(A = b(p()));) f();
      return d(), A;
    };
  }
  function so(t, e = {}, n = {}) {
    if (!t || typeof t != "object") throw new Error("expected valid options object");
    function r(i, o, a) {
      const c = t[i];
      if (a && c === void 0) return;
      const l = typeof c;
      if (l !== o || c === null) throw new Error(`param "${i}" is invalid: expected ${o}, got ${l}`);
    }
    const s = (i, o) => Object.entries(i).forEach(([a, c]) => r(a, c, o));
    s(e, !1), s(n, !0);
  }
  function wl(t) {
    const e = new WeakMap();
    return (n, ...r) => {
      const s = e.get(n);
      if (s !== void 0) return s;
      const i = t(n, ...r);
      return e.set(n, i), i;
    };
  } /*! noble-curves - MIT License (c) 2022 Paul Miller (paulmillr.com) */
  const Oe = BigInt(0),
    Te = BigInt(1),
    Gt = BigInt(2),
    yl = BigInt(3),
    bl = BigInt(4),
    vl = BigInt(5),
    aw = BigInt(7),
    El = BigInt(8),
    cw = BigInt(9),
    Al = BigInt(16);
  function Fe(t, e) {
    const n = t % e;
    return n >= Oe ? n : e + n;
  }
  function Ue(t, e, n) {
    let r = t;
    for (; e-- > Oe;) r *= r, r %= n;
    return r;
  }
  function Sl(t, e) {
    if (t === Oe) throw new Error("invert: expected non-zero number");
    if (e <= Oe) throw new Error("invert: expected positive modulus, got " + e);
    let n = Fe(t, e),
      r = e,
      s = Oe,
      i = Te;
    for (; n !== Oe;) {
      const a = r / n,
        c = r % n,
        l = s - i * a;
      r = n, n = c, s = i, i = l;
    }
    if (r !== Te) throw new Error("invert: does not exist");
    return Fe(s, e);
  }
  function io(t, e, n) {
    if (!t.eql(t.sqr(e), n)) throw new Error("Cannot find square root");
  }
  function _l(t, e) {
    const n = (t.ORDER + Te) / bl,
      r = t.pow(e, n);
    return io(t, r, e), r;
  }
  function lw(t, e) {
    const n = (t.ORDER - vl) / El,
      r = t.mul(e, Gt),
      s = t.pow(r, n),
      i = t.mul(e, s),
      o = t.mul(t.mul(i, Gt), s),
      a = t.mul(i, t.sub(o, t.ONE));
    return io(t, a, e), a;
  }
  function uw(t) {
    const e = Fr(t),
      n = xl(t),
      r = n(e, e.neg(e.ONE)),
      s = n(e, r),
      i = n(e, e.neg(r)),
      o = (t + aw) / Al;
    return (a, c) => {
      let l = a.pow(c, o),
        u = a.mul(l, r);
      const d = a.mul(l, s),
        h = a.mul(l, i),
        f = a.eql(a.sqr(u), c),
        p = a.eql(a.sqr(d), c);
      l = a.cmov(l, u, f), u = a.cmov(h, d, p);
      const y = a.eql(a.sqr(u), c),
        g = a.cmov(l, u, y);
      return io(a, g, c), g;
    };
  }
  function xl(t) {
    if (t < yl) throw new Error("sqrt is not defined for small field");
    let e = t - Te,
      n = 0;
    for (; e % Gt === Oe;) e /= Gt, n++;
    let r = Gt;
    const s = Fr(t);
    for (; Tl(s, r) === 1;) if (r++ > 1e3) throw new Error("Cannot find square root: probably non-prime P");
    if (n === 1) return _l;
    let i = s.pow(r, e);
    const o = (e + Te) / Gt;
    return function (c, l) {
      if (c.is0(l)) return l;
      if (Tl(c, l) !== 1) throw new Error("Cannot find square root");
      let u = n,
        d = c.mul(c.ONE, i),
        h = c.pow(l, e),
        f = c.pow(l, o);
      for (; !c.eql(h, c.ONE);) {
        if (c.is0(h)) return c.ZERO;
        let p = 1,
          y = c.sqr(h);
        for (; !c.eql(y, c.ONE);) if (p++, y = c.sqr(y), p === u) throw new Error("Cannot find square root");
        const g = Te << BigInt(u - p - 1),
          b = c.pow(d, g);
        u = p, d = c.sqr(b), h = c.mul(h, d), f = c.mul(f, b);
      }
      return f;
    };
  }
  function dw(t) {
    return t % bl === yl ? _l : t % El === vl ? lw : t % Al === cw ? uw(t) : xl(t);
  }
  const hw = ["create", "isValid", "is0", "neg", "inv", "sqrt", "sqr", "eql", "add", "sub", "mul", "pow", "div", "addN", "subN", "mulN", "sqrN"];
  function fw(t) {
    const e = {
        ORDER: "bigint",
        BYTES: "number",
        BITS: "number"
      },
      n = hw.reduce((r, s) => (r[s] = "function", r), e);
    return so(t, n), t;
  }
  function gw(t, e, n) {
    if (n < Oe) throw new Error("invalid exponent, negatives unsupported");
    if (n === Oe) return t.ONE;
    if (n === Te) return e;
    let r = t.ONE,
      s = e;
    for (; n > Oe;) n & Te && (r = t.mul(r, s)), s = t.sqr(s), n >>= Te;
    return r;
  }
  function Il(t, e, n = !1) {
    const r = new Array(e.length).fill(n ? t.ZERO : void 0),
      s = e.reduce((o, a, c) => t.is0(a) ? o : (r[c] = o, t.mul(o, a)), t.ONE),
      i = t.inv(s);
    return e.reduceRight((o, a, c) => t.is0(a) ? o : (r[c] = t.mul(o, r[c]), t.mul(o, a)), i), r;
  }
  function Tl(t, e) {
    const n = (t.ORDER - Te) / Gt,
      r = t.pow(e, n),
      s = t.eql(r, t.ONE),
      i = t.eql(r, t.ZERO),
      o = t.eql(r, t.neg(t.ONE));
    if (!s && !i && !o) throw new Error("invalid Legendre symbol result");
    return s ? 1 : i ? 0 : -1;
  }
  function pw(t, e) {
    e !== void 0 && Wt(e);
    const n = e !== void 0 ? e : t.toString(2).length,
      r = Math.ceil(n / 8);
    return {
      nBitLength: n,
      nByteLength: r
    };
  }
  class mw {
    ORDER;
    BITS;
    BYTES;
    isLE;
    ZERO = Oe;
    ONE = Te;
    _lengths;
    _sqrt;
    _mod;
    constructor(e, n = {}) {
      if (e <= Oe) throw new Error("invalid field: expected ORDER > 0, got " + e);
      let r;
      this.isLE = !1, n != null && typeof n == "object" && (typeof n.BITS == "number" && (r = n.BITS), typeof n.sqrt == "function" && (this.sqrt = n.sqrt), typeof n.isLE == "boolean" && (this.isLE = n.isLE), n.allowedLengths && (this._lengths = n.allowedLengths?.slice()), typeof n.modFromBytes == "boolean" && (this._mod = n.modFromBytes));
      const {
        nBitLength: s,
        nByteLength: i
      } = pw(e, r);
      if (i > 2048) throw new Error("invalid field: expected ORDER of <= 2048 bytes");
      this.ORDER = e, this.BITS = s, this.BYTES = i, this._sqrt = void 0, Object.preventExtensions(this);
    }
    create(e) {
      return Fe(e, this.ORDER);
    }
    isValid(e) {
      if (typeof e != "bigint") throw new Error("invalid field element: expected bigint, got " + typeof e);
      return Oe <= e && e < this.ORDER;
    }
    is0(e) {
      return e === Oe;
    }
    isValidNot0(e) {
      return !this.is0(e) && this.isValid(e);
    }
    isOdd(e) {
      return (e & Te) === Te;
    }
    neg(e) {
      return Fe(-e, this.ORDER);
    }
    eql(e, n) {
      return e === n;
    }
    sqr(e) {
      return Fe(e * e, this.ORDER);
    }
    add(e, n) {
      return Fe(e + n, this.ORDER);
    }
    sub(e, n) {
      return Fe(e - n, this.ORDER);
    }
    mul(e, n) {
      return Fe(e * n, this.ORDER);
    }
    pow(e, n) {
      return gw(this, e, n);
    }
    div(e, n) {
      return Fe(e * Sl(n, this.ORDER), this.ORDER);
    }
    sqrN(e) {
      return e * e;
    }
    addN(e, n) {
      return e + n;
    }
    subN(e, n) {
      return e - n;
    }
    mulN(e, n) {
      return e * n;
    }
    inv(e) {
      return Sl(e, this.ORDER);
    }
    sqrt(e) {
      return this._sqrt || (this._sqrt = dw(this.ORDER)), this._sqrt(this, e);
    }
    toBytes(e) {
      return this.isLE ? ml(e, this.BYTES) : no(e, this.BYTES);
    }
    fromBytes(e, n = !1) {
      te(e);
      const {
        _lengths: r,
        BYTES: s,
        isLE: i,
        ORDER: o,
        _mod: a
      } = this;
      if (r) {
        if (!r.includes(e.length) || e.length > s) throw new Error("Field.fromBytes: expected " + r + " bytes, got " + e.length);
        const l = new Uint8Array(s);
        l.set(e, i ? 0 : l.length - e.length), e = l;
      }
      if (e.length !== s) throw new Error("Field.fromBytes: expected " + s + " bytes, got " + e.length);
      let c = i ? pl(e) : $r(e);
      if (a && (c = Fe(c, o)), !n && !this.isValid(c)) throw new Error("invalid field element: outside of range 0..ORDER");
      return c;
    }
    invertBatch(e) {
      return Il(this, e);
    }
    cmov(e, n, r) {
      return r ? n : e;
    }
  }
  function Fr(t, e = {}) {
    return new mw(t, e);
  }
  function kl(t) {
    if (typeof t != "bigint") throw new Error("field order must be bigint");
    const e = t.toString(2).length;
    return Math.ceil(e / 8);
  }
  function Cl(t) {
    const e = kl(t);
    return e + Math.ceil(e / 2);
  }
  function ww(t, e, n = !1) {
    te(t);
    const r = t.length,
      s = kl(e),
      i = Cl(e);
    if (r < 16 || r < i || r > 1024) throw new Error("expected " + i + "-1024 bytes of input, got " + r);
    const o = n ? pl(t) : $r(t),
      a = Fe(o, e - Te) + Te;
    return n ? ml(a, s) : no(a, s);
  } /*! noble-curves - MIT License (c) 2022 Paul Miller (paulmillr.com) */
  const gn = BigInt(0),
    Zt = BigInt(1);
  function Kr(t, e) {
    const n = e.negate();
    return t ? n : e;
  }
  function Ol(t, e) {
    const n = Il(t.Fp, e.map(r => r.Z));
    return e.map((r, s) => t.fromAffine(r.toAffine(n[s])));
  }
  function Rl(t, e) {
    if (!Number.isSafeInteger(t) || t <= 0 || t > e) throw new Error("invalid window size, expected [1.." + e + "], got W=" + t);
  }
  function oo(t, e) {
    Rl(t, e);
    const n = Math.ceil(e / t) + 1,
      r = 2 ** (t - 1),
      s = 2 ** t,
      i = ro(t),
      o = BigInt(t);
    return {
      windows: n,
      windowSize: r,
      mask: i,
      maxNumber: s,
      shiftBy: o
    };
  }
  function Nl(t, e, n) {
    const {
      windowSize: r,
      mask: s,
      maxNumber: i,
      shiftBy: o
    } = n;
    let a = Number(t & s),
      c = t >> o;
    a > r && (a -= i, c += Zt);
    const l = e * r,
      u = l + Math.abs(a) - 1,
      d = a === 0,
      h = a < 0,
      f = e % 2 !== 0;
    return {
      nextN: c,
      offset: u,
      isZero: d,
      isNeg: h,
      isNegF: f,
      offsetF: l
    };
  }
  const ao = new WeakMap(),
    Ml = new WeakMap();
  function co(t) {
    return Ml.get(t) || 1;
  }
  function Pl(t) {
    if (t !== gn) throw new Error("invalid wNAF");
  }
  class yw {
    BASE;
    ZERO;
    Fn;
    bits;
    constructor(e, n) {
      this.BASE = e.BASE, this.ZERO = e.ZERO, this.Fn = e.Fn, this.bits = n;
    }
    _unsafeLadder(e, n, r = this.ZERO) {
      let s = e;
      for (; n > gn;) n & Zt && (r = r.add(s)), s = s.double(), n >>= Zt;
      return r;
    }
    precomputeWindow(e, n) {
      const {
          windows: r,
          windowSize: s
        } = oo(n, this.bits),
        i = [];
      let o = e,
        a = o;
      for (let c = 0; c < r; c++) {
        a = o, i.push(a);
        for (let l = 1; l < s; l++) a = a.add(o), i.push(a);
        o = a.double();
      }
      return i;
    }
    wNAF(e, n, r) {
      if (!this.Fn.isValid(r)) throw new Error("invalid scalar");
      let s = this.ZERO,
        i = this.BASE;
      const o = oo(e, this.bits);
      for (let a = 0; a < o.windows; a++) {
        const {
          nextN: c,
          offset: l,
          isZero: u,
          isNeg: d,
          isNegF: h,
          offsetF: f
        } = Nl(r, a, o);
        r = c, u ? i = i.add(Kr(h, n[f])) : s = s.add(Kr(d, n[l]));
      }
      return Pl(r), {
        p: s,
        f: i
      };
    }
    wNAFUnsafe(e, n, r, s = this.ZERO) {
      const i = oo(e, this.bits);
      for (let o = 0; o < i.windows && r !== gn; o++) {
        const {
          nextN: a,
          offset: c,
          isZero: l,
          isNeg: u
        } = Nl(r, o, i);
        if (r = a, !l) {
          const d = n[c];
          s = s.add(u ? d.negate() : d);
        }
      }
      return Pl(r), s;
    }
    getPrecomputes(e, n, r) {
      let s = ao.get(n);
      return s || (s = this.precomputeWindow(n, e), e !== 1 && (typeof r == "function" && (s = r(s)), ao.set(n, s))), s;
    }
    cached(e, n, r) {
      const s = co(e);
      return this.wNAF(s, this.getPrecomputes(s, e, r), n);
    }
    unsafe(e, n, r, s) {
      const i = co(e);
      return i === 1 ? this._unsafeLadder(e, n, s) : this.wNAFUnsafe(i, this.getPrecomputes(i, e, r), n, s);
    }
    createCache(e, n) {
      Rl(n, this.bits), Ml.set(e, n), ao.delete(e);
    }
    hasCache(e) {
      return co(e) !== 1;
    }
  }
  function bw(t, e, n, r) {
    let s = e,
      i = t.ZERO,
      o = t.ZERO;
    for (; n > gn || r > gn;) n & Zt && (i = i.add(s)), r & Zt && (o = o.add(s)), s = s.double(), n >>= Zt, r >>= Zt;
    return {
      p1: i,
      p2: o
    };
  }
  function Bl(t, e, n) {
    if (e) {
      if (e.ORDER !== t) throw new Error("Field.ORDER must match order: Fp == p, Fn == n");
      return fw(e), e;
    } else return Fr(t, {
      isLE: n
    });
  }
  function vw(t, e, n = {}, r) {
    if (r === void 0 && (r = t === "edwards"), !e || typeof e != "object") throw new Error(`expected valid ${t} CURVE object`);
    for (const c of ["p", "n", "h"]) {
      const l = e[c];
      if (!(typeof l == "bigint" && l > gn)) throw new Error(`CURVE.${c} must be positive bigint`);
    }
    const s = Bl(e.p, n.Fp, r),
      i = Bl(e.n, n.Fn, r),
      a = ["Gx", "Gy", "a", "b"];
    for (const c of a) if (!s.isValid(e[c])) throw new Error(`CURVE.${c} must be valid field element of CURVE.Fp`);
    return e = Object.freeze(Object.assign({}, e)), {
      CURVE: e,
      Fp: s,
      Fn: i
    };
  }
  function Ew(t, e) {
    return function (r) {
      const s = t(r);
      return {
        secretKey: s,
        publicKey: e(s)
      };
    };
  }
  class Ll {
    oHash;
    iHash;
    blockLen;
    outputLen;
    finished = !1;
    destroyed = !1;
    constructor(e, n) {
      if (rl(e), te(n, void 0, "key"), this.iHash = e.create(), typeof this.iHash.update != "function") throw new Error("Expected instance of class which extends utils.Hash");
      this.blockLen = this.iHash.blockLen, this.outputLen = this.iHash.outputLen;
      const r = this.blockLen,
        s = new Uint8Array(r);
      s.set(n.length > r ? e.create().update(n).digest() : n);
      for (let i = 0; i < s.length; i++) s[i] ^= 54;
      this.iHash.update(s), this.oHash = e.create();
      for (let i = 0; i < s.length; i++) s[i] ^= 106;
      this.oHash.update(s), xt(s);
    }
    update(e) {
      return Or(this), this.iHash.update(e), this;
    }
    digestInto(e) {
      Or(this), te(e, this.outputLen, "output"), this.finished = !0, this.iHash.digestInto(e), this.oHash.update(e), this.oHash.digestInto(e), this.destroy();
    }
    digest() {
      const e = new Uint8Array(this.oHash.outputLen);
      return this.digestInto(e), e;
    }
    _cloneInto(e) {
      e ||= Object.create(Object.getPrototypeOf(this), {});
      const {
        oHash: n,
        iHash: r,
        finished: s,
        destroyed: i,
        blockLen: o,
        outputLen: a
      } = this;
      return e = e, e.finished = s, e.destroyed = i, e.blockLen = o, e.outputLen = a, e.oHash = n._cloneInto(e.oHash), e.iHash = r._cloneInto(e.iHash), e;
    }
    clone() {
      return this._cloneInto();
    }
    destroy() {
      this.destroyed = !0, this.oHash.destroy(), this.iHash.destroy();
    }
  }
  const Vr = (t, e, n) => new Ll(t, e).update(n).digest();
  Vr.create = (t, e) => new Ll(t, e); /*! noble-curves - MIT License (c) 2022 Paul Miller (paulmillr.com) */
  const Dl = (t, e) => (t + (t >= 0 ? e : -e) / Ul) / e;
  function Aw(t, e, n) {
    const [[r, s], [i, o]] = e,
      a = Dl(o * t, n),
      c = Dl(-s * t, n);
    let l = t - a * r - c * i,
      u = -a * s - c * o;
    const d = l < ht,
      h = u < ht;
    d && (l = -l), h && (u = -u);
    const f = ro(Math.ceil(iw(n) / 2)) + pn;
    if (l < ht || l >= f || u < ht || u >= f) throw new Error("splitScalar (endomorphism): failed, k=" + t);
    return {
      k1neg: d,
      k1: l,
      k2neg: h,
      k2: u
    };
  }
  function lo(t) {
    if (!["compact", "recovered", "der"].includes(t)) throw new Error('Signature format must be "compact", "recovered", or "der"');
    return t;
  }
  function uo(t, e) {
    const n = {};
    for (let r of Object.keys(e)) n[r] = t[r] === void 0 ? e[r] : t[r];
    return Dr(n.lowS, "lowS"), Dr(n.prehash, "prehash"), n.format !== void 0 && lo(n.format), n;
  }
  class Sw extends Error {
    constructor(e = "") {
      super(e);
    }
  }
  const Ot = {
      Err: Sw,
      _tlv: {
        encode: (t, e) => {
          const {
            Err: n
          } = Ot;
          if (t < 0 || t > 256) throw new n("tlv.encode: wrong tag");
          if (e.length & 1) throw new n("tlv.encode: unpadded data");
          const r = e.length / 2,
            s = Ur(r);
          if (s.length / 2 & 128) throw new n("tlv.encode: long form length too big");
          const i = r > 127 ? Ur(s.length / 2 | 128) : "";
          return Ur(t) + i + s + e;
        },
        decode(t, e) {
          const {
            Err: n
          } = Ot;
          let r = 0;
          if (t < 0 || t > 256) throw new n("tlv.encode: wrong tag");
          if (e.length < 2 || e[r++] !== t) throw new n("tlv.decode: wrong tlv");
          const s = e[r++],
            i = !!(s & 128);
          let o = 0;
          if (!i) o = s;else {
            const c = s & 127;
            if (!c) throw new n("tlv.decode(long): indefinite length not supported");
            if (c > 4) throw new n("tlv.decode(long): byte length is too big");
            const l = e.subarray(r, r + c);
            if (l.length !== c) throw new n("tlv.decode: length bytes not complete");
            if (l[0] === 0) throw new n("tlv.decode(long): zero leftmost byte");
            for (const u of l) o = o << 8 | u;
            if (r += c, o < 128) throw new n("tlv.decode(long): not minimal encoding");
          }
          const a = e.subarray(r, r + o);
          if (a.length !== o) throw new n("tlv.decode: wrong value length");
          return {
            v: a,
            l: e.subarray(r + o)
          };
        }
      },
      _int: {
        encode(t) {
          const {
            Err: e
          } = Ot;
          if (t < ht) throw new e("integer: negative integers are not allowed");
          let n = Ur(t);
          if (Number.parseInt(n[0], 16) & 8 && (n = "00" + n), n.length & 1) throw new e("unexpected DER parsing assertion: unpadded hex");
          return n;
        },
        decode(t) {
          const {
            Err: e
          } = Ot;
          if (t[0] & 128) throw new e("invalid signature integer: negative");
          if (t[0] === 0 && !(t[1] & 128)) throw new e("invalid signature integer: unnecessary leading zero");
          return $r(t);
        }
      },
      toSig(t) {
        const {
            Err: e,
            _int: n,
            _tlv: r
          } = Ot,
          s = te(t, void 0, "signature"),
          {
            v: i,
            l: o
          } = r.decode(48, s);
        if (o.length) throw new e("invalid signature: left bytes after parsing");
        const {
            v: a,
            l: c
          } = r.decode(2, i),
          {
            v: l,
            l: u
          } = r.decode(2, c);
        if (u.length) throw new e("invalid signature: left bytes after parsing");
        return {
          r: n.decode(a),
          s: n.decode(l)
        };
      },
      hexFromSig(t) {
        const {
            _tlv: e,
            _int: n
          } = Ot,
          r = e.encode(2, n.encode(t.r)),
          s = e.encode(2, n.encode(t.s)),
          i = r + s;
        return e.encode(48, i);
      }
    },
    ht = BigInt(0),
    pn = BigInt(1),
    Ul = BigInt(2),
    jr = BigInt(3),
    _w = BigInt(4);
  function xw(t, e = {}) {
    const n = vw("weierstrass", t, e),
      {
        Fp: r,
        Fn: s
      } = n;
    let i = n.CURVE;
    const {
      h: o,
      n: a
    } = i;
    so(e, {}, {
      allowInfinityPoint: "boolean",
      clearCofactor: "function",
      isTorsionFree: "function",
      fromBytes: "function",
      toBytes: "function",
      endo: "object"
    });
    const {
      endo: c
    } = e;
    if (c && (!r.is0(i.a) || typeof c.beta != "bigint" || !Array.isArray(c.basises))) throw new Error('invalid endo: expected "beta": bigint and "basises": array');
    const l = zl(r, s);
    function u() {
      if (!r.isOdd) throw new Error("compression is not supported: Field does not have .isOdd()");
    }
    function d(O, S, k) {
      const {
          x: I,
          y: M
        } = S.toAffine(),
        P = r.toBytes(I);
      if (Dr(k, "isCompressed"), k) {
        u();
        const B = !r.isOdd(M);
        return De($l(B), P);
      } else return De(Uint8Array.of(4), P, r.toBytes(M));
    }
    function h(O) {
      te(O, void 0, "Point");
      const {
          publicKey: S,
          publicKeyUncompressed: k
        } = l,
        I = O.length,
        M = O[0],
        P = O.subarray(1);
      if (I === S && (M === 2 || M === 3)) {
        const B = r.fromBytes(P);
        if (!r.isValid(B)) throw new Error("bad point: is not on curve, wrong x");
        const z = y(B);
        let F;
        try {
          F = r.sqrt(z);
        } catch (ge) {
          const oe = ge instanceof Error ? ": " + ge.message : "";
          throw new Error("bad point: is not on curve, sqrt error" + oe);
        }
        u();
        const j = r.isOdd(F);
        return (M & 1) === 1 !== j && (F = r.neg(F)), {
          x: B,
          y: F
        };
      } else if (I === k && M === 4) {
        const B = r.BYTES,
          z = r.fromBytes(P.subarray(0, B)),
          F = r.fromBytes(P.subarray(B, B * 2));
        if (!g(z, F)) throw new Error("bad point: is not on curve");
        return {
          x: z,
          y: F
        };
      } else throw new Error(`bad point: got length ${I}, expected compressed=${S} or uncompressed=${k}`);
    }
    const f = e.toBytes || d,
      p = e.fromBytes || h;
    function y(O) {
      const S = r.sqr(O),
        k = r.mul(S, O);
      return r.add(r.add(k, r.mul(O, i.a)), i.b);
    }
    function g(O, S) {
      const k = r.sqr(S),
        I = y(O);
      return r.eql(k, I);
    }
    if (!g(i.Gx, i.Gy)) throw new Error("bad curve params: generator point");
    const b = r.mul(r.pow(i.a, jr), _w),
      A = r.mul(r.sqr(i.b), BigInt(27));
    if (r.is0(r.add(b, A))) throw new Error("bad curve params: a or b");
    function x(O, S, k = !1) {
      if (!r.isValid(S) || k && r.is0(S)) throw new Error(`bad point coordinate ${O}`);
      return S;
    }
    function E(O) {
      if (!(O instanceof T)) throw new Error("Weierstrass Point expected");
    }
    function m(O) {
      if (!c || !c.basises) throw new Error("no endo");
      return Aw(O, c.basises, s.ORDER);
    }
    const w = wl((O, S) => {
        const {
          X: k,
          Y: I,
          Z: M
        } = O;
        if (r.eql(M, r.ONE)) return {
          x: k,
          y: I
        };
        const P = O.is0();
        S == null && (S = P ? r.ONE : r.inv(M));
        const B = r.mul(k, S),
          z = r.mul(I, S),
          F = r.mul(M, S);
        if (P) return {
          x: r.ZERO,
          y: r.ZERO
        };
        if (!r.eql(F, r.ONE)) throw new Error("invZ was invalid");
        return {
          x: B,
          y: z
        };
      }),
      v = wl(O => {
        if (O.is0()) {
          if (e.allowInfinityPoint && !r.is0(O.Y)) return;
          throw new Error("bad point: ZERO");
        }
        const {
          x: S,
          y: k
        } = O.toAffine();
        if (!r.isValid(S) || !r.isValid(k)) throw new Error("bad point: x or y not field elements");
        if (!g(S, k)) throw new Error("bad point: equation left != right");
        if (!O.isTorsionFree()) throw new Error("bad point: not in prime-order subgroup");
        return !0;
      });
    function _(O, S, k, I, M) {
      return k = new T(r.mul(k.X, O), k.Y, k.Z), S = Kr(I, S), k = Kr(M, k), S.add(k);
    }
    class T {
      static BASE = new T(i.Gx, i.Gy, r.ONE);
      static ZERO = new T(r.ZERO, r.ONE, r.ZERO);
      static Fp = r;
      static Fn = s;
      X;
      Y;
      Z;
      constructor(S, k, I) {
        this.X = x("x", S), this.Y = x("y", k, !0), this.Z = x("z", I), Object.freeze(this);
      }
      static CURVE() {
        return i;
      }
      static fromAffine(S) {
        const {
          x: k,
          y: I
        } = S || {};
        if (!S || !r.isValid(k) || !r.isValid(I)) throw new Error("invalid affine point");
        if (S instanceof T) throw new Error("projective point not allowed");
        return r.is0(k) && r.is0(I) ? T.ZERO : new T(k, I, r.ONE);
      }
      static fromBytes(S) {
        const k = T.fromAffine(p(te(S, void 0, "point")));
        return k.assertValidity(), k;
      }
      static fromHex(S) {
        return T.fromBytes(Mr(S));
      }
      get x() {
        return this.toAffine().x;
      }
      get y() {
        return this.toAffine().y;
      }
      precompute(S = 8, k = !0) {
        return U.createCache(this, S), k || this.multiply(jr), this;
      }
      assertValidity() {
        v(this);
      }
      hasEvenY() {
        const {
          y: S
        } = this.toAffine();
        if (!r.isOdd) throw new Error("Field doesn't support isOdd");
        return !r.isOdd(S);
      }
      equals(S) {
        E(S);
        const {
            X: k,
            Y: I,
            Z: M
          } = this,
          {
            X: P,
            Y: B,
            Z: z
          } = S,
          F = r.eql(r.mul(k, z), r.mul(P, M)),
          j = r.eql(r.mul(I, z), r.mul(B, M));
        return F && j;
      }
      negate() {
        return new T(this.X, r.neg(this.Y), this.Z);
      }
      double() {
        const {
            a: S,
            b: k
          } = i,
          I = r.mul(k, jr),
          {
            X: M,
            Y: P,
            Z: B
          } = this;
        let z = r.ZERO,
          F = r.ZERO,
          j = r.ZERO,
          G = r.mul(M, M),
          ge = r.mul(P, P),
          oe = r.mul(B, B),
          J = r.mul(M, P);
        return J = r.add(J, J), j = r.mul(M, B), j = r.add(j, j), z = r.mul(S, j), F = r.mul(I, oe), F = r.add(z, F), z = r.sub(ge, F), F = r.add(ge, F), F = r.mul(z, F), z = r.mul(J, z), j = r.mul(I, j), oe = r.mul(S, oe), J = r.sub(G, oe), J = r.mul(S, J), J = r.add(J, j), j = r.add(G, G), G = r.add(j, G), G = r.add(G, oe), G = r.mul(G, J), F = r.add(F, G), oe = r.mul(P, B), oe = r.add(oe, oe), G = r.mul(oe, J), z = r.sub(z, G), j = r.mul(oe, ge), j = r.add(j, j), j = r.add(j, j), new T(z, F, j);
      }
      add(S) {
        E(S);
        const {
            X: k,
            Y: I,
            Z: M
          } = this,
          {
            X: P,
            Y: B,
            Z: z
          } = S;
        let F = r.ZERO,
          j = r.ZERO,
          G = r.ZERO;
        const ge = i.a,
          oe = r.mul(i.b, jr);
        let J = r.mul(k, P),
          le = r.mul(I, B),
          be = r.mul(M, z),
          nt = r.add(k, I),
          ue = r.add(P, B);
        nt = r.mul(nt, ue), ue = r.add(J, le), nt = r.sub(nt, ue), ue = r.add(k, M);
        let Se = r.add(P, z);
        return ue = r.mul(ue, Se), Se = r.add(J, be), ue = r.sub(ue, Se), Se = r.add(I, M), F = r.add(B, z), Se = r.mul(Se, F), F = r.add(le, be), Se = r.sub(Se, F), G = r.mul(ge, ue), F = r.mul(oe, be), G = r.add(F, G), F = r.sub(le, G), G = r.add(le, G), j = r.mul(F, G), le = r.add(J, J), le = r.add(le, J), be = r.mul(ge, be), ue = r.mul(oe, ue), le = r.add(le, be), be = r.sub(J, be), be = r.mul(ge, be), ue = r.add(ue, be), J = r.mul(le, ue), j = r.add(j, J), J = r.mul(Se, ue), F = r.mul(nt, F), F = r.sub(F, J), J = r.mul(nt, le), G = r.mul(Se, G), G = r.add(G, J), new T(F, j, G);
      }
      subtract(S) {
        return this.add(S.negate());
      }
      is0() {
        return this.equals(T.ZERO);
      }
      multiply(S) {
        const {
          endo: k
        } = e;
        if (!s.isValidNot0(S)) throw new Error("invalid scalar: out of range");
        let I, M;
        const P = B => U.cached(this, B, z => Ol(T, z));
        if (k) {
          const {
              k1neg: B,
              k1: z,
              k2neg: F,
              k2: j
            } = m(S),
            {
              p: G,
              f: ge
            } = P(z),
            {
              p: oe,
              f: J
            } = P(j);
          M = ge.add(J), I = _(k.beta, G, oe, B, F);
        } else {
          const {
            p: B,
            f: z
          } = P(S);
          I = B, M = z;
        }
        return Ol(T, [I, M])[0];
      }
      multiplyUnsafe(S) {
        const {
            endo: k
          } = e,
          I = this;
        if (!s.isValid(S)) throw new Error("invalid scalar: out of range");
        if (S === ht || I.is0()) return T.ZERO;
        if (S === pn) return I;
        if (U.hasCache(this)) return this.multiply(S);
        if (k) {
          const {
              k1neg: M,
              k1: P,
              k2neg: B,
              k2: z
            } = m(S),
            {
              p1: F,
              p2: j
            } = bw(T, I, P, z);
          return _(k.beta, F, j, M, B);
        } else return U.unsafe(I, S);
      }
      toAffine(S) {
        return w(this, S);
      }
      isTorsionFree() {
        const {
          isTorsionFree: S
        } = e;
        return o === pn ? !0 : S ? S(T, this) : U.unsafe(this, a).is0();
      }
      clearCofactor() {
        const {
          clearCofactor: S
        } = e;
        return o === pn ? this : S ? S(T, this) : this.multiplyUnsafe(o);
      }
      isSmallOrder() {
        return this.multiplyUnsafe(o).is0();
      }
      toBytes(S = !0) {
        return Dr(S, "isCompressed"), this.assertValidity(), f(T, this, S);
      }
      toHex(S = !0) {
        return Nr(this.toBytes(S));
      }
      toString() {
        return `<Point ${this.is0() ? "ZERO" : this.toHex()}>`;
      }
    }
    const C = s.BITS,
      U = new yw(T, e.endo ? Math.ceil(C / 2) : C);
    return T.BASE.precompute(8), T;
  }
  function $l(t) {
    return Uint8Array.of(t ? 2 : 3);
  }
  function zl(t, e) {
    return {
      secretKey: e.BYTES,
      publicKey: 1 + t.BYTES,
      publicKeyUncompressed: 1 + 2 * t.BYTES,
      publicKeyHasPrefix: !0,
      signature: 2 * e.BYTES
    };
  }
  function Iw(t, e = {}) {
    const {
        Fn: n
      } = t,
      r = e.randomBytes || ol,
      s = Object.assign(zl(t.Fp, n), {
        seed: Cl(n.ORDER)
      });
    function i(f) {
      try {
        const p = n.fromBytes(f);
        return n.isValidNot0(p);
      } catch {
        return !1;
      }
    }
    function o(f, p) {
      const {
        publicKey: y,
        publicKeyUncompressed: g
      } = s;
      try {
        const b = f.length;
        return p === !0 && b !== y || p === !1 && b !== g ? !1 : !!t.fromBytes(f);
      } catch {
        return !1;
      }
    }
    function a(f = r(s.seed)) {
      return ww(te(f, s.seed, "seed"), n.ORDER);
    }
    function c(f, p = !0) {
      return t.BASE.multiply(n.fromBytes(f)).toBytes(p);
    }
    function l(f) {
      const {
        secretKey: p,
        publicKey: y,
        publicKeyUncompressed: g
      } = s;
      if (!Xi(f) || "_lengths" in n && n._lengths || p === y) return;
      const b = te(f, void 0, "key").length;
      return b === y || b === g;
    }
    function u(f, p, y = !0) {
      if (l(f) === !0) throw new Error("first arg must be private key");
      if (l(p) === !1) throw new Error("second arg must be public key");
      const g = n.fromBytes(f);
      return t.fromBytes(p).multiply(g).toBytes(y);
    }
    const d = {
        isValidSecretKey: i,
        isValidPublicKey: o,
        randomSecretKey: a
      },
      h = Ew(a, c);
    return Object.freeze({
      getPublicKey: c,
      getSharedSecret: u,
      keygen: h,
      Point: t,
      utils: d,
      lengths: s
    });
  }
  function Tw(t, e, n = {}) {
    rl(e), so(n, {}, {
      hmac: "function",
      lowS: "boolean",
      randomBytes: "function",
      bits2int: "function",
      bits2int_modN: "function"
    }), n = Object.assign({}, n);
    const r = n.randomBytes || ol,
      s = n.hmac || ((k, I) => Vr(e, k, I)),
      {
        Fp: i,
        Fn: o
      } = t,
      {
        ORDER: a,
        BITS: c
      } = o,
      {
        keygen: l,
        getPublicKey: u,
        getSharedSecret: d,
        utils: h,
        lengths: f
      } = Iw(t, n),
      p = {
        prehash: !0,
        lowS: typeof n.lowS == "boolean" ? n.lowS : !0,
        format: "compact",
        extraEntropy: !1
      },
      y = a * Ul < i.ORDER;
    function g(k) {
      const I = a >> pn;
      return k > I;
    }
    function b(k, I) {
      if (!o.isValidNot0(I)) throw new Error(`invalid signature ${k}: out of range 1..Point.Fn.ORDER`);
      return I;
    }
    function A() {
      if (y) throw new Error('"recovered" sig type is not supported for cofactor >2 curves');
    }
    function x(k, I) {
      lo(I);
      const M = f.signature,
        P = I === "compact" ? M : I === "recovered" ? M + 1 : void 0;
      return te(k, P);
    }
    class E {
      r;
      s;
      recovery;
      constructor(I, M, P) {
        if (this.r = b("r", I), this.s = b("s", M), P != null) {
          if (A(), ![0, 1, 2, 3].includes(P)) throw new Error("invalid recovery id");
          this.recovery = P;
        }
        Object.freeze(this);
      }
      static fromBytes(I, M = p.format) {
        x(I, M);
        let P;
        if (M === "der") {
          const {
            r: j,
            s: G
          } = Ot.toSig(te(I));
          return new E(j, G);
        }
        M === "recovered" && (P = I[0], M = "compact", I = I.subarray(1));
        const B = f.signature / 2,
          z = I.subarray(0, B),
          F = I.subarray(B, B * 2);
        return new E(o.fromBytes(z), o.fromBytes(F), P);
      }
      static fromHex(I, M) {
        return this.fromBytes(Mr(I), M);
      }
      assertRecovery() {
        const {
          recovery: I
        } = this;
        if (I == null) throw new Error("invalid recovery id: must be present");
        return I;
      }
      addRecoveryBit(I) {
        return new E(this.r, this.s, I);
      }
      recoverPublicKey(I) {
        const {
            r: M,
            s: P
          } = this,
          B = this.assertRecovery(),
          z = B === 2 || B === 3 ? M + a : M;
        if (!i.isValid(z)) throw new Error("invalid recovery id: sig.r+curve.n != R.x");
        const F = i.toBytes(z),
          j = t.fromBytes(De($l((B & 1) === 0), F)),
          G = o.inv(z),
          ge = w(te(I, void 0, "msgHash")),
          oe = o.create(-ge * G),
          J = o.create(P * G),
          le = t.BASE.multiplyUnsafe(oe).add(j.multiplyUnsafe(J));
        if (le.is0()) throw new Error("invalid recovery: point at infinify");
        return le.assertValidity(), le;
      }
      hasHighS() {
        return g(this.s);
      }
      toBytes(I = p.format) {
        if (lo(I), I === "der") return Mr(Ot.hexFromSig(this));
        const {
            r: M,
            s: P
          } = this,
          B = o.toBytes(M),
          z = o.toBytes(P);
        return I === "recovered" ? (A(), De(Uint8Array.of(this.assertRecovery()), B, z)) : De(B, z);
      }
      toHex(I) {
        return Nr(this.toBytes(I));
      }
    }
    const m = n.bits2int || function (I) {
        if (I.length > 8192) throw new Error("input is too large");
        const M = $r(I),
          P = I.length * 8 - c;
        return P > 0 ? M >> BigInt(P) : M;
      },
      w = n.bits2int_modN || function (I) {
        return o.create(m(I));
      },
      v = ro(c);
    function _(k) {
      return sw("num < 2^" + c, k, ht, v), o.toBytes(k);
    }
    function T(k, I) {
      return te(k, void 0, "message"), I ? te(e(k), void 0, "prehashed message") : k;
    }
    function C(k, I, M) {
      const {
        lowS: P,
        prehash: B,
        extraEntropy: z
      } = uo(M, p);
      k = T(k, B);
      const F = w(k),
        j = o.fromBytes(I);
      if (!o.isValidNot0(j)) throw new Error("invalid private key");
      const G = [_(j), _(F)];
      if (z != null && z !== !1) {
        const le = z === !0 ? r(f.secretKey) : z;
        G.push(te(le, void 0, "extraEntropy"));
      }
      const ge = De(...G),
        oe = F;
      function J(le) {
        const be = m(le);
        if (!o.isValidNot0(be)) return;
        const nt = o.inv(be),
          ue = t.BASE.multiply(be).toAffine(),
          Se = o.create(ue.x);
        if (Se === ht) return;
        const Rs = o.create(nt * o.create(oe + Se * j));
        if (Rs === ht) return;
        let Qd = (ue.x === Se ? 0 : 2) | Number(ue.y & pn),
          eh = Rs;
        return P && g(Rs) && (eh = o.neg(Rs), Qd ^= 1), new E(Se, eh, y ? void 0 : Qd);
      }
      return {
        seed: ge,
        k2sig: J
      };
    }
    function U(k, I, M = {}) {
      const {
        seed: P,
        k2sig: B
      } = C(k, I, M);
      return ow(e.outputLen, o.BYTES, s)(P, B).toBytes(M.format);
    }
    function O(k, I, M, P = {}) {
      const {
        lowS: B,
        prehash: z,
        format: F
      } = uo(P, p);
      if (M = te(M, void 0, "publicKey"), I = T(I, z), !Xi(k)) {
        const j = k instanceof E ? ", use sig.toBytes()" : "";
        throw new Error("verify expects Uint8Array signature" + j);
      }
      x(k, F);
      try {
        const j = E.fromBytes(k, F),
          G = t.fromBytes(M);
        if (B && j.hasHighS()) return !1;
        const {
            r: ge,
            s: oe
          } = j,
          J = w(I),
          le = o.inv(oe),
          be = o.create(J * le),
          nt = o.create(ge * le),
          ue = t.BASE.multiplyUnsafe(be).add(G.multiplyUnsafe(nt));
        return ue.is0() ? !1 : o.create(ue.x) === ge;
      } catch {
        return !1;
      }
    }
    function S(k, I, M = {}) {
      const {
        prehash: P
      } = uo(M, p);
      return I = T(I, P), E.fromBytes(k, "recovered").recoverPublicKey(I).toBytes();
    }
    return Object.freeze({
      keygen: l,
      getPublicKey: u,
      getSharedSecret: d,
      utils: h,
      lengths: f,
      Point: t,
      sign: U,
      verify: O,
      recoverPublicKey: S,
      Signature: E,
      hash: e
    });
  } /*! noble-curves - MIT License (c) 2022 Paul Miller (paulmillr.com) */
  const ho = {
      p: BigInt("0xfffffffffffffffffffffffffffffffffffffffffffffffffffffffefffffc2f"),
      n: BigInt("0xfffffffffffffffffffffffffffffffebaaedce6af48a03bbfd25e8cd0364141"),
      h: BigInt(1),
      a: BigInt(0),
      b: BigInt(7),
      Gx: BigInt("0x79be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798"),
      Gy: BigInt("0x483ada7726a3c4655da4fbfc0e1108a8fd17b448a68554199c47d08ffb10d4b8")
    },
    kw = {
      beta: BigInt("0x7ae96a2b657c07106e64479eac3434e99cf0497512f58995c1396c28719501ee"),
      basises: [[BigInt("0x3086d221a7d46bcde86c90e49284eb15"), -BigInt("0xe4437ed6010e88286f547fa90abfe4c3")], [BigInt("0x114ca50f7a8e2f3f657c1108d9d44cfd8"), BigInt("0x3086d221a7d46bcde86c90e49284eb15")]]
    },
    Fl = BigInt(2);
  function Cw(t) {
    const e = ho.p,
      n = BigInt(3),
      r = BigInt(6),
      s = BigInt(11),
      i = BigInt(22),
      o = BigInt(23),
      a = BigInt(44),
      c = BigInt(88),
      l = t * t * t % e,
      u = l * l * t % e,
      d = Ue(u, n, e) * u % e,
      h = Ue(d, n, e) * u % e,
      f = Ue(h, Fl, e) * l % e,
      p = Ue(f, s, e) * f % e,
      y = Ue(p, i, e) * p % e,
      g = Ue(y, a, e) * y % e,
      b = Ue(g, c, e) * g % e,
      A = Ue(b, a, e) * y % e,
      x = Ue(A, n, e) * u % e,
      E = Ue(x, o, e) * p % e,
      m = Ue(E, r, e) * l % e,
      w = Ue(m, Fl, e);
    if (!fo.eql(fo.sqr(w), t)) throw new Error("Cannot find square root");
    return w;
  }
  const fo = Fr(ho.p, {
      sqrt: Cw
    }),
    mn = Tw(xw(ho, {
      Fp: fo,
      endo: kw
    }), Qi),
    Ow = Uint8Array.from([7, 4, 13, 1, 10, 6, 15, 3, 12, 0, 9, 5, 2, 14, 11, 8]),
    Kl = Uint8Array.from(new Array(16).fill(0).map((t, e) => e)),
    Rw = Kl.map(t => (9 * t + 5) % 16),
    Vl = (() => {
      const n = [[Kl], [Rw]];
      for (let r = 0; r < 4; r++) for (let s of n) s.push(s[r].map(i => Ow[i]));
      return n;
    })(),
    jl = Vl[0],
    Hl = Vl[1],
    Wl = [[11, 14, 15, 12, 5, 8, 7, 9, 11, 13, 14, 15, 6, 7, 9, 8], [12, 13, 11, 15, 6, 9, 9, 7, 12, 15, 11, 13, 7, 8, 7, 7], [13, 15, 14, 11, 7, 7, 6, 8, 13, 14, 13, 12, 5, 5, 6, 9], [14, 11, 12, 14, 8, 6, 5, 5, 15, 12, 15, 14, 9, 9, 8, 6], [15, 12, 13, 13, 9, 5, 8, 6, 14, 11, 12, 11, 8, 6, 5, 5]].map(t => Uint8Array.from(t)),
    Nw = jl.map((t, e) => t.map(n => Wl[e][n])),
    Mw = Hl.map((t, e) => t.map(n => Wl[e][n])),
    Pw = Uint32Array.from([0, 1518500249, 1859775393, 2400959708, 2840853838]),
    Bw = Uint32Array.from([1352829926, 1548603684, 1836072691, 2053994217, 0]);
  function Gl(t, e, n, r) {
    return t === 0 ? e ^ n ^ r : t === 1 ? e & n | ~e & r : t === 2 ? (e | ~n) ^ r : t === 3 ? e & r | n & ~r : e ^ (n | ~r);
  }
  const Hr = new Uint32Array(16);
  class Lw extends qi {
    h0 = 1732584193;
    h1 = -271733879;
    h2 = -1732584194;
    h3 = 271733878;
    h4 = -1009589776;
    constructor() {
      super(64, 20, 8, !0);
    }
    get() {
      const {
        h0: e,
        h1: n,
        h2: r,
        h3: s,
        h4: i
      } = this;
      return [e, n, r, s, i];
    }
    set(e, n, r, s, i) {
      this.h0 = e | 0, this.h1 = n | 0, this.h2 = r | 0, this.h3 = s | 0, this.h4 = i | 0;
    }
    process(e, n) {
      for (let f = 0; f < 16; f++, n += 4) Hr[f] = e.getUint32(n, !0);
      let r = this.h0 | 0,
        s = r,
        i = this.h1 | 0,
        o = i,
        a = this.h2 | 0,
        c = a,
        l = this.h3 | 0,
        u = l,
        d = this.h4 | 0,
        h = d;
      for (let f = 0; f < 5; f++) {
        const p = 4 - f,
          y = Pw[f],
          g = Bw[f],
          b = jl[f],
          A = Hl[f],
          x = Nw[f],
          E = Mw[f];
        for (let m = 0; m < 16; m++) {
          const w = Rr(r + Gl(f, i, a, l) + Hr[b[m]] + y, x[m]) + d | 0;
          r = d, d = l, l = Rr(a, 10) | 0, a = i, i = w;
        }
        for (let m = 0; m < 16; m++) {
          const w = Rr(s + Gl(p, o, c, u) + Hr[A[m]] + g, E[m]) + h | 0;
          s = h, h = u, u = Rr(c, 10) | 0, c = o, o = w;
        }
      }
      this.set(this.h1 + a + u | 0, this.h2 + l + h | 0, this.h3 + d + s | 0, this.h4 + r + o | 0, this.h0 + i + c | 0);
    }
    roundClean() {
      xt(Hr);
    }
    destroy() {
      this.destroyed = !0, xt(this.buffer), this.set(0, 0, 0, 0, 0);
    }
  }
  const Dw = Ji(() => new Lw()); /*! scure-base - MIT License (c) 2022 Paul Miller (paulmillr.com) */
  function go(t) {
    return t instanceof Uint8Array || ArrayBuffer.isView(t) && t.constructor.name === "Uint8Array";
  }
  function Zl(t, e) {
    return Array.isArray(e) ? e.length === 0 ? !0 : t ? e.every(n => typeof n == "string") : e.every(n => Number.isSafeInteger(n)) : !1;
  }
  function Uw(t) {
    if (typeof t != "function") throw new Error("function expected");
    return !0;
  }
  function po(t, e) {
    if (typeof e != "string") throw new Error(`${t}: string expected`);
    return !0;
  }
  function mo(t) {
    if (!Number.isSafeInteger(t)) throw new Error(`invalid integer: ${t}`);
  }
  function wo(t) {
    if (!Array.isArray(t)) throw new Error("array expected");
  }
  function Yl(t, e) {
    if (!Zl(!0, e)) throw new Error(`${t}: array of strings expected`);
  }
  function $w(t, e) {
    if (!Zl(!1, e)) throw new Error(`${t}: array of numbers expected`);
  }
  function Xl(...t) {
    const e = i => i,
      n = (i, o) => a => i(o(a)),
      r = t.map(i => i.encode).reduceRight(n, e),
      s = t.map(i => i.decode).reduce(n, e);
    return {
      encode: r,
      decode: s
    };
  }
  function zw(t) {
    const e = typeof t == "string" ? t.split("") : t,
      n = e.length;
    Yl("alphabet", e);
    const r = new Map(e.map((s, i) => [s, i]));
    return {
      encode: s => (wo(s), s.map(i => {
        if (!Number.isSafeInteger(i) || i < 0 || i >= n) throw new Error(`alphabet.encode: digit index outside alphabet "${i}". Allowed: ${t}`);
        return e[i];
      })),
      decode: s => (wo(s), s.map(i => {
        po("alphabet.decode", i);
        const o = r.get(i);
        if (o === void 0) throw new Error(`Unknown letter: "${i}". Allowed: ${t}`);
        return o;
      }))
    };
  }
  function Fw(t = "") {
    return po("join", t), {
      encode: e => (Yl("join.decode", e), e.join(t)),
      decode: e => (po("join.decode", e), e.split(t))
    };
  }
  function Jl(t, e, n) {
    if (e < 2) throw new Error(`convertRadix: invalid from=${e}, base cannot be less than 2`);
    if (n < 2) throw new Error(`convertRadix: invalid to=${n}, base cannot be less than 2`);
    if (wo(t), !t.length) return [];
    let r = 0;
    const s = [],
      i = Array.from(t, a => {
        if (mo(a), a < 0 || a >= e) throw new Error(`invalid integer: ${a}`);
        return a;
      }),
      o = i.length;
    for (;;) {
      let a = 0,
        c = !0;
      for (let l = r; l < o; l++) {
        const u = i[l],
          d = e * a,
          h = d + u;
        if (!Number.isSafeInteger(h) || d / e !== a || h - u !== d) throw new Error("convertRadix: carry overflow");
        const f = h / n;
        a = h % n;
        const p = Math.floor(f);
        if (i[l] = p, !Number.isSafeInteger(p) || p * n + a !== h) throw new Error("convertRadix: carry overflow");
        if (c) p ? c = !1 : r = l;else continue;
      }
      if (s.push(a), c) break;
    }
    for (let a = 0; a < t.length - 1 && t[a] === 0; a++) s.push(0);
    return s.reverse();
  }
  function Kw(t) {
    mo(t);
    const e = 2 ** 8;
    return {
      encode: n => {
        if (!go(n)) throw new Error("radix.encode input should be Uint8Array");
        return Jl(Array.from(n), e, t);
      },
      decode: n => ($w("radix.decode", n), Uint8Array.from(Jl(n, t, e)))
    };
  }
  function Vw(t, e) {
    return mo(t), Uw(e), {
      encode(n) {
        if (!go(n)) throw new Error("checksum.encode: input should be Uint8Array");
        const r = e(n).slice(0, t),
          s = new Uint8Array(n.length + t);
        return s.set(n), s.set(r, n.length), s;
      },
      decode(n) {
        if (!go(n)) throw new Error("checksum.decode: input should be Uint8Array");
        const r = n.slice(0, -t),
          s = n.slice(-t),
          i = e(r).slice(0, t);
        for (let o = 0; o < t; o++) if (i[o] !== s[o]) throw new Error("Invalid checksum");
        return r;
      }
    };
  }
  const jw = (t => Xl(Kw(58), zw(t), Fw("")))("123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz"),
    Hw = t => Xl(Vw(4, e => t(t(e))), jw); /*! scure-bip32 - MIT License (c) 2022 Patricio Palladino, Paul Miller (paulmillr.com) */
  const Bn = mn.Point,
    {
      Fn: Ln
    } = Bn,
    yo = Hw(Qi),
    Ww = Uint8Array.from("Bitcoin seed".split(""), t => t.charCodeAt(0)),
    bo = {
      private: 76066276,
      public: 76067358
    },
    vo = 2147483648,
    Gw = t => Dw(Qi(t)),
    Zw = t => dn(t).getUint32(0, !1),
    Wr = t => {
      if (!Number.isSafeInteger(t) || t < 0 || t > 2 ** 32 - 1) throw new Error("invalid number, should be from 0 to 2**32-1, got " + t);
      const e = new Uint8Array(4);
      return dn(e).setUint32(0, t, !1), e;
    };
  let Eo = class An {
    get fingerprint() {
      if (!this.pubHash) throw new Error("No publicKey set!");
      return Zw(this.pubHash);
    }
    get identifier() {
      return this.pubHash;
    }
    get pubKeyHash() {
      return this.pubHash;
    }
    get privateKey() {
      return this._privateKey || null;
    }
    get publicKey() {
      return this._publicKey || null;
    }
    get privateExtendedKey() {
      const e = this._privateKey;
      if (!e) throw new Error("No private key");
      return yo.encode(this.serialize(this.versions.private, De(Uint8Array.of(0), e)));
    }
    get publicExtendedKey() {
      if (!this._publicKey) throw new Error("No public key");
      return yo.encode(this.serialize(this.versions.public, this._publicKey));
    }
    static fromMasterSeed(e, n = bo) {
      if (te(e), 8 * e.length < 128 || 8 * e.length > 512) throw new Error("HDKey: seed length must be between 128 and 512 bits; 256 bits is advised, got " + e.length);
      const r = Vr(hl, Ww, e),
        s = r.slice(0, 32),
        i = r.slice(32);
      return new An({
        versions: n,
        chainCode: i,
        privateKey: s
      });
    }
    static fromExtendedKey(e, n = bo) {
      const r = yo.decode(e),
        s = dn(r),
        i = s.getUint32(0, !1),
        o = {
          versions: n,
          depth: r[4],
          parentFingerprint: s.getUint32(5, !1),
          index: s.getUint32(9, !1),
          chainCode: r.slice(13, 45)
        },
        a = r.slice(45),
        c = a[0] === 0;
      if (i !== n[c ? "private" : "public"]) throw new Error("Version mismatch");
      return c ? new An({
        ...o,
        privateKey: a.slice(1)
      }) : new An({
        ...o,
        publicKey: a
      });
    }
    static fromJSON(e) {
      return An.fromExtendedKey(e.xpriv);
    }
    versions;
    depth = 0;
    index = 0;
    chainCode = null;
    parentFingerprint = 0;
    _privateKey;
    _publicKey;
    pubHash;
    constructor(e) {
      if (!e || typeof e != "object") throw new Error("HDKey.constructor must not be called directly");
      if (this.versions = e.versions || bo, this.depth = e.depth || 0, this.chainCode = e.chainCode || null, this.index = e.index || 0, this.parentFingerprint = e.parentFingerprint || 0, !this.depth && (this.parentFingerprint || this.index)) throw new Error("HDKey: zero depth with non-zero index/parent fingerprint");
      if (this.depth > 255) throw new Error("HDKey: depth exceeds the serializable value 255");
      if (e.publicKey && e.privateKey) throw new Error("HDKey: publicKey and privateKey at same time.");
      if (e.privateKey) {
        if (!mn.utils.isValidSecretKey(e.privateKey)) throw new Error("Invalid private key");
        this._privateKey = e.privateKey, this._publicKey = mn.getPublicKey(e.privateKey, !0);
      } else if (e.publicKey) this._publicKey = Bn.fromBytes(e.publicKey).toBytes(!0);else throw new Error("HDKey: no public or private key provided");
      this.pubHash = Gw(this._publicKey);
    }
    derive(e) {
      if (!/^[mM]'?/.test(e)) throw new Error('Path must start with "m" or "M"');
      if (/^[mM]'?$/.test(e)) return this;
      const n = e.replace(/^[mM]'?\//, "").split("/");
      let r = this;
      for (const s of n) {
        const i = /^(\d+)('?)$/.exec(s),
          o = i && i[1];
        if (!i || i.length !== 3 || typeof o != "string") throw new Error("invalid child index: " + s);
        let a = +o;
        if (!Number.isSafeInteger(a) || a >= vo) throw new Error("Invalid index");
        i[2] === "'" && (a += vo), r = r.deriveChild(a);
      }
      return r;
    }
    deriveChild(e) {
      if (!this._publicKey || !this.chainCode) throw new Error("No publicKey or chainCode set");
      let n = Wr(e);
      if (e >= vo) {
        const c = this._privateKey;
        if (!c) throw new Error("Could not derive hardened child key");
        n = De(Uint8Array.of(0), c, n);
      } else n = De(this._publicKey, n);
      const r = Vr(hl, this.chainCode, n),
        s = r.slice(0, 32),
        i = r.slice(32);
      if (!mn.utils.isValidSecretKey(s)) throw new Error("Tweak bigger than curve order");
      const o = {
          versions: this.versions,
          chainCode: i,
          depth: this.depth + 1,
          parentFingerprint: this.fingerprint,
          index: e
        },
        a = Ln.fromBytes(s);
      try {
        if (this._privateKey) {
          const c = Ln.create(Ln.fromBytes(this._privateKey) + a);
          if (!Ln.isValidNot0(c)) throw new Error("The tweak was out of range or the resulted private key is invalid");
          o.privateKey = Ln.toBytes(c);
        } else {
          const c = Bn.fromBytes(this._publicKey).add(Bn.BASE.multiply(a));
          if (c.equals(Bn.ZERO)) throw new Error("The tweak was equal to negative P, which made the result key invalid");
          o.publicKey = c.toBytes(!0);
        }
        return new An(o);
      } catch {
        return this.deriveChild(e + 1);
      }
    }
    sign(e) {
      if (!this._privateKey) throw new Error("No privateKey set!");
      return te(e, 32), mn.sign(e, this._privateKey, {
        prehash: !1
      });
    }
    verify(e, n) {
      if (te(e, 32), te(n, 64), !this._publicKey) throw new Error("No publicKey set!");
      return mn.verify(n, e, this._publicKey, {
        prehash: !1
      });
    }
    wipePrivateData() {
      return this._privateKey && (this._privateKey.fill(0), this._privateKey = void 0), this;
    }
    toJSON() {
      return {
        xpriv: this.privateExtendedKey,
        xpub: this.publicExtendedKey
      };
    }
    serialize(e, n) {
      if (!this.chainCode) throw new Error("No chainCode set");
      return te(n, 33), De(Wr(e), new Uint8Array([this.depth]), Wr(this.parentFingerprint), Wr(this.index), this.chainCode, n);
    }
  };
  function Yw(t, e, n, r) {
    kc(t);
    const s = Np({
        dkLen: 32,
        asyncTick: 10
      }, r),
      {
        c: i,
        dkLen: o,
        asyncTick: a
      } = s;
    if (Vt(i), Vt(o), Vt(a), i < 1) throw new Error("iterations (c) should be >= 1");
    const c = Rc(e),
      l = Rc(n),
      u = new Uint8Array(o),
      d = kr.create(t, c),
      h = d._cloneInto().update(l);
    return {
      c: i,
      dkLen: o,
      asyncTick: a,
      DK: u,
      PRF: d,
      PRFSalt: h
    };
  }
  function Xw(t, e, n, r, s) {
    return t.destroy(), e.destroy(), r && r.destroy(), ot(s), n;
  }
  function Jw(t, e, n, r) {
    const {
      c: s,
      dkLen: i,
      DK: o,
      PRF: a,
      PRFSalt: c
    } = Yw(t, e, n, r);
    let l;
    const u = new Uint8Array(4),
      d = cn(u),
      h = new Uint8Array(a.outputLen);
    for (let f = 1, p = 0; p < i; f++, p += a.outputLen) {
      const y = o.subarray(p, p + a.outputLen);
      d.setInt32(0, f, !1), (l = c._cloneInto(l)).update(u).digestInto(h), y.set(h.subarray(0, y.length));
      for (let g = 1; g < s; g++) {
        a._cloneInto(l).update(h).digestInto(h);
        for (let b = 0; b < y.length; b++) y[b] ^= h[b];
      }
    }
    return Xw(a, c, o, l, h);
  } /*! scure-base - MIT License (c) 2022 Paul Miller (paulmillr.com) */
  function Gr(t) {
    return t instanceof Uint8Array || ArrayBuffer.isView(t) && t.constructor.name === "Uint8Array";
  }
  function ql(t, e) {
    return Array.isArray(e) ? e.length === 0 ? !0 : t ? e.every(n => typeof n == "string") : e.every(n => Number.isSafeInteger(n)) : !1;
  }
  function qw(t) {
    if (typeof t != "function") throw new Error("function expected");
    return !0;
  }
  function Zr(t, e) {
    if (typeof e != "string") throw new Error(`${t}: string expected`);
    return !0;
  }
  function wn(t) {
    if (!Number.isSafeInteger(t)) throw new Error(`invalid integer: ${t}`);
  }
  function Yr(t) {
    if (!Array.isArray(t)) throw new Error("array expected");
  }
  function Xr(t, e) {
    if (!ql(!0, e)) throw new Error(`${t}: array of strings expected`);
  }
  function Ql(t, e) {
    if (!ql(!1, e)) throw new Error(`${t}: array of numbers expected`);
  }
  function Qw(...t) {
    const e = i => i,
      n = (i, o) => a => i(o(a)),
      r = t.map(i => i.encode).reduceRight(n, e),
      s = t.map(i => i.decode).reduce(n, e);
    return {
      encode: r,
      decode: s
    };
  }
  function ey(t) {
    const e = typeof t == "string" ? t.split("") : t,
      n = e.length;
    Xr("alphabet", e);
    const r = new Map(e.map((s, i) => [s, i]));
    return {
      encode: s => (Yr(s), s.map(i => {
        if (!Number.isSafeInteger(i) || i < 0 || i >= n) throw new Error(`alphabet.encode: digit index outside alphabet "${i}". Allowed: ${t}`);
        return e[i];
      })),
      decode: s => (Yr(s), s.map(i => {
        Zr("alphabet.decode", i);
        const o = r.get(i);
        if (o === void 0) throw new Error(`Unknown letter: "${i}". Allowed: ${t}`);
        return o;
      }))
    };
  }
  function ty(t = "") {
    return Zr("join", t), {
      encode: e => (Xr("join.decode", e), e.join(t)),
      decode: e => (Zr("join.decode", e), e.split(t))
    };
  }
  function ny(t, e = "=") {
    return wn(t), Zr("padding", e), {
      encode(n) {
        for (Xr("padding.encode", n); n.length * t % 8;) n.push(e);
        return n;
      },
      decode(n) {
        Xr("padding.decode", n);
        let r = n.length;
        if (r * t % 8) throw new Error("padding: invalid, string should have whole number of bytes");
        for (; r > 0 && n[r - 1] === e; r--) if ((r - 1) * t % 8 === 0) throw new Error("padding: invalid, string has too much padding");
        return n.slice(0, r);
      }
    };
  }
  function Ao(t, e, n) {
    if (e < 2) throw new Error(`convertRadix: invalid from=${e}, base cannot be less than 2`);
    if (n < 2) throw new Error(`convertRadix: invalid to=${n}, base cannot be less than 2`);
    if (Yr(t), !t.length) return [];
    let r = 0;
    const s = [],
      i = Array.from(t, a => {
        if (wn(a), a < 0 || a >= e) throw new Error(`invalid integer: ${a}`);
        return a;
      }),
      o = i.length;
    for (;;) {
      let a = 0,
        c = !0;
      for (let l = r; l < o; l++) {
        const u = i[l],
          d = e * a,
          h = d + u;
        if (!Number.isSafeInteger(h) || d / e !== a || h - u !== d) throw new Error("convertRadix: carry overflow");
        const f = h / n;
        a = h % n;
        const p = Math.floor(f);
        if (i[l] = p, !Number.isSafeInteger(p) || p * n + a !== h) throw new Error("convertRadix: carry overflow");
        if (c) p ? c = !1 : r = l;else continue;
      }
      if (s.push(a), c) break;
    }
    for (let a = 0; a < t.length - 1 && t[a] === 0; a++) s.push(0);
    return s.reverse();
  }
  const eu = (t, e) => e === 0 ? t : eu(e, t % e),
    Jr = (t, e) => t + (e - eu(t, e)),
    So = (() => {
      let t = [];
      for (let e = 0; e < 40; e++) t.push(2 ** e);
      return t;
    })();
  function _o(t, e, n, r) {
    if (Yr(t), e <= 0 || e > 32) throw new Error(`convertRadix2: wrong from=${e}`);
    if (n <= 0 || n > 32) throw new Error(`convertRadix2: wrong to=${n}`);
    if (Jr(e, n) > 32) throw new Error(`convertRadix2: carry overflow from=${e} to=${n} carryBits=${Jr(e, n)}`);
    let s = 0,
      i = 0;
    const o = So[e],
      a = So[n] - 1,
      c = [];
    for (const l of t) {
      if (wn(l), l >= o) throw new Error(`convertRadix2: invalid data word=${l} from=${e}`);
      if (s = s << e | l, i + e > 32) throw new Error(`convertRadix2: carry overflow pos=${i} from=${e}`);
      for (i += e; i >= n; i -= n) c.push((s >> i - n & a) >>> 0);
      const u = So[i];
      if (u === void 0) throw new Error("invalid carry");
      s &= u - 1;
    }
    if (s = s << n - i & a, !r && i >= e) throw new Error("Excess padding");
    if (!r && s > 0) throw new Error(`Non-zero padding: ${s}`);
    return r && i > 0 && c.push(s >>> 0), c;
  }
  function ry(t) {
    wn(t);
    const e = 2 ** 8;
    return {
      encode: n => {
        if (!Gr(n)) throw new Error("radix.encode input should be Uint8Array");
        return Ao(Array.from(n), e, t);
      },
      decode: n => (Ql("radix.decode", n), Uint8Array.from(Ao(n, t, e)))
    };
  }
  function sy(t, e = !1) {
    if (wn(t), t <= 0 || t > 32) throw new Error("radix2: bits should be in (0..32]");
    if (Jr(8, t) > 32 || Jr(t, 8) > 32) throw new Error("radix2: carry overflow");
    return {
      encode: n => {
        if (!Gr(n)) throw new Error("radix2.encode input should be Uint8Array");
        return _o(Array.from(n), 8, t, !e);
      },
      decode: n => (Ql("radix2.decode", n), Uint8Array.from(_o(n, t, 8, e)))
    };
  }
  function iy(t, e) {
    return wn(t), qw(e), {
      encode(n) {
        if (!Gr(n)) throw new Error("checksum.encode: input should be Uint8Array");
        const r = e(n).slice(0, t),
          s = new Uint8Array(n.length + t);
        return s.set(n), s.set(r, n.length), s;
      },
      decode(n) {
        if (!Gr(n)) throw new Error("checksum.decode: input should be Uint8Array");
        const r = n.slice(0, -t),
          s = n.slice(-t),
          i = e(r).slice(0, t);
        for (let o = 0; o < t; o++) if (i[o] !== s[o]) throw new Error("Invalid checksum");
        return r;
      }
    };
  }
  const qr = {
    alphabet: ey,
    chain: Qw,
    checksum: iy,
    convertRadix: Ao,
    convertRadix2: _o,
    radix: ry,
    radix2: sy,
    join: ty,
    padding: ny
  }; /*! scure-bip39 - MIT License (c) 2022 Patricio Palladino, Paul Miller (paulmillr.com) */
  const oy = t => t[0] === "あいこくしん";
  function tu(t) {
    if (typeof t != "string") throw new TypeError("invalid mnemonic type: " + typeof t);
    return t.normalize("NFKD");
  }
  function nu(t) {
    const e = tu(t),
      n = e.split(" ");
    if (![12, 15, 18, 21, 24].includes(n.length)) throw new Error("Invalid mnemonic");
    return {
      nfkd: e,
      words: n
    };
  }
  function ru(t) {
    ze(t, 16, 20, 24, 28, 32);
  }
  function ay(t, e = 128) {
    if (Vt(e), e % 32 !== 0 || e > 256) throw new TypeError("Invalid entropy");
    return uy(Mc(e / 8), t);
  }
  const cy = t => {
    const e = 8 - t.length / 4;
    return new Uint8Array([Uc(t)[0] >> e << e]);
  };
  function su(t) {
    if (!Array.isArray(t) || t.length !== 2048 || typeof t[0] != "string") throw new Error("Wordlist: expected array of 2048 strings");
    return t.forEach(e => {
      if (typeof e != "string") throw new Error("wordlist: non-string element: " + e);
    }), qr.chain(qr.checksum(1, cy), qr.radix2(11, !0), qr.alphabet(t));
  }
  function ly(t, e) {
    const {
        words: n
      } = nu(t),
      r = su(e).decode(n);
    return ru(r), r;
  }
  function uy(t, e) {
    return ru(t), su(e).encode(t).join(oy(e) ? "　" : " ");
  }
  function dy(t, e) {
    try {
      ly(t, e);
    } catch {
      return !1;
    }
    return !0;
  }
  const hy = t => tu("mnemonic" + t);
  function xo(t, e = "") {
    return Jw(Sr, nu(t).nfkd, hy(e), {
      c: 2048,
      dkLen: 64
    });
  }
  const iu = `abandon
ability
able
about
above
absent
absorb
abstract
absurd
abuse
access
accident
account
accuse
achieve
acid
acoustic
acquire
across
act
action
actor
actress
actual
adapt
add
addict
address
adjust
admit
adult
advance
advice
aerobic
affair
afford
afraid
again
age
agent
agree
ahead
aim
air
airport
aisle
alarm
album
alcohol
alert
alien
all
alley
allow
almost
alone
alpha
already
also
alter
always
amateur
amazing
among
amount
amused
analyst
anchor
ancient
anger
angle
angry
animal
ankle
announce
annual
another
answer
antenna
antique
anxiety
any
apart
apology
appear
apple
approve
april
arch
arctic
area
arena
argue
arm
armed
armor
army
around
arrange
arrest
arrive
arrow
art
artefact
artist
artwork
ask
aspect
assault
asset
assist
assume
asthma
athlete
atom
attack
attend
attitude
attract
auction
audit
august
aunt
author
auto
autumn
average
avocado
avoid
awake
aware
away
awesome
awful
awkward
axis
baby
bachelor
bacon
badge
bag
balance
balcony
ball
bamboo
banana
banner
bar
barely
bargain
barrel
base
basic
basket
battle
beach
bean
beauty
because
become
beef
before
begin
behave
behind
believe
below
belt
bench
benefit
best
betray
better
between
beyond
bicycle
bid
bike
bind
biology
bird
birth
bitter
black
blade
blame
blanket
blast
bleak
bless
blind
blood
blossom
blouse
blue
blur
blush
board
boat
body
boil
bomb
bone
bonus
book
boost
border
boring
borrow
boss
bottom
bounce
box
boy
bracket
brain
brand
brass
brave
bread
breeze
brick
bridge
brief
bright
bring
brisk
broccoli
broken
bronze
broom
brother
brown
brush
bubble
buddy
budget
buffalo
build
bulb
bulk
bullet
bundle
bunker
burden
burger
burst
bus
business
busy
butter
buyer
buzz
cabbage
cabin
cable
cactus
cage
cake
call
calm
camera
camp
can
canal
cancel
candy
cannon
canoe
canvas
canyon
capable
capital
captain
car
carbon
card
cargo
carpet
carry
cart
case
cash
casino
castle
casual
cat
catalog
catch
category
cattle
caught
cause
caution
cave
ceiling
celery
cement
census
century
cereal
certain
chair
chalk
champion
change
chaos
chapter
charge
chase
chat
cheap
check
cheese
chef
cherry
chest
chicken
chief
child
chimney
choice
choose
chronic
chuckle
chunk
churn
cigar
cinnamon
circle
citizen
city
civil
claim
clap
clarify
claw
clay
clean
clerk
clever
click
client
cliff
climb
clinic
clip
clock
clog
close
cloth
cloud
clown
club
clump
cluster
clutch
coach
coast
coconut
code
coffee
coil
coin
collect
color
column
combine
come
comfort
comic
common
company
concert
conduct
confirm
congress
connect
consider
control
convince
cook
cool
copper
copy
coral
core
corn
correct
cost
cotton
couch
country
couple
course
cousin
cover
coyote
crack
cradle
craft
cram
crane
crash
crater
crawl
crazy
cream
credit
creek
crew
cricket
crime
crisp
critic
crop
cross
crouch
crowd
crucial
cruel
cruise
crumble
crunch
crush
cry
crystal
cube
culture
cup
cupboard
curious
current
curtain
curve
cushion
custom
cute
cycle
dad
damage
damp
dance
danger
daring
dash
daughter
dawn
day
deal
debate
debris
decade
december
decide
decline
decorate
decrease
deer
defense
define
defy
degree
delay
deliver
demand
demise
denial
dentist
deny
depart
depend
deposit
depth
deputy
derive
describe
desert
design
desk
despair
destroy
detail
detect
develop
device
devote
diagram
dial
diamond
diary
dice
diesel
diet
differ
digital
dignity
dilemma
dinner
dinosaur
direct
dirt
disagree
discover
disease
dish
dismiss
disorder
display
distance
divert
divide
divorce
dizzy
doctor
document
dog
doll
dolphin
domain
donate
donkey
donor
door
dose
double
dove
draft
dragon
drama
drastic
draw
dream
dress
drift
drill
drink
drip
drive
drop
drum
dry
duck
dumb
dune
during
dust
dutch
duty
dwarf
dynamic
eager
eagle
early
earn
earth
easily
east
easy
echo
ecology
economy
edge
edit
educate
effort
egg
eight
either
elbow
elder
electric
elegant
element
elephant
elevator
elite
else
embark
embody
embrace
emerge
emotion
employ
empower
empty
enable
enact
end
endless
endorse
enemy
energy
enforce
engage
engine
enhance
enjoy
enlist
enough
enrich
enroll
ensure
enter
entire
entry
envelope
episode
equal
equip
era
erase
erode
erosion
error
erupt
escape
essay
essence
estate
eternal
ethics
evidence
evil
evoke
evolve
exact
example
excess
exchange
excite
exclude
excuse
execute
exercise
exhaust
exhibit
exile
exist
exit
exotic
expand
expect
expire
explain
expose
express
extend
extra
eye
eyebrow
fabric
face
faculty
fade
faint
faith
fall
false
fame
family
famous
fan
fancy
fantasy
farm
fashion
fat
fatal
father
fatigue
fault
favorite
feature
february
federal
fee
feed
feel
female
fence
festival
fetch
fever
few
fiber
fiction
field
figure
file
film
filter
final
find
fine
finger
finish
fire
firm
first
fiscal
fish
fit
fitness
fix
flag
flame
flash
flat
flavor
flee
flight
flip
float
flock
floor
flower
fluid
flush
fly
foam
focus
fog
foil
fold
follow
food
foot
force
forest
forget
fork
fortune
forum
forward
fossil
foster
found
fox
fragile
frame
frequent
fresh
friend
fringe
frog
front
frost
frown
frozen
fruit
fuel
fun
funny
furnace
fury
future
gadget
gain
galaxy
gallery
game
gap
garage
garbage
garden
garlic
garment
gas
gasp
gate
gather
gauge
gaze
general
genius
genre
gentle
genuine
gesture
ghost
giant
gift
giggle
ginger
giraffe
girl
give
glad
glance
glare
glass
glide
glimpse
globe
gloom
glory
glove
glow
glue
goat
goddess
gold
good
goose
gorilla
gospel
gossip
govern
gown
grab
grace
grain
grant
grape
grass
gravity
great
green
grid
grief
grit
grocery
group
grow
grunt
guard
guess
guide
guilt
guitar
gun
gym
habit
hair
half
hammer
hamster
hand
happy
harbor
hard
harsh
harvest
hat
have
hawk
hazard
head
health
heart
heavy
hedgehog
height
hello
helmet
help
hen
hero
hidden
high
hill
hint
hip
hire
history
hobby
hockey
hold
hole
holiday
hollow
home
honey
hood
hope
horn
horror
horse
hospital
host
hotel
hour
hover
hub
huge
human
humble
humor
hundred
hungry
hunt
hurdle
hurry
hurt
husband
hybrid
ice
icon
idea
identify
idle
ignore
ill
illegal
illness
image
imitate
immense
immune
impact
impose
improve
impulse
inch
include
income
increase
index
indicate
indoor
industry
infant
inflict
inform
inhale
inherit
initial
inject
injury
inmate
inner
innocent
input
inquiry
insane
insect
inside
inspire
install
intact
interest
into
invest
invite
involve
iron
island
isolate
issue
item
ivory
jacket
jaguar
jar
jazz
jealous
jeans
jelly
jewel
job
join
joke
journey
joy
judge
juice
jump
jungle
junior
junk
just
kangaroo
keen
keep
ketchup
key
kick
kid
kidney
kind
kingdom
kiss
kit
kitchen
kite
kitten
kiwi
knee
knife
knock
know
lab
label
labor
ladder
lady
lake
lamp
language
laptop
large
later
latin
laugh
laundry
lava
law
lawn
lawsuit
layer
lazy
leader
leaf
learn
leave
lecture
left
leg
legal
legend
leisure
lemon
lend
length
lens
leopard
lesson
letter
level
liar
liberty
library
license
life
lift
light
like
limb
limit
link
lion
liquid
list
little
live
lizard
load
loan
lobster
local
lock
logic
lonely
long
loop
lottery
loud
lounge
love
loyal
lucky
luggage
lumber
lunar
lunch
luxury
lyrics
machine
mad
magic
magnet
maid
mail
main
major
make
mammal
man
manage
mandate
mango
mansion
manual
maple
marble
march
margin
marine
market
marriage
mask
mass
master
match
material
math
matrix
matter
maximum
maze
meadow
mean
measure
meat
mechanic
medal
media
melody
melt
member
memory
mention
menu
mercy
merge
merit
merry
mesh
message
metal
method
middle
midnight
milk
million
mimic
mind
minimum
minor
minute
miracle
mirror
misery
miss
mistake
mix
mixed
mixture
mobile
model
modify
mom
moment
monitor
monkey
monster
month
moon
moral
more
morning
mosquito
mother
motion
motor
mountain
mouse
move
movie
much
muffin
mule
multiply
muscle
museum
mushroom
music
must
mutual
myself
mystery
myth
naive
name
napkin
narrow
nasty
nation
nature
near
neck
need
negative
neglect
neither
nephew
nerve
nest
net
network
neutral
never
news
next
nice
night
noble
noise
nominee
noodle
normal
north
nose
notable
note
nothing
notice
novel
now
nuclear
number
nurse
nut
oak
obey
object
oblige
obscure
observe
obtain
obvious
occur
ocean
october
odor
off
offer
office
often
oil
okay
old
olive
olympic
omit
once
one
onion
online
only
open
opera
opinion
oppose
option
orange
orbit
orchard
order
ordinary
organ
orient
original
orphan
ostrich
other
outdoor
outer
output
outside
oval
oven
over
own
owner
oxygen
oyster
ozone
pact
paddle
page
pair
palace
palm
panda
panel
panic
panther
paper
parade
parent
park
parrot
party
pass
patch
path
patient
patrol
pattern
pause
pave
payment
peace
peanut
pear
peasant
pelican
pen
penalty
pencil
people
pepper
perfect
permit
person
pet
phone
photo
phrase
physical
piano
picnic
picture
piece
pig
pigeon
pill
pilot
pink
pioneer
pipe
pistol
pitch
pizza
place
planet
plastic
plate
play
please
pledge
pluck
plug
plunge
poem
poet
point
polar
pole
police
pond
pony
pool
popular
portion
position
possible
post
potato
pottery
poverty
powder
power
practice
praise
predict
prefer
prepare
present
pretty
prevent
price
pride
primary
print
priority
prison
private
prize
problem
process
produce
profit
program
project
promote
proof
property
prosper
protect
proud
provide
public
pudding
pull
pulp
pulse
pumpkin
punch
pupil
puppy
purchase
purity
purpose
purse
push
put
puzzle
pyramid
quality
quantum
quarter
question
quick
quit
quiz
quote
rabbit
raccoon
race
rack
radar
radio
rail
rain
raise
rally
ramp
ranch
random
range
rapid
rare
rate
rather
raven
raw
razor
ready
real
reason
rebel
rebuild
recall
receive
recipe
record
recycle
reduce
reflect
reform
refuse
region
regret
regular
reject
relax
release
relief
rely
remain
remember
remind
remove
render
renew
rent
reopen
repair
repeat
replace
report
require
rescue
resemble
resist
resource
response
result
retire
retreat
return
reunion
reveal
review
reward
rhythm
rib
ribbon
rice
rich
ride
ridge
rifle
right
rigid
ring
riot
ripple
risk
ritual
rival
river
road
roast
robot
robust
rocket
romance
roof
rookie
room
rose
rotate
rough
round
route
royal
rubber
rude
rug
rule
run
runway
rural
sad
saddle
sadness
safe
sail
salad
salmon
salon
salt
salute
same
sample
sand
satisfy
satoshi
sauce
sausage
save
say
scale
scan
scare
scatter
scene
scheme
school
science
scissors
scorpion
scout
scrap
screen
script
scrub
sea
search
season
seat
second
secret
section
security
seed
seek
segment
select
sell
seminar
senior
sense
sentence
series
service
session
settle
setup
seven
shadow
shaft
shallow
share
shed
shell
sheriff
shield
shift
shine
ship
shiver
shock
shoe
shoot
shop
short
shoulder
shove
shrimp
shrug
shuffle
shy
sibling
sick
side
siege
sight
sign
silent
silk
silly
silver
similar
simple
since
sing
siren
sister
situate
six
size
skate
sketch
ski
skill
skin
skirt
skull
slab
slam
sleep
slender
slice
slide
slight
slim
slogan
slot
slow
slush
small
smart
smile
smoke
smooth
snack
snake
snap
sniff
snow
soap
soccer
social
sock
soda
soft
solar
soldier
solid
solution
solve
someone
song
soon
sorry
sort
soul
sound
soup
source
south
space
spare
spatial
spawn
speak
special
speed
spell
spend
sphere
spice
spider
spike
spin
spirit
split
spoil
sponsor
spoon
sport
spot
spray
spread
spring
spy
square
squeeze
squirrel
stable
stadium
staff
stage
stairs
stamp
stand
start
state
stay
steak
steel
stem
step
stereo
stick
still
sting
stock
stomach
stone
stool
story
stove
strategy
street
strike
strong
struggle
student
stuff
stumble
style
subject
submit
subway
success
such
sudden
suffer
sugar
suggest
suit
summer
sun
sunny
sunset
super
supply
supreme
sure
surface
surge
surprise
surround
survey
suspect
sustain
swallow
swamp
swap
swarm
swear
sweet
swift
swim
swing
switch
sword
symbol
symptom
syrup
system
table
tackle
tag
tail
talent
talk
tank
tape
target
task
taste
tattoo
taxi
teach
team
tell
ten
tenant
tennis
tent
term
test
text
thank
that
theme
then
theory
there
they
thing
this
thought
three
thrive
throw
thumb
thunder
ticket
tide
tiger
tilt
timber
time
tiny
tip
tired
tissue
title
toast
tobacco
today
toddler
toe
together
toilet
token
tomato
tomorrow
tone
tongue
tonight
tool
tooth
top
topic
topple
torch
tornado
tortoise
toss
total
tourist
toward
tower
town
toy
track
trade
traffic
tragic
train
transfer
trap
trash
travel
tray
treat
tree
trend
trial
tribe
trick
trigger
trim
trip
trophy
trouble
truck
true
truly
trumpet
trust
truth
try
tube
tuition
tumble
tuna
tunnel
turkey
turn
turtle
twelve
twenty
twice
twin
twist
two
type
typical
ugly
umbrella
unable
unaware
uncle
uncover
under
undo
unfair
unfold
unhappy
uniform
unique
unit
universe
unknown
unlock
until
unusual
unveil
update
upgrade
uphold
upon
upper
upset
urban
urge
usage
use
used
useful
useless
usual
utility
vacant
vacuum
vague
valid
valley
valve
van
vanish
vapor
various
vast
vault
vehicle
velvet
vendor
venture
venue
verb
verify
version
very
vessel
veteran
viable
vibrant
vicious
victory
video
view
village
vintage
violin
virtual
virus
visa
visit
visual
vital
vivid
vocal
voice
void
volcano
volume
vote
voyage
wage
wagon
wait
walk
wall
walnut
want
warfare
warm
warrior
wash
wasp
waste
water
wave
way
wealth
weapon
wear
weasel
weather
web
wedding
weekend
weird
welcome
west
wet
whale
what
wheat
wheel
when
where
whip
whisper
wide
width
wife
wild
will
win
window
wine
wing
wink
winner
winter
wire
wisdom
wise
wish
witness
wolf
woman
wonder
wood
wool
word
work
world
worry
worth
wrap
wreck
wrestle
wrist
write
wrong
yard
year
yellow
you
young
youth
zebra
zero
zone
zoo`.split(`
`),
    Io = ze,
    fy = Uint8Array.from([7, 4, 13, 1, 10, 6, 15, 3, 12, 0, 9, 5, 2, 14, 11, 8]),
    ou = Uint8Array.from(new Array(16).fill(0).map((t, e) => e)),
    gy = ou.map(t => (9 * t + 5) % 16),
    au = (() => {
      const n = [[ou], [gy]];
      for (let r = 0; r < 4; r++) for (let s of n) s.push(s[r].map(i => fy[i]));
      return n;
    })(),
    cu = au[0],
    lu = au[1],
    uu = [[11, 14, 15, 12, 5, 8, 7, 9, 11, 13, 14, 15, 6, 7, 9, 8], [12, 13, 11, 15, 6, 9, 9, 7, 12, 15, 11, 13, 7, 8, 7, 7], [13, 15, 14, 11, 7, 7, 6, 8, 13, 14, 13, 12, 5, 5, 6, 9], [14, 11, 12, 14, 8, 6, 5, 5, 15, 12, 15, 14, 9, 9, 8, 6], [15, 12, 13, 13, 9, 5, 8, 6, 14, 11, 12, 11, 8, 6, 5, 5]].map(t => Uint8Array.from(t)),
    py = cu.map((t, e) => t.map(n => uu[e][n])),
    my = lu.map((t, e) => t.map(n => uu[e][n])),
    wy = Uint32Array.from([0, 1518500249, 1859775393, 2400959708, 2840853838]),
    yy = Uint32Array.from([1352829926, 1548603684, 1836072691, 2053994217, 0]);
  function du(t, e, n, r) {
    return t === 0 ? e ^ n ^ r : t === 1 ? e & n | ~e & r : t === 2 ? (e | ~n) ^ r : t === 3 ? e & r | n & ~r : e ^ (n | ~r);
  }
  const Qr = new Uint32Array(16);
  class by extends Bi {
    constructor() {
      super(64, 20, 8, !0), this.h0 = 1732584193, this.h1 = -271733879, this.h2 = -1732584194, this.h3 = 271733878, this.h4 = -1009589776;
    }
    get() {
      const {
        h0: e,
        h1: n,
        h2: r,
        h3: s,
        h4: i
      } = this;
      return [e, n, r, s, i];
    }
    set(e, n, r, s, i) {
      this.h0 = e | 0, this.h1 = n | 0, this.h2 = r | 0, this.h3 = s | 0, this.h4 = i | 0;
    }
    process(e, n) {
      for (let f = 0; f < 16; f++, n += 4) Qr[f] = e.getUint32(n, !0);
      let r = this.h0 | 0,
        s = r,
        i = this.h1 | 0,
        o = i,
        a = this.h2 | 0,
        c = a,
        l = this.h3 | 0,
        u = l,
        d = this.h4 | 0,
        h = d;
      for (let f = 0; f < 5; f++) {
        const p = 4 - f,
          y = wy[f],
          g = yy[f],
          b = cu[f],
          A = lu[f],
          x = py[f],
          E = my[f];
        for (let m = 0; m < 16; m++) {
          const w = yr(r + du(f, i, a, l) + Qr[b[m]] + y, x[m]) + d | 0;
          r = d, d = l, l = yr(a, 10) | 0, a = i, i = w;
        }
        for (let m = 0; m < 16; m++) {
          const w = yr(s + du(p, o, c, u) + Qr[A[m]] + g, E[m]) + h | 0;
          s = h, h = u, u = yr(c, 10) | 0, c = o, o = w;
        }
      }
      this.set(this.h1 + a + u | 0, this.h2 + l + h | 0, this.h3 + d + s | 0, this.h4 + r + o | 0, this.h0 + i + c | 0);
    }
    roundClean() {
      ot(Qr);
    }
    destroy() {
      this.destroyed = !0, ot(this.buffer), this.set(0, 0, 0, 0, 0);
    }
  }
  const vy = Pi(() => new by()); /*! micro-key-producer - MIT License (c) 2024 Paul Miller (paulmillr.com) */
  const Ey = Ni("ed25519 seed"),
    To = 2147483648,
    hu = new Uint8Array([0]);
  function fu(t, ...e) {
    return typeof t == "string" && (t = Ri(t)), Io(t, ...e), t;
  }
  const Ay = t => vy(Uc(t)),
    Sy = t => cn(t).getUint32(0, !1),
    ko = t => {
      if (!Number.isSafeInteger(t) || t < 0 || t > 2 ** 32 - 1) throw new Error(`Invalid number=${t}. Should be from 0 to 2 ** 32 - 1`);
      const e = new Uint8Array(4);
      return cn(e).setUint32(0, t, !1), e;
    };
  class Yt {
    get publicKeyRaw() {
      return Ht.getPublicKey(this.privateKey);
    }
    get publicKey() {
      return br(hu, this.publicKeyRaw);
    }
    get pubHash() {
      return Ay(this.publicKey);
    }
    get fingerprint() {
      return Sy(this.pubHash);
    }
    get fingerprintHex() {
      return Ye(ko(this.fingerprint));
    }
    get parentFingerprintHex() {
      return Ye(ko(this.parentFingerprint));
    }
    static fromMasterSeed(e) {
      if (e = fu(e), 8 * e.length < 128 || 8 * e.length > 512) throw new Error(`HDKey: wrong seed length=${e.length}. Should be between 128 and 512 bits; 256 bits is advised)`);
      const n = kr(Sr, Ey, e);
      return new Yt({
        privateKey: n.slice(0, 32),
        chainCode: n.slice(32)
      });
    }
    constructor(e) {
      if (this.depth = 0, this.index = 0, this.parentFingerprint = 0, !e || typeof e != "object") throw new Error("HDKey.constructor must not be called directly");
      if (Io(e.privateKey, 32), Io(e.chainCode, 32), this.depth = e.depth || 0, this.index = e.index || 0, this.parentFingerprint = e.parentFingerprint || 0, !this.depth && (this.parentFingerprint || this.index)) throw new Error("HDKey: zero depth with non-zero index/parent fingerprint");
      this.chainCode = e.chainCode, this.privateKey = e.privateKey;
    }
    derive(e, n = !1) {
      if (!/^[mM]'?/.test(e)) throw new Error('Path must start with "m" or "M"');
      if (/^[mM]'?$/.test(e)) return this;
      const r = e.replace(/^[mM]'?\//, "").split("/");
      let s = this;
      for (const i of r) {
        const o = /^(\d+)('?)$/.exec(i);
        if (!o || o.length !== 3) throw new Error(`Invalid child index: ${i}`);
        let a = +o[1];
        if (!Number.isSafeInteger(a) || a >= To) throw new Error("Invalid index");
        (n || o[2] === "'") && (a += To), s = s.deriveChild(a);
      }
      return s;
    }
    deriveChild(e) {
      if (e < To) throw new Error(`Non-hardened child derivation not possible for Ed25519 (index=${e})`);
      const n = br(hu, this.privateKey, ko(e)),
        r = kr(Sr, this.chainCode, n);
      return new Yt({
        chainCode: r.slice(32),
        depth: this.depth + 1,
        parentFingerprint: this.fingerprint,
        index: e,
        privateKey: r.slice(0, 32)
      });
    }
    sign(e) {
      return Ht.sign(e, this.privateKey);
    }
    verify(e, n) {
      return n = fu(n, 64), Ht.verify(n, e, this.publicKeyRaw);
    }
  }
  class Co {
    static async generate() {
      const {
          privateKey: e
        } = await crypto.subtle.generateKey("Ed25519", !0, ["sign", "verify"]),
        n = await crypto.subtle.exportKey("pkcs8", e);
      return new Uint8Array(n.slice(16));
    }
    static validate(e) {
      let n;
      try {
        const r = JSON.parse(e.startsWith("[") && e.endsWith("]") ? e : `[${e}]`);
        if (Array.isArray(r) && r.every(s => typeof s == "number" && s >= 0 && s <= 255)) {
          const s = new Uint8Array(r);
          (s.length === 32 || s.length === 64) && (n = s);
        }
      } catch {}
      try {
        n ??= Encoding.unmarshalHex(e);
      } catch {}
      try {
        n ??= Encoding.unmarshalBase58(e);
      } catch {}
      try {
        n ??= Encoding.unmarshalBase64(e);
      } catch {}
      if (n != null && !(n.length !== 32 && n.length !== 64)) return Encoding.marshalBase64(n.slice(0, 32));
    }
    static format64Bytes(e, n) {
      let r;
      if (typeof e == "string") {
        const i = this.validate(e);
        if (!i) throw new Error("Invalid private key");
        r = Encoding.unmarshalBase64(i);
      } else r = e;
      if (r.length !== 32) throw new Error("Invalid private key");
      const s = Encoding.unmarshalBase58(n);
      return Encoding.marshalBase64(new Uint8Array([...r, ...s]));
    }
  }
  class ft {
    static VALIDATION_KEY = Eo.fromMasterSeed(new Uint8Array(32));
    static SLIP10_VALIDATION_KEY = Yt.fromMasterSeed(new Uint8Array(32));
    static getDerivationPath(e) {
      switch (e.type) {
        case "root":
          return "m/44'/501'";
        case "current":
          return `m/44'/501'/${e.index}'/0'`;
        case "legacy":
          return `m/44'/501'/${e.index}'`;
        case "bip32":
          return `m/44'/501'/${e.index}'/0/0`;
        case "ledger-live":
          return `m/44'/501'/${e.index}'/0'/0'`;
        case "backpack-legacy":
          return `m/44'/501'/0'/0'/${e.index}'`;
        case "custom":
          return e.path;
      }
    }
    static isValidDerivationPath(e) {
      try {
        return ft.VALIDATION_KEY.derive(e), !0;
      } catch {
        return !1;
      }
    }
    static isSlip10Path(e) {
      try {
        return ft.SLIP10_VALIDATION_KEY.derive(e), !0;
      } catch {
        return !1;
      }
    }
    static generate(e = 24) {
      return ay(iu, e === 12 ? 128 : 256);
    }
    static derive(e, n) {
      const r = xo(e),
        s = this.getDerivationPath(n),
        i = n.type === "bip32" ? Eo.fromMasterSeed(r).derive(s) : Yt.fromMasterSeed(r).derive(s);
      if (!i.privateKey) throw new Error("Failed to derive private key");
      return {
        privateKey: i.privateKey,
        path: s
      };
    }
    static deriveFromSeed(seed, path, derivationType) {
      if (typeof path !== "string" || !/^m(?:\/(?:0|[1-9]\d{0,9})'?){1,10}$/.test(path)) {
        throw new Error("Invalid Solana derivation path.");
      }
      if (derivationType !== "slip10" && derivationType !== "bip32") {
        throw new Error("Invalid Solana derivation type.");
      }
      const wallet = derivationType === "bip32" ? Eo.fromMasterSeed(seed) : Yt.fromMasterSeed(seed);
      const node = wallet.derive(path);
      if (!node.privateKey) throw new Error("Failed to derive private key.");
      return node.privateKey;
    }
    static getFingerprint(e) {
      const n = xo(e);
      return Yt.fromMasterSeed(n).fingerprintHex;
    }
    static validate(e) {
      const n = e.trim().toLowerCase().split(/\s+/).join(" ");
      try {
        return ft.derive(n, {
          type: "current",
          index: 0
        }), {
          mnemonic: n,
          isBip39Valid: dy(n, iu)
        };
      } catch {}
    }
    static verify(e, n, r) {
      const s = n.split("/").length === 6,
        i = xo(e);
      if (s) {
        const l = Eo.fromMasterSeed(i).derive(n);
        if (!l.privateKey) return !1;
        if (Encoding.marshalBase64(l.privateKey) === Co.validate(r)) return !0;
      }
      const a = Yt.fromMasterSeed(i).derive(n, s);
      return a.privateKey ? Encoding.marshalBase64(a.privateKey) === Co.validate(r) : !1;
    }
    static unmarshalBase64(e) {
      return Cn().decode(Encoding.unmarshalBase64(e));
    }
    static marshalBase64(e) {
      return Encoding.marshalBase64(hr().encode(e));
    }
    static parseIndex(e) {
      if (e === ft.getDerivationPath({
        type: "root"
      })) return -1;
      const n = Number(e.split("/").at(3)?.replace("'", ""));
      if (isNaN(n)) throw new Error("Invalid derivation path");
      return n;
    }
  }
  class gu extends Error {
    constructor(e) {
      super(`Invalid Solana transaction: ${e}`), this.reason = e;
    }
    name = "TransactionValidationError";
  }
  const _y = 32 * 1024,
    xy = 256 * 1024,
    Iy = 1024,
    Ty = 64,
    ky = 12,
    Cy = 256,
    pu = 64,
    Oy = 1232,
    Ry = 4096,
    Oo = 3,
    Ny = 4,
    My = 8,
    Py = 16,
    By = Ti(),
    Ly = xi(),
    Dy = Si(),
    Uy = bc();
  function ie(t) {
    throw new gu(t);
  }
  function mu(t, e) {
    return t.length !== e.length ? !1 : t.every((n, r) => n === e[r]);
  }
  function $y(t) {
    if (t.length === 0) return "legacy";
    if ((t[0] & 128) !== 0) return t[0] & 127;
    let e = 0,
      n = 0,
      r = 0;
    for (; r < Math.min(t.length, 3);) {
      const o = t[r++];
      if (e |= (o & 127) << n, (o & 128) === 0) break;
      n += 7;
    }
    const s = r + e * 64,
      i = t[s];
    return i === void 0 || (i & 128) === 0 ? "legacy" : i & 127;
  }
  function wu(t) {
    return t.version !== 0 || !("addressTableLookups" in t) || !t.addressTableLookups ? 0 : t.addressTableLookups.reduce((e, n) => e + n.writableIndexes.length + n.readonlyIndexes.length, 0);
  }
  function zy(t) {
    const {
        header: e,
        staticAccounts: n
      } = t,
      r = n.length - e.numSignerAccounts;
    (e.numSignerAccounts === 0 || e.numSignerAccounts > n.length || e.numReadonlySignerAccounts >= e.numSignerAccounts || e.numReadonlyNonSignerAccounts > r) && ie("invalid-account-layout"), t.version === 0 && ((t.addressTableLookups ?? []).some(({
      writableIndexes: i,
      readonlyIndexes: o
    }) => i.length + o.length === 0) || n.length + wu(t) > Cy) && ie("invalid-account-layout"), t.version === 1 && ((t.numStaticAccounts !== n.length || n.length > Ty || e.numSignerAccounts > ky) && ie("invalid-account-layout"), new Set(n).size !== n.length && ie("duplicate-account"));
  }
  function Fy(t) {
    if (t.version === 1) return (t.numInstructions !== t.instructionHeaders.length || t.instructionHeaders.length !== t.instructionPayloads.length || t.numInstructions > pu) && ie("invalid-instruction-layout"), Object.freeze(t.instructionHeaders.map((n, r) => {
      const s = t.instructionPayloads[r];
      return (!s || n.programAccountIndex === 0 || n.programAccountIndex >= t.staticAccounts.length || n.numInstructionAccounts !== s.instructionAccountIndices.length || n.numInstructionDataBytes !== s.instructionData.length || s.instructionAccountIndices.some(i => i >= t.staticAccounts.length)) && ie("invalid-instruction-layout"), Object.freeze({
        programId: t.staticAccounts[n.programAccountIndex],
        accountAddresses: Object.freeze(s.instructionAccountIndices.map(i => t.staticAccounts[i])),
        data: s.instructionData
      });
    }));
    const e = t.staticAccounts.length + wu(t);
    return t.instructions.length > pu && ie("invalid-instruction-layout"), Object.freeze(t.instructions.map(n => ((n.programAddressIndex === 0 || n.programAddressIndex >= t.staticAccounts.length || (n.accountIndices ?? []).some(r => r >= e)) && ie("invalid-instruction-layout"), Object.freeze({
      programId: t.staticAccounts[n.programAddressIndex],
      accountAddresses: Object.freeze((n.accountIndices ?? []).map(r => t.staticAccounts[r])),
      data: n.data
    }))));
  }
  function Ky(t) {
    const {
        configMask: e,
        configValues: n
      } = t,
      r = e & Oo;
    ((e & -32) !== 0 || r !== 0 && r !== Oo) && ie("invalid-resource-config");
    let s = 0;
    const i = u => {
        const d = n[s++];
        return (!d || d.kind !== u) && ie("invalid-resource-config"), d.value;
      },
      o = r === Oo ? i("u64") : void 0,
      a = (e & Ny) !== 0 ? i("u32") : void 0,
      c = (e & My) !== 0 ? i("u32") : void 0,
      l = (e & Py) !== 0 ? i("u32") : void 0;
    return s !== n.length && ie("invalid-resource-config"), (a === void 0 || a === 0) && ie("zero-compute-unit-limit"), (c === void 0 || c === 0) && ie("zero-loaded-accounts-data-size-limit"), l !== void 0 && (l < _y || l > xy || l % Iy !== 0) && ie("invalid-resource-config"), Object.freeze({
      computeUnitLimit: a,
      loadedAccountsDataSizeLimit: c,
      ...(l === void 0 ? {} : {
        heapSize: l
      }),
      ...(o === void 0 ? {} : {
        priorityFeeLamports: o
      })
    });
  }
  class es {
    static validate(e, n) {
      let r;
      if (typeof e == "string") try {
        r = Encoding.unmarshalBase64(e);
      } catch {
        r = void 0;
      } else ArrayBuffer.isView(e) && Object.prototype.toString.call(e) === "[object Uint8Array]" && (r = e);
      r || ie("decode-failed");
      const s = $y(r);
      s !== "legacy" && s !== 0 && s !== 1 && ie("unsupported-version");
      const i = s === 1 ? Ry : Oy;
      r.length > i && ie("oversized");
      let o, a;
      try {
        o = By.decode(r), a = Dy.decode(o.messageBytes);
      } catch {
        ie("decode-failed");
      }
      try {
        (!mu(Uy.encode(a), o.messageBytes) || !mu(Ly.encode(o), r)) && ie("decode-failed");
      } catch (h) {
        if (h instanceof gu) throw h;
        ie("decode-failed");
      }
      const c = a.version;
      c !== "legacy" && c !== 0 && c !== 1 && ie("unsupported-version"), r.length > wp(o) && ie("oversized"), c !== s && ie("decode-failed"), zy(a);
      const l = Object.freeze(a.staticAccounts.slice(0, a.header.numSignerAccounts));
      n && !l.includes(n) && ie("signer-not-required");
      const u = Fy(a),
        d = a.version === 1 ? Ky(a) : void 0;
      return Object.freeze({
        version: c,
        messageBytes: new Uint8Array(o.messageBytes),
        signatures: o.signatures,
        signerAddresses: l,
        instructions: u,
        compiledMessage: a,
        ...(d ? {
          v1Config: d
        } : {})
      });
    }
  }
  class SoftwareSigner {
    #e;
    #t;
    constructor(e, n) {
      this.#e = e, this.#t = n;
    }
    static async fromPrivateKey(e) {
      const n = await Tp(e);
      return new SoftwareSigner(e, n);
    }
    static async fromJson({
      privateKey: e
    }) {
      return this.fromPrivateKey(Encoding.unmarshalBase64(e));
    }
    toJson() {
      return {
        privateKey: Encoding.marshalBase64(this.#e)
      };
    }
    get address() {
      return this.#t.address;
    }
    async signTransaction(e) {
      const {
          messageBytes: n,
          signatures: r
        } = es.validate(e, bt(this.#t.address)),
        s = await xc([this.#t.keyPair], {
          messageBytes: n,
          signatures: r
        });
      return gp(s);
    }
    async signMessage(e) {
      const n = Encoding.unmarshalBase64(e),
        s = (await this.#t.signMessages([Cp(n)])).at(0);
      if (!s) throw new Error("Failed to sign message");
      return Encoding.marshalBase64(s[bt(this.#t.address)]);
    }
  }
  class ts extends Error {
    response;
    request;
    options;
    constructor(e, n, r) {
      const s = e.status || e.status === 0 ? e.status : "",
        i = e.statusText || "",
        o = `${s} ${i}`.trim(),
        a = o ? `status code ${o}` : "an unknown error";
      super(`Request failed with ${a}: ${n.method} ${n.url}`), this.name = "HTTPError", this.response = e, this.request = n, this.options = r;
    }
  }
  class Ro extends Error {
    request;
    constructor(e) {
      super(`Request timed out: ${e.method} ${e.url}`), this.name = "TimeoutError", this.request = e;
    }
  }
  const yu = (() => {
      let t = !1,
        e = !1;
      const n = typeof globalThis.ReadableStream == "function",
        r = typeof globalThis.Request == "function";
      if (n && r) try {
        e = new globalThis.Request("https://empty.invalid", {
          body: new globalThis.ReadableStream(),
          method: "POST",
          get duplex() {
            return t = !0, "half";
          }
        }).headers.has("Content-Type");
      } catch (s) {
        if (s instanceof Error && s.message === "unsupported BodyInit type") return !1;
        throw s;
      }
      return t && !e;
    })(),
    Vy = typeof globalThis.AbortController == "function",
    jy = typeof globalThis.ReadableStream == "function",
    Hy = typeof globalThis.FormData == "function",
    bu = ["get", "post", "put", "patch", "head", "delete"],
    Wy = {
      json: "application/json",
      text: "text/*",
      formData: "multipart/form-data",
      arrayBuffer: "*/*",
      blob: "*/*"
    },
    No = 2147483647,
    Gy = new TextEncoder().encode("------WebKitFormBoundaryaxpyiPgbbPti10Rw").length,
    vu = Symbol("stop"),
    Zy = {
      json: !0,
      parseJson: !0,
      stringifyJson: !0,
      searchParams: !0,
      prefixUrl: !0,
      retry: !0,
      timeout: !0,
      hooks: !0,
      throwHttpErrors: !0,
      onDownloadProgress: !0,
      onUploadProgress: !0,
      fetch: !0
    },
    Yy = {
      method: !0,
      headers: !0,
      body: !0,
      mode: !0,
      credentials: !0,
      cache: !0,
      redirect: !0,
      referrer: !0,
      referrerPolicy: !0,
      integrity: !0,
      keepalive: !0,
      signal: !0,
      window: !0,
      dispatcher: !0,
      duplex: !0,
      priority: !0
    },
    Xy = t => {
      if (!t) return 0;
      if (t instanceof FormData) {
        let e = 0;
        for (const [n, r] of t) e += Gy, e += new TextEncoder().encode(`Content-Disposition: form-data; name="${n}"`).length, e += typeof r == "string" ? new TextEncoder().encode(r).length : r.size;
        return e;
      }
      if (t instanceof Blob) return t.size;
      if (t instanceof ArrayBuffer) return t.byteLength;
      if (typeof t == "string") return new TextEncoder().encode(t).length;
      if (t instanceof URLSearchParams) return new TextEncoder().encode(t.toString()).length;
      if ("byteLength" in t) return t.byteLength;
      if (typeof t == "object" && t !== null) try {
        const e = JSON.stringify(t);
        return new TextEncoder().encode(e).length;
      } catch {
        return 0;
      }
      return 0;
    },
    Jy = (t, e) => {
      const n = Number(t.headers.get("content-length")) || 0;
      let r = 0;
      return t.status === 204 ? (e && e({
        percent: 1,
        totalBytes: n,
        transferredBytes: r
      }, new Uint8Array()), new Response(null, {
        status: t.status,
        statusText: t.statusText,
        headers: t.headers
      })) : new Response(new ReadableStream({
        async start(s) {
          const i = t.body.getReader();
          e && e({
            percent: 0,
            transferredBytes: 0,
            totalBytes: n
          }, new Uint8Array());
          async function o() {
            const {
              done: a,
              value: c
            } = await i.read();
            if (a) {
              s.close();
              return;
            }
            if (e) {
              r += c.byteLength;
              const l = n === 0 ? 0 : r / n;
              e({
                percent: l,
                transferredBytes: r,
                totalBytes: n
              }, c);
            }
            s.enqueue(c), await o();
          }
          await o();
        }
      }), {
        status: t.status,
        statusText: t.statusText,
        headers: t.headers
      });
    },
    qy = (t, e) => {
      const n = Xy(t.body);
      let r = 0;
      return new Request(t, {
        duplex: "half",
        body: new ReadableStream({
          async start(s) {
            const i = t.body instanceof ReadableStream ? t.body.getReader() : new Response("").body.getReader();
            async function o() {
              const {
                done: a,
                value: c
              } = await i.read();
              if (a) {
                e && e({
                  percent: 1,
                  transferredBytes: r,
                  totalBytes: Math.max(n, r)
                }, new Uint8Array()), s.close();
                return;
              }
              r += c.byteLength;
              let l = n === 0 ? 0 : r / n;
              (n < r || l === 1) && (l = .99), e && e({
                percent: Number(l.toFixed(2)),
                transferredBytes: r,
                totalBytes: n
              }, c), s.enqueue(c), await o();
            }
            await o();
          }
        })
      });
    },
    Dn = t => t !== null && typeof t == "object",
    ns = (...t) => {
      for (const e of t) if ((!Dn(e) || Array.isArray(e)) && e !== void 0) throw new TypeError("The `options` argument must be an object");
      return Mo({}, ...t);
    },
    Eu = (t = {}, e = {}) => {
      const n = new globalThis.Headers(t),
        r = e instanceof globalThis.Headers,
        s = new globalThis.Headers(e);
      for (const [i, o] of s.entries()) r && o === "undefined" || o === void 0 ? n.delete(i) : n.set(i, o);
      return n;
    };
  function rs(t, e, n) {
    return Object.hasOwn(e, n) && e[n] === void 0 ? [] : Mo(t[n] ?? [], e[n] ?? []);
  }
  const Au = (t = {}, e = {}) => ({
      beforeRequest: rs(t, e, "beforeRequest"),
      beforeRetry: rs(t, e, "beforeRetry"),
      afterResponse: rs(t, e, "afterResponse"),
      beforeError: rs(t, e, "beforeError")
    }),
    Mo = (...t) => {
      let e = {},
        n = {},
        r = {};
      for (const s of t) if (Array.isArray(s)) Array.isArray(e) || (e = []), e = [...e, ...s];else if (Dn(s)) {
        for (let [i, o] of Object.entries(s)) Dn(o) && i in e && (o = Mo(e[i], o)), e = {
          ...e,
          [i]: o
        };
        Dn(s.hooks) && (r = Au(r, s.hooks), e.hooks = r), Dn(s.headers) && (n = Eu(n, s.headers), e.headers = n);
      }
      return e;
    },
    Qy = t => bu.includes(t) ? t.toUpperCase() : t,
    Su = {
      limit: 2,
      methods: ["get", "put", "head", "delete", "options", "trace"],
      statusCodes: [408, 413, 429, 500, 502, 503, 504],
      afterStatusCodes: [413, 429, 503],
      maxRetryAfter: Number.POSITIVE_INFINITY,
      backoffLimit: Number.POSITIVE_INFINITY,
      delay: t => .3 * 2 ** (t - 1) * 1e3
    },
    e0 = (t = {}) => {
      if (typeof t == "number") return {
        ...Su,
        limit: t
      };
      if (t.methods && !Array.isArray(t.methods)) throw new Error("retry.methods must be an array");
      if (t.statusCodes && !Array.isArray(t.statusCodes)) throw new Error("retry.statusCodes must be an array");
      return {
        ...Su,
        ...t
      };
    };
  async function t0(t, e, n, r) {
    return new Promise((s, i) => {
      const o = setTimeout(() => {
        n && n.abort(), i(new Ro(t));
      }, r.timeout);
      r.fetch(t, e).then(s).catch(i).then(() => {
        clearTimeout(o);
      });
    });
  }
  async function n0(t, {
    signal: e
  }) {
    return new Promise((n, r) => {
      e && (e.throwIfAborted(), e.addEventListener("abort", s, {
        once: !0
      }));
      function s() {
        clearTimeout(i), r(e.reason);
      }
      const i = setTimeout(() => {
        e?.removeEventListener("abort", s), n();
      }, t);
    });
  }
  const r0 = (t, e) => {
    const n = {};
    for (const r in e) !(r in Yy) && !(r in Zy) && !(r in t) && (n[r] = e[r]);
    return n;
  };
  class ss {
    static create(e, n) {
      const r = new ss(e, n),
        s = async () => {
          if (typeof r._options.timeout == "number" && r._options.timeout > No) throw new RangeError(`The \`timeout\` option cannot be greater than ${No}`);
          await Promise.resolve();
          let a = await r._fetch();
          for (const c of r._options.hooks.afterResponse) {
            const l = await c(r.request, r._options, r._decorateResponse(a.clone()));
            l instanceof globalThis.Response && (a = l);
          }
          if (r._decorateResponse(a), !a.ok && r._options.throwHttpErrors) {
            let c = new ts(a, r.request, r._options);
            for (const l of r._options.hooks.beforeError) c = await l(c);
            throw c;
          }
          if (r._options.onDownloadProgress) {
            if (typeof r._options.onDownloadProgress != "function") throw new TypeError("The `onDownloadProgress` option must be a function");
            if (!jy) throw new Error("Streams are not supported in your environment. `ReadableStream` is missing.");
            return Jy(a.clone(), r._options.onDownloadProgress);
          }
          return a;
        },
        o = (r._options.retry.methods.includes(r.request.method.toLowerCase()) ? r._retry(s) : s()).finally(async () => {
          r.request.bodyUsed || (await r.request.body?.cancel());
        });
      for (const [a, c] of Object.entries(Wy)) o[a] = async () => {
        r.request.headers.set("accept", r.request.headers.get("accept") || c);
        const l = await o;
        if (a === "json") {
          if (l.status === 204 || (await l.clone().arrayBuffer()).byteLength === 0) return "";
          if (n.parseJson) return n.parseJson(await l.text());
        }
        return l[a]();
      };
      return o;
    }
    request;
    abortController;
    _retryCount = 0;
    _input;
    _options;
    constructor(e, n = {}) {
      if (this._input = e, this._options = {
        ...n,
        headers: Eu(this._input.headers, n.headers),
        hooks: Au({
          beforeRequest: [],
          beforeRetry: [],
          beforeError: [],
          afterResponse: []
        }, n.hooks),
        method: Qy(n.method ?? this._input.method ?? "GET"),
        prefixUrl: String(n.prefixUrl || ""),
        retry: e0(n.retry),
        throwHttpErrors: n.throwHttpErrors !== !1,
        timeout: n.timeout ?? 1e4,
        fetch: n.fetch ?? globalThis.fetch.bind(globalThis)
      }, typeof this._input != "string" && !(this._input instanceof URL || this._input instanceof globalThis.Request)) throw new TypeError("`input` must be a string, URL, or Request");
      if (this._options.prefixUrl && typeof this._input == "string") {
        if (this._input.startsWith("/")) throw new Error("`input` must not begin with a slash when using `prefixUrl`");
        this._options.prefixUrl.endsWith("/") || (this._options.prefixUrl += "/"), this._input = this._options.prefixUrl + this._input;
      }
      if (Vy) {
        const r = this._options.signal ?? this._input.signal;
        this.abortController = new globalThis.AbortController(), this._options.signal = r ? AbortSignal.any([r, this.abortController.signal]) : this.abortController.signal;
      }
      if (yu && (this._options.duplex = "half"), this._options.json !== void 0 && (this._options.body = this._options.stringifyJson?.(this._options.json) ?? JSON.stringify(this._options.json), this._options.headers.set("content-type", this._options.headers.get("content-type") ?? "application/json")), this.request = new globalThis.Request(this._input, this._options), this._options.searchParams) {
        const s = "?" + (typeof this._options.searchParams == "string" ? this._options.searchParams.replace(/^\?/, "") : new URLSearchParams(this._options.searchParams).toString()),
          i = this.request.url.replace(/(?:\?.*?)?(?=#|$)/, s);
        (Hy && this._options.body instanceof globalThis.FormData || this._options.body instanceof URLSearchParams) && !(this._options.headers && this._options.headers["content-type"]) && this.request.headers.delete("content-type"), this.request = new globalThis.Request(new globalThis.Request(i, {
          ...this.request
        }), this._options);
      }
      if (this._options.onUploadProgress) {
        if (typeof this._options.onUploadProgress != "function") throw new TypeError("The `onUploadProgress` option must be a function");
        if (!yu) throw new Error("Request streams are not supported in your environment. The `duplex` option for `Request` is not available.");
        this.request.body && (this.request = qy(this.request, this._options.onUploadProgress));
      }
    }
    _calculateRetryDelay(e) {
      if (this._retryCount++, this._retryCount > this._options.retry.limit || e instanceof Ro) throw e;
      if (e instanceof ts) {
        if (!this._options.retry.statusCodes.includes(e.response.status)) throw e;
        const r = e.response.headers.get("Retry-After") ?? e.response.headers.get("RateLimit-Reset") ?? e.response.headers.get("X-RateLimit-Reset") ?? e.response.headers.get("X-Rate-Limit-Reset");
        if (r && this._options.retry.afterStatusCodes.includes(e.response.status)) {
          let s = Number(r) * 1e3;
          Number.isNaN(s) ? s = Date.parse(r) - Date.now() : s >= Date.parse("2024-01-01") && (s -= Date.now());
          const i = this._options.retry.maxRetryAfter ?? s;
          return s < i ? s : i;
        }
        if (e.response.status === 413) throw e;
      }
      const n = this._options.retry.delay(this._retryCount);
      return Math.min(this._options.retry.backoffLimit, n);
    }
    _decorateResponse(e) {
      return this._options.parseJson && (e.json = async () => this._options.parseJson(await e.text())), e;
    }
    async _retry(e) {
      try {
        return await e();
      } catch (n) {
        const r = Math.min(this._calculateRetryDelay(n), No);
        if (this._retryCount < 1) throw n;
        await n0(r, {
          signal: this._options.signal
        });
        for (const s of this._options.hooks.beforeRetry) if ((await s({
          request: this.request,
          options: this._options,
          error: n,
          retryCount: this._retryCount
        })) === vu) return;
        return this._retry(e);
      }
    }
    async _fetch() {
      for (const r of this._options.hooks.beforeRequest) {
        const s = await r(this.request, this._options);
        if (s instanceof Request) {
          this.request = s;
          break;
        }
        if (s instanceof Response) return s;
      }
      const e = r0(this.request, this._options),
        n = this.request;
      return this.request = n.clone(), this._options.timeout === !1 ? this._options.fetch(n, e) : t0(n, e, this.abortController, this._options);
    }
  } /*! MIT License © Sindre Sorhus */
  const Po = t => {
      const e = (n, r) => ss.create(n, ns(t, r));
      for (const n of bu) e[n] = (r, s) => ss.create(r, ns(t, s, {
        method: n
      }));
      return e.create = n => Po(ns(n)), e.extend = n => (typeof n == "function" && (n = n(t ?? {})), Po(ns(t, n))), e.stop = vu, e;
    },
    Bo = Po(),
    ae = Bo.create({
      headers: {
        "x-extension-version": $.runtime.getManifest().version
      },
      retry: {
        statusCodes: [408, 413, 500, 502, 503]
      }
    }),
    _u = 35e3;
  function xu(t) {
    return typeof t == "number" && Number.isFinite(t);
  }
  function s0(t) {
    if (!t || !xu(t.totalValue) || !Array.isArray(t.tokens)) throw new Error("Invalid holdings response");
  }
  function i0(t) {
    if (!t || !xu(t.totalValue) || !Array.isArray(t.platforms) || !Array.isArray(t.airdrops) || typeof t.allFetchersSucceeded != "boolean") throw new Error("Invalid positions response");
  }
  function o0(t) {
    if (!t || !Array.isArray(t.days)) throw new Error("Invalid pnl calendar response");
  }
  // Recovered subsystem: WalletApi. 
  class WalletApi {
    static #e = "https://wallet-api.jup.ag";
    static async getLatestBlockhash() {
      const e = await ae.get(`${this.#e}/v1/blockhash`, {
        cache: "no-store",
        retry: 0
      }).json();
      if (!e || typeof e.blockhash != "string" || !vg(e.blockhash) || typeof e.lastValidBlockHeight != "string" || !/^(0|[1-9]\d*)$/.test(e.lastValidBlockHeight)) throw new Error("Invalid blockhash response");
      return e;
    }
    static async simulateTransaction(e) {
      return ae.post(`${this.#e}/v1/simulate`, {
        json: e
      }).json();
    }
    static async getAddressesExistence(e) {
      return ae.get(`${this.#e}/v1/existence`, {
        searchParams: {
          addresses: e.join(",")
        }
      }).json();
    }
    static async getHoldings(e, n) {
      const r = await ae.get(`${this.#e}/v2/portfolio/holdings/${e}`, {
        searchParams: {
          include: "reclaimableLamports,aggregateBalances,reclaimActions"
        },
        ...n
      }).json();
      return s0(r), r;
    }
    static async getNfts({
      address: e,
      page: n = 1,
      limit: r = 30
    }) {
      return ae.get(`${this.#e}/v2/portfolio/nft/${e}`, {
        searchParams: {
          page: n,
          limit: r
        }
      }).json();
    }
    static async getNftAsset(e) {
      return ae.get(`${this.#e}/v2/portfolio/nft/asset/${e}`).json();
    }
    static async getPositions(e, n) {
      const r = await ae.get(`${this.#e}/v2/portfolio/positions/${e}`, {
        searchParams: {
          include: "walletTokens"
        },
        ...n
      }).json();
      return i0(r), r;
    }
    static async getNetWorthHistory(e, n) {
      const r = await ae.get(`${this.#e}/v2/portfolio/histories/${e}`, {
        searchParams: {
          range: n
        },
        retry: 0
      }).json();
      if (!Array.isArray(r?.points)) throw new Error("Invalid net worth history response");
      return r;
    }
    static async getTransactions(e, n) {
      return ae.get(`${this.#e}/v1/transactions/${e}`, {
        searchParams: n.type === "older" ? {
          before: n.before
        } : n.type === "latestWithRecipients" ? {
          recipients: 1,
          ...(n.after ? {
            recipientsAfter: n.after
          } : {})
        } : {},
        timeout: 2e4
      }).json();
    }
    static async scan(e, n) {
      return ae.post(`${this.#e}/v2/scan`, {
        json: e,
        ...n
      }).json();
    }
    static async getTransferTx(e) {
      return ae.get(`${this.#e}/v3/transfer`, {
        searchParams: e,
        throwHttpErrors: !1
      }).json();
    }
    static async postExecuteTransfer(e) {
      return ae.post(`${this.#e}/v3/transfer`, {
        json: e
      }).json();
    }
    static async getOverallPnl(e) {
      return ae.get(`${this.#e}/v1/pnl/${e}`, {
        retry: 0
      }).json();
    }
    static async getPnlPositions(e, n) {
      return ae.get(`${this.#e}/v1/pnl/${e}/positions`, {
        searchParams: n,
        retry: 0
      }).json();
    }
    static async getPnlPosition(e, n) {
      return ae.get(`${this.#e}/v1/pnl/${e}/positions/${n}`, {
        retry: 0
      }).json();
    }
    static async getPnlCalendar(e, n) {
      const r = await ae.get(`${this.#e}/v1/pnl/${e}/calendar`, {
        searchParams: {
          month: n
        },
        retry: 0
      }).json();
      return o0(r), r;
    }
    static async getPnlActivity(e, n) {
      return ae.get(`${this.#e}/v1/pnl/${e}/activity/${n}`).json();
    }
    static async postBroadcast(e, n) {
      try {
        return await ae.post(`${this.#e}/v1/broadcast`, {
          json: {
            tx: e,
            network: n
          }
        }).json();
      } catch (r) {
        if (r instanceof ts && r.response.status === 400) {
          const s = await r.response.json().catch(() => null);
          if (typeof s?.error == "string") throw new Error(s.error);
        }
        throw r;
      }
    }
    static async getMultichainDepositAddresses(e) {
      const n = await ae.get(`${this.#e}/v2/jupnet/deposit-addresses`, {
        searchParams: e,
        retry: 0,
        timeout: _u
      }).json();
      if (!n || !Array.isArray(n.depositChains)) throw new Error("Invalid deposit addresses response");
      return n;
    }
    static async getDepositChainIcons() {
      const e = await ae.get(`${this.#e}/v2/jupnet/deposit-chain-icons`).json();
      if (!e?.icons) throw new Error("Invalid deposit chain icons response");
      return e;
    }
    static async getDepositTokens(e) {
      const n = await ae.get(`${this.#e}/v2/jupnet/deposit-tokens`, {
        searchParams: e,
        retry: 0,
        timeout: _u
      }).json();
      if (!n || !Array.isArray(n.tokens) || typeof n.allChecksSucceeded != "boolean") throw new Error("Invalid deposit tokens response");
      return n;
    }
    static async getLendMarkets() {
      return ae.get(`${this.#e}/v1/lend/markets`).json();
    }
    static async getHomeBanners(e) {
      return ae.get(`${this.#e}/v1/banners`, {
        searchParams: e ? {
          wallet: e
        } : {}
      }).json();
    }
  }
  const Iu = "jup_pub_e2624718e608581f4765271b48e3a0867afc6dc0247aa2be083bb22a0499e582".trim(),
    Pe = Bo.create({
      prefixUrl: "https://api.jup.ag",
      headers: Iu ? {
        "x-api-key": Iu
      } : {}
    });
  class is {
    static #e = {
      "x-client-platform": "jupiter.extension"
    };
    static autoEarnHeader = {
      "x-client-platform": "jupiter.extension.autoearn"
    };
    static widgetHeader = {
      "x-client-platform": "jupiter.extension.widget"
    };
    static #t = "swap/v2";
    static async getOrder(e, n, r) {
      try {
        return await Pe.get(`${this.#t}/order`, {
          searchParams: e,
          retry: 0,
          signal: n,
          headers: {
            ...this.#e,
            ...r
          }
        }).json();
      } catch (s) {
        if (s instanceof ts) {
          const i = await s.response.json().catch(() => null);
          if (typeof i?.error == "string") return i;
        }
        throw s;
      }
    }
    static async getRouters() {
      return Pe.get(`${this.#t}/order/routers`).json();
    }
    static async postExecute(e, n) {
      return Pe.post(`${this.#t}/execute`, {
        json: e,
        headers: {
          ...this.#e,
          ...n
        }
      }).json();
    }
  }
  const a0 = Ti(),
    c0 = Si(),
    l0 = "You cannot sign solana transactions using sign message";
  class MessageValidation {
    static assertDoesNotContainTransactionPayload(e) {
      if (this.containsTransactionPayload(e)) throw new Error(l0);
    }
    static containsTransactionPayload(e) {
      return this.isWireTransaction(e) || this.isCompiledTransactionMessage(e);
    }
    static getSiwsMismatch(e, n) {
      const r = new TextDecoder().decode(e).replace(/\r\n/g, `
`),
        s = Pm(r);
      if (!s) return;
      const i = this.tryParseUrl(n),
        o = s.domain !== i?.host;
      let a = !1;
      if (s.uri !== void 0) {
        const c = this.tryParseUrl(s.uri);
        a = i === null || c === null || c.origin !== i.origin;
      }
      if (!(!o && !a)) return {
        ...(o && {
          domain: !0
        }),
        ...(a && {
          uri: !0
        })
      };
    }
    static isWireTransaction(e) {
      try {
        const n = a0.decode(e);
        return this.isCompiledTransactionMessage(new Uint8Array(n.messageBytes));
      } catch {
        return !1;
      }
    }
    static isCompiledTransactionMessage(e) {
      try {
        return this.isStructurallyValidTransactionMessage(c0.decode(e));
      } catch {
        return !1;
      }
    }
    static isStructurallyValidTransactionMessage(e) {
      const {
          header: n,
          staticAccounts: r
        } = e,
        s = r.length - n.numSignerAccounts;
      if (n.numSignerAccounts === 0 || n.numSignerAccounts > r.length || n.numReadonlySignerAccounts > n.numSignerAccounts || n.numReadonlyNonSignerAccounts > s) return !1;
      if (e.version === 1) return this.hasValidVersionOneInstructions(e);
      const i = r.length + this.lookupAccountCount(e);
      return e.instructions.every(o => o.programAddressIndex < i && (o.accountIndices ?? []).every(a => a < i));
    }
    static hasValidVersionOneInstructions(e) {
      const n = e.staticAccounts.length;
      return e.numStaticAccounts === n && e.numInstructions === e.instructionHeaders.length && e.instructionHeaders.length === e.instructionPayloads.length && e.instructionHeaders.every((r, s) => {
        const i = e.instructionPayloads[s];
        return r.programAccountIndex < n && r.numInstructionAccounts === i.instructionAccountIndices.length && r.numInstructionDataBytes === i.instructionData.length && i.instructionAccountIndices.every(o => o < n);
      });
    }
    static lookupAccountCount(e) {
      return e.version === "legacy" || e.version === 1 || !("addressTableLookups" in e) ? 0 : (e.addressTableLookups ?? []).reduce((n, r) => n + r.writableIndexes.length + r.readonlyIndexes.length, 0);
    }
    static tryParseUrl(e) {
      try {
        return new URL(e);
      } catch {
        return null;
      }
    }
  }
  class as {
    static #e = "11111111111111111111111111111111";
    static #t = 4;
    static isDurableNonce(e) {
      try {
        const n = es.validate(e).instructions[0];
        return n ? n.programId === as.#e && n.data?.[0] === as.#t : !1;
      } catch {
        return !1;
      }
    }
  }
  const u0 = new Set(["standalone", "mnemonic"]);
  function d0(t) {
    return u0.has(t) ? 1 : 0;
  }
  class h0 extends V {
    code = "SOLANA_TRANSACTION_VERSION_UNSUPPORTED";
    constructor() {
      super(bf), this.message = "Solana transaction version 1 is not supported";
    }
  }
  function Tu(t, e) {
    if (t.some(({
      version: n
    }) => n === 1) && d0(e) < 1) throw new h0();
  }
  const f0 = 4,
    cs = t => (t.slice(0, f0) + t.slice(-4)).toLowerCase(),
    g0 = (t, {
      recent: e,
      saved: n,
      wallets: r
    }) => {
      const s = cs(t),
        i = [...n, ...r];
      return !i.some(o => o.address === t) && [...e, ...i].some(o => o.address !== t && cs(o.address) === s);
    },
    p0 = t => /^[1-9A-HJ-NP-Za-km-z]+$/.test(t) && qg(t),
    m0 = 16,
    w0 = 512,
    y0 = new Intl.Segmenter(void 0, {
      granularity: "grapheme"
    }),
    b0 = /[\p{Join_Control}\u{E0020}-\u{E007F}]/gu,
    v0 = /[\p{Cc}\p{Cf}]/u,
    E0 = t => [...y0.segment(t.trim())].length,
    A0 = (t, e) => {
      const n = typeof t == "string" ? t.trim() : "";
      if (n.length > w0) return "tooLong";
      const r = n.replace(b0, "");
      if (r.trim().length === 0) return "empty";
      if (v0.test(r)) return "unsafe";
      if (E0(n) > e) return "tooLong";
    },
    S0 = {
      app: {
        name: "jupiter-wallet",
        version: $.runtime.getManifest().version,
        environment: "production"
      },
      apiUrl: "https://wallet-api.jup.ag"
    },
    q = {
      WALLET_ADDED: "wallet.extension.wallet_added",
      TRANSACTION_SIGNED: "wallet.extension.transaction_signed",
      MESSAGE_SIGNED: "wallet.extension.message_signed",
      POPUP_OPENED: "wallet.extension.popup_opened",
      PAGE_VIEW: "wallet.extension.page_view",
      ERROR: "wallet.extension.error",
      SETTING_CHANGED: "wallet.extension.setting_changed",
      AUTO_APPROVE_CHANGED: "wallet.extension.auto_approve_changed",
      AUTO_APPROVE_SCANNED: "wallet.extension.auto_approve_scanned",
      AUTO_EARN_CHANGED: "wallet.extension.auto_earn_changed",
      BIOMETRIC_CHANGED: "wallet.extension.biometric_changed",
      PASSWORD_CHANGED: "wallet.extension.password_changed",
      HOME_ACTION_CLICKED: "wallet.extension.home_action_clicked",
      TOKEN_ROW_CLICKED: "wallet.extension.token_row_clicked",
      TOKEN_CHART_TIMEFRAME_SELECTED: "wallet.extension.token_chart_timeframe_selected",
      NET_WORTH_CHART_RANGE_SELECTED: "wallet.extension.net_worth_chart_range_selected",
      PNL_CALENDAR_MONTH_CHANGED: "wallet.extension.pnl_calendar_month_changed",
      RECLAIM_INITIATED: "wallet.extension.reclaim_initiated",
      RECLAIM_COMPLETED: "wallet.extension.reclaim_completed",
      SEND_SUBMITTED: "wallet.extension.send_submitted",
      NFT_SEND_SUBMITTED: "wallet.extension.nft_send_submitted",
      RECEIVE_ADDRESS_COPIED: "wallet.extension.receive_address_copied",
      TICKER_WIDGET_HOVERED: "wallet.extension.ticker_widget_hovered",
      TICKER_WIDGET_CLICKED: "wallet.extension.ticker_widget_clicked",
      TICKER_WIDGET_SWAP_INITIATED: "wallet.extension.ticker_widget_swap_initiated",
      TICKER_WIDGET_OPENED: "wallet.extension.ticker_widget_opened",
      TICKER_WIDGET_CTA_CLICKED: "wallet.extension.ticker_widget_cta_clicked",
      TICKER_WIDGET_POPOVER_RESULT: "wallet.extension.ticker_widget_popover_result",
      TICKER_WIDGET_POPOVER_INTERACTION: "wallet.extension.ticker_widget_popover_interaction",
      TICKER_WIDGET_WINDOW_RESULT: "wallet.extension.ticker_widget_window_result",
      DEFI_POSITION_EXPANDED: "wallet.extension.defi_position_expanded",
      WALLET_SWITCHED: "wallet.extension.wallet_switched",
      SEARCH_QUERY_SUBMITTED: "wallet.extension.search_query_submitted",
      PAGE_TAB_VISITED: "wallet.extension.page_tab_visited",
      BLOCK_EXPLORER_OPENED: "wallet.extension.block_explorer_opened",
      ORDER_SUBMITTED: "wallet.extension.order_submitted",
      SWAP_SUBMITTED: "wallet.extension.swap_submitted",
      SWAP_ASSET_CHANGED: "wallet.extension.swap_asset_changed",
      ORDER_TYPE_SELECTED: "wallet.extension.order_type_selected",
      ORDER_TAB_VIEWED: "wallet.extension.order_tab_viewed",
      RATE_PROMPT_SHOWN: "wallet.extension.rate_prompt_shown",
      RATE_PROMPT_REVIEW_CLICKED: "wallet.extension.rate_prompt_review_clicked",
      RATE_PROMPT_MAYBE_LATER_CLICKED: "wallet.extension.rate_prompt_maybe_later_clicked",
      RATE_PROMPT_DISMISSED: "wallet.extension.rate_prompt_dismissed",
      RATE_PROMPT_FEEDBACK_CLICKED: "wallet.extension.rate_prompt_feedback_clicked"
    },
    _0 = t => ({
      id: t,
      type: "account"
    }),
    x0 = ["com", "ad", "ae", "com.af", "com.ag", "al", "am", "co.ao", "com.ar", "as", "at", "com.au", "az", "ba", "com.bd", "be", "bf", "bg", "com.bh", "bi", "bj", "com.bn", "com.bo", "com.br", "bs", "bt", "co.bw", "by", "com.bz", "ca", "cd", "cf", "cg", "ch", "ci", "co.ck", "cl", "cm", "cn", "com.co", "co.cr", "com.cu", "cv", "com.cy", "cz", "de", "dj", "dk", "dm", "com.do", "dz", "com.ec", "ee", "com.eg", "es", "com.et", "fi", "com.fj", "fm", "fr", "ga", "ge", "gg", "com.gh", "com.gi", "gl", "gm", "gr", "com.gt", "gy", "com.hk", "hn", "hr", "ht", "hu", "co.id", "ie", "co.il", "im", "co.in", "iq", "is", "it", "je", "com.jm", "jo", "co.jp", "co.ke", "com.kh", "ki", "kg", "co.kr", "com.kw", "kz", "la", "com.lb", "li", "lk", "co.ls", "lt", "lu", "lv", "com.ly", "co.ma", "md", "me", "mg", "mk", "ml", "com.mm", "mn", "com.mt", "mu", "mv", "mw", "com.mx", "com.my", "co.mz", "com.na", "com.ng", "com.ni", "ne", "nl", "no", "com.np", "nr", "nu", "co.nz", "com.om", "com.pa", "com.pe", "com.pg", "com.ph", "com.pk", "pl", "pn", "com.pr", "ps", "pt", "com.py", "com.qa", "ro", "ru", "rw", "com.sa", "com.sb", "sc", "se", "com.sg", "sh", "si", "sk", "com.sl", "sn", "so", "sm", "sr", "st", "com.sv", "td", "tg", "co.th", "com.tj", "tl", "tm", "tn", "to", "com.tr", "tt", "com.tw", "co.tz", "com.ua", "co.ug", "co.uk", "com.uy", "co.uz", "com.vc", "co.ve", "co.vi", "com.vn", "vu", "ws", "rs", "co.za", "co.zm", "co.zw", "cat"],
    I0 = new RegExp(`^https://(www\\.)?google\\.(${x0.map(t => t.replaceAll(/\./g, "\\.")).join("|")})(/|$)`),
    ku = {
      x: /^https:\/\/(www\.)?(twitter\.com|x\.com)(\/|$)/,
      google: I0,
      yahooFinance: /^https:\/\/([a-z]{2}\.)?finance\.yahoo\.com(\/|$)/,
      coinMarketCap: /^https:\/\/(www\.)?coinmarketcap\.com\/(\?|$)/,
      chatgpt: /^https:\/\/(www\.)?chatgpt\.com(\/|$)/,
      claude: /^https:\/\/claude\.ai(\/|$)/
    },
    Un = {
      ...ku,
      gemini: /^https:\/\/gemini\.google\.com(\/|$)/
    },
    T0 = {
      ...ku,
      gemini: /^https:\/\/gemini\.google\.com\/app(\/|$)/
    },
    k0 = ["ai_overview", "ai_mode", "converter_card", "knowledge_panel"],
    C0 = t => t != null && Object.values(Un).some(e => e.test(t)),
    O0 = t => t != null && Object.values(T0).some(e => e.test(t)),
    Cu = ["jup.ag", "lock.jup.ag", "verified.jup.ag", "vote.jup.ag", "www.meteora.ag", "app.meteora.ag", "orbmarkets.io"],
    R0 = ["jup.ag", "lock.jup.ag", "verified.jup.ag", "vote.jup.ag"];
  function Qe(t) {
    try {
      return new URL(t).hostname;
    } catch {
      return null;
    }
  }
  function $n(t) {
    try {
      const e = new URL(t),
        n = new URL($.runtime.getURL(""));
      return e.protocol === n.protocol && e.host === n.host;
    } catch {
      return !1;
    }
  }
  function zn(t) {
    return t !== void 0 && t.id === $.runtime.id && t.url !== void 0 && $n(t.url);
  }
  function K(t) {
    if (!zn(t)) throw new Error("unauthorized");
  }
  function Lo(t) {
    if (!t || t.id !== $.runtime.id) throw new Error("unauthorized");
  }
  function N0(t) {
    if (Cu.includes(t)) return !0;
    if (!t.startsWith("https://")) return !1;
    const e = Qe(t);
    return e === null ? !1 : Cu.includes(e);
  }
  function Do(t) {
    return t === null ? !1 : R0.includes(t);
  }
  const WalletRoute = {
      ROOT: "/",
      ONBOARD: "/onboard",
      HOME: "/home",
      SEARCH: "/search",
      SETTINGS: "/settings",
      SETTINGS_AUTO_APPROVE: "/settings/auto-approve",
      SETTINGS_AUTO_APPROVE_LIMITS: "/settings/auto-approve/limits",
      SETTINGS_CONNECTED_APPS: "/settings/connected-apps",
      SETTINGS_AUTO_LOCK: "/settings/auto-lock",
      SETTINGS_CHANGE_PASSWORD: "/settings/change-password",
      SETTINGS_PASSKEY: "/settings/passkey",
      SETTINGS_BLOCK_EXPLORER: "/settings/block-explorer",
      SETTINGS_PHANTOM_COMPAT: "/settings/phantom-compat",
      SETTINGS_AUTO_EARN: "/settings/auto-earn",
      SETTINGS_TICKER_WIDGET: "/settings/ticker-widget",
      SETTINGS_CHANGELOG: "/settings/changelog",
      UNLOCK: "/unlock",
      APPROVE_CONNECT: "/approve/connect",
      APPROVE_CONNECT_ACCOUNTS: "/approve/connect/accounts",
      APPROVE_TRANSACTION: "/approve/transaction",
      APPROVE_MESSAGE: "/approve/message",
      APPROVE_BLOCKED: (t = ":address") => `/approve/blocked/${t}`,
      RECEIVE: "/receive",
      SEND: "/send",
      SEND_NFT: "/send-nft",
      NFT_DETAIL: (t = ":mint") => `/nft/${t}`,
      SWAP: "/swap",
      ORDERS: "/orders",
      ORDER_DETAIL: (t = ":kind", e = ":id") => `/orders/${t}/${e}`,
      ACCOUNTS: "/accounts",
      ACCOUNTS_RENAME: (t = ":address") => `/accounts/${t}/rename`,
      ACCOUNTS_KEY: (t = ":address") => `/accounts/${t}/key`,
      ASSETS: (t = ":address") => `/assets/${t}`,
      PNL: "/pnl",
      ADDRESS_BOOK: "/address-book",
      ADDRESS_BOOK_SAVE: "/address-book/save",
      TOKEN_RECLAIM: "/reclaim"
    },
    Fn = {
      SOL: {
        id: "So11111111111111111111111111111111111111112",
        symbol: "SOL",
        icon: "https://raw.githubusercontent.com/solana-labs/token-list/main/assets/mainnet/So11111111111111111111111111111111111111112/logo.png",
        decimals: 9,
        amount: 0,
        rawAmount: "0",
        value: 0,
        price: 0,
        priceChange: 0
      },
      USDC: {
        id: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
        symbol: "USDC",
        icon: "https://raw.githubusercontent.com/solana-labs/token-list/main/assets/mainnet/EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v/logo.png",
        decimals: 6,
        amount: 0,
        rawAmount: "0",
        value: 0,
        price: 0,
        priceChange: 0
      },
      USDT: {
        id: "Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB",
        symbol: "USDT",
        icon: "https://raw.githubusercontent.com/solana-labs/token-list/main/assets/mainnet/Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB/logo.png",
        decimals: 6,
        amount: 0,
        rawAmount: "0",
        value: 0,
        price: 0,
        priceChange: 0
      },
      JUP: {
        id: "JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN",
        symbol: "JUP",
        icon: "https://static.jup.ag/jup/icon.png",
        decimals: 6,
        amount: 0,
        rawAmount: "0",
        value: 0,
        price: 0,
        priceChange: 0
      }
    },
    Ou = 2n * 10000000n;
  function M0(t, e) {
    return t.endsWith("ondo") || e === "ondo" || t === Fn.SOL.id ? Fn.USDC.id : Fn.SOL.id;
  }
  function P0(t) {
    return t.some(e => (e.aggregateBalance ?? e).amount !== 0);
  }
  const B0 = "Off-chain message signing requires Solana app 1.16.0 or later on your Ledger. Please update the Solana app via Ledger Live.",
    Ru = 15 * 1024 - 48,
    Uo = new Uint8Array([255, ...new TextEncoder().encode("solana offchain")]),
    Nu = Uo.length,
    Mu = Nu + 1,
    Pu = Mu + 1;
  function L0(t) {
    const e = t.subarray(65);
    return {
      signature: t.subarray(1, 65),
      signedMessage: e
    };
  }
  function D0(t, e) {
    const n = Bu(t);
    if (n === null) return !1;
    const r = t.subarray(n.bodyOffset);
    return zi(r, e);
  }
  function U0(t, e) {
    const n = Bu(t),
      r = e.map(Ye).sort();
    return n === null || n.signerCount !== r.length || new Set(r).size !== r.length ? !1 : r.every((s, i) => {
      const o = Pu + i * 32;
      return Ye(t.subarray(o, o + 32)) === s;
    });
  }
  function Bu(t) {
    if (!zi(t.subarray(0, Uo.length), Uo)) return null;
    const e = t[Mu];
    if (t[Nu] !== 1 || !e) return null;
    const n = Pu + e * 32;
    return n <= t.length ? {
      signerCount: e,
      bodyOffset: n
    } : null;
  }
  class Lu {
    static replaceBlockhash(e, n) {
      const r = this.unmarshalTransaction(e),
        s = Yg(),
        i = s.decode(r.messageBytes);
      return Encoding.marshalBase64(this.marshalTransaction(s.encode({
        ...i,
        lifetimeToken: n
      }), Object.fromEntries(Object.keys(r.signatures).map(o => [o, null]))));
    }
    static unmarshalTransaction(e) {
      const n = typeof e == "string" ? Encoding.unmarshalBase64(e) : e;
      return Ti().decode(n);
    }
    static marshalTransaction(e, n) {
      return xi().encode({
        messageBytes: e,
        signatures: n
      });
    }
    static appendSignature(e, n, r) {
      const {
        messageBytes: s,
        signatures: i
      } = this.unmarshalTransaction(e);
      return this.marshalTransaction(s, {
        ...i,
        [n]: r
      });
    }
  }
  const $0 = {
    Init_NotInitialized: "TrezorConnect not initialized",
    Init_AlreadyInitialized: "TrezorConnect has been already initialized",
    Init_ManifestMissing: "Manifest not set. Read more at https://github.com/trezor/trezor-suite/blob/develop/docs/packages/connect/index.md",
    Handshake_Error: "",
    Popup_ConnectionMissing: "Unable to establish connection with iframe",
    Desktop_ConnectionMissing: "Unable to establish connection with Suite",
    Transport_Missing: "Transport is missing",
    Method_InvalidPackage: "This package is not suitable to work with browser. Use @trezor/connect-web package instead",
    Method_InvalidParameter: "",
    Method_NotAllowed: "Method not allowed for this configuration",
    Method_PermissionsNotGranted: "Permissions not granted",
    Method_Cancel: "Canceled",
    Method_Interrupted: "Popup closed",
    Method_UnknownCoin: "Coin not found",
    Method_AddressNotMatch: "Addresses do not match",
    Method_Override: "override",
    Method_NoResponse: "Call resolved without response",
    Method_Unsupported: "Unsupported method",
    Method_UnsupportedCoinForHost: "Coin is not supported by Trezor Suite",
    Method_DataOverflowModelOne: "Model One does not support data over 1024 bytes",
    Backend_NotSupported: "BlockchainLink settings not found in coins.json",
    Backend_WorkerMissing: "",
    Backend_Disconnected: "Backend disconnected",
    Backend_Invalid: "Invalid backend",
    Backend_Error: "",
    Runtime: "",
    Device_NotFound: "Device not found",
    Device_InitializeFailed: "",
    Device_FwException: "",
    Device_ModeException: "",
    Device_Disconnected: "Device disconnected",
    Device_UsedElsewhere: "Device is used in another window",
    Device_InvalidState: "Passphrase is incorrect",
    Device_CallInProgress: "Device call in progress",
    Device_MultipleNotSupported: "Multiple devices are not supported",
    Device_MissingCapability: "Device is missing capability",
    Device_MissingCapabilityBtcOnly: "Device is missing capability (BTC only)",
    Device_ThpPairingTagInvalid: "Pairing tag mismatch",
    Device_ThpStateMissing: "ThpState missing",
    Device_ThpPairingMethodsException: "No common pairing methods",
    Failure_UnknownCode: "Unknown error",
    Failure_EntropyCheck: "",
    Deeplink_VersionMismatch: "Not compatible with current version of the app",
    Browser_LocalNetworkPermissionMissing: "Local network permission is missing. Please allow local network access in browser settings."
  };
  class z0 extends Error {
    code;
    message;
    constructor(e, n, r) {
      super(n, r), this.code = e, this.message = n;
    }
    toString() {
      return `${this.name} (code: ${this.code}): ${this.message}`;
    }
  }
  const me = (t, e) => new z0(t, e || $0[t] || t),
    F0 = t => {
      const e = t?.error instanceof Error ? t.error : t;
      return e instanceof Error ? {
        message: e.message,
        code: "code" in e ? e.code : "Failure_UnknownCode"
      } : {
        ...t
      };
    },
    ls = t => ({
      success: !1,
      error: {
        message: t.message,
        code: t.code ?? "Failure_UnknownCode"
      }
    }),
    Du = "iframe-call",
    Uu = "core-call-cancel",
    Jt = {
      CORE_LOADED: "popup-core-loaded",
      INIT: "popup-init",
      HANDSHAKE: "popup-handshake",
      CLOSED: "popup-closed"
    },
    K0 = ["getFirmwareHash", "resetDevice", "loadDevice", "recoveryDevice", "wipeDevice", "backupDevice", "changePin", "changeWipeCode", "changeLanguage", "applySettings", "applyFlags", "authenticateDevice", "setBusy", "setBrightness", "bleUnpair", "thpGetCredentials", "thpRemoveCredentials", "telemetryGet", "pingDevice", "getNonce", "getSettings", "evoluGetNode", "evoluSignRegistrationRequest", "evoluGetDelegatedIdentityKey"],
    $o = Object.values({
      device: ["getFeatures", "getDeviceState", "firmwareUpdate", "showDeviceTutorial", "requestLogin", "cipherKeyValue", "unlockPath", "getOwnershipId", "getOwnershipProof"],
      blockchain: ["blockchainSubscribe", "blockchainUnsubscribe", "blockchainDisconnect", "blockchainSetCustomBackend", "blockchainGetInfo", "blockchainEvmRpcGetChainId", "blockchainEstimateFee", "blockchainGetAccountBalanceHistory", "blockchainGetTransactions", "blockchainEvmRpcCall", "blockchainGetCurrentFiatRates", "blockchainGetContractInfo", "blockchainGetFiatRatesForTimestamps", "blockchainSubscribeFiatRates", "blockchainUnsubscribeFiatRates", "pushTransaction"],
      account: ["getAddress", "getPublicKey", "getAccountInfo", "discoverAccounts", "selectAccount", "signMessage", "verifyMessage", "getCoinInfo"],
      bitcoin: ["sendTransaction", "signTransaction", "composePsbt", "composeTransaction", "authorizeCoinjoin", "cancelCoinjoinAuthorization"],
      ethereum: ["ethereumGetAddress", "ethereumGetPublicKey", "ethereumSignTransaction", "ethereumSignMessage", "ethereumSignTypedData", "ethereumVerifyMessage"],
      cardano: ["cardanoGetAddress", "cardanoGetPublicKey", "cardanoGetNativeScriptHash", "cardanoSignTransaction", "cardanoSignMessage", "cardanoComposeTransaction"],
      monero: ["moneroGetAddress", "moneroGetWatchKey", "moneroKeyImageSync", "moneroSignTransaction"],
      ripple: ["rippleGetAddress", "rippleSignTransaction"],
      solana: ["solanaGetAddress", "solanaGetPublicKey", "solanaSignTransaction", "solanaSignMessage", "solanaComposeTransaction"],
      stellar: ["stellarGetAddress", "stellarSignTransaction"],
      tezos: ["tezosGetAddress", "tezosGetPublicKey", "tezosSignTransaction"],
      tron: ["tronGetAddress", "tronSignTransaction", "tronComposeTransaction"],
      nostr: ["nostrGetPublicKey", "nostrSignEvent"]
    }).flat();
  [...$o, ...K0];
  const V0 = t => {
      for (const e of $o) t[e] = n => t.call({
        ...n,
        method: e
      });
      return t;
    },
    Ke = t => {
      let e = () => {},
        n = () => {};
      const r = new Promise((s, i) => {
        e = s, n = i;
      });
      return {
        id: t,
        resolve: e,
        reject: n,
        promise: r
      };
    },
    $u = t => {
      const {
          initialId: e = 0,
          timeout: n = 0,
          onTimeout: r,
          generateId: s
        } = t ?? {},
        i = [];
      let o = e;
      const a = s ?? (() => o++);
      let c,
        l = Ke();
      const u = () => i.length,
        d = () => {
          const {
            resolve: m
          } = l;
          l = Ke(), m();
        },
        h = () => {
          const m = Date.now(),
            w = i.reduce((v, {
              deadline: _
            }) => (v && _ ? Math.min : Math.max)(v, _), 0);
          c && clearTimeout(c), c = w ? setTimeout(f, Math.max(w - m, 0)) : void 0;
        },
        f = () => {
          const m = Date.now();
          i.filter(w => w.deadline && w.deadline <= m).forEach(w => {
            r?.(w.id), w.deadline = 0;
          }), h();
        },
        p = (m = n) => {
          const w = a(),
            v = Ke(w),
            _ = m && Date.now() + m;
          return i.push({
            ...v,
            deadline: _
          }), m && h(), {
            promiseId: w,
            promise: v.promise
          };
        },
        y = async (m, w) => {
          for (; i.length >= m;) await l.promise;
          return p(w);
        },
        g = m => {
          const w = i.findIndex(({
              id: _
            }) => _ === m),
            [v] = w >= 0 ? i.splice(w, 1) : [void 0];
          return v && d(), v?.deadline && h(), v;
        };
      return {
        length: u,
        create: p,
        createConcurrent: y,
        resolve: (m, w) => {
          const v = g(m);
          return v?.resolve(w), !!v;
        },
        reject: (m, w) => {
          const v = g(m);
          return v?.reject(w), !!v;
        },
        resolveAll: m => {
          i.forEach(v => v.resolve(m(v.id))), i.splice(0, i.length).length && (d(), h());
        },
        rejectAll: m => {
          i.forEach(v => v.reject(m)), i.splice(0, i.length).length && (d(), h());
        }
      };
    },
    j0 = () => {
      const t = Symbol(),
        e = {};
      return async (n = t) => {
        for (; e[n];) await e[n];
        let r = () => {};
        return e[n] = new Promise(s => {
          r = s;
        }).finally(() => {
          delete e[n];
        }), r;
      };
    },
    H0 = t => {
      const e = t ?? j0();
      return (n, r) => e(r).then(s => Promise.resolve().then(n).finally(s));
    },
    W0 = t => {
      let e = "";
      const n = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
      for (let r = 0; r < t; r++) e += n.charAt(Math.floor(Math.random() * n.length));
      return e;
    },
    G0 = (t, e) => e.some(n => n === t);
  class Z0 {
    prefix;
    enabled;
    css = "";
    messages;
    logWriter;
    MAX_ENTRIES = 100;
    constructor(e, n, r) {
      this.prefix = e, this.enabled = n, this.messages = [], r && (this.logWriter = r);
    }
    setColors(e) {
      const {
          prefix: n
        } = this,
        r = e[n];
      this.css = typeof window < "u" && r ? r : "";
    }
    addMessage({
      level: e,
      prefix: n,
      timestamp: r
    }, ...s) {
      const i = {
        level: e,
        prefix: n,
        css: this.css,
        message: s,
        timestamp: r || Date.now()
      };
      if (this.messages.push(i), this.logWriter) try {
        this.logWriter.add(i);
      } catch (o) {
        console.error("There was an error adding log message", o, i);
      }
      this.messages.length > this.MAX_ENTRIES && this.messages.shift();
    }
    setWriter(e) {
      this.logWriter = e;
    }
    log(...e) {
      this.addMessage({
        level: "log",
        prefix: this.prefix
      }, ...e), this.enabled && console.log(`%c${this.prefix}`, this.css, ...e);
    }
    error(...e) {
      this.addMessage({
        level: "error",
        prefix: this.prefix
      }, ...e), this.enabled && console.error(`%c${this.prefix}`, this.css, ...e);
    }
    info(...e) {
      this.addMessage({
        level: "info",
        prefix: this.prefix
      }, ...e), this.enabled && console.info(`%c${this.prefix}`, this.css, ...e);
    }
    warn(...e) {
      this.addMessage({
        level: "warn",
        prefix: this.prefix
      }, ...e), this.enabled && console.warn(`%c${this.prefix}`, this.css, ...e);
    }
    debug(...e) {
      this.addMessage({
        level: "debug",
        prefix: this.prefix
      }, ...e), this.enabled && (this.css ? console.log(`%c${this.prefix}`, this.css, ...e) : console.log(this.prefix, ...e));
    }
    getLog() {
      return this.messages;
    }
  }
  class Y0 {
    logs = {};
    writer;
    colors = {};
    constructor({
      colors: e
    }) {
      this.colors = e;
    }
    initLog(e, n, r) {
      const s = r || this.writer,
        i = new Z0(e, !!n, s);
      return this.colors && i.setColors(this.colors), this.logs[e] = i, i;
    }
    setLogWriter(e) {
      const {
        logs: n
      } = this;
      Object.keys(n).forEach(r => {
        const s = n[r];
        if (this.writer = e(), this.writer) {
          s.setWriter(this.writer);
          const {
            messages: i
          } = s;
          i.forEach(o => {
            this.writer?.add(o);
          });
        }
      });
    }
    enableLog(e) {
      const {
        logs: n
      } = this;
      Object.keys(n).forEach(r => {
        const s = n[r];
        s.enabled = !!e;
      });
    }
    enableLogByPrefix(e, n) {
      if (this.logs[e]) {
        const {
            logs: r
          } = this,
          s = r[e];
        s.enabled = n;
      }
    }
    getLog() {
      let e = [];
      const n = this.logs;
      return Object.keys(n).forEach(r => {
        const s = n[r];
        e = e.concat(s.messages);
      }), e.sort((r, s) => r.timestamp - s.timestamp), e;
    }
  }
  const X0 = (t, e, n) => {
      const {
          promise: r,
          reject: s,
          resolve: i
        } = Ke(),
        o = setTimeout(i, t, n);
      return r.finally(() => {
        clearTimeout(o);
      });
    },
    J0 = "Aborted by signal";
  class us extends Error {
    constructor() {
      super(J0);
    }
  }
  const zu = t => Array.isArray(t),
    Fu = (t, e) => new Promise((n, r) => {
      const s = new us();
      if (e.aborted) return r(s);
      if (t === void 0) return n();
      let i;
      const o = () => {
        clearTimeout(i), e.removeEventListener("abort", o), r(s);
      };
      i = setTimeout(() => {
        e.removeEventListener("abort", o), n();
      }, t), e.addEventListener("abort", o);
    }),
    q0 = (t, e, n) => new Promise((r, s) => {
      const i = new us();
      if (n.aborted) return s(i);
      let o;
      const a = () => {
        clearTimeout(o), n.removeEventListener("abort", a), s(i);
      };
      o = setTimeout(() => {
        n.removeEventListener("abort", a), s(e);
      }, t), n.addEventListener("abort", a);
    }),
    Ku = (t, e, n) => t === void 0 ? [] : [q0(t, e, n)],
    Q0 = (t, e) => new Promise((n, r) => {
      const s = new us();
      if (e.aborted || t?.aborted) return r(s);
      const i = () => r(s);
      t?.addEventListener("abort", i);
      const o = () => {
        t?.removeEventListener("abort", i), e.removeEventListener("abort", o), r(s);
      };
      e.addEventListener("abort", o);
    }),
    eb = async (t, e) => {
      const n = new AbortController();
      e.aborted && n.abort();
      const r = () => {
        e.removeEventListener("abort", r), n.abort();
      };
      e.addEventListener("abort", r);
      try {
        return await new Promise(s => s(t(n.signal)));
      } finally {
        e.aborted || e.removeEventListener("abort", r);
      }
    },
    tb = async (t, e, n, r) => {
      for (let s = 0; s < t - 1 && !r.aborted; s++) {
        const i = new AbortController(),
          o = () => i.abort();
        r.addEventListener("abort", o);
        try {
          return await e(s, i.signal);
        } catch (a) {
          o(), await n(s, a);
        } finally {
          r.removeEventListener("abort", o);
        }
      }
      return r.aborted ? Promise.reject(new us()) : e(t - 1, r);
    },
    nb = "Aborted by timeout";
  class rb extends Error {
    constructor() {
      super(nb);
    }
  }
  const sb = "Aborted by deadline";
  class ib extends Error {
    constructor() {
      super(sb);
    }
  }
  const ob = async (t, e) => {
    const {
        signal: n,
        delay: r,
        attempts: s,
        timeout: i,
        deadline: o,
        gap: a,
        attemptFailureHandler: c
      } = e,
      l = o && o - Date.now(),
      u = zu(s) ? s.length : s ?? (o ? 1 / 0 : 1),
      d = new AbortController(),
      h = d.signal,
      f = zu(s) ? A => s[A] : () => ({
        timeout: i,
        gap: a
      }),
      p = new ib(),
      y = new rb(),
      g = e.graceful && n,
      b = new AbortController();
    if (g) if (n.aborted) b.abort();else {
      const A = () => {
        n.removeEventListener("abort", A), h.removeEventListener("abort", A), b.abort();
      };
      n.addEventListener("abort", A), h.addEventListener("abort", A);
    }
    try {
      return await Promise.race([...(g ? [] : [Q0(n, h)]), ...Ku(l, p, h), Fu(r, h).then(() => tb(u, (A, x) => Promise.race([...Ku(f(A).timeout, y, h), eb(t, x)]), (A, x) => {
        const E = c?.(x);
        return E ? Promise.reject(E) : Fu(f(A).gap ?? 0, h);
      }, g ? b.signal : h))]);
    } finally {
      d.abort();
    }
  };
  var ds = {
      exports: {}
    },
    Vu;
  function ab() {
    if (Vu) return ds.exports;
    Vu = 1;
    var t = typeof Reflect == "object" ? Reflect : null,
      e = t && typeof t.apply == "function" ? t.apply : function (m, w, v) {
        return Function.prototype.apply.call(m, w, v);
      },
      n;
    t && typeof t.ownKeys == "function" ? n = t.ownKeys : Object.getOwnPropertySymbols ? n = function (m) {
      return Object.getOwnPropertyNames(m).concat(Object.getOwnPropertySymbols(m));
    } : n = function (m) {
      return Object.getOwnPropertyNames(m);
    };
    function r(E) {
      console && console.warn && console.warn(E);
    }
    var s = Number.isNaN || function (m) {
      return m !== m;
    };
    function i() {
      i.init.call(this);
    }
    ds.exports = i, ds.exports.once = b, i.EventEmitter = i, i.prototype._events = void 0, i.prototype._eventsCount = 0, i.prototype._maxListeners = void 0;
    var o = 10;
    function a(E) {
      if (typeof E != "function") throw new TypeError('The "listener" argument must be of type Function. Received type ' + typeof E);
    }
    Object.defineProperty(i, "defaultMaxListeners", {
      enumerable: !0,
      get: function () {
        return o;
      },
      set: function (E) {
        if (typeof E != "number" || E < 0 || s(E)) throw new RangeError('The value of "defaultMaxListeners" is out of range. It must be a non-negative number. Received ' + E + ".");
        o = E;
      }
    }), i.init = function () {
      (this._events === void 0 || this._events === Object.getPrototypeOf(this)._events) && (this._events = Object.create(null), this._eventsCount = 0), this._maxListeners = this._maxListeners || void 0;
    }, i.prototype.setMaxListeners = function (m) {
      if (typeof m != "number" || m < 0 || s(m)) throw new RangeError('The value of "n" is out of range. It must be a non-negative number. Received ' + m + ".");
      return this._maxListeners = m, this;
    };
    function c(E) {
      return E._maxListeners === void 0 ? i.defaultMaxListeners : E._maxListeners;
    }
    i.prototype.getMaxListeners = function () {
      return c(this);
    }, i.prototype.emit = function (m) {
      for (var w = [], v = 1; v < arguments.length; v++) w.push(arguments[v]);
      var _ = m === "error",
        T = this._events;
      if (T !== void 0) _ = _ && T.error === void 0;else if (!_) return !1;
      if (_) {
        var C;
        if (w.length > 0 && (C = w[0]), C instanceof Error) throw C;
        var U = new Error("Unhandled error." + (C ? " (" + C.message + ")" : ""));
        throw U.context = C, U;
      }
      var O = T[m];
      if (O === void 0) return !1;
      if (typeof O == "function") e(O, this, w);else for (var S = O.length, k = p(O, S), v = 0; v < S; ++v) e(k[v], this, w);
      return !0;
    };
    function l(E, m, w, v) {
      var _, T, C;
      if (a(w), T = E._events, T === void 0 ? (T = E._events = Object.create(null), E._eventsCount = 0) : (T.newListener !== void 0 && (E.emit("newListener", m, w.listener ? w.listener : w), T = E._events), C = T[m]), C === void 0) C = T[m] = w, ++E._eventsCount;else if (typeof C == "function" ? C = T[m] = v ? [w, C] : [C, w] : v ? C.unshift(w) : C.push(w), _ = c(E), _ > 0 && C.length > _ && !C.warned) {
        C.warned = !0;
        var U = new Error("Possible EventEmitter memory leak detected. " + C.length + " " + String(m) + " listeners added. Use emitter.setMaxListeners() to increase limit");
        U.name = "MaxListenersExceededWarning", U.emitter = E, U.type = m, U.count = C.length, r(U);
      }
      return E;
    }
    i.prototype.addListener = function (m, w) {
      return l(this, m, w, !1);
    }, i.prototype.on = i.prototype.addListener, i.prototype.prependListener = function (m, w) {
      return l(this, m, w, !0);
    };
    function u() {
      if (!this.fired) return this.target.removeListener(this.type, this.wrapFn), this.fired = !0, arguments.length === 0 ? this.listener.call(this.target) : this.listener.apply(this.target, arguments);
    }
    function d(E, m, w) {
      var v = {
          fired: !1,
          wrapFn: void 0,
          target: E,
          type: m,
          listener: w
        },
        _ = u.bind(v);
      return _.listener = w, v.wrapFn = _, _;
    }
    i.prototype.once = function (m, w) {
      return a(w), this.on(m, d(this, m, w)), this;
    }, i.prototype.prependOnceListener = function (m, w) {
      return a(w), this.prependListener(m, d(this, m, w)), this;
    }, i.prototype.removeListener = function (m, w) {
      var v, _, T, C, U;
      if (a(w), _ = this._events, _ === void 0) return this;
      if (v = _[m], v === void 0) return this;
      if (v === w || v.listener === w) --this._eventsCount === 0 ? this._events = Object.create(null) : (delete _[m], _.removeListener && this.emit("removeListener", m, v.listener || w));else if (typeof v != "function") {
        for (T = -1, C = v.length - 1; C >= 0; C--) if (v[C] === w || v[C].listener === w) {
          U = v[C].listener, T = C;
          break;
        }
        if (T < 0) return this;
        T === 0 ? v.shift() : y(v, T), v.length === 1 && (_[m] = v[0]), _.removeListener !== void 0 && this.emit("removeListener", m, U || w);
      }
      return this;
    }, i.prototype.off = i.prototype.removeListener, i.prototype.removeAllListeners = function (m) {
      var w, v, _;
      if (v = this._events, v === void 0) return this;
      if (v.removeListener === void 0) return arguments.length === 0 ? (this._events = Object.create(null), this._eventsCount = 0) : v[m] !== void 0 && (--this._eventsCount === 0 ? this._events = Object.create(null) : delete v[m]), this;
      if (arguments.length === 0) {
        var T = Object.keys(v),
          C;
        for (_ = 0; _ < T.length; ++_) C = T[_], C !== "removeListener" && this.removeAllListeners(C);
        return this.removeAllListeners("removeListener"), this._events = Object.create(null), this._eventsCount = 0, this;
      }
      if (w = v[m], typeof w == "function") this.removeListener(m, w);else if (w !== void 0) for (_ = w.length - 1; _ >= 0; _--) this.removeListener(m, w[_]);
      return this;
    };
    function h(E, m, w) {
      var v = E._events;
      if (v === void 0) return [];
      var _ = v[m];
      return _ === void 0 ? [] : typeof _ == "function" ? w ? [_.listener || _] : [_] : w ? g(_) : p(_, _.length);
    }
    i.prototype.listeners = function (m) {
      return h(this, m, !0);
    }, i.prototype.rawListeners = function (m) {
      return h(this, m, !1);
    }, i.listenerCount = function (E, m) {
      return typeof E.listenerCount == "function" ? E.listenerCount(m) : f.call(E, m);
    }, i.prototype.listenerCount = f;
    function f(E) {
      var m = this._events;
      if (m !== void 0) {
        var w = m[E];
        if (typeof w == "function") return 1;
        if (w !== void 0) return w.length;
      }
      return 0;
    }
    i.prototype.eventNames = function () {
      return this._eventsCount > 0 ? n(this._events) : [];
    };
    function p(E, m) {
      for (var w = new Array(m), v = 0; v < m; ++v) w[v] = E[v];
      return w;
    }
    function y(E, m) {
      for (; m + 1 < E.length; m++) E[m] = E[m + 1];
      E.pop();
    }
    function g(E) {
      for (var m = new Array(E.length), w = 0; w < m.length; ++w) m[w] = E[w].listener || E[w];
      return m;
    }
    function b(E, m) {
      return new Promise(function (w, v) {
        function _(C) {
          E.removeListener(m, T), v(C);
        }
        function T() {
          typeof E.removeListener == "function" && E.removeListener("error", _), w([].slice.call(arguments));
        }
        x(E, m, T, {
          once: !0
        }), m !== "error" && A(E, _, {
          once: !0
        });
      });
    }
    function A(E, m, w) {
      typeof E.on == "function" && x(E, "error", m, w);
    }
    function x(E, m, w, v) {
      if (typeof E.on == "function") v.once ? E.once(m, w) : E.on(m, w);else if (typeof E.addEventListener == "function") E.addEventListener(m, function _(T) {
        v.once && E.removeEventListener(m, _), w(T);
      });else throw new TypeError('The "emitter" argument must be of type EventEmitter. Received type ' + typeof E);
    }
    return ds.exports;
  }
  var zo = ab();
  const cb = Ba(zo);
  class ju extends zo.EventEmitter {
    listenerCount(e) {
      return super.listenerCount(e);
    }
  }
  const lb = /[\x00-\x1F\x7F]/g,
    ub = (t, e) => {
      const n = t.replace(lb, "").replace(/\s+/g, " ").trim();
      if (n.length !== 0) return n;
    },
    Hu = "10.0.1";
  `${Hu.split(".").map(t => parseInt(t, 10))[0]}`;
  const db = t => {
      if (!t || typeof t.email != "string" || typeof t.appUrl != "string" || typeof t.appName != "string" || typeof t.appIcon < "u" && typeof t.appIcon != "string") return;
      const e = ub(t.appName);
      if (e) return {
        email: t.email,
        appUrl: t.appUrl,
        appName: e,
        appIcon: t.appIcon
      };
    },
    hb = t => typeof t == "string" ? t : Hu;
  class fb {
    currentTarget;
    implementations;
    coreMode;
    implSettings;
    callPending = 0;
    beforeCallSynchronize = H0();
    constructor({
      implementations: e
    }) {
      this.implementations = e, this.currentTarget = "core-in-suite-desktop";
    }
    getTarget() {
      return this.implementations[this.currentTarget];
    }
    getTargetType() {
      return this.currentTarget;
    }
    async switchTarget(e) {
      if (this.currentTarget === e) return;
      if (!this.implSettings) throw me("Init_ManifestMissing");
      const n = this.getTargetType(),
        r = this.getTarget();
      try {
        this.currentTarget = e, await this.getTarget().init(this.implSettings), await r.dispose();
      } catch {
        this.currentTarget = n;
      }
    }
    async init(e) {
      this.coreMode = e.coreMode;
      const n = db(e.manifest);
      if (!n) throw me("Init_ManifestMissing");
      this.implSettings = {
        manifest: n,
        env: e.env,
        debug: e.debug,
        version: hb(e.version),
        enabledNetworks: e.enabledNetworks,
        requestedPermissions: e.requestedPermissions
      }, this.currentTarget = this.getInitTarget(), this.callPending = 0;
      try {
        return await this.getTarget().init(this.implSettings);
      } catch (r) {
        if (await this.handleErrorFallback(r.code)) return;
        throw r;
      }
    }
    async call(e) {
      if (!G0(e.method, $o)) return Promise.resolve(ls(me("Method_InvalidPackage", `'${e.method}' is not part of TrezorConnect public API`)));
      try {
        this.callPending === 0 && (await this.beforeCallSynchronize(async () => {
          this.callPending++, await this.handleBeforeCall();
        }));
        const n = await this.getTarget().call(e);
        return !n.success && (await this.handleErrorFallback(n.error.code)) ? await this.getTarget().call(e) : n;
      } catch (n) {
        return ls(n);
      } finally {
        this.callPending--;
      }
    }
    cancel(e) {
      return this.getTarget().cancel(e);
    }
    dispose() {
      return this.callPending = 0, this.getTarget().dispose();
    }
    getInitTarget() {
      const {
        coreMode: e
      } = this;
      return e === "suite-desktop" ? "core-in-suite-desktop" : e === "suite-web" ? "core-in-suite-web" : (e && e !== "auto" && console.warn(`Invalid coreMode: ${e}`), "core-in-suite-desktop");
    }
    async handleBeforeCall() {
      const {
        coreMode: e
      } = this;
      (e === "suite-desktop" || e === "auto" || e === void 0) && (await this.switchTarget("core-in-suite-desktop"));
    }
    async handleErrorFallback(e) {
      return this.getTargetType() === "core-in-suite-desktop" && (e === "Desktop_ConnectionMissing" || e === "Method_Unsupported") ? (await this.switchTarget("core-in-suite-web"), !0) : !1;
    }
  }
  const gb = () => $u({
    generateId: () => crypto.randomUUID()
  });
  class Fo extends ju {
    messages = gb();
    messagesQueue = [];
    isConnected = !1;
    handshakeMaxRetries = 5;
    handshakeRetryInterval = 2e3;
    handshakeFinished;
    lazyHandshake;
    logger;
    sendFn;
    channel;
    constructor({
      sendFn: e,
      channel: n,
      logger: r,
      lazyHandshake: s = !1
    }) {
      super(), this.channel = n, this.sendFn = e, this.lazyHandshake = s, this.logger = r;
    }
    init() {
      return this.handshakeFinished || (this.handshakeFinished = Ke(), this.lazyHandshake || this.handshakeWithPeer()), this.handshakeFinished.promise;
    }
    handshakeWithPeer() {
      return this.logger?.log(this.channel.here, "handshake"), ob(async () => {
        this.postMessage({
          type: "channel-handshake-request",
          data: {
            success: !0,
            payload: void 0
          }
        }, {
          usePromise: !1,
          useQueue: !1
        }), await this.handshakeFinished?.promise;
      }, {
        attempts: this.handshakeMaxRetries,
        timeout: this.handshakeRetryInterval
      }).then(() => {
        this.logger?.log(this.channel.here, "handshake confirmed"), this.messagesQueue.forEach(e => {
          e.channel = this.channel, this.sendFn(e);
        }), this.messagesQueue = [];
      }).catch(() => {
        this.handshakeFinished?.reject(new Error("handshake failed")), this.handshakeFinished = void 0;
      });
    }
    onMessage(e) {
      const n = e,
        {
          channel: r,
          id: s,
          type: i,
          ...o
        } = n;
      if (!r?.peer || r.peer !== this.channel.here || !r?.here || this.channel.peer !== r.here) return;
      if (i === "channel-handshake-request") {
        this.postMessage({
          type: "channel-handshake-confirm",
          data: {
            success: !0,
            payload: void 0
          }
        }, {
          usePromise: !1,
          useQueue: !1
        }), this.lazyHandshake && this.handshakeWithPeer();
        return;
      }
      if (i === "channel-handshake-confirm") {
        this.handshakeFinished?.resolve(void 0);
        return;
      }
      this.messages.resolve(s, {
        id: s,
        ...o
      });
      const a = this.messages.length();
      a > 5 && this.logger?.warn(`too many message promises (${a}). this feels unexpected!`), this.emit("message", n);
    }
    postMessage(e, {
      usePromise: n = !0,
      useQueue: r = !0
    } = {}) {
      if (e.channel = this.channel, !n) {
        try {
          this.sendFn(e);
        } catch {
          r && this.messagesQueue.push(e);
        }
        return;
      }
      const {
        promise: s,
        promiseId: i
      } = this.messages.create();
      e.id = i;
      try {
        this.sendFn(e);
      } catch {
        r && this.messagesQueue.push(e);
      }
      return s;
    }
    resolveMessagePromises(e) {
      this.messages.resolveAll(n => ({
        id: n,
        payload: e
      }));
    }
    clearPendingSends() {}
    abortHandshake(e) {
      this.handshakeFinished?.reject(new Error(e ?? "Handshake aborted")), this.handshakeFinished = void 0;
    }
    clear() {
      this.handshakeFinished = void 0;
    }
  }
  class pb extends Fo {
    port;
    name;
    allowSelfOrigin;
    currentId;
    onConnectListener;
    constructor({
      name: e,
      channel: n,
      logger: r,
      lazyHandshake: s,
      allowSelfOrigin: i = !1,
      currentId: o
    }) {
      super({
        channel: n,
        sendFn: a => {
          if (!this.port) throw new Error("port not assigned");
          this.port.postMessage(a);
        },
        logger: r,
        lazyHandshake: s
      }), this.name = e, this.allowSelfOrigin = i, this.currentId = o, this.connect();
    }
    connect() {
      this.onConnectListener || (this.onConnectListener = e => {
        e.name === this.name && (this.currentId?.() && this.currentId?.() !== e.sender?.tab?.id || (this.port = e, this.port.onMessage.addListener((n, {
          sender: r
        }) => {
          if (!r) {
            this.logger?.error("service-worker-window", "no sender");
            return;
          }
          const {
              origin: s
            } = r,
            i = ["https://connect.trezor.io", "https://staging-connect.trezor.io", "https://suite.corp.sldev.cz", "https://dev.suite.sldev.cz", "http://localhost:8088", "https://suite.trezor.io", "https://staging-suite.trezor.io", "http://localhost:8000"],
            o = chrome?.runtime?.id;
          o && i.push(`chrome-extension://${o}`);
          const a = chrome?.runtime?.getURL("");
          if (a && i.push(a.slice(0, -1)), !s) {
            this.logger?.error("connect-webextension/messageChannel/extensionPort/onMessage", "no origin");
            return;
          }
          if (!i.includes(s)) {
            this.logger?.error("connect-webextension/messageChannel/extensionPort/onMessage", "origin not whitelisted", s);
            return;
          }
          s === self.origin && !this.allowSelfOrigin || this.onMessage(n);
        })));
      }, chrome.runtime.onConnect.addListener(this.onConnectListener), this.isConnected = !0);
    }
    disconnect() {
      this.isConnected && (this.onConnectListener && (chrome.runtime.onConnect.removeListener(this.onConnectListener), this.onConnectListener = void 0), this.port?.disconnect(), this.clear(), this.isConnected = !1);
    }
  }
  const Wu = t => typeof t == "string" ? {
      reason: t
    } : t ?? {},
    Gu = t => {
      const {
        reason: e,
        callId: n
      } = Wu(t);
      return {
        type: Uu,
        payload: e || n ? {
          reason: e,
          callId: n
        } : null
      };
    };
  class yn extends zo.EventEmitter {
    _ws;
    static CONNECTING = 0;
    static OPEN = 1;
    static CLOSING = 2;
    static CLOSED = 3;
    constructor(e, n, r) {
      super(), this._ws = new WebSocket(e), this._ws.onclose = () => {
        this.emit("close");
      }, this._ws.onopen = () => {
        this.emit("open");
      }, this._ws.onerror = s => {
        this.emit("error", new Ve(`WsWrapper error. Ready state: ${this.readyState}`));
      }, this._ws.onmessage = s => {
        this.emit("message", s.data);
      };
    }
    close() {
      this.readyState === yn.OPEN && this._ws.close();
    }
    send(e) {
      if (this.readyState !== yn.OPEN) throw new Ve(`Connection is not open. state: ${this.readyState}`);
      this._ws.send(e);
    }
    get readyState() {
      return this._ws.readyState;
    }
  }
  const Zu = 20 * 1e3,
    mb = 50 * 1e3;
  class Ve extends Error {}
  class wb extends ju {
    options;
    messages;
    emitter = this;
    ws;
    pingTimeout;
    connectPromise;
    ping() {
      return this.sendMessage({
        type: "ping"
      });
    }
    constructor(e) {
      super(), this.options = e, this.messages = $u({
        timeout: this.options.timeout || Zu,
        onTimeout: n => this.onMessageTimeout(n)
      });
    }
    initWebsocket({
      url: e,
      timeout: n,
      headers: r,
      agent: s
    }) {
      if (typeof e != "string") throw new Ve("websocket_no_url");
      return e.startsWith("http") && (e = e.replace("http", "ws")), new yn(e, {
        timeout: n,
        headers: {
          Origin: "https://node.trezor.io",
          ...r
        },
        agent: s
      });
    }
    setPingTimeout() {
      clearTimeout(this.pingTimeout);
      const e = () => {
        if (this.isConnected()) return this.onPing().catch(() => {});
      };
      if (this.isConnected()) {
        const n = setTimeout(e, this.options.pingTimeout || mb);
        n.unref?.(), this.pingTimeout = n;
      } else this.pingTimeout = void 0;
    }
    onPing() {
      return this.ping();
    }
    onMessageTimeout(e) {
      const {
        ws: n
      } = this;
      n && (this.messages.rejectAll(new Ve("websocket_timeout")), n.close());
    }
    onError() {
      this.onClose();
    }
    async sendMessage(e, {
      timeout: n,
      onIdCreated: r
    } = {}) {
      const {
        ws: s
      } = this;
      if (!s || !this.isConnected()) throw new Ve("websocket_not_initialized");
      let i;
      if (this.options.concurrency) {
        if (i = await this.messages.createConcurrent(this.options.concurrency, n), !s || !this.isConnected()) throw this.messages.resolve(i.promiseId, void 0), new Ve("websocket_not_initialized");
      } else i = this.messages.create(n);
      r?.(i.promiseId);
      const o = {
        id: i.promiseId.toString(),
        ...e
      };
      return this.setPingTimeout(), this.options.onSending?.(e), s.send(JSON.stringify(o)), i.promise;
    }
    sendRawMessage(e) {
      const {
        ws: n
      } = this;
      if (!n || !this.isConnected()) throw new Ve("websocket_not_initialized");
      n.send(e, {
        binary: typeof e != "string"
      }), this.setPingTimeout();
    }
    onMessage(e, n) {
      try {
        const r = JSON.parse(e.toString()),
          s = Number(r.id);
        try {
          const i = n ? n(r) : r;
          i && this.messages.resolve(s, i);
        } catch (i) {
          this.messages.reject(s, i);
        }
      } catch {} finally {
        this.setPingTimeout();
      }
    }
    async connect() {
      if (this.connectPromise) return this.connectPromise;
      if (this.isConnected()) return Promise.resolve();
      this.ws?.readyState === yn.CLOSING && (await new Promise(s => this.emitter.once("disconnected", s)));
      const e = Ke();
      this.connectPromise = e.promise;
      const n = this.createWebsocket ? this.createWebsocket() : this.initWebsocket(this.options),
        r = setTimeout(() => {
          this.onClose(), e.reject(new Ve("websocket_timeout"));
          try {
            n.close();
          } catch {}
        }, this.options.connectionTimeout || this.options.timeout || Zu);
      return r.unref?.(), n.once("error", s => {
        clearTimeout(r), this.onClose(), e.reject(new Ve(s.message));
      }), n.on("open", () => {
        clearTimeout(r), this.init(), e.resolve();
      }), this.ws = n, e.promise.finally(() => {
        this.connectPromise = void 0;
      });
    }
    init() {
      const {
        ws: e
      } = this;
      if (!e || !this.isConnected()) throw Error("Websocket init cannot be called");
      e.removeAllListeners(), e.on("error", n => this.onError()), e.on("message", n => this.onMessage(n)), e.on("close", () => {
        this.emitter.emit("disconnected"), this.onClose();
      });
    }
    disconnect() {
      if (this.isConnected()) {
        const e = new Promise(n => {
          this.ws?.once("close", n);
        });
        return this.ws?.close(), e;
      }
      return Promise.resolve();
    }
    isConnected() {
      return this.ws?.readyState === yn.OPEN;
    }
    onClose() {
      clearTimeout(this.pingTimeout), this.ws?.removeAllListeners(), this.ws?.on("error", () => {}), this.messages.rejectAll(new Ve("Websocket closed unexpectedly"));
    }
    dispose() {
      this.removeAllListeners(), this.disconnect(), this.onClose();
    }
  }
  class yb {
    manifest;
    version;
    requestedPermissions;
    ws;
    localNetworkPermissionState = "unknown";
    constructor() {
      this.ws = new wb({
        url: "ws://127.0.0.1:21335/connect-ws"
      });
    }
    dispose() {
      return this.manifest = void 0, this.version = void 0, this.requestedPermissions = void 0, this.ws.dispose(), Promise.resolve(void 0);
    }
    cancel(e) {
      this.ws.sendMessage(Gu(e));
    }
    async handshake() {
      if (!this.ws) throw me("Desktop_ConnectionMissing", "No websocket connection");
      try {
        const e = await this.ws.sendMessage({
          type: Jt.HANDSHAKE,
          payload: {
            settings: {
              manifest: this.manifest,
              version: this.version,
              requestedPermissions: this.requestedPermissions
            }
          }
        }, {
          timeout: 3e3
        });
        if (!e) throw me("Desktop_ConnectionMissing", "No response");
        return e;
      } catch (e) {
        throw me("Desktop_ConnectionMissing", e.message);
      }
    }
    async init({
      manifest: e,
      version: n,
      requestedPermissions: r
    }) {
      if (typeof navigator < "u" && navigator?.permissions?.query) {
        const s = await navigator.permissions.query({
          name: "local-network-access"
        }).catch(() => {});
        s && (this.localNetworkPermissionState = s.state, s.onchange = () => {
          this.localNetworkPermissionState = s.state;
        });
      }
      if (!e.appName) throw me("Init_ManifestMissing", "Manifest is missing or manifest.appName is not set");
      return this.manifest = e, this.version = n, this.requestedPermissions = r, await this.connect();
    }
    error(e) {
      return e instanceof Ve ? this.localNetworkPermissionState === "denied" ? me("Browser_LocalNetworkPermissionMissing") : me("Desktop_ConnectionMissing", e.message) : e;
    }
    async connect() {
      try {
        await this.ws.connect();
      } catch (e) {
        throw this.error(e);
      }
    }
    async call(e) {
      try {
        this.ws.isConnected() || (await this.connect()), await this.handshake();
        const n = await this.ws.sendMessage({
          type: Du,
          payload: e
        }, {
          timeout: 0
        });
        if (!n) throw me("Desktop_ConnectionMissing", "No response");
        return n.success === !1 ? {
          success: !1,
          error: n.error
        } : {
          success: !0,
          payload: n.payload,
          device: n.device
        };
      } catch (n) {
        return {
          success: !1,
          error: F0(this.error(n))
        };
      }
    }
  }
  const hs = "#bada55",
    Ko = "#20abd8",
    Yu = "#f4a744",
    bb = {
      "@trezor/connect": `color: ${Ko}; background: #000;`,
      "@trezor/connect-web": `color: ${Ko}; background: #000;`,
      "@trezor/connect-webextension": `color: ${Ko}; background: #000;`,
      IFrame: `color: ${Yu}; background: #000;`,
      Core: `color: ${Yu}; background: #000;`,
      DeviceList: `color: ${hs}; background: #000;`,
      Device: `color: ${hs}; background: #000;`,
      DeviceCommands: `color: ${hs}; background: #000;`,
      "@trezor/transport": `color: ${hs}; background: #000;`
    },
    et = new Y0({
      colors: bb
    }),
    vb = et.initLog.bind(et);
  et.setLogWriter.bind(et), et.enableLog.bind(et), et.enableLogByPrefix.bind(et), et.getLog.bind(et);
  const Eb = () => {
      if (typeof chrome < "u" && typeof chrome.runtime?.onConnect < "u") return "webextension";
      if (typeof navigator < "u") {
        if (typeof navigator.product == "string" && navigator.product.toLowerCase() === "reactnative") return "react-native";
        if (navigator.userAgent.toLowerCase().includes(" electron/")) return "electron";
      }
      return "web";
    },
    Vo = "https://dev.suite.sldev.cz",
    Ab = `${Vo}/connect/`,
    Sb = t => {
      let e;
      try {
        e = new URL(t).pathname;
      } catch {
        e = new URL(t, Vo).pathname;
      }
      const n = e.match(/\/connect\/(.+)/);
      if (n?.[1]) return n[1].replace(/^(.+)\/(?:methods|settings)\/.*$/, "$1").replace(/\/$/, "") || void 0;
    },
    _b = (t, e) => {
      if (e === "http://localhost:8088") return "http://localhost:8000/connect-popup";
      if (t.startsWith(Ab)) {
        const n = Sb(t);
        if (n) return `${Vo}/suite-web/${n}/web/connect-popup`;
      }
      return "https://suite.trezor.io/web/connect-popup";
    };
  class Xu extends Fo {
    _windowHere;
    _listener;
    _origin;
    constructor({
      windowHere: e,
      windowPeer: n,
      channel: r,
      logger: s,
      origin: i
    }) {
      super({
        channel: r,
        sendFn: o => {
          n()?.postMessage(o, i);
        },
        logger: s
      }), this._listener = this.listener.bind(this), this._windowHere = e, this._origin = i, this.connect();
    }
    listener(e) {
      if (e.origin !== this._origin || e.origin === "null") {
        this.logger?.warn(`WindowWindowChannel: ignoring message from unexpected origin "${e.origin}", expected "${this._origin}"`);
        return;
      }
      const n = {
        ...e.data,
        success: !0,
        origin: e.origin,
        payload: e.data.payload || {},
        channel: e.data.channel || {
          peer: this.channel.here,
          here: this.channel.peer
        }
      };
      this.onMessage(n);
    }
    connect() {
      this._windowHere.addEventListener("message", this._listener), this.isConnected = !0;
    }
    disconnect() {
      this.isConnected && (this._windowHere.removeEventListener("message", this._listener), this.isConnected = !1);
    }
  }
  const jo = t => {
      if (typeof t != "string") return "unknown";
      if (t.startsWith("file://")) return "file://";
      const [e] = t.match(/^https?:\/\/[^/]+/) ?? [];
      return e ?? "unknown";
    },
    xb = 500;
  class Ju extends cb {
    channel;
    handshakePromise;
    logger;
    popupSrc;
    manifest;
    version;
    requestedPermissions;
    closeInterval;
    locked = !1;
    closedEmitted = !1;
    pendingFocusOrCreate = Promise.resolve();
    constructor({
      popupSrc: e,
      manifest: n,
      version: r,
      logger: s,
      requestedPermissions: i
    }) {
      super(), this.logger = s, this.popupSrc = e, this.manifest = n, this.version = r, this.requestedPermissions = i, this.channel = this.createChannel(jo(e)), this.handshakePromise = Ke(), this.handshakePromise.promise.catch(() => {}), this.channel.on("message", this.handleCoreMessage.bind(this));
    }
    async focusOrCreate() {
      this.pendingFocusOrCreate = this.pendingFocusOrCreate.catch(() => {}).then(() => this._focusOrCreate()), await this.pendingFocusOrCreate;
    }
    async _focusOrCreate() {
      const e = await this.isOpen();
      if (!e && this.locked && this.reset(!1), this.locked) {
        this.focusPopup();
        return;
      }
      return e && (await this.close()), this.locked = !0, this.closedEmitted = !1, this.open();
    }
    buildPopupUrl(e) {
      return e;
    }
    focusPopup() {}
    startCloseMonitoring() {
      this.closeInterval = setInterval(async () => {
        (await this.isOpen()) || this.handlePopupClosed();
      }, xb);
    }
    async handleCoreMessage(e) {
      this.logger.debug("handleCoreMessage", e), e.type === Jt.CORE_LOADED ? (this.channel.postMessage({
        type: Jt.HANDSHAKE,
        payload: {
          manifest: this.manifest,
          version: this.version,
          requestedPermissions: this.requestedPermissions
        }
      }), this.handshakePromise?.resolve()) : e.type === Jt.CLOSED && (await this.close(), this.handlePopupClosed());
    }
    handlePopupClosed() {
      this.emitClosed(), this.reset();
    }
    reset(e = !0) {
      this.locked && (this.locked = !1, this.handshakePromise?.reject(me("Method_Interrupted")), this.handshakePromise = Ke(), this.handshakePromise.promise.catch(() => {}), this.channel.abortHandshake("Popup closed"), this.channel.disconnect(), this.closeInterval && (clearInterval(this.closeInterval), this.closeInterval = void 0), this.onReset(e));
    }
    handleOpenFailure(e) {
      this.logger.error("Failed to open popup:", e);
      const n = new Error(e);
      this.channel.abortHandshake(e), this.handshakePromise?.reject(n), this.handlePopupClosed();
    }
    async close() {
      (await this.isOpen()) && (this.logger.debug("closing popup"), this.closePopup(), this.channel.clear());
    }
    emitClosed() {
      this.closedEmitted || (this.closedEmitted = !0, this.channel.resolveMessagePromises({
        success: !1,
        error: me("Method_Interrupted")
      }), this.emit(Jt.CLOSED));
    }
  }
  const qu = "trezor-connect-bootstrap",
    Ib = 1e4,
    Ho = () => document.getElementById(qu) ?? void 0,
    Tb = () => {
      const t = document.createElement("iframe");
      return t.id = qu, t.frameBorder = "0", t.width = "0px", t.height = "0px", t.style.position = "absolute", t.style.display = "none", t.style.border = "0px", t.style.width = "0px", t.style.height = "0px", t;
    },
    kb = () => {
      let t, e;
      const n = () => {
          e && (window.clearTimeout(e), e = void 0);
        },
        r = () => {
          n(), t?.reject(me("Handshake_Error", "iframe-blocked"));
        },
        s = () => {
          const o = Ho();
          if (!o) return r();
          try {
            const a = o.contentWindow?.location.origin;
            if (!a || a === "null") return r();
          } catch {}
          o.onload = null, t?.resolve();
        };
      return {
        create: o => {
          if (t) return t.promise;
          if (Ho()) return Promise.resolve();
          t = Ke();
          const c = Tb();
          return e = setTimeout(() => {
            t?.reject(me("Handshake_Error", "iframe-timeout"));
          }, Ib), c.onload = s, c.setAttribute("src", o), document.body.appendChild(c), t.promise.finally(() => {
            n();
          }).catch(l => {
            throw c.parentNode && c.parentNode.removeChild(c), t = void 0, l;
          });
        },
        get: Ho
      };
    },
    Cb = {
      ENV_NOT_SUPPORTED: "env-not-supported",
      HANDSHAKE_TIMEOUT: "handshake-timeout",
      STORAGE_ACCESS_DENIED: "storage-access-denied",
      CHANNEL_ID_MISSING: "channel-id-missing",
      ORIGIN_MISSING: "origin-missing",
      UNKNOWN: "unknown"
    };
  class Ob extends Ju {
    popupWindow;
    iframe = kb();
    channelId = W0(16);
    createChannel() {
      return new Xu({
        windowHere: window,
        windowPeer: () => this.iframe.get()?.contentWindow || void 0,
        channel: {
          here: "@trezor/connect-web",
          peer: "@trezor/connect-popup"
        },
        logger: this.logger,
        origin: jo(this.popupSrc)
      });
    }
    async open() {
      const e = this.buildPopupUrl(this.popupSrc),
        n = `connect-popup-req=${this.channelId}`,
        r = this.logger.enabled ? "&debug=1" : "",
        s = `${e}/bootstrap.html?${n}${r}`,
        i = jo(this.popupSrc),
        o = window.open("about:blank", "_blank");
      if (!o) {
        const c = me("Handshake_Error", "popup-blocked");
        return this.handleOpenFailure(c.message), Promise.reject(c);
      }
      try {
        await this.iframe.create(s);
      } catch (c) {
        return o.close(), this.handleOpenFailure(c.message), Promise.reject(c);
      }
      o.location.href = s;
      const a = new Xu({
        windowHere: window,
        windowPeer: () => this.iframe.get()?.contentWindow || void 0,
        channel: {
          here: "@trezor/connect-web",
          peer: "@trezor/connect-bootstrap-iframe"
        },
        logger: this.logger,
        origin: i
      });
      a.on("message", c => {
        c.type === "channel-handshake-error" && (o.postMessage({
          type: "channel-handshake-error",
          error: c.error
        }, i), this.handleOpenFailure(c.error), a.abortHandshake(c.error));
      });
      try {
        await a.init(), a.disconnect();
      } catch (c) {
        return this.handleOpenFailure(c.message), a.disconnect(), Object.values(Cb).includes(c.message) ? Promise.reject(me("Handshake_Error", c.message)) : Promise.reject(c);
      }
      return this.channel.isConnected || this.channel.connect(), Promise.resolve();
    }
    focusPopup() {
      this.popupWindow?.focus();
    }
    closePopup() {
      this.popupWindow?.close(), this.popupWindow = void 0;
    }
    isOpen() {
      return Promise.resolve(this.popupWindow !== void 0);
    }
    onReset() {}
  }
  class Wo extends Fo {
    currentId;
    allowedOrigin;
    messageListener;
    sendChain = Promise.resolve();
    static SEND_SETTLE_MS = 100;
    constructor({
      channel: e,
      logger: n,
      currentId: r,
      allowedOrigin: s
    }) {
      super({
        channel: e,
        sendFn: i => {
          this.sendChain = this.sendChain.catch(() => {}).then(() => this.doSend(i)).then(() => X0(Wo.SEND_SETTLE_MS));
        },
        logger: n
      }), this.currentId = r, this.allowedOrigin = s;
    }
    async doSend(e) {
      try {
        const n = await this.currentId?.();
        if (this.logger?.debug("CHANNEL sending to tab:", n, "message:", e), !n) throw this.logger?.error("CHANNEL: No tab ID available, cannot send message"), new Error("No tab ID available");
        e.id || this.logger?.warn("CHANNEL: Message without ID, this might cause issues with response handling", e);
        const r = await Promise.race([new Promise((o, a) => {
          chrome.tabs.get(n, c => {
            chrome.runtime.lastError ? (this.logger?.error("CHANNEL: Error getting tab:", chrome.runtime.lastError), a(chrome.runtime.lastError)) : o(c);
          });
        }), new Promise((o, a) => setTimeout(() => a(new Error("chrome.tabs.get timeout after 5s")), 5e3))]);
        if (!r?.url) throw new Error("Trezor suite tab URL not available, the manifest must declare host_permissions matching the popup origin");
        const s = new URL(r.url),
          i = encodeURIComponent(JSON.stringify(e));
        s.hash = `#extension-id=${chrome.runtime.id}&message=${i}`, chrome.tabs.update(n, {
          url: s.toString()
        });
      } catch (n) {
        throw this.logger?.error("CHANNEL: Error sending message via tab update:", n), n;
      }
    }
    clearPendingSends() {
      this.sendChain = Promise.resolve();
    }
    connect() {
      if (this.messageListener) {
        this.logger?.debug("CHANNEL: Listener already registered, skipping");
        return;
      }
      this.logger?.debug("CHANNEL: connect called, setting up onMessageExternal listener"), this.messageListener = (e, n, r) => {
        if (this.logger?.debug("CHANNEL: onMessageExternal fired:", {
          message: e,
          sender: n
        }), !n.tab) return this.logger?.warn("CHANNEL: Received message not from a tab, ignoring", n), !1;
        if (this.allowedOrigin) {
          if (!n.tab.url) return this.logger?.warn(`CHANNEL: Missing sender tab URL while allowed origin is configured (allowed=${this.allowedOrigin}). Ignoring.`), !1;
          let s, i;
          try {
            s = new URL(n.tab.url).origin, i = new URL(this.allowedOrigin).origin;
          } catch {
            return this.logger?.warn(`CHANNEL: Could not parse sender or allowed origin (sender=${n.tab.url}, allowed=${this.allowedOrigin}). Ignoring.`), !1;
          }
          if (s !== i) return this.logger?.warn(`CHANNEL: Sender origin mismatch — expected ${i}, got ${s}. Ignoring.`), !1;
        }
        if (!e.channel) return this.logger?.warn("CHANNEL: Received message without channel info, ignoring"), r({
          error: "Missing channel info"
        }), !1;
        this.logger?.debug("CHANNEL: Processing message through onMessage"), this.onMessage(e);
      }, chrome.runtime.onMessageExternal.addListener(this.messageListener), this.isConnected = !0, this.logger?.debug("CHANNEL: Listener registered successfully");
    }
    disconnect() {
      this.isConnected && (this.messageListener && (chrome.runtime.onMessageExternal.removeListener(this.messageListener), this.messageListener = void 0), this.clear(), this.isConnected = !1);
    }
  }
  class Rb extends Ju {
    popupWindow;
    popupWindowPromise = Ke();
    extensionTabId = 0;
    buildPopupUrl(e) {
      if (typeof chrome < "u" && chrome.runtime?.id) {
        const n = new URLSearchParams();
        return n.set("extension-id", chrome.runtime.id), e + "#" + n.toString();
      }
      return e;
    }
    checkIfTabExists(e) {
      return new Promise(n => {
        chrome.tabs.get(e, () => {
          n(!chrome.runtime.lastError);
        });
      });
    }
    logChromeError(e, n) {
      n && this.logger.error(`Chrome ${e} error:`, n);
    }
    createChannel(e) {
      return new Wo({
        channel: {
          here: "@trezor/connect-webextension-externally-connectable",
          peer: "@trezor/suite-web"
        },
        currentId: () => this.popupWindowPromise?.promise.then(n => n.id),
        logger: this.logger,
        allowedOrigin: e
      });
    }
    open() {
      this.popupWindowPromise = Ke(), this.popupWindowPromise.promise.catch(() => {});
      const e = this.buildPopupUrl(this.popupSrc);
      return chrome.windows.getCurrent(n => {
        this.logger.debug("opening popup. currentWindow type:", n.type), n.type !== "normal" ? this.openPopupInNewWindow(e) : this.openPopupInNewTab(e);
      }), this.channel.isConnected || (this.channel.connect(), this.channel.init().catch(n => {
        this.logger.error("Channel handshake failed:", n);
      })), Promise.resolve();
    }
    openPopupInNewWindow(e) {
      chrome.windows.create({
        url: e
      }, n => {
        if (!n) {
          this.popupWindowPromise?.reject(new Error("Failed to create popup window")), this.handleOpenFailure("Failed to create popup window");
          return;
        }
        chrome.tabs.query({
          windowId: n.id,
          active: !0
        }, r => {
          const s = r[0];
          this.onPopupTabResolved(s);
        });
      });
    }
    openPopupInNewTab(e) {
      chrome.tabs.query({
        currentWindow: !0,
        active: !0
      }, n => {
        if (!n[0]?.id) {
          this.popupWindowPromise?.reject(new Error("No active tab found")), this.handleOpenFailure("No active tab found");
          return;
        }
        this.extensionTabId = n[0].id, chrome.tabs.create({
          url: e,
          index: n[0].index + 1
        }, r => this.onPopupTabResolved(r));
      });
    }
    onPopupTabResolved(e) {
      this.popupWindow = e, this.logger.debug("popup tab resolved:", e.id), this.popupWindowPromise?.resolve(e), this.startCloseMonitoring();
    }
    focusPopup() {
      this.popupWindow?.id && chrome.tabs.update(this.popupWindow.id, {
        active: !0
      });
    }
    closePopup() {
      const e = this.popupWindow?.id;
      e && (chrome.tabs.remove(e, () => {
        this.logChromeError("close", chrome.runtime.lastError);
      }), this.popupWindow = void 0);
    }
    isOpen() {
      return this.popupWindow?.id ? this.checkIfTabExists(this.popupWindow.id) : Promise.resolve(!1);
    }
    onReset(e = !0) {
      !e || !this.extensionTabId || (this.logger.debug("Focusing back to extension tab:", this.extensionTabId), chrome.tabs.update(this.extensionTabId, {
        active: !0
      }, () => {
        this.logChromeError("focus", chrome.runtime.lastError);
      }), this.extensionTabId = 0);
    }
  }
  class Nb {
    _popupManager;
    logger;
    constructor() {
      this.logger = vb("@trezor/connect-web");
    }
    dispose() {
      return Promise.resolve(void 0);
    }
    cancel(e) {
      const {
        reason: n,
        callId: r
      } = Wu(e);
      this.logger.debug("cancel", n, r), this._popupManager?.channel?.clearPendingSends(), this._popupManager?.channel?.postMessage(Gu(e), {
        usePromise: !1
      });
    }
    init({
      env: e,
      manifest: n,
      version: r,
      debug: s,
      requestedPermissions: i
    }) {
      if (this.logger.enabled = !!s, !this._popupManager) {
        const o = e ?? Eb(),
          a = {
            manifest: n,
            version: r,
            requestedPermissions: i,
            popupSrc: this.getSuiteUrl(),
            logger: this.logger
          };
        switch (o) {
          case "webextension":
            this._popupManager = new Rb(a);
            break;
          case "web":
            this._popupManager = new Ob(a);
            break;
          default:
            this.logger.error("Unsupported environment for connect-web:", o);
            break;
        }
      }
      return this.logger.debug("initiated"), Promise.resolve();
    }
    getSuiteUrl() {
      return typeof __SUITE_WEB_URL__ < "u" && __SUITE_WEB_URL__ ? `${__SUITE_WEB_URL__}/connect-popup` : typeof window < "u" ? _b(window.location.href, window.location.origin) : "https://suite.trezor.io/web/connect-popup";
    }
    async call(e) {
      if (this.logger.debug("call", e), !this._popupManager) return ls(me("Init_NotInitialized"));
      try {
        this.logger.debug("call - awaiting popupManger.focusOrCreate()"), await this._popupManager.focusOrCreate(), this.logger.debug("call - popupManager.request() resolved"), await this._popupManager.channel.init(), this.logger.debug("call - popupManager.channel.init() resolved"), await this._popupManager.handshakePromise?.promise, this.logger.debug("call - sending iframe.call");
        const n = await this._popupManager.channel.postMessage({
          type: Du,
          payload: e
        });
        if (this.logger.debug("call: response: ", n), !n?.payload) throw me("Method_NoResponse");
        if (n.payload.error?.code) throw n.payload.error;
        return {
          success: n.payload.success,
          payload: n.payload.payload,
          device: n.payload.device
        };
      } catch (n) {
        return this.logger.error("call: error", n), ls(n);
      }
    }
  }
  const Qu = new fb({
      implementations: {
        "core-in-suite-desktop": new yb(),
        "core-in-suite-web": new Nb()
      }
    }),
    Rt = V0(Qu);
  (() => {
    const t = new pb({
      name: "trezor-connect-proxy",
      channel: {
        here: "@trezor/connect-service-worker-proxy",
        peer: "@trezor/connect-foreground-proxy"
      },
      lazyHandshake: !0,
      allowSelfOrigin: !0
    });
    let e;
    t.init(), t.on("message", n => {
      const {
        id: r,
        payload: s,
        type: i
      } = n;
      if (i === Jt.CLOSED) {
        Rt.cancel({
          reason: s?.error,
          callId: s?.callId
        });
        return;
      }
      if (i === Uu) {
        Rt.cancel({
          reason: s?.reason,
          callId: s?.callId
        });
        return;
      }
      if (!s) return;
      const {
        method: o,
        settings: a
      } = s;
      if (i === Jt.INIT) {
        e = a;
        return;
      }
      Qu.init({
        env: "webextension",
        ...e
      }).then(() => Rt[o](s).then(c => {
        t.postMessage({
          ...c,
          id: r
        }, {
          usePromise: !1
        });
      })).catch(c => {
        t.postMessage({
          success: !1,
          payload: {
            error: c?.message ?? String(c)
          },
          id: r
        }, {
          usePromise: !1
        });
      });
    });
  })();
  class ed extends Error {
    name = "TrezorOcmsUnsupportedError";
    constructor() {
      super("Off-chain message signing requires Trezor firmware 2.12.4 or later. Please update your device in Trezor Suite.");
    }
    static is(e) {
      return e instanceof Error && e.name === "TrezorOcmsUnsupportedError";
    }
  }
  class Go {
    static #e;
    static init() {
      return this.#e ??= Rt.init({
        debug: !1,
        env: "webextension",
        coreMode: "auto",
        manifest: {
          email: "contact@jup.ag",
          appName: "Meridia Wallet",
          appUrl: "https://jup.ag"
        }
      }).catch(e => {
        throw this.#e = void 0, e;
      });
    }
    static getDerivationPath(e) {
      switch (e.type) {
        case "root":
          return "m/44'/501'";
        case "current":
          return `m/44'/501'/${e.index}'/0'`;
        case "legacy":
          return `m/44'/501'/${e.index}'`;
        case "bip32":
        case "ledger-live":
          return `m/44'/501'/${e.index}'/0/0`;
        case "backpack-legacy":
          return `m/44'/501'/0'/0/${e.index}`;
        case "custom":
          return e.path;
      }
    }
    static async getAddresses(e) {
      await this.init();
      const n = "indices" in e ? await Rt.solanaGetAddress({
        bundle: [...e.indices.map(r => ({
          path: this.getDerivationPath({
            type: "current",
            index: r
          }),
          showOnTrezor: !1
        })), ...e.indices.map(r => ({
          path: this.getDerivationPath({
            type: "legacy",
            index: r
          }),
          showOnTrezor: !1
        })), {
          path: this.getDerivationPath({
            type: "root"
          }),
          showOnTrezor: !1
        }]
      }) : await Rt.solanaGetAddress({
        bundle: [{
          path: e.path,
          showOnTrezor: !1
        }]
      });
      if (!n.success) throw new Error(n.error.message);
      return n.payload.map(r => ({
        address: bt(r.address),
        path: r.serializedPath
      }));
    }
    static async signTransaction({
      signerAddress: e,
      path: n,
      transaction: r
    }) {
      const s = es.validate(r, e);
      Tu([s], "trezor");
      const {
        messageBytes: i,
        signatures: o
      } = s;
      await this.init();
      const a = await Rt.solanaSignTransaction({
        path: n,
        serializedTx: Encoding.marshalHex(i.slice())
      });
      if (!a.success) throw new Error(a.error.message);
      const c = Encoding.unmarshalHex(a.payload.signature);
      if (c.length !== 64 || !Ht.verify(c, new Uint8Array(i), Encoding.unmarshalBase58(e))) throw new Error("The connected Trezor does not match the requested account");
      const l = Lu.marshalTransaction(i, {
        ...o,
        [e]: c
      });
      return {
        signature: Encoding.marshalBase64(l)
      };
    }
    static async signOffchainMessage({
      signerAddress: e,
      path: n,
      message: r,
      additionalRequiredSigners: s
    }) {
      const i = [e, ...s.map(h => bt(Encoding.marshalBase58(Encoding.unmarshalBase64(h))))],
        o = ki({
          version: 1,
          content: r,
          requiredSignatories: i.map(h => ({
            address: h
          }))
        }),
        a = new Uint8Array(o.content);
      await this.init();
      const c = await Rt.solanaSignMessage({
        path: n,
        message: r,
        signers: i
      });
      if (!c.success) throw c.error.code === "Device_FwException" && c.error.message === "ui-event_firmware_old" ? new ed() : new Error(c.error.message);
      const {
        signature: l,
        signedData: u
      } = c.payload;
      if (u !== void 0 && !zi(Encoding.unmarshalHex(u), a)) throw new Error("Trezor returned an unexpected off-chain message");
      const d = Encoding.unmarshalHex(l);
      if (d.length !== 64 || !Ht.verify(d, a, Encoding.unmarshalBase58(e))) throw new Error("The connected Trezor does not match the requested account");
      return {
        signature: Encoding.marshalBase64(d)
      };
    }
  }
  const fs = globalThis || void 0 || self;
  var Mb = typeof fs == "object" && fs && fs.Object === Object && fs,
    Pb = typeof self == "object" && self && self.Object === Object && self,
    Bb = Mb || Pb || Function("return this")(),
    gs = Bb.Symbol,
    td = Object.prototype,
    Lb = td.hasOwnProperty,
    Db = td.toString,
    Kn = gs ? gs.toStringTag : void 0;
  function Ub(t) {
    var e = Lb.call(t, Kn),
      n = t[Kn];
    try {
      t[Kn] = void 0;
      var r = !0;
    } catch {}
    var s = Db.call(t);
    return r && (e ? t[Kn] = n : delete t[Kn]), s;
  }
  var $b = Object.prototype,
    zb = $b.toString;
  function Fb(t) {
    return zb.call(t);
  }
  var Kb = "[object Null]",
    Vb = "[object Undefined]",
    nd = gs ? gs.toStringTag : void 0;
  function jb(t) {
    return t == null ? t === void 0 ? Vb : Kb : nd && nd in Object(t) ? Ub(t) : Fb(t);
  }
  function Hb(t) {
    return t != null && typeof t == "object";
  }
  var Wb = "[object Symbol]";
  function Gb(t) {
    return typeof t == "symbol" || Hb(t) && jb(t) == Wb;
  }
  var Zb = /\s/;
  function Yb(t) {
    for (var e = t.length; e-- && Zb.test(t.charAt(e)););
    return e;
  }
  var Xb = /^\s+/;
  function Jb(t) {
    return t && t.slice(0, Yb(t) + 1).replace(Xb, "");
  }
  function rd(t) {
    var e = typeof t;
    return t != null && (e == "object" || e == "function");
  }
  var sd = NaN,
    qb = /^[-+]0x[0-9a-f]+$/i,
    Qb = /^0b[01]+$/i,
    ev = /^0o[0-7]+$/i,
    tv = parseInt;
  function nv(t) {
    if (typeof t == "number") return t;
    if (Gb(t)) return sd;
    if (rd(t)) {
      var e = typeof t.valueOf == "function" ? t.valueOf() : t;
      t = rd(e) ? e + "" : e;
    }
    if (typeof t != "string") return t === 0 ? t : +t;
    t = Jb(t);
    var n = Qb.test(t);
    return n || ev.test(t) ? tv(t.slice(2), n ? 2 : 8) : qb.test(t) ? sd : +t;
  }
  var rv = 1 / 0,
    sv = 17976931348623157e292;
  function iv(t) {
    if (!t) return t === 0 ? t : 0;
    if (t = nv(t), t === rv || t === -1 / 0) {
      var e = t < 0 ? -1 : 1;
      return e * sv;
    }
    return t === t ? t : 0;
  }
  function ov(t) {
    var e = iv(t),
      n = e % 1;
    return e === e ? n ? e - n : e : 0;
  }
  function av(t, e, n) {
    var r = -1,
      s = t.length;
    e < 0 && (e = -e > s ? 0 : s + e), n = n > s ? s : n, n < 0 && (n += s), s = e > n ? 0 : n - e >>> 0, e >>>= 0;
    for (var i = Array(s); ++r < s;) i[r] = t[r + e];
    return i;
  }
  var cv = Math.ceil,
    lv = Math.max;
  function uv(t, e, n) {
    e === void 0 ? e = 1 : e = lv(ov(e), 0);
    var r = t == null ? 0 : t.length;
    if (!r || e < 1) return [];
    for (var s = 0, i = 0, o = Array(cv(r / e)); s < r;) o[i++] = av(t, s, s += e);
    return o;
  }
  const dv = 15 * 60 * 1e3,
    id = /^[A-Za-z0-9][A-Za-z0-9.-]{0,15}$/;
  function hv(t) {
    const e = t?.variants;
    if (e !== void 0 && (!Array.isArray(e) || e.some(n => typeof n?.mint != "string"))) throw new Error("Invalid rwa response");
  }
  const fv = ["Severe", "High", "Medium", "Low"];
  function gv(t) {
    if (typeof t != "object" || t === null || !("risk" in t) || !fv.some(e => e === t.risk)) throw new Error("Invalid chainalysis response");
  }
  class Vn {
    static #e = "_datapi";
    static async search(e, n = {}) {
      return Pe.get(`${this.#e}/v1/assets/search`, {
        searchParams: e,
        throwHttpErrors: n.throwHttpErrors ?? !1,
        retry: n.retry
      }).json();
    }
    static async getChart(e, n) {
      const {
        mint: r,
        ...s
      } = e;
      return Pe.get(`${this.#e}/v2/charts/${r}`, {
        searchParams: s,
        throwHttpErrors: !1,
        signal: n
      }).json();
    }
    static async getDescription(e) {
      return Pe.get(`${this.#e}/v1/assets/${e}/description`).json();
    }
    static async getPnl(e) {
      return Pe.get(`${this.#e}/v1/pnl?addresses=${e.addresses.join(",")}&assetIds=${e.assetIds.join(",")}`).json();
    }
    static async getTopCategoryAssets(e, n, r) {
      return Pe.get(`${this.#e}/v1/assets/${e}/${n}`, {
        searchParams: r,
        throwHttpErrors: !1
      }).json();
    }
    static async getGlobalSearch(e) {
      return Pe.get(`${this.#e}/v2/search`, {
        searchParams: e,
        throwHttpErrors: !1
      }).json();
    }
    static async resolveDomain(e) {
      return Pe.get(`${this.#e}/v1/domains/resolve`, {
        searchParams: {
          domain: e
        }
      }).json();
    }
    static async getShield(e) {
      return Pe.get(`${this.#e}/v1/shield`, {
        searchParams: {
          mints: e.join(","),
          isJupiter: !0
        }
      }).json();
    }
    static async getRwa(e) {
      if (!id.test(e)) throw new Error("invalid rwa symbol");
      const n = await Pe.get(`${this.#e}/v1/rwas/${encodeURIComponent(e)}`).json();
      return hv(n), n;
    }
    static async getChainalysisRisk(e) {
      const n = await Pe.get(`${this.#e}/v1/chainalysis/${e}`, {
        timeout: 5e3,
        retry: 0
      }).json();
      return gv(n), n;
    }
  }
  const pv = 30 * 60 * 1e3,
    mv = 5 * 60 * 1e3,
    wv = 60 * 1e3,
    yv = 64;
  class AddressScreening {
    static #e = new fe();
    static #t = ExtensionStorage.defineItem("session:chainalysis_verdicts", {
      fallback: {}
    });
    static #n = new Map();
    static #r = new Map();
    static async screen(e) {
      for (const n of uv(e, yv)) {
        const r = await this.getVerdicts(),
          s = n.find(c => Object.hasOwn(r, c) && r[c].flagged);
        if (s) return s;
        const i = n.filter(c => !Object.hasOwn(r, c)),
          o = await Promise.all(i.map(c => this.isFlagged(c))),
          a = i.find((c, l) => o[l] === !0);
        if (a) return a;
      }
      return null;
    }
    static isFlagged(e) {
      const n = this.#n.get(e);
      if (n) return n;
      if (Date.now() - (this.#r.get(e) ?? 0) < wv) return Promise.resolve(null);
      const r = this.fetchVerdict(e).then(async s => (s !== null && (await this.cacheVerdict(e, s)), s)).finally(() => this.#n.delete(e));
      return this.#n.set(e, r), r;
    }
    static async fetchVerdict(e) {
      try {
        const {
          risk: n
        } = await Vn.getChainalysisRisk(e);
        return n === "High" || n === "Severe";
      } catch (n) {
        return console.error("Chainalysis screening failed for", e, n), this.#r.set(e, Date.now()), null;
      }
    }
    static async cacheVerdict(e, n) {
      try {
        await this.#e.runExclusive(async () => {
          const r = Date.now(),
            s = this.unexpired(await this.#t.getValue(), r);
          await this.#t.setValue({
            ...s,
            [e]: {
              flagged: n,
              checkedAt: r
            }
          });
        });
      } catch (r) {
        console.error("Failed to cache the Chainalysis verdict for", e, r);
      }
    }
    static async getVerdicts() {
      try {
        return this.unexpired(await this.#t.getValue(), Date.now());
      } catch (e) {
        return console.error("Failed to read cached Chainalysis verdicts", e), {};
      }
    }
    static unexpired(e, n) {
      return Object.fromEntries(Object.entries(e).filter(([, {
        flagged: r,
        checkedAt: s
      }]) => n - s < (r ? pv : mv)));
    }
  }
  const bv = "So11111111111111111111111111111111111111112";
  class vv {
    static async isWithinLimit(e, n, r) {
      let s = 0;
      for (const i of e) {
        let o;
        try {
          o = await WalletApi.simulateTransaction({
            tx: i,
            accounts: n
          });
        } catch (h) {
          return console.error("Auto-approve limit guard: simulate failed", h), !1;
        }
        if (!("status" in o) || o.status !== "success") return !1;
        const c = (o.balanceChanges[n] ?? []).filter(h => h.amount < 0);
        if (c.some(h => h.value === 0)) return !1;
        const l = c.reduce((h, f) => h + f.value, 0),
          u = c.some(h => h.id === bv),
          d = o.networkFee.payer === n && !u ? o.networkFee.value : 0;
        s += l + d;
      }
      return s <= r;
    }
  }
  function Ev(t) {
    throw new Error(`unhandled variant: ${JSON.stringify(t)}`);
  }
  var Zo = 20,
    od = 8192,
    Yo = {
      PAGE_VIEW: "page.view",
      PAGE_LEAVE: "page.leave",
      FEATURE_FLAG_EXPOSURE: "feature_flag.exposure"
    },
    ad = {
      name: "metrics-sdk",
      version: "1.1.1"
    },
    Av = Object.defineProperty,
    Sv = (t, e) => {
      for (var n in e) Av(t, n, {
        get: e[n],
        enumerable: !0
      });
    };
  function $e(t, e, n) {
    function r(a, c) {
      if (a._zod || Object.defineProperty(a, "_zod", {
        value: {
          def: c,
          constr: o,
          traits: new Set()
        },
        enumerable: !1
      }), a._zod.traits.has(t)) return;
      a._zod.traits.add(t), e(a, c);
      const l = o.prototype,
        u = Object.keys(l);
      for (let d = 0; d < u.length; d++) {
        const h = u[d];
        h in a || (a[h] = l[h].bind(a));
      }
    }
    const s = n?.Parent ?? Object;
    class i extends s {}
    Object.defineProperty(i, "name", {
      value: t
    });
    function o(a) {
      var c;
      const l = n?.Parent ? new i() : this;
      r(l, a), (c = l._zod).deferred ?? (c.deferred = []);
      for (const u of l._zod.deferred) u();
      return l;
    }
    return Object.defineProperty(o, "init", {
      value: r
    }), Object.defineProperty(o, Symbol.hasInstance, {
      value: a => n?.Parent && a instanceof n.Parent ? !0 : a?._zod?.traits?.has(t)
    }), Object.defineProperty(o, "name", {
      value: t
    }), o;
  }
  class jn extends Error {
    constructor() {
      super("Encountered Promise during synchronous parse. Use .parseAsync() instead.");
    }
  }
  const _v = {};
  function ps(t) {
    return _v;
  }
  function xv(t, e) {
    return typeof e == "bigint" ? e.toString() : e;
  }
  function Iv(t) {
    return {
      get value() {
        {
          const e = t();
          return Object.defineProperty(this, "value", {
            value: e
          }), e;
        }
      }
    };
  }
  function Tv(t) {
    const e = t.startsWith("^") ? 1 : 0,
      n = t.endsWith("$") ? t.length - 1 : t.length;
    return t.slice(e, n);
  }
  const cd = Symbol("evaluating");
  function qt(t, e, n) {
    let r;
    Object.defineProperty(t, e, {
      get() {
        if (r !== cd) return r === void 0 && (r = cd, r = n()), r;
      },
      set(s) {
        Object.defineProperty(t, e, {
          value: s
        });
      },
      configurable: !0
    });
  }
  const ld = "captureStackTrace" in Error ? Error.captureStackTrace : (...t) => {};
  function kv(t) {
    return typeof t == "object" && t !== null && !Array.isArray(t);
  }
  function Cv(t, e, n) {
    const r = new t._zod.constr(e ?? t._zod.def);
    return (!e || n?.parent) && (r._zod.parent = t), r;
  }
  function Xo(t) {
    return {};
  }
  function Ov(t) {
    return Object.keys(t).filter(e => t[e]._zod.optin === "optional" && t[e]._zod.optout === "optional");
  }
  function ms(t, e = 0) {
    if (t.aborted === !0) return !0;
    for (let n = e; n < t.issues.length; n++) if (t.issues[n]?.continue !== !0) return !0;
    return !1;
  }
  function Rv(t, e) {
    return e.map(n => {
      var r;
      return (r = n).path ?? (r.path = []), n.path.unshift(t), n;
    });
  }
  function ws(t) {
    return typeof t == "string" ? t : t?.message;
  }
  function ys(t, e, n) {
    const r = {
      ...t,
      path: t.path ?? []
    };
    if (!t.message) {
      const s = ws(t.inst?._zod.def?.error?.(t)) ?? ws(e?.error?.(t)) ?? ws(n.customError?.(t)) ?? ws(n.localeError?.(t)) ?? "Invalid input";
      r.message = s;
    }
    return delete r.inst, delete r.continue, e?.reportInput || delete r.input, r;
  }
  const ud = (t, e) => {
      t.name = "$ZodError", Object.defineProperty(t, "_zod", {
        value: t._zod,
        enumerable: !1
      }), Object.defineProperty(t, "issues", {
        value: e,
        enumerable: !1
      }), t.message = JSON.stringify(e, xv, 2), Object.defineProperty(t, "toString", {
        value: () => t.message,
        enumerable: !1
      });
    },
    Nv = $e("$ZodError", ud),
    bs = $e("$ZodError", ud, {
      Parent: Error
    }),
    Mv = (t => (e, n, r, s) => {
      const i = r ? Object.assign(r, {
          async: !1
        }) : {
          async: !1
        },
        o = e._zod.run({
          value: n,
          issues: []
        }, i);
      if (o instanceof Promise) throw new jn();
      if (o.issues.length) {
        const a = new (s?.Err ?? t)(o.issues.map(c => ys(c, i, ps())));
        throw ld(a, s?.callee), a;
      }
      return o.value;
    })(bs),
    Pv = (t => async (e, n, r, s) => {
      const i = r ? Object.assign(r, {
        async: !0
      }) : {
        async: !0
      };
      let o = e._zod.run({
        value: n,
        issues: []
      }, i);
      if (o instanceof Promise && (o = await o), o.issues.length) {
        const a = new (s?.Err ?? t)(o.issues.map(c => ys(c, i, ps())));
        throw ld(a, s?.callee), a;
      }
      return o.value;
    })(bs),
    dd = (t => (e, n, r) => {
      const s = r ? {
          ...r,
          async: !1
        } : {
          async: !1
        },
        i = e._zod.run({
          value: n,
          issues: []
        }, s);
      if (i instanceof Promise) throw new jn();
      return i.issues.length ? {
        success: !1,
        error: new (t ?? Nv)(i.issues.map(o => ys(o, s, ps())))
      } : {
        success: !0,
        data: i.value
      };
    })(bs),
    hd = (t => async (e, n, r) => {
      const s = r ? Object.assign(r, {
        async: !0
      }) : {
        async: !0
      };
      let i = e._zod.run({
        value: n,
        issues: []
      }, s);
      return i instanceof Promise && (i = await i), i.issues.length ? {
        success: !1,
        error: new t(i.issues.map(o => ys(o, s, ps())))
      } : {
        success: !0,
        data: i.value
      };
    })(bs),
    Bv = t => {
      const e = t ? `[\\s\\S]{${t?.minimum ?? 0},${t?.maximum ?? ""}}` : "[\\s\\S]*";
      return new RegExp(`^${e}$`);
    },
    Lv = /^-?\d+(?:\.\d+)?$/,
    Dv = {
      major: 4,
      minor: 3,
      patch: 6
    },
    Hn = $e("$ZodType", (t, e) => {
      var n;
      t ?? (t = {}), t._zod.def = e, t._zod.bag = t._zod.bag || {}, t._zod.version = Dv;
      const r = [...(t._zod.def.checks ?? [])];
      t._zod.traits.has("$ZodCheck") && r.unshift(t);
      for (const s of r) for (const i of s._zod.onattach) i(t);
      if (r.length === 0) (n = t._zod).deferred ?? (n.deferred = []), t._zod.deferred?.push(() => {
        t._zod.run = t._zod.parse;
      });else {
        const s = (o, a, c) => {
            let l = ms(o),
              u;
            for (const d of a) {
              if (d._zod.def.when) {
                if (!d._zod.def.when(o)) continue;
              } else if (l) continue;
              const h = o.issues.length,
                f = d._zod.check(o);
              if (f instanceof Promise && c?.async === !1) throw new jn();
              if (u || f instanceof Promise) u = (u ?? Promise.resolve()).then(async () => {
                await f, o.issues.length !== h && (l || (l = ms(o, h)));
              });else {
                if (o.issues.length === h) continue;
                l || (l = ms(o, h));
              }
            }
            return u ? u.then(() => o) : o;
          },
          i = (o, a, c) => {
            if (ms(o)) return o.aborted = !0, o;
            const l = s(a, r, c);
            if (l instanceof Promise) {
              if (c.async === !1) throw new jn();
              return l.then(u => t._zod.parse(u, c));
            }
            return t._zod.parse(l, c);
          };
        t._zod.run = (o, a) => {
          if (a.skipChecks) return t._zod.parse(o, a);
          if (a.direction === "backward") {
            const l = t._zod.parse({
              value: o.value,
              issues: []
            }, {
              ...a,
              skipChecks: !0
            });
            return l instanceof Promise ? l.then(u => i(u, o, a)) : i(l, o, a);
          }
          const c = t._zod.parse(o, a);
          if (c instanceof Promise) {
            if (a.async === !1) throw new jn();
            return c.then(l => s(l, r, a));
          }
          return s(c, r, a);
        };
      }
      qt(t, "~standard", () => ({
        validate: s => {
          try {
            const i = dd(t, s);
            return i.success ? {
              value: i.data
            } : {
              issues: i.error?.issues
            };
          } catch {
            return hd(t, s).then(o => o.success ? {
              value: o.data
            } : {
              issues: o.error?.issues
            });
          }
        },
        vendor: "zod",
        version: 1
      }));
    }),
    Uv = $e("$ZodString", (t, e) => {
      Hn.init(t, e), t._zod.pattern = [...(t?._zod.bag?.patterns ?? [])].pop() ?? Bv(t._zod.bag), t._zod.parse = (n, r) => {
        if (e.coerce) try {
          n.value = String(n.value);
        } catch {}
        return typeof n.value == "string" || n.issues.push({
          expected: "string",
          code: "invalid_type",
          input: n.value,
          inst: t
        }), n;
      };
    }),
    $v = $e("$ZodNumber", (t, e) => {
      Hn.init(t, e), t._zod.pattern = t._zod.bag.pattern ?? Lv, t._zod.parse = (n, r) => {
        if (e.coerce) try {
          n.value = Number(n.value);
        } catch {}
        const s = n.value;
        if (typeof s == "number" && !Number.isNaN(s) && Number.isFinite(s)) return n;
        const i = typeof s == "number" ? Number.isNaN(s) ? "NaN" : Number.isFinite(s) ? void 0 : "Infinity" : void 0;
        return n.issues.push({
          expected: "number",
          code: "invalid_type",
          input: s,
          inst: t,
          ...(i ? {
            received: i
          } : {})
        }), n;
      };
    });
  function vs(t, e, n, r, s) {
    if (t.issues.length) {
      if (s && !(n in r)) return;
      e.issues.push(...Rv(n, t.issues));
    }
    t.value === void 0 ? n in r && (e.value[n] = void 0) : e.value[n] = t.value;
  }
  function zv(t) {
    const e = Object.keys(t.shape);
    for (const r of e) if (!t.shape?.[r]?._zod?.traits?.has("$ZodType")) throw new Error(`Invalid element at key "${r}": expected a Zod schema`);
    const n = Ov(t.shape);
    return {
      ...t,
      keys: e,
      keySet: new Set(e),
      numKeys: e.length,
      optionalKeys: new Set(n)
    };
  }
  function Fv(t, e, n, r, s, i) {
    const o = [],
      a = s.keySet,
      c = s.catchall._zod,
      l = c.def.type,
      u = c.optout === "optional";
    for (const d in e) {
      if (a.has(d)) continue;
      if (l === "never") {
        o.push(d);
        continue;
      }
      const h = c.run({
        value: e[d],
        issues: []
      }, r);
      h instanceof Promise ? t.push(h.then(f => vs(f, n, d, e, u))) : vs(h, n, d, e, u);
    }
    return o.length && n.issues.push({
      code: "unrecognized_keys",
      keys: o,
      input: e,
      inst: i
    }), t.length ? Promise.all(t).then(() => n) : n;
  }
  const Kv = $e("$ZodObject", (t, e) => {
      if (Hn.init(t, e), !Object.getOwnPropertyDescriptor(e, "shape")?.get) {
        const a = e.shape;
        Object.defineProperty(e, "shape", {
          get: () => {
            const c = {
              ...a
            };
            return Object.defineProperty(e, "shape", {
              value: c
            }), c;
          }
        });
      }
      const r = Iv(() => zv(e));
      qt(t._zod, "propValues", () => {
        const a = e.shape,
          c = {};
        for (const l in a) {
          const u = a[l]._zod;
          if (u.values) {
            c[l] ?? (c[l] = new Set());
            for (const d of u.values) c[l].add(d);
          }
        }
        return c;
      });
      const s = kv,
        i = e.catchall;
      let o;
      t._zod.parse = (a, c) => {
        o ?? (o = r.value);
        const l = a.value;
        if (!s(l)) return a.issues.push({
          expected: "object",
          code: "invalid_type",
          input: l,
          inst: t
        }), a;
        a.value = {};
        const u = [],
          d = o.shape;
        for (const h of o.keys) {
          const f = d[h],
            p = f._zod.optout === "optional",
            y = f._zod.run({
              value: l[h],
              issues: []
            }, c);
          y instanceof Promise ? u.push(y.then(g => vs(g, a, h, l, p))) : vs(y, a, h, l, p);
        }
        return i ? Fv(u, l, a, c, r.value, t) : u.length ? Promise.all(u).then(() => a) : a;
      };
    }),
    Vv = $e("$ZodNullable", (t, e) => {
      Hn.init(t, e), qt(t._zod, "optin", () => e.innerType._zod.optin), qt(t._zod, "optout", () => e.innerType._zod.optout), qt(t._zod, "pattern", () => {
        const n = e.innerType._zod.pattern;
        return n ? new RegExp(`^(${Tv(n.source)}|null)$`) : void 0;
      }), qt(t._zod, "values", () => e.innerType._zod.values ? new Set([...e.innerType._zod.values, null]) : void 0), t._zod.parse = (n, r) => n.value === null ? n : e.innerType._zod.run(n, r);
    });
  var fd;
  class jv {
    constructor() {
      this._map = new WeakMap(), this._idmap = new Map();
    }
    add(e, ...n) {
      const r = n[0];
      return this._map.set(e, r), r && typeof r == "object" && "id" in r && this._idmap.set(r.id, e), this;
    }
    clear() {
      return this._map = new WeakMap(), this._idmap = new Map(), this;
    }
    remove(e) {
      const n = this._map.get(e);
      return n && typeof n == "object" && "id" in n && this._idmap.delete(n.id), this._map.delete(e), this;
    }
    get(e) {
      const n = e._zod.parent;
      if (n) {
        const r = {
          ...(this.get(n) ?? {})
        };
        delete r.id;
        const s = {
          ...r,
          ...this._map.get(e)
        };
        return Object.keys(s).length ? s : void 0;
      }
      return this._map.get(e);
    }
    has(e) {
      return this._map.has(e);
    }
  }
  function Hv() {
    return new jv();
  }
  (fd = globalThis).__zod_globalRegistry ?? (fd.__zod_globalRegistry = Hv());
  function Wv(t, e) {
    return new t({
      type: "string",
      ...Xo()
    });
  }
  function Gv(t, e) {
    return new t({
      type: "number",
      checks: [],
      ...Xo()
    });
  }
  const Es = $e("ZodMiniType", (t, e) => {
      if (!t._zod) throw new Error("Uninitialized schema in ZodMiniType.");
      Hn.init(t, e), t.def = e, t.type = e.type, t.parse = (n, r) => Mv(t, n, r, {
        callee: t.parse
      }), t.safeParse = (n, r) => dd(t, n, r), t.parseAsync = async (n, r) => Pv(t, n, r, {
        callee: t.parseAsync
      }), t.safeParseAsync = async (n, r) => hd(t, n, r), t.check = (...n) => t.clone({
        ...e,
        checks: [...(e.checks ?? []), ...n.map(r => typeof r == "function" ? {
          _zod: {
            check: r,
            def: {
              check: "custom"
            },
            onattach: []
          }
        } : r)]
      }, {
        parent: !0
      }), t.with = t.check, t.clone = (n, r) => Cv(t, n, r), t.brand = () => t, t.register = (n, r) => (n.add(t, r), t), t.apply = n => n(t);
    }),
    Zv = $e("ZodMiniString", (t, e) => {
      Uv.init(t, e), Es.init(t, e);
    });
  function gd(t) {
    return Wv(Zv);
  }
  const Yv = $e("ZodMiniNumber", (t, e) => {
    $v.init(t, e), Es.init(t, e);
  });
  function Xv(t) {
    return Gv(Yv);
  }
  const Jv = $e("ZodMiniObject", (t, e) => {
    Kv.init(t, e), Es.init(t, e), qt(t, "shape", () => e.shape);
  });
  function qv(t, e) {
    const n = {
      type: "object",
      shape: t ?? {},
      ...Xo()
    };
    return new Jv(n);
  }
  const Qv = $e("ZodMiniNullable", (t, e) => {
    Vv.init(t, e), Es.init(t, e);
  });
  function eE(t) {
    return new Qv({
      type: "nullable",
      innerType: t
    });
  }
  function As(t) {
    return t !== null && typeof t == "object" && !Array.isArray(t);
  }
  function tE(t, e, n) {
    const r = t[e];
    if (As(n)) {
      const s = As(r) ? r : {};
      Jo(s, n), t[e] = s;
    } else Array.isArray(r) && Array.isArray(n) ? t[e] = [...r, ...n] : t[e] = n;
  }
  function Jo(t, ...e) {
    for (const n of e) if (n) for (const [r, s] of Object.entries(n)) s != null && tE(t, r, s);
    return t;
  }
  var Wn = {
      INFO: "INFO",
      ERROR: "ERROR"
    },
    nE = class {
      buffer = [];
      get size() {
        return this.buffer.length;
      }
      push(t) {
        this.buffer.push(t);
      }
      drain() {
        return this.buffer.splice(0);
      }
    };
  function rE(t) {
    return {
      name: t.name,
      version: t.version ?? "unknown",
      environment: t.environment ?? "development",
      deployment_id: t.deployment_id,
      deployment_timestamp: t.deployment_timestamp
    };
  }
  var pd = "server";
  function md() {
    return typeof self > "u" ? {
      user_agent: pd,
      language: "en-US"
    } : {
      user_agent: navigator.userAgent,
      language: navigator.language
    };
  }
  function wd(t) {
    return typeof self > "u" ? {
      user_agent: pd
    } : {
      ...(t ?? md()),
      "screen.width": typeof window < "u" ? window.screen?.width : void 0,
      "screen.height": typeof window < "u" ? window.screen?.height : void 0
    };
  }
  function Gn() {
    return typeof window > "u" ? {
      url: "",
      path: ""
    } : {
      url: window.location.href,
      path: window.location.pathname,
      title: document.title || void 0,
      referrer: document.referrer || void 0
    };
  }
  var sE = 50;
  function yd(t) {
    if (t != null) {
      if (typeof t == "string") return t;
      if (t instanceof Error || typeof t == "object" && "message" in t && typeof t.message == "string") return t.message;
    }
  }
  async function iE(t) {
    if (t && typeof t == "object" && "response" in t && t.response instanceof Response) {
      const e = await t.response.clone().json().catch(() => null);
      return e ? yd(e) : void 0;
    }
  }
  function bd(t) {
    if (!As(t.error) || typeof t.error.stacktrace != "string" || t.error.stacktrace.length === 0) return;
    const e = JSON.stringify(t);
    if (e.length <= od) return;
    const n = e.length - t.error.stacktrace.length,
      r = od - n - sE;
    t.error.stacktrace = t.error.stacktrace.slice(0, Math.max(0, r)) + "... [truncated]";
  }
  function vd(t, e, n) {
    const r = t instanceof Error ? t : new Error(yd(t)),
      s = e ? {
        ...e
      } : {},
      i = {
        name: r.name
      },
      o = n ?? r.message;
    return o && (i.message = o), r.stack && (i.stacktrace = r.stack), As(s.error) && Object.assign(i, s.error), delete s.error, s.error = i, s;
  }
  async function oE(t, e) {
    const n = await iE(t);
    return vd(t, e, n);
  }
  function qo(t, e) {
    if (t === null) return null;
    if (t !== void 0) {
      if (typeof t == "string" || typeof t == "number" || typeof t == "boolean") return t;
      if (typeof t == "bigint") return t.toString();
      if (t instanceof Date) return t.toISOString();
      if (Array.isArray(t)) return t.map(r => qo(r, e)).filter(r => r !== void 0);
      if (typeof t == "object") {
        if (e.has(t)) return "[Circular]";
        e.add(t);
        try {
          if (typeof t.toString == "function") {
            const r = t.toString();
            if (r !== "[object Object]") return e.delete(t), r;
          }
          const n = {};
          for (const [r, s] of Object.entries(t)) {
            const i = qo(s, e);
            i !== void 0 && (n[r] = i);
          }
          return e.delete(t), n;
        } catch {
          return e.delete(t), typeof t.toString == "function" ? t.toString() : "[Serialization Error]";
        }
      }
      if (!(typeof t == "function" || typeof t == "symbol")) return String(t);
    }
  }
  function Qo(t) {
    const e = new WeakSet();
    try {
      const n = {};
      for (const [r, s] of Object.entries(t)) {
        const i = qo(s, e);
        i !== void 0 && (n[r] = i);
      }
      return n;
    } catch (n) {
      return console.warn("Failed to serialize metrics body:", n), {};
    }
  }
  var aE = {};
  Sv(aE, {
    COOKIE_NAME: () => ta,
    create: () => Ed
  });
  function ea() {
    const t = crypto.getRandomValues(new Uint8Array(16)),
      e = Date.now();
    t[0] = e / 1099511627776, t[1] = e / 4294967296, t[2] = e / 16777216, t[3] = e / 65536, t[4] = e / 256, t[5] = e, t[6] = t[6] & 15 | 112, t[8] = t[8] & 63 | 128;
    const n = Ye(t);
    return `${n.slice(0, 8)}-${n.slice(8, 12)}-${n.slice(12, 16)}-${n.slice(16, 20)}-${n.slice(20)}`;
  }
  var ta = "metrics.stable_id";
  function Ed() {
    return ea();
  }
  var cE = 30 * 60 * 1e3,
    lE = 15 * 1e3,
    Ad = "metrics-sdk.session",
    Sd = "metrics-sdk.stable-id",
    _d = "jup-metrics.session",
    xd = "jup-metrics.stable-id",
    uE = "jup-metrics.anon-user-id",
    Id = [Ad, _d],
    Td = [Sd, xd, uE],
    na = [Sd, xd],
    dE = 60 * 60 * 24 * 365,
    kd = qv({
      sessionId: gd(),
      lastActivity: Xv()
    }),
    hE = eE(gd());
  function ra(t, e) {
    try {
      const n = localStorage.getItem(t);
      if (!n) return null;
      const r = JSON.parse(n),
        s = e.safeParse(r);
      return s.success ? s.data : null;
    } catch {
      return null;
    }
  }
  function fE(t, e) {
    for (const n of t) {
      const r = ra(n, e);
      if (r !== null) return {
        key: n,
        value: r
      };
    }
    return null;
  }
  function gE(t, e) {
    try {
      const n = JSON.stringify(e);
      if (localStorage.getItem(t) === n) return;
      localStorage.setItem(t, n);
    } catch {}
  }
  function Ss(t, e) {
    for (const n of t) gE(n, e);
  }
  function pE() {
    if (typeof document > "u") return null;
    const t = (document.cookie ?? "").split(";");
    for (const e of t) {
      const [n, ...r] = e.trim().split("=");
      if (n !== ta) continue;
      const s = r.join("=");
      return s ? decodeURIComponent(s) : null;
    }
    return null;
  }
  function Cd(t) {
    if (typeof document > "u") return;
    const e = window.location.protocol === "https:" ? "; Secure" : "";
    document.cookie = `${ta}=${encodeURIComponent(t)}; Path=/; Max-Age=${dE}; SameSite=Lax${e}`;
  }
  function Od(t) {
    return Date.now() - t.lastActivity >= cE;
  }
  function sa(t, e) {
    return !t || !e ? t === e : t.sessionId === e.sessionId && t.lastActivity === e.lastActivity;
  }
  function mE(...t) {
    const e = t.filter(n => !!n);
    return e.length === 0 ? null : e.reduce((n, r) => r.lastActivity > n.lastActivity ? r : n);
  }
  var wE = class Ns {
      static instance = null;
      static getInstance() {
        return Ns.instance ??= new Ns(), Ns.instance;
      }
      cachedStableId = null;
      cachedSession = null;
      persistedSession = null;
      sessionCacheStale = !1;
      tabId;
      constructor() {
        this.tabId = typeof self < "u" ? ea() : "server", typeof window < "u" && window.addEventListener("storage", this.handleStorageEvent);
      }
      getTabId() {
        return this.tabId;
      }
      getStableId() {
        return typeof self > "u" ? "server" : this.cachedStableId ? this.cachedStableId : (typeof window < "u" && (this.cachedStableId = this.loadStableId()), this.cachedStableId || (this.cachedStableId = Ed(), typeof window < "u" && (Ss(na, this.cachedStableId), Cd(this.cachedStableId))), this.cachedStableId);
      }
      getSession() {
        const e = this.getActiveCachedSession();
        return e && !this.sessionCacheStale ? e : this.refreshSession(e);
      }
      createSession() {
        const e = {
          sessionId: ea(),
          lastActivity: Date.now()
        };
        return this.cachedSession = e, this.commitSession(e), e;
      }
      touchSession() {
        const e = this.getSession();
        e && (this.cachedSession = {
          ...e,
          lastActivity: Date.now()
        }, this.persistSession());
      }
      persistSession(e = !1) {
        const n = this.getActiveCachedSession();
        n && (this.persistedSession && sa(this.persistedSession, n) || !e && !this.shouldPersistSession(n) || this.commitSession(n));
      }
      loadStableId() {
        const e = fE(Td, hE);
        if (e?.value) return Ss(na, e.value), Cd(e.value), e.value;
        const n = pE();
        return n ? (Ss(na, n), n) : null;
      }
      loadSession() {
        if (typeof window > "u") return null;
        const e = ra(Ad, kd),
          n = ra(_d, kd),
          r = e && n ? e.lastActivity >= n.lastActivity ? e : n : e ?? n;
        return r ? ((!sa(e, r) || !sa(n, r)) && this.writeSession(r), r) : null;
      }
      getActiveCachedSession() {
        const e = this.cachedSession && !Od(this.cachedSession) ? this.cachedSession : null;
        return e || (this.cachedSession = null), e;
      }
      refreshSession(e) {
        const n = this.loadSession();
        this.sessionCacheStale = !1, this.persistedSession = n;
        const r = n && !Od(n) ? n : null,
          s = mE(e, r);
        return s ? (this.cachedSession = s, this.persistSession(), s) : (this.cachedSession = null, null);
      }
      shouldPersistSession(e) {
        return !this.persistedSession || this.persistedSession.sessionId !== e.sessionId ? !0 : e.lastActivity - this.persistedSession.lastActivity >= lE;
      }
      commitSession(e) {
        this.writeSession(e), this.persistedSession = e;
      }
      writeSession(e) {
        typeof window > "u" || Ss(Id, e);
      }
      handleStorageEvent = e => {
        if (e.storageArea === localStorage) {
          if (e.key === null) {
            this.cachedStableId = null, this.sessionCacheStale = !0;
            return;
          }
          if (Id.includes(e.key)) {
            this.sessionCacheStale = !0;
            return;
          }
          Td.includes(e.key) && (this.cachedStableId = null);
        }
      };
    },
    yE = 6e4,
    bE = 3e3,
    vE = new Set(["wallet", "account"]),
    Rd = {
      legacyWalletFallback: !1,
      legacyUnknownFallback: !1,
      invalidType: !1,
      invalidPayload: !1
    };
  function Zn(t, e) {
    Rd[t] || (Rd[t] = !0, console.warn(e));
  }
  function Nd(t) {
    return typeof t == "number" ? {
      delay: t
    } : t;
  }
  function EE(t) {
    if (!t) return null;
    if (typeof t != "object") return Zn("invalidPayload", "[metrics] Invalid identify payload. Expected object with non-empty id."), null;
    const e = t;
    if (typeof e.id != "string" || e.id.length === 0) return Zn("invalidPayload", "[metrics] Invalid identify payload. Expected object with non-empty id."), null;
    const n = typeof e.walletName == "string" && e.walletName.length > 0 ? e.walletName : void 0,
      r = typeof e.sourceWalletName == "string" && e.sourceWalletName.length > 0 ? e.sourceWalletName : void 0;
    return typeof e.type == "string" && e.type.length > 0 ? vE.has(e.type) ? e.type === "wallet" ? {
      id: e.id,
      type: e.type,
      ...(n ? {
        "wallet.name": n
      } : void 0),
      ...(r ? {
        "wallet.source.name": r
      } : void 0)
    } : {
      id: e.id,
      type: e.type
    } : (Zn("invalidType", "[metrics] Invalid identify type. Expected one of: wallet, account. Identity context cleared."), null) : n || r ? (Zn("legacyWalletFallback", '[metrics] Deprecated identify payload without type detected. Inferred type="wallet" from wallet metadata.'), {
      id: e.id,
      type: "wallet",
      ...(n ? {
        "wallet.name": n
      } : void 0),
      ...(r ? {
        "wallet.source.name": r
      } : void 0)
    }) : (Zn("legacyUnknownFallback", '[metrics] Deprecated identify payload without type detected. Using type="unknown".'), {
      id: e.id,
      type: "unknown"
    });
  }
  var Qt = class Z {
      static instance = null;
      static navSource = null;
      static initialized = !1;
      static initListeners = new Set();
      static identityListeners = new Set();
      static identitySnapshot = {
        stableId: null
      };
      static middleware = new Set();
      buffer;
      session;
      flushTimeout = null;
      debouncedEvents = new Map();
      isFlushing = !1;
      identifiedUser = null;
      appContext;
      apiUrl;
      cachedBrowserContext = null;
      featureFlags = new Map();
      exposedFeatureFlags = new Set();
      activePage = null;
      constructor(e) {
        this.apiUrl = e.apiUrl, this.appContext = rE(e.app), e.middleware?.forEach(n => Z.middleware.add(n)), typeof self < "u" && (this.cachedBrowserContext = md()), this.session = wE.getInstance(), this.buffer = new nE(), this.setupListeners();
      }
      setupListeners() {
        typeof document < "u" && document.addEventListener("visibilitychange", () => {
          document.visibilityState === "hidden" && (this.session.persistSession(!0), this.flush());
        }), typeof window < "u" && (window.addEventListener("pagehide", () => {
          this.flush(), this.enqueuePageLeave("pagehide"), this.session.persistSession(!0), this.flush();
        }), window.addEventListener("beforeunload", () => {
          this.session.persistSession(!0), this.flush();
        }));
      }
      setIdentity(e) {
        this.flush(), this.identifiedUser = EE(e), Z.updateIdentitySnapshot(this);
      }
      static createIdentitySnapshot(e = Z.instance) {
        return {
          stableId: e ? e.session.getStableId() : null,
          user: e?.identifiedUser ?? void 0
        };
      }
      static updateIdentitySnapshot(e = Z.instance) {
        Z.identitySnapshot = Z.createIdentitySnapshot(e);
        for (const n of Z.identityListeners) n();
      }
      setFeatureFlagState(e, n) {
        for (const [r, s] of Object.entries(e)) {
          if (s && typeof s == "object" && "value" in s) {
            this.featureFlags.set(r, s);
            continue;
          }
          this.featureFlags.set(r, {
            value: s,
            metadata: n
          });
        }
      }
      readFeatureFlag(e, n) {
        const r = this.featureFlags.get(e),
          s = r?.value ?? n.defaultValue;
        return n.logExposure !== !1 && this.exposeFeatureFlag(e, s, {
          ...r?.metadata,
          ...n.metadata
        }), s;
      }
      exposeFeatureFlag(e, n, r) {
        let s = this.session.getSession();
        s || (s = this.session.createSession());
        const i = `${s.sessionId}:${e}:${String(n)}`,
          o = this.exposedFeatureFlags.size;
        if (this.exposedFeatureFlags.add(i), this.exposedFeatureFlags.size === o) return;
        const a = {
          "feature_flag.key": e,
          "feature_flag.result.value": n
        };
        r?.ruleId && (a["feature_flag.rule_id"] = r.ruleId), r?.version && (a["feature_flag.version"] = r.version), r?.evaluatedAt && (a["feature_flag.evaluated_at"] = r.evaluatedAt), r?.receivedAt && (a["feature_flag.received_at"] = r.receivedAt), this.enqueue(Yo.FEATURE_FLAG_EXPOSURE, a, void 0);
      }
      enqueuePageLeave(e) {
        if (!this.activePage) return;
        const n = this.activePage;
        this.activePage = null, this.enqueue(Yo.PAGE_LEAVE, {
          duration_ms: Math.round(performance.now() - n.startedAt),
          initial: n.initial,
          reason: e
        }, {
          page: n.page
        });
      }
      pushEvent(e) {
        const n = {
          ...e,
          body: e.body ? JSON.stringify(e.body) : void 0
        };
        this.buffer.push(n), this.isFlushing || (this.buffer.size >= Zo ? this.flush() : this.flushTimeout || (this.flushTimeout = setTimeout(() => this.flush(), bE))), this.session.touchSession();
      }
      emit(e) {
        const n = Array.from(Z.middleware),
          r = (s, i) => {
            const o = n[s];
            if (!o) {
              this.pushEvent(i);
              return;
            }
            let a = !1;
            const c = l => {
              a = !0, r(s + 1, l);
            };
            try {
              o(i, c);
            } catch (l) {
              console.warn("[metrics] Event middleware failed. Continuing with event.", l), a || r(s + 1, i);
            }
          };
        r(0, e);
      }
      enqueue(e, n, r) {
        const s = {
          name: e,
          timestamp: new Date().toISOString(),
          body: n,
          severity_text: Wn.INFO,
          page: Gn(),
          ...r
        };
        this.emit(s);
      }
      flush() {
        if (!this.isFlushing) {
          this.isFlushing = !0;
          try {
            this.flushTimeout && (clearTimeout(this.flushTimeout), this.flushTimeout = null);
            const e = Array.from(this.debouncedEvents.values());
            this.debouncedEvents.clear();
            for (const {
              event: o,
              timeout: a
            } of e) clearTimeout(a), this.emit(o);
            this.session.persistSession();
            const n = this.buffer.drain();
            if (n.length === 0) return;
            const r = this.session.getStableId();
            let s = this.session.getSession();
            s || (s = this.session.createSession());
            const i = {
              app: this.appContext,
              sdk: ad,
              session: {
                id: s.sessionId,
                "tab.id": this.session.getTabId()
              },
              stable_id: r,
              user: this.identifiedUser ?? void 0,
              page: Gn(),
              browser: wd(this.cachedBrowserContext)
            };
            for (let o = 0; o < n.length; o += Zo) {
              const a = n.slice(o, o + Zo);
              this.send({
                context: i,
                events: a
              });
            }
          } finally {
            this.isFlushing = !1;
          }
        }
      }
      async send(e) {
        if (!jupiterTelemetry.enabled) return;
        const n = JSON.stringify(e);
        return jupiterTelemetry.send(`${this.apiUrl}/v1/collect`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: n,
          keepalive: n.length <= yE
        });
      }
      static assertReady() {
        if (!jupiterTelemetry.enabled) return;
        if (!Z.instance) {
          console.warn("[metrics] Client not initialized. Call metrics.init() first.");
          return;
        }
        return Z.instance;
      }
      static init(e) {
        if (!Z.instance) {
          Z.instance = new Z(e), Z.initialized = !0, Z.updateIdentitySnapshot(Z.instance);
          for (const n of Z.initListeners) n();
        }
      }
      static isInitialized() {
        return Z.initialized;
      }
      static subscribeInitialized(e) {
        return Z.initListeners.add(e), () => Z.initListeners.delete(e);
      }
      static getIdentitySnapshot() {
        return Z.identitySnapshot;
      }
      static subscribeIdentity(e) {
        return Z.identityListeners.add(e), () => Z.identityListeners.delete(e);
      }
      static addMiddleware(e) {
        return Z.middleware.add(e), () => {
          Z.middleware.delete(e);
        };
      }
      static identify(e) {
        Z.assertReady()?.setIdentity(e);
      }
      static setFeatureFlags(e, n) {
        Z.assertReady()?.setFeatureFlagState(e, n);
      }
      static getFeatureFlag(e, n) {
        return Z.assertReady()?.readFeatureFlag(e, n) ?? n.defaultValue;
      }
      static exposeFeatureFlag(e, n, r) {
        Z.assertReady()?.exposeFeatureFlag(e, n, r);
      }
      static event(e, n, r) {
        const s = Z.assertReady();
        if (!s) return;
        let i, o, a, c;
        if (typeof e == "string") {
          i = e, o = n;
          const {
            debounce: u,
            ...d
          } = r ?? {};
          a = Nd(u), c = d;
        } else {
          i = e.name, o = e.body;
          const {
            debounce: u,
            ...d
          } = e.options ?? {};
          a = Nd(u), c = d;
        }
        const l = o ? Qo(o) : void 0;
        l && bd(l), a?.delay ? s.enqueueDebouncedEvent(i, l, a, c) : s.enqueue(i, l, c);
      }
      enqueueDebouncedEvent(e, n, r, s) {
        this.session.touchSession();
        const i = r.key ? `${e}:${r.key}` : e,
          o = this.debouncedEvents.get(i);
        o && clearTimeout(o.timeout);
        const a = {
            name: e,
            timestamp: new Date().toISOString(),
            body: n,
            severity_text: Wn.INFO,
            page: Gn(),
            ...s
          },
          c = setTimeout(() => {
            this.debouncedEvents.delete(i), this.emit(a), this.session.touchSession();
          }, r.delay);
        this.debouncedEvents.set(i, {
          event: a,
          timeout: c
        });
      }
      static pageView(e) {
        const n = Z.assertReady();
        if (!n) return;
        const r = Z.navSource;
        Z.navSource = null;
        let s = null;
        if (r && typeof window < "u") try {
          const c = window.location.pathname,
            l = new URL(r.href, window.location.origin).pathname;
          c === l && (s = r.source);
        } catch {}
        let i = e;
        s && (i = {
          ui: {
            source: s
          }
        }, e && Jo(i, e));
        const o = i ? Qo(i) : void 0,
          a = Gn();
        n.flush(), n.activePage = {
          initial: e?.initial === !0,
          page: a,
          startedAt: performance.now()
        }, n.enqueue(Yo.PAGE_VIEW, o, {
          page: a
        });
      }
      static async error(e, n, r, s) {
        const i = Z.assertReady();
        if (!i) return;
        const o = await oE(n, r),
          a = Qo(o);
        bd(a), i.enqueue(e, a, {
          severity_text: Wn.ERROR,
          ...s
        });
      }
      static flush() {
        const e = Z.assertReady();
        e && (e.session.persistSession(!0), e.flush());
      }
      static getStableId() {
        const e = Z.assertReady();
        return e ? e.session.getStableId() : null;
      }
      static getUserId() {
        return Z.getStableId();
      }
      static getContext() {
        const e = Z.assertReady();
        if (!e) return null;
        const n = e.session.getStableId();
        let r = e.session.getSession();
        return r || (r = e.session.createSession()), {
          app: e.appContext,
          sdk: ad,
          session: {
            id: r.sessionId,
            "tab.id": e.session.getTabId()
          },
          stable_id: n,
          user: e.identifiedUser ?? void 0,
          page: Gn(),
          browser: wd(e.cachedBrowserContext)
        };
      }
      static setNavSource(e, n) {
        Z.navSource = {
          source: e,
          href: n
        };
      }
      static createEvent(e, n) {
        return new AE(e, n);
      }
    },
    AE = class {
      body;
      name;
      trace;
      severity = Wn.INFO;
      emitted = !1;
      constructor(t, e) {
        this.name = t, this.body = e ? {
          ...e
        } : {};
      }
      set(t) {
        return Jo(this.body, t), this;
      }
      setTrace(t) {
        return this.trace = t, this;
      }
      setSeverity(t) {
        return this.severity = t, this;
      }
      setError(t, e) {
        const n = vd(t, e);
        return this.set(n), this.severity = Wn.ERROR, this;
      }
      emit(t) {
        const e = t?.name ?? this.name;
        if (this.emitted) {
          console.warn(`[metrics] Event already emitted: ${e}`);
          return;
        }
        this.emitted = !0;
        const n = {
          trace_id: this.trace?.trace_id,
          span_id: this.trace?.span_id,
          severity_text: this.severity
        };
        Qt.event(e, this.body, n);
      }
    };
  const jupiterTelemetry = createJupiterTelemetry($.storage, () => {
    const client = Qt.instance;
    if (!client) return;
    client.buffer.drain();
    for (const { timeout } of client.debouncedEvents.values()) clearTimeout(timeout);
    client.debouncedEvents.clear();
  });
  function SE(getId) {
    return createTelemetryReporter(jupiterTelemetry, Qt, S0, async () => _0(await getId()), q.ERROR);
  }
  class WalletMetrics {
    static #e = null;
    static init() {
      this.#e = SE(() => WalletSettings.get().then(({
        id: e
      }) => e));
    }
    static sendEvent(e, n) {
      this.#e?.sendEvent(e, n);
    }
    static recordWalletAdded(e) {
      this.sendEvent(q.WALLET_ADDED, {
        "wallet.type": e.type,
        "wallet.address": e.address,
        ...(e.source === "jupiter_sync" ? {
          source: e.source
        } : {})
      });
    }
    static async recordTransactionSigned(e) {
      if (!jupiterTelemetry.enabled) return;
      try {
        const r = Encoding.unmarshalBase64(e.signedTransaction),
          s = await crypto.subtle.digest("SHA-256", r);
        this.sendEvent(q.TRANSACTION_SIGNED, {
          origin: e.origin,
          "wallet.type": e.walletType,
          "signer.address": e.signerAddress,
          signed_transaction_hash: Encoding.marshalHex(new Uint8Array(s)),
          signing_batch_id: e.signingBatchId,
          ...(e.viewMode ? {
            view_mode: e.viewMode
          } : {})
        });
      } catch (n) {
        console.error("Failed to fingerprint signed transaction metric", n);
      }
    }
    static recordMessageSigned(e) {
      this.sendEvent(q.MESSAGE_SIGNED, {
        origin: e.origin,
        "wallet.type": e.walletType,
        "signer.address": e.signerAddress,
        ...(e.viewMode ? {
          view_mode: e.viewMode
        } : {})
      });
    }
    static async recordTickerWidgetMetric(e, n) {
      if (typeof e.symbol != "string" || e.symbol.length === 0) throw new Error("invalid ticker metric");
      e.pageSurface !== void 0 && Yn(e.pageSurface, k0);
      const r = {
        symbol: e.symbol,
        source_domain: n,
        ...(e.pageSurface ? {
          page_surface: e.pageSurface
        } : {})
      };
      switch (e.event) {
        case "hovered":
          return this.sendEvent(q.TICKER_WIDGET_HOVERED, r), {};
        case "clicked":
          return this.sendEvent(q.TICKER_WIDGET_CLICKED, r), {};
        case "opened":
          return Yn(e.trigger, ["hover", "click"]), this.sendEvent(q.TICKER_WIDGET_OPENED, {
            ...r,
            trigger: e.trigger
          }), {};
        case "cta_clicked":
          if (!e.mint || !ve(e.mint)) throw new Error("invalid ticker metric");
          return Yn(e.cta, ["swap", "similar_row", "token_page"]), this.sendEvent(q.TICKER_WIDGET_CTA_CLICKED, {
            ...r,
            mint: e.mint,
            cta: e.cta
          }), {};
        case "popover_result":
          return Yn(e.state, ["success", "not_found", "error"]), this.sendEvent(q.TICKER_WIDGET_POPOVER_RESULT, {
            ...r,
            state: e.state
          }), {};
        case "popover_interaction":
          return Yn(e.action, ["copy_address", "expand_similar", "expand_warnings"]), this.sendEvent(q.TICKER_WIDGET_POPOVER_INTERACTION, {
            ...r,
            action: e.action
          }), {};
        default:
          return Ev(e);
      }
    }
  }
  function Yn(t, e) {
    if (typeof t != "string" || !e.includes(t)) throw new Error("invalid ticker metric");
  }
  const _E = 2e3,
    xE = {
      MALICIOUS: "malicious",
      NOT_MALICIOUS: "not_malicious",
      UNKNOWN: "unknown"
    };
  class IE {
    static async isMalicious(e, n, r) {
      const s = performance.now();
      try {
        const i = await WalletApi.scan({
          site: e,
          tx: n,
          account: r,
          scanTrustedSites: !0
        }, {
          timeout: _E
        });
        return this.recordOutcome(e, i.result === "UNKNOWN" && i.warnings?.length ? "warning" : xE[i.result], s, i.reason), i.result === "MALICIOUS";
      } catch (i) {
        return console.error("Auto-approve scan guard: scan failed", i), this.recordOutcome(e, i instanceof Ro ? "timed_out" : "failed", s), !1;
      }
    }
    static recordOutcome(e, n, r, s) {
      WalletMetrics.sendEvent(q.AUTO_APPROVE_SCANNED, {
        origin: e,
        outcome: n,
        reason: s,
        duration_ms: Math.round(performance.now() - r)
      });
    }
  }
  function Xn() {
    return typeof navigator < "u" ? navigator.userAgent : "";
  }
  const TE = () => Xn().includes("OPR/"),
    OE = [EvalError, RangeError, ReferenceError, SyntaxError, TypeError, URIError, globalThis.DOMException, globalThis.AssertionError, globalThis.SystemError].filter(Boolean).map(t => [t.name, t]),
    RE = new Map(OE);
  class ia extends Error {
    name = "NonError";
    constructor(e) {
      super(ia._prepareSuperMessage(e));
    }
    static _prepareSuperMessage(e) {
      try {
        return JSON.stringify(e);
      } catch {
        return String(e);
      }
    }
  }
  const NE = [{
      property: "name",
      enumerable: !1
    }, {
      property: "message",
      enumerable: !1
    }, {
      property: "stack",
      enumerable: !1
    }, {
      property: "code",
      enumerable: !0
    }, {
      property: "cause",
      enumerable: !1
    }],
    oa = new WeakSet(),
    ME = t => {
      oa.add(t);
      const e = t.toJSON();
      return oa.delete(t), e;
    },
    Md = t => RE.get(t) ?? Error,
    aa = ({
      from: t,
      seen: e,
      to: n,
      forceEnumerable: r,
      maxDepth: s,
      depth: i,
      useToJSON: o,
      serialize: a
    }) => {
      if (!n) if (Array.isArray(t)) n = [];else if (!a && Pd(t)) {
        const l = Md(t.name);
        n = new l();
      } else n = {};
      if (e.push(t), i >= s) return n;
      if (o && typeof t.toJSON == "function" && !oa.has(t)) return ME(t);
      const c = l => aa({
        from: l,
        seen: [...e],
        forceEnumerable: r,
        maxDepth: s,
        depth: i,
        useToJSON: o,
        serialize: a
      });
      for (const [l, u] of Object.entries(t)) {
        if (u && u instanceof Uint8Array && u.constructor.name === "Buffer") {
          n[l] = "[object Buffer]";
          continue;
        }
        if (u !== null && typeof u == "object" && typeof u.pipe == "function") {
          n[l] = "[object Stream]";
          continue;
        }
        if (typeof u != "function") {
          if (!u || typeof u != "object") {
            try {
              n[l] = u;
            } catch {}
            continue;
          }
          if (!e.includes(t[l])) {
            i++, n[l] = c(t[l]);
            continue;
          }
          n[l] = "[Circular]";
        }
      }
      for (const {
        property: l,
        enumerable: u
      } of NE) typeof t[l] < "u" && t[l] !== null && Object.defineProperty(n, l, {
        value: Pd(t[l]) ? c(t[l]) : t[l],
        enumerable: r ? !0 : u,
        configurable: !0,
        writable: !0
      });
      return n;
    };
  function PE(t, e = {}) {
    const {
      maxDepth: n = Number.POSITIVE_INFINITY,
      useToJSON: r = !0
    } = e;
    return typeof t == "object" && t !== null ? aa({
      from: t,
      seen: [],
      forceEnumerable: !0,
      maxDepth: n,
      depth: 0,
      useToJSON: r,
      serialize: !0
    }) : typeof t == "function" ? `[Function: ${t.name || "anonymous"}]` : t;
  }
  function BE(t, e = {}) {
    const {
      maxDepth: n = Number.POSITIVE_INFINITY
    } = e;
    if (t instanceof Error) return t;
    if (LE(t)) {
      const r = Md(t.name);
      return aa({
        from: t,
        seen: [],
        to: new r(),
        maxDepth: n,
        depth: 0,
        serialize: !1
      });
    }
    return new ia(t);
  }
  function Pd(t) {
    return !!t && typeof t == "object" && "name" in t && "message" in t && "stack" in t;
  }
  function LE(t) {
    return !!t && typeof t == "object" && "message" in t && !Array.isArray(t);
  }
  var DE = Object.defineProperty,
    UE = Object.defineProperties,
    $E = Object.getOwnPropertyDescriptors,
    Bd = Object.getOwnPropertySymbols,
    zE = Object.prototype.hasOwnProperty,
    FE = Object.prototype.propertyIsEnumerable,
    Ld = (t, e, n) => e in t ? DE(t, e, {
      enumerable: !0,
      configurable: !0,
      writable: !0,
      value: n
    }) : t[e] = n,
    Dd = (t, e) => {
      for (var n in e || (e = {})) zE.call(e, n) && Ld(t, n, e[n]);
      if (Bd) for (var n of Bd(e)) FE.call(e, n) && Ld(t, n, e[n]);
      return t;
    },
    Ud = (t, e) => UE(t, $E(e)),
    KE = (t, e, n) => new Promise((r, s) => {
      var i = c => {
          try {
            a(n.next(c));
          } catch (l) {
            s(l);
          }
        },
        o = c => {
          try {
            a(n.throw(c));
          } catch (l) {
            s(l);
          }
        },
        a = c => c.done ? r(c.value) : Promise.resolve(c.value).then(i, o);
      a((n = n.apply(t, e)).next());
    });
  function VE(t) {
    let e,
      n = {};
    function r() {
      Object.entries(n).length === 0 && (e?.(), e = void 0);
    }
    let s = Math.floor(Math.random() * 1e4);
    function i() {
      return s++;
    }
    return {
      sendMessage(o, a, ...c) {
        return KE(this, null, function* () {
          var l, u, d, h;
          const f = {
              id: i(),
              type: o,
              data: a,
              timestamp: Date.now()
            },
            p = (u = yield (l = t.verifyMessageData) == null ? void 0 : l.call(t, f)) != null ? u : f;
          (d = t.logger) == null || d.debug(`[messaging] sendMessage {id=${p.id}} ─ᐅ`, p, ...c);
          const y = yield t.sendMessage(p, ...c),
            {
              res: g,
              err: b
            } = y ?? {
              err: new Error("No response")
            };
          if ((h = t.logger) == null || h.debug(`[messaging] sendMessage {id=${p.id}} ᐊ─`, {
            res: g,
            err: b
          }), b != null) throw BE(b);
          return g;
        });
      },
      onMessage(o, a) {
        var c, l, u;
        if (e == null && ((c = t.logger) == null || c.debug(`[messaging] "${o}" initialized the message listener for this context`), e = t.addRootListener(d => {
          var h, f;
          if (typeof d.type != "string" || typeof d.timestamp != "number") {
            if (t.breakError) return;
            const g = Error(`[messaging] Unknown message format, must include the 'type' & 'timestamp' fields, received: ${JSON.stringify(d)}`);
            throw (h = t.logger) == null || h.error(g), g;
          }
          (f = t?.logger) == null || f.debug("[messaging] Received message", d);
          const p = n[d.type];
          if (p == null) return;
          const y = p(d);
          return Promise.resolve(y).then(g => {
            var b, A;
            return (A = (b = t.verifyMessageData) == null ? void 0 : b.call(t, g)) != null ? A : g;
          }).then(g => {
            var b;
            return (b = t?.logger) == null || b.debug(`[messaging] onMessage {id=${d.id}} ─ᐅ`, {
              res: g
            }), {
              res: g
            };
          }).catch(g => {
            var b;
            return (b = t?.logger) == null || b.debug(`[messaging] onMessage {id=${d.id}} ─ᐅ`, {
              err: g
            }), {
              err: PE(g)
            };
          });
        })), n[o] != null) {
          const d = Error(`[messaging] In this JS context, only one listener can be setup for ${o}`);
          throw (l = t.logger) == null || l.error(d), d;
        }
        return n[o] = a, (u = t.logger) == null || u.log(`[messaging] Added listener for ${o}`), () => {
          delete n[o], r();
        };
      },
      removeAllListeners() {
        Object.keys(n).forEach(o => {
          delete n[o];
        }), r();
      }
    };
  }
  var _s = {
      exports: {}
    },
    jE = _s.exports,
    $d;
  function HE() {
    return $d || ($d = 1, function (t, e) {
      (function (n, r) {
        r(t);
      })(typeof globalThis < "u" ? globalThis : typeof self < "u" ? self : jE, function (n) {
        if (!globalThis.chrome?.runtime?.id) throw new Error("This script should only be loaded in a browser extension.");
        if (typeof globalThis.browser > "u" || Object.getPrototypeOf(globalThis.browser) !== Object.prototype) {
          const r = "The message port closed before a response was received.",
            s = i => {
              const o = {
                alarms: {
                  clear: {
                    minArgs: 0,
                    maxArgs: 1
                  },
                  clearAll: {
                    minArgs: 0,
                    maxArgs: 0
                  },
                  get: {
                    minArgs: 0,
                    maxArgs: 1
                  },
                  getAll: {
                    minArgs: 0,
                    maxArgs: 0
                  }
                },
                bookmarks: {
                  create: {
                    minArgs: 1,
                    maxArgs: 1
                  },
                  get: {
                    minArgs: 1,
                    maxArgs: 1
                  },
                  getChildren: {
                    minArgs: 1,
                    maxArgs: 1
                  },
                  getRecent: {
                    minArgs: 1,
                    maxArgs: 1
                  },
                  getSubTree: {
                    minArgs: 1,
                    maxArgs: 1
                  },
                  getTree: {
                    minArgs: 0,
                    maxArgs: 0
                  },
                  move: {
                    minArgs: 2,
                    maxArgs: 2
                  },
                  remove: {
                    minArgs: 1,
                    maxArgs: 1
                  },
                  removeTree: {
                    minArgs: 1,
                    maxArgs: 1
                  },
                  search: {
                    minArgs: 1,
                    maxArgs: 1
                  },
                  update: {
                    minArgs: 2,
                    maxArgs: 2
                  }
                },
                browserAction: {
                  disable: {
                    minArgs: 0,
                    maxArgs: 1,
                    fallbackToNoCallback: !0
                  },
                  enable: {
                    minArgs: 0,
                    maxArgs: 1,
                    fallbackToNoCallback: !0
                  },
                  getBadgeBackgroundColor: {
                    minArgs: 1,
                    maxArgs: 1
                  },
                  getBadgeText: {
                    minArgs: 1,
                    maxArgs: 1
                  },
                  getPopup: {
                    minArgs: 1,
                    maxArgs: 1
                  },
                  getTitle: {
                    minArgs: 1,
                    maxArgs: 1
                  },
                  openPopup: {
                    minArgs: 0,
                    maxArgs: 0
                  },
                  setBadgeBackgroundColor: {
                    minArgs: 1,
                    maxArgs: 1,
                    fallbackToNoCallback: !0
                  },
                  setBadgeText: {
                    minArgs: 1,
                    maxArgs: 1,
                    fallbackToNoCallback: !0
                  },
                  setIcon: {
                    minArgs: 1,
                    maxArgs: 1
                  },
                  setPopup: {
                    minArgs: 1,
                    maxArgs: 1,
                    fallbackToNoCallback: !0
                  },
                  setTitle: {
                    minArgs: 1,
                    maxArgs: 1,
                    fallbackToNoCallback: !0
                  }
                },
                browsingData: {
                  remove: {
                    minArgs: 2,
                    maxArgs: 2
                  },
                  removeCache: {
                    minArgs: 1,
                    maxArgs: 1
                  },
                  removeCookies: {
                    minArgs: 1,
                    maxArgs: 1
                  },
                  removeDownloads: {
                    minArgs: 1,
                    maxArgs: 1
                  },
                  removeFormData: {
                    minArgs: 1,
                    maxArgs: 1
                  },
                  removeHistory: {
                    minArgs: 1,
                    maxArgs: 1
                  },
                  removeLocalStorage: {
                    minArgs: 1,
                    maxArgs: 1
                  },
                  removePasswords: {
                    minArgs: 1,
                    maxArgs: 1
                  },
                  removePluginData: {
                    minArgs: 1,
                    maxArgs: 1
                  },
                  settings: {
                    minArgs: 0,
                    maxArgs: 0
                  }
                },
                commands: {
                  getAll: {
                    minArgs: 0,
                    maxArgs: 0
                  }
                },
                contextMenus: {
                  remove: {
                    minArgs: 1,
                    maxArgs: 1
                  },
                  removeAll: {
                    minArgs: 0,
                    maxArgs: 0
                  },
                  update: {
                    minArgs: 2,
                    maxArgs: 2
                  }
                },
                cookies: {
                  get: {
                    minArgs: 1,
                    maxArgs: 1
                  },
                  getAll: {
                    minArgs: 1,
                    maxArgs: 1
                  },
                  getAllCookieStores: {
                    minArgs: 0,
                    maxArgs: 0
                  },
                  remove: {
                    minArgs: 1,
                    maxArgs: 1
                  },
                  set: {
                    minArgs: 1,
                    maxArgs: 1
                  }
                },
                devtools: {
                  inspectedWindow: {
                    eval: {
                      minArgs: 1,
                      maxArgs: 2,
                      singleCallbackArg: !1
                    }
                  },
                  panels: {
                    create: {
                      minArgs: 3,
                      maxArgs: 3,
                      singleCallbackArg: !0
                    },
                    elements: {
                      createSidebarPane: {
                        minArgs: 1,
                        maxArgs: 1
                      }
                    }
                  }
                },
                downloads: {
                  cancel: {
                    minArgs: 1,
                    maxArgs: 1
                  },
                  download: {
                    minArgs: 1,
                    maxArgs: 1
                  },
                  erase: {
                    minArgs: 1,
                    maxArgs: 1
                  },
                  getFileIcon: {
                    minArgs: 1,
                    maxArgs: 2
                  },
                  open: {
                    minArgs: 1,
                    maxArgs: 1,
                    fallbackToNoCallback: !0
                  },
                  pause: {
                    minArgs: 1,
                    maxArgs: 1
                  },
                  removeFile: {
                    minArgs: 1,
                    maxArgs: 1
                  },
                  resume: {
                    minArgs: 1,
                    maxArgs: 1
                  },
                  search: {
                    minArgs: 1,
                    maxArgs: 1
                  },
                  show: {
                    minArgs: 1,
                    maxArgs: 1,
                    fallbackToNoCallback: !0
                  }
                },
                extension: {
                  isAllowedFileSchemeAccess: {
                    minArgs: 0,
                    maxArgs: 0
                  },
                  isAllowedIncognitoAccess: {
                    minArgs: 0,
                    maxArgs: 0
                  }
                },
                history: {
                  addUrl: {
                    minArgs: 1,
                    maxArgs: 1
                  },
                  deleteAll: {
                    minArgs: 0,
                    maxArgs: 0
                  },
                  deleteRange: {
                    minArgs: 1,
                    maxArgs: 1
                  },
                  deleteUrl: {
                    minArgs: 1,
                    maxArgs: 1
                  },
                  getVisits: {
                    minArgs: 1,
                    maxArgs: 1
                  },
                  search: {
                    minArgs: 1,
                    maxArgs: 1
                  }
                },
                i18n: {
                  detectLanguage: {
                    minArgs: 1,
                    maxArgs: 1
                  },
                  getAcceptLanguages: {
                    minArgs: 0,
                    maxArgs: 0
                  }
                },
                identity: {
                  launchWebAuthFlow: {
                    minArgs: 1,
                    maxArgs: 1
                  }
                },
                idle: {
                  queryState: {
                    minArgs: 1,
                    maxArgs: 1
                  }
                },
                management: {
                  get: {
                    minArgs: 1,
                    maxArgs: 1
                  },
                  getAll: {
                    minArgs: 0,
                    maxArgs: 0
                  },
                  getSelf: {
                    minArgs: 0,
                    maxArgs: 0
                  },
                  setEnabled: {
                    minArgs: 2,
                    maxArgs: 2
                  },
                  uninstallSelf: {
                    minArgs: 0,
                    maxArgs: 1
                  }
                },
                notifications: {
                  clear: {
                    minArgs: 1,
                    maxArgs: 1
                  },
                  create: {
                    minArgs: 1,
                    maxArgs: 2
                  },
                  getAll: {
                    minArgs: 0,
                    maxArgs: 0
                  },
                  getPermissionLevel: {
                    minArgs: 0,
                    maxArgs: 0
                  },
                  update: {
                    minArgs: 2,
                    maxArgs: 2
                  }
                },
                pageAction: {
                  getPopup: {
                    minArgs: 1,
                    maxArgs: 1
                  },
                  getTitle: {
                    minArgs: 1,
                    maxArgs: 1
                  },
                  hide: {
                    minArgs: 1,
                    maxArgs: 1,
                    fallbackToNoCallback: !0
                  },
                  setIcon: {
                    minArgs: 1,
                    maxArgs: 1
                  },
                  setPopup: {
                    minArgs: 1,
                    maxArgs: 1,
                    fallbackToNoCallback: !0
                  },
                  setTitle: {
                    minArgs: 1,
                    maxArgs: 1,
                    fallbackToNoCallback: !0
                  },
                  show: {
                    minArgs: 1,
                    maxArgs: 1,
                    fallbackToNoCallback: !0
                  }
                },
                permissions: {
                  contains: {
                    minArgs: 1,
                    maxArgs: 1
                  },
                  getAll: {
                    minArgs: 0,
                    maxArgs: 0
                  },
                  remove: {
                    minArgs: 1,
                    maxArgs: 1
                  },
                  request: {
                    minArgs: 1,
                    maxArgs: 1
                  }
                },
                runtime: {
                  getBackgroundPage: {
                    minArgs: 0,
                    maxArgs: 0
                  },
                  getPlatformInfo: {
                    minArgs: 0,
                    maxArgs: 0
                  },
                  openOptionsPage: {
                    minArgs: 0,
                    maxArgs: 0
                  },
                  requestUpdateCheck: {
                    minArgs: 0,
                    maxArgs: 0
                  },
                  sendMessage: {
                    minArgs: 1,
                    maxArgs: 3
                  },
                  sendNativeMessage: {
                    minArgs: 2,
                    maxArgs: 2
                  },
                  setUninstallURL: {
                    minArgs: 1,
                    maxArgs: 1
                  }
                },
                sessions: {
                  getDevices: {
                    minArgs: 0,
                    maxArgs: 1
                  },
                  getRecentlyClosed: {
                    minArgs: 0,
                    maxArgs: 1
                  },
                  restore: {
                    minArgs: 0,
                    maxArgs: 1
                  }
                },
                storage: {
                  local: {
                    clear: {
                      minArgs: 0,
                      maxArgs: 0
                    },
                    get: {
                      minArgs: 0,
                      maxArgs: 1
                    },
                    getBytesInUse: {
                      minArgs: 0,
                      maxArgs: 1
                    },
                    remove: {
                      minArgs: 1,
                      maxArgs: 1
                    },
                    set: {
                      minArgs: 1,
                      maxArgs: 1
                    }
                  },
                  managed: {
                    get: {
                      minArgs: 0,
                      maxArgs: 1
                    },
                    getBytesInUse: {
                      minArgs: 0,
                      maxArgs: 1
                    }
                  },
                  sync: {
                    clear: {
                      minArgs: 0,
                      maxArgs: 0
                    },
                    get: {
                      minArgs: 0,
                      maxArgs: 1
                    },
                    getBytesInUse: {
                      minArgs: 0,
                      maxArgs: 1
                    },
                    remove: {
                      minArgs: 1,
                      maxArgs: 1
                    },
                    set: {
                      minArgs: 1,
                      maxArgs: 1
                    }
                  }
                },
                tabs: {
                  captureVisibleTab: {
                    minArgs: 0,
                    maxArgs: 2
                  },
                  create: {
                    minArgs: 1,
                    maxArgs: 1
                  },
                  detectLanguage: {
                    minArgs: 0,
                    maxArgs: 1
                  },
                  discard: {
                    minArgs: 0,
                    maxArgs: 1
                  },
                  duplicate: {
                    minArgs: 1,
                    maxArgs: 1
                  },
                  executeScript: {
                    minArgs: 1,
                    maxArgs: 2
                  },
                  get: {
                    minArgs: 1,
                    maxArgs: 1
                  },
                  getCurrent: {
                    minArgs: 0,
                    maxArgs: 0
                  },
                  getZoom: {
                    minArgs: 0,
                    maxArgs: 1
                  },
                  getZoomSettings: {
                    minArgs: 0,
                    maxArgs: 1
                  },
                  goBack: {
                    minArgs: 0,
                    maxArgs: 1
                  },
                  goForward: {
                    minArgs: 0,
                    maxArgs: 1
                  },
                  highlight: {
                    minArgs: 1,
                    maxArgs: 1
                  },
                  insertCSS: {
                    minArgs: 1,
                    maxArgs: 2
                  },
                  move: {
                    minArgs: 2,
                    maxArgs: 2
                  },
                  query: {
                    minArgs: 1,
                    maxArgs: 1
                  },
                  reload: {
                    minArgs: 0,
                    maxArgs: 2
                  },
                  remove: {
                    minArgs: 1,
                    maxArgs: 1
                  },
                  removeCSS: {
                    minArgs: 1,
                    maxArgs: 2
                  },
                  sendMessage: {
                    minArgs: 2,
                    maxArgs: 3
                  },
                  setZoom: {
                    minArgs: 1,
                    maxArgs: 2
                  },
                  setZoomSettings: {
                    minArgs: 1,
                    maxArgs: 2
                  },
                  update: {
                    minArgs: 1,
                    maxArgs: 2
                  }
                },
                topSites: {
                  get: {
                    minArgs: 0,
                    maxArgs: 0
                  }
                },
                webNavigation: {
                  getAllFrames: {
                    minArgs: 1,
                    maxArgs: 1
                  },
                  getFrame: {
                    minArgs: 1,
                    maxArgs: 1
                  }
                },
                webRequest: {
                  handlerBehaviorChanged: {
                    minArgs: 0,
                    maxArgs: 0
                  }
                },
                windows: {
                  create: {
                    minArgs: 0,
                    maxArgs: 1
                  },
                  get: {
                    minArgs: 1,
                    maxArgs: 2
                  },
                  getAll: {
                    minArgs: 0,
                    maxArgs: 1
                  },
                  getCurrent: {
                    minArgs: 0,
                    maxArgs: 1
                  },
                  getLastFocused: {
                    minArgs: 0,
                    maxArgs: 1
                  },
                  remove: {
                    minArgs: 1,
                    maxArgs: 1
                  },
                  update: {
                    minArgs: 2,
                    maxArgs: 2
                  }
                }
              };
              if (Object.keys(o).length === 0) throw new Error("api-metadata.json has not been included in browser-polyfill");
              class a extends WeakMap {
                constructor(v, _ = void 0) {
                  super(_), this.createItem = v;
                }
                get(v) {
                  return this.has(v) || this.set(v, this.createItem(v)), super.get(v);
                }
              }
              const c = w => w && typeof w == "object" && typeof w.then == "function",
                l = (w, v) => (..._) => {
                  i.runtime.lastError ? w.reject(new Error(i.runtime.lastError.message)) : v.singleCallbackArg || _.length <= 1 && v.singleCallbackArg !== !1 ? w.resolve(_[0]) : w.resolve(_);
                },
                u = w => w == 1 ? "argument" : "arguments",
                d = (w, v) => function (T, ...C) {
                  if (C.length < v.minArgs) throw new Error(`Expected at least ${v.minArgs} ${u(v.minArgs)} for ${w}(), got ${C.length}`);
                  if (C.length > v.maxArgs) throw new Error(`Expected at most ${v.maxArgs} ${u(v.maxArgs)} for ${w}(), got ${C.length}`);
                  return new Promise((U, O) => {
                    if (v.fallbackToNoCallback) try {
                      T[w](...C, l({
                        resolve: U,
                        reject: O
                      }, v));
                    } catch (S) {
                      console.warn(`${w} API method doesn't seem to support the callback parameter, falling back to call it without a callback: `, S), T[w](...C), v.fallbackToNoCallback = !1, v.noCallback = !0, U();
                    } else v.noCallback ? (T[w](...C), U()) : T[w](...C, l({
                      resolve: U,
                      reject: O
                    }, v));
                  });
                },
                h = (w, v, _) => new Proxy(v, {
                  apply(T, C, U) {
                    return _.call(C, w, ...U);
                  }
                });
              let f = Function.call.bind(Object.prototype.hasOwnProperty);
              const p = (w, v = {}, _ = {}) => {
                  let T = Object.create(null),
                    C = {
                      has(O, S) {
                        return S in w || S in T;
                      },
                      get(O, S, k) {
                        if (S in T) return T[S];
                        if (!(S in w)) return;
                        let I = w[S];
                        if (typeof I == "function") {
                          if (typeof v[S] == "function") I = h(w, w[S], v[S]);else if (f(_, S)) {
                            let M = d(S, _[S]);
                            I = h(w, w[S], M);
                          } else I = I.bind(w);
                        } else if (typeof I == "object" && I !== null && (f(v, S) || f(_, S))) I = p(I, v[S], _[S]);else if (f(_, "*")) I = p(I, v[S], _["*"]);else return Object.defineProperty(T, S, {
                          configurable: !0,
                          enumerable: !0,
                          get() {
                            return w[S];
                          },
                          set(M) {
                            w[S] = M;
                          }
                        }), I;
                        return T[S] = I, I;
                      },
                      set(O, S, k, I) {
                        return S in T ? T[S] = k : w[S] = k, !0;
                      },
                      defineProperty(O, S, k) {
                        return Reflect.defineProperty(T, S, k);
                      },
                      deleteProperty(O, S) {
                        return Reflect.deleteProperty(T, S);
                      }
                    },
                    U = Object.create(w);
                  return new Proxy(U, C);
                },
                y = w => ({
                  addListener(v, _, ...T) {
                    v.addListener(w.get(_), ...T);
                  },
                  hasListener(v, _) {
                    return v.hasListener(w.get(_));
                  },
                  removeListener(v, _) {
                    v.removeListener(w.get(_));
                  }
                }),
                g = new a(w => typeof w != "function" ? w : function (_) {
                  const T = p(_, {}, {
                    getContent: {
                      minArgs: 0,
                      maxArgs: 0
                    }
                  });
                  w(T);
                }),
                b = new a(w => typeof w != "function" ? w : function (_, T, C) {
                  let U = !1,
                    O,
                    S = new Promise(P => {
                      O = function (B) {
                        U = !0, P(B);
                      };
                    }),
                    k;
                  try {
                    k = w(_, T, O);
                  } catch (P) {
                    k = Promise.reject(P);
                  }
                  const I = k !== !0 && c(k);
                  if (k !== !0 && !I && !U) return !1;
                  const M = P => {
                    P.then(B => {
                      C(B);
                    }, B => {
                      let z;
                      B && (B instanceof Error || typeof B.message == "string") ? z = B.message : z = "An unexpected error occurred", C({
                        __mozWebExtensionPolyfillReject__: !0,
                        message: z
                      });
                    }).catch(B => {
                      console.error("Failed to send onMessage rejected reply", B);
                    });
                  };
                  return M(I ? k : S), !0;
                }),
                A = ({
                  reject: w,
                  resolve: v
                }, _) => {
                  i.runtime.lastError ? i.runtime.lastError.message === r ? v() : w(new Error(i.runtime.lastError.message)) : _ && _.__mozWebExtensionPolyfillReject__ ? w(new Error(_.message)) : v(_);
                },
                x = (w, v, _, ...T) => {
                  if (T.length < v.minArgs) throw new Error(`Expected at least ${v.minArgs} ${u(v.minArgs)} for ${w}(), got ${T.length}`);
                  if (T.length > v.maxArgs) throw new Error(`Expected at most ${v.maxArgs} ${u(v.maxArgs)} for ${w}(), got ${T.length}`);
                  return new Promise((C, U) => {
                    const O = A.bind(null, {
                      resolve: C,
                      reject: U
                    });
                    T.push(O), _.sendMessage(...T);
                  });
                },
                E = {
                  devtools: {
                    network: {
                      onRequestFinished: y(g)
                    }
                  },
                  runtime: {
                    onMessage: y(b),
                    onMessageExternal: y(b),
                    sendMessage: x.bind(null, "sendMessage", {
                      minArgs: 1,
                      maxArgs: 3
                    })
                  },
                  tabs: {
                    sendMessage: x.bind(null, "sendMessage", {
                      minArgs: 2,
                      maxArgs: 3
                    })
                  }
                },
                m = {
                  clear: {
                    minArgs: 1,
                    maxArgs: 1
                  },
                  get: {
                    minArgs: 1,
                    maxArgs: 1
                  },
                  set: {
                    minArgs: 1,
                    maxArgs: 1
                  }
                };
              return o.privacy = {
                network: {
                  "*": m
                },
                services: {
                  "*": m
                },
                websites: {
                  "*": m
                }
              }, p(i, E, o);
            };
          n.exports = s(chrome);
        } else n.exports = globalThis.browser;
      });
    }(_s)), _s.exports;
  }
  var WE = HE();
  const xs = Ba(WE);
  function GE(t) {
    return VE(Ud(Dd({}, t), {
      sendMessage(e, n) {
        if (n == null) return xs.runtime.sendMessage(e);
        const r = typeof n == "number" ? {
          tabId: n
        } : n;
        return xs.tabs.sendMessage(r.tabId, e, r.frameId != null ? {
          frameId: r.frameId
        } : void 0);
      },
      addRootListener(e) {
        const n = (r, s) => e(typeof r == "object" ? Ud(Dd({}, r), {
          sender: s
        }) : r);
        return xs.runtime.onMessage.addListener(n), () => xs.runtime.onMessage.removeListener(n);
      }
    }));
  }
  const RuntimeMessenger = GE(),
    ZE = 6e4;
  class zd {
    static #e = ExtensionStorage.defineItem("session:ticker_navigation_intent", {
      init: () => null
    });
    static async set(e) {
      await this.#e.setValue({
        path: e,
        createdAt: Date.now()
      });
    }
    static async get() {
      try {
        const e = await this.#e.getValue();
        return !e || (await this.#e.removeValue(), Date.now() - e.createdAt > ZE) ? null : e.path;
      } catch (e) {
        return console.error("Failed to read ticker navigation intent", e), null;
      }
    }
    static async clear() {
      try {
        await this.#e.removeValue();
      } catch (e) {
        console.error("Failed to clear ticker navigation intent", e);
      }
    }
  }
  class EncryptedAccountStore {
    static mutex = new fe();
    static #e = ExtensionStorage.defineItem("local:encrypted_keys", {
      init: () => []
    });
    static async list() {
      return this.mutex.runExclusive(async () => this.#e.getValue());
    }
    static async get(e) {
      return (await this.list()).find(r => r.address === e);
    }
    static async mustGet(e) {
      const n = await this.get(e);
      if (!n) throw new Error(`Key with address ${e} not found`);
      return n;
    }
    static async append(...e) {
      return this.mutex.runExclusive(async () => {
        const n = await this.#e.getValue();
        for (const r of e) if (n.some(s => s.address === r.address)) throw new Error(`Address '${r.address}' already exists`);
        return this.#e.setValue([...n, ...e]);
      });
    }
    static async delete(e) {
      return this.mutex.runExclusive(async () => {
        const n = await this.#e.getValue();
        return this.#e.setValue(n.filter(r => r.address !== e));
      });
    }
    static async update(e, n) {
      return this.mutex.runExclusive(async () => {
        const r = await this.#e.getValue();
        return this.#e.setValue(r.map(s => s.address === e ? {
          ...s,
          ...n
        } : s));
      });
    }
    static async reorder(e) {
      return this.mutex.runExclusive(async () => {
        const n = await this.#e.getValue();
        if (e.length !== n.length || new Set(e).size !== e.length) throw new Error("Wallet order must list each stored wallet exactly once");
        const r = [];
        for (const s of e) {
          const i = n.find(o => o.address === s);
          if (!i) throw new Error(`Failed to find key with address ${s}`);
          r.push(i);
        }
        return this.#e.setValue(r);
      });
    }
    static async reset() {
      return this.mutex.runExclusive(async () => this.#e.setValue([]));
    }
  }
  // Recovered subsystem: WalletEncryption. 
  class WalletEncryption {
    static #e = new fe();
    static #t = ExtensionStorage.defineItem("session:encryption_key", {
      fallback: null
    });
    static #n = ExtensionStorage.defineItem("local:password_hash", {
      init: () => null
    });
    static #r = ExtensionStorage.defineItem("local:prf_wrapped_encryption_key", {
      init: () => null
    });
    static async assertHashMatchesCachedKey(e, n) {
      const r = await PasswordCipher.fromJson(n);
      if (Encoding.marshalBase64(await r.hash()) !== e) throw new Error("unauthorized");
    }
    static async assertKeyDecryptsStoredKey(e) {
      const n = (await EncryptedAccountStore.list()).find(r => r.type === "mnemonic" || r.type === "standalone");
      if (n) try {
        const bytes = await e.decrypt(Encoding.unmarshalBase64(n.requiresPassphrase ? n.mnemonic : n.privateKey));
        bytes.fill(0);
      } catch {
        throw new Error("unauthorized");
      }
    }
    static async verifyOrBackfillHash(e) {
      const n = Encoding.marshalBase64(await e.hash()),
        r = await this.#n.getValue();
      if (r) {
        if (r !== n) throw new Error("unauthorized");
        return;
      }
      const s = await this.#t.getValue();
      s ? await this.assertHashMatchesCachedKey(n, s) : await this.assertKeyDecryptsStoredKey(e), await this.#n.setValue(n);
    }
    static async unlock(e) {
      return this.#e.runExclusive(async () => {
        if (!e) throw new Error("unauthorized");
        const n = await WalletSettings.get(),
          r = Encoding.unmarshalBase64(n.passwordSalt),
          s = await PasswordCipher.fromPassword(e, r);
        await this.verifyOrBackfillHash(s), await this.#t.setValue(await s.toJson());
      });
    }
    static async verifyPassword(e) {
      return this.#e.runExclusive(async () => {
        const n = await this.#t.getValue();
        if (!n) throw new Error("unauthorized");
        const r = await WalletSettings.get(),
          s = Encoding.unmarshalBase64(r.passwordSalt),
          i = await PasswordCipher.fromPassword(e, s),
          o = Encoding.marshalBase64(await i.hash());
        await this.assertHashMatchesCachedKey(o, n), (await this.#n.getValue()) || (await this.#n.setValue(o));
      });
    }
    static async reset(e) {
      return this.#e.runExclusive(async () => {
        const n = PasswordCipher.generateSalt();
        await WalletSettings.update({
          passwordSalt: Encoding.marshalBase64(n)
        });
        const r = await PasswordCipher.fromPassword(e, n),
          s = Encoding.marshalBase64(await r.hash());
        await this.#n.setValue(s), await this.#t.setValue(await r.toJson());
      });
    }
    static async resetHash() {
      return this.#e.runExclusive(async () => {
        await this.#n.setValue(null);
      });
    }
    static async get() {
      return this.#e.runExclusive(async () => {
        const e = await this.#t.getValue();
        return e ? PasswordCipher.fromJson(e) : void 0;
      });
    }
    static async mustGet() {
      const e = await this.get();
      if (!e) throw new Error("Encryption key not found");
      return e;
    }
    static async encrypt(e) {
      return (await this.mustGet()).encrypt(e);
    }
    static async decrypt(e) {
      return (await this.mustGet()).decrypt(e);
    }
    static async lock() {
      return this.#e.runExclusive(async () => {
        await this.#t.setValue(null);
      });
    }
    static async enablePasskey({ credentialId, kdfSalt, secret }) {
      return this.#e.runExclusive(async () => {
        decodeCredentialId(credentialId);
        const current = await this.#t.getValue();
        if (!current) throw new Error("unauthorized");
        const key = await derivePasskeyWrappingKey(secret, kdfSalt);
        const plaintext = new TextEncoder().encode(JSON.stringify(current));
        try {
          const wrappedKey = Encoding.marshalBase64(await new PasswordCipher(key).encrypt(plaintext));
          await this.#r.setValue({ credentialId, kdfSalt, wrappedKey });
        } finally {
          plaintext.fill(0);
        }
      });
    }
    static async getPasskeySettings() {
      const record = await this.#r.getValue();
      return {
        passkeyCredentialId: record?.credentialId ?? null,
        passkeyKdfSalt: record?.kdfSalt ?? null,
      };
    }
    static async disablePasskey() {
      return this.#e.runExclusive(async () => {
        const wasEnabled = !!await this.#r.getValue();
        await this.clearLegacyPasskey();
        await this.#r.setValue(null);
        return { wasEnabled };
      });
    }
    static async unwrapFromPasskey(output) {
      return this.#e.runExclusive(async () => {
        const record = await this.#r.getValue();
        if (!record) throw new Error("No PRF passkey configured. Unlock with your wallet password.");
        const key = await derivePasskeyWrappingKey(output, record.kdfSalt);
        const plaintext = await new PasswordCipher(key).decrypt(Encoding.unmarshalBase64(record.wrappedKey));
        try {
          const sessionKey = JSON.parse(new TextDecoder().decode(plaintext));
          await this.verifyOrBackfillHash(await PasswordCipher.fromJson(sessionKey));
          await this.#t.setValue(sessionKey);
        } finally {
          plaintext.fill(0);
        }
      });
    }
    static async clearLegacyPasskey() {
      if (await ExtensionStorage.getItem("local:wrapped_encryption_key") != null) {
        await ExtensionStorage.removeItem("local:wrapped_encryption_key");
      }
    }
    static async clearWrappedKey() {
      return this.disablePasskey();
    }
  }
  const Fd = ExtensionStorage.defineItem("session:side_panel_window_ids", {
      fallback: []
    }),
    Mt = $,
    Kd = 400,
    YE = 600,
    Ts = 20,
    Vd = 400,
    XE = 200;
  // Recovered subsystem: ApprovalWindowManager. 
  class ApprovalWindowManager {
    static #e;
    static #t = new Set();
    static #n = Promise.resolve();
    static #r = null;
    static #s = null;
    static #o = !1;
    static isPasskeyPopupSender(e) {
      return zn(e) && new URL(e.url).pathname === "/passkey.html";
    }
    static async isSidePanelOpen() {
      return $.runtime.getContexts ? (await $.runtime.getContexts({
        contextTypes: ["SIDE_PANEL"]
      })).length > 0 : !1;
    }
    static persistsSidePanelWindowIds() {
      return typeof $.sidePanel < "u" && Mt.sidePanel.onClosed !== void 0;
    }
    static restoreSidePanelWindowIds() {
      this.persistsSidePanelWindowIds() && (this.#n = Fd.getValue().catch(e => (console.error("Failed to restore side panel windows", e), [])).then(e => {
        e.forEach(n => this.#t.add(n));
      }));
    }
    static trackSidePanel(e, n) {
      const r = () => n ? this.#t.add(e) : this.#t.delete(e);
      r(), this.persistsSidePanelWindowIds() && this.#n.then(() => (r(), Fd.setValue([...this.#t]))).catch(s => {
        console.error("Failed to persist side panel windows", s);
      });
    }
    static async isSidePanelOpenInWindow(e) {
      if (await this.#n, this.#t.has(e)) return !0;
      if (!$.runtime.getContexts) return !1;
      try {
        return (await $.runtime.getContexts({
          contextTypes: ["SIDE_PANEL"]
        })).some(r => r.windowId === e);
      } catch {
        return !1;
      }
    }
    static async navigateSidePanel(e, n, r) {
      await RuntimeMessenger.sendMessage("navigateToApproval", {
        requestId: e,
        origin: n,
        path: r
      });
    }
    static async notifyApprovalCompletion(e) {
      try {
        await RuntimeMessenger.sendMessage("approvalCompleted", {
          requestId: e
        });
      } catch {}
    }
    static async notifyAutoEarnDeposit(e, n) {
      try {
        await RuntimeMessenger.sendMessage("autoEarnDeposited", {
          address: e,
          mints: n
        });
      } catch {}
    }
    static async notifyAccountListChanged() {
      try {
        await RuntimeMessenger.sendMessage("accountListChanged", {});
      } catch (e) {
        console.warn("Failed to notify open wallet views of an account list change", e);
      }
    }
    static async notifyWalletLockStateChanged() {
      try {
        await RuntimeMessenger.sendMessage("walletLockStateChanged", {});
      } catch {}
    }
    static async closeSidePanelInWindow(e) {
      try {
        typeof $.sidePanel < "u" && e !== void 0 ? await Mt.sidePanel.close({
          windowId: e
        }) : Mt.sidebarAction && (await Mt.sidebarAction.close());
      } catch {}
    }
    static async createApprovalWindow(e, n, r) {
      if (this.#e) try {
        await $.windows.remove(this.#e);
      } catch {}
      const s = new URLSearchParams({
          id: e,
          origin: n
        }).toString(),
        i = await $.windows.getCurrent(),
        o = {
          url: `popup.html#${r}?${s}`,
          type: "popup",
          incognito: !1,
          focused: !0,
          width: Kd + Ts,
          height: YE + Ts
        };
      let a;
      try {
        a = await $.windows.create({
          ...o,
          left: Math.max(0, (i.left ?? 0) + (i.width ?? 0) - Kd)
        });
      } catch (c) {
        if (c instanceof Error && c.message.includes("Invalid value for bounds.")) a = await $.windows.create(o);else throw c;
      }
      if (!a?.id) throw new Error("Failed to open popup for approval");
      return this.#e = a.id, a.id;
    }
    static approvalHandler(requestId, page, validate, signal, finish) {
      let validating = false;
      return async ({ data, sender }) => {
        if (!zn(sender) || data?.id !== requestId || typeof data.isApproved !== "boolean" || signal.aborted) return {};
        if (validate && data.isApproved === true) {
          if (new URL(sender.url).pathname !== page) throw new Error("Unauthorized approval view.");
          if (validating) throw new Error("The approval is already being verified.");
          validating = true;
          try {
            await validate(data.signingPassphrase, signal);
          } finally {
            validating = false;
          }
        }
        signal.throwIfAborted();
        finish({
          isApproved: data.isApproved,
          signatures: data.signatures,
          lastValidBlockHeight: data.lastValidBlockHeight,
          ocmsUnsupported: data.ocmsUnsupported
        });
        return {};
      };
    }
    static async waitForUserApproval(e, n, r, s, validate) {
      return new Promise(i => {
        const active = new AbortController();
        const o = u => {
            if (active.signal.aborted) return;
            active.abort();
            this.#r = null, c(), clearTimeout(l), $.windows.onRemoved.removeListener(a), $.windows.remove(n), i({
              ...u,
              viewMode: "popup"
            });
          },
          a = u => {
            u === n && o({
              isApproved: !1
            });
          };
        $.windows.onRemoved.addListener(a);
        const c = RuntimeMessenger.onMessage("approve",
            this.approvalHandler(e, "/popup.html", validate, active.signal, o)),
          l = setTimeout(() => {
            o({
              isApproved: !1
            });
          }, r * 1e3);
        this.#r = {
          cancel: o,
          outlivesPanel: s
        };
      });
    }
    static async waitForUserApprovalFromSidePanel(e, n, validate) {
      return new Promise(r => {
        const active = new AbortController();
        const s = c => {
            if (active.signal.aborted) return;
            active.abort();
            this.#r = null, o(), clearTimeout(a), $.windows.onRemoved.removeListener(i), this.notifyApprovalCompletion(e), r({
              ...c,
              viewMode: "sidepanel"
            });
          },
          i = c => {
            this.#t.has(c) && s({
              isApproved: !1
            });
          };
        $.windows.onRemoved.addListener(i);
        const o = RuntimeMessenger.onMessage("approve",
            this.approvalHandler(e, "/sidepanel.html", validate, active.signal, s)),
          a = setTimeout(() => {
            s({
              isApproved: !1
            });
          }, n * 1e3);
        this.#r = {
          cancel: s,
          outlivesPanel: !1
        };
      });
    }
    static async runPasskeyPopup() {
      if (this.#o || this.#s) return {
        success: !1,
        error: "A biometric popup is already in progress"
      };
      this.#o = !0;
      try {
        const e = crypto.randomUUID(),
          n = new URLSearchParams({
            requestId: e
          }),
          s = `${$.runtime.getURL("/passkey.html")}?${n.toString()}`,
          i = await $.windows.getCurrent(),
          o = {
            url: s,
            type: "popup",
            focused: !0,
            width: Vd + Ts,
            height: XE + Ts
          };
        let a;
        try {
          a = await $.windows.create({
            ...o,
            left: Math.max(0, (i.left ?? 0) + (i.width ?? 0) - Vd)
          });
        } catch (c) {
          if (c instanceof Error && c.message.includes("Invalid value for bounds.")) a = await $.windows.create(o);else throw c;
        }
        return a?.id ? await new Promise(c => {
          const l = f => {
              this.#s = null, d(), clearTimeout(h), $.windows.onRemoved.removeListener(u), $.windows.remove(a.id).catch(p => {
                console.error("Failed to close passkey window", p);
              }), c(f);
            },
            u = f => {
              f === a.id && l({
                success: !1,
                error: "Biometric window was closed",
                cancelled: !0
              });
            };
          $.windows.onRemoved.addListener(u);
          const d = RuntimeMessenger.onMessage("passkeyPopupResult", ({
              data: f,
              sender: p
            }) => {
              if (!this.isPasskeyPopupSender(p) || f.requestId !== e) return {};
              const {
                requestId: y,
                ...g
              } = f;
              return l(g), {};
            }),
            h = setTimeout(() => {
              l({
                success: !1,
                error: "Biometric prompt timed out"
              });
            }, 6e4);
          this.#s = l;
        }) : {
          success: !1,
          error: "Failed to open biometric window"
        };
      } finally {
        this.#o = !1;
      }
    }
    static cancelPendingPasskeyPopup() {
      this.#s && this.#s({
        success: !1,
        error: "Biometric prompt cancelled",
        cancelled: !0
      });
    }
    static async updateIcon(e) {
      e ? await $.action.setIcon({
        path: {
          16: "/icon/16-locked.png",
          32: "/icon/32-locked.png",
          48: "/icon/48-locked.png",
          128: "/icon/128-locked.png"
        }
      }) : await $.action.setIcon({
        path: {
          16: "/icon/16.png",
          32: "/icon/32.png",
          48: "/icon/48.png",
          128: "/icon/128.png"
        }
      });
    }
    static async init() {
      this.restoreSidePanelWindowIds(), $.windows.onRemoved.addListener(n => {
        this.trackSidePanel(n, !1);
      }), typeof $.sidePanel < "u" && Mt.sidePanel.onClosed?.addListener(({
        windowId: n
      }) => {
        this.trackSidePanel(n, !1);
      }), $.runtime.onConnect.addListener(n => {
        n.name !== "panel" || !zn(n.sender) || n.onDisconnect.addListener(() => {
          this.cancelPanelApproval(), this.cancelPendingPasskeyPopup();
        });
      }), $.action.onClicked.addListener(n => {
        const r = n.windowId;
        if (!r) {
          console.warn(`[BrowserManager] No windowId available for tab ${n.id}`);
          return;
        }
        this.openSidePanelInWindow(r);
      });
      const {
        uiMode: e
      } = await WalletSettings.get();
      await ApprovalWindowManager.setUiMode(e);
    }
    static async setUiMode(e, n) {
      TE() && e === "sidepanel" && (e = "popup"), this.#r?.cancel({
        isApproved: !1
      }), this.cancelPendingPasskeyPopup(), e === "sidepanel" && n !== void 0 && this.trackSidePanel(n, !0), await $.action.setPopup({
        popup: e === "sidepanel" ? "" : "popup.html"
      });
      let r;
      if (typeof $.sidePanel < "u") {
        const [,, s] = await Promise.all([$.sidePanel.setOptions({
          enabled: !0
        }), $.sidePanel.setPanelBehavior({
          openPanelOnActionClick: !1
        }), WalletSettings.update({
          uiMode: e
        })]);
        r = s;
      } else r = await WalletSettings.update({
        uiMode: e
      });
      return await this.#n, e === "popup" && this.#t.size > 0 && (await Promise.all([...this.#t].map(s => this.closeSidePanelInWindow(s))), [...this.#t].forEach(s => this.trackSidePanel(s, !1))), {
        previous: r.previous.uiMode,
        current: r.current.uiMode
      };
    }
    static openSidePanelInWindow(e) {
      typeof $.sidePanel < "u" ? this.openSidePanelChrome(e) : Mt.sidebarAction && this.openSidebarFirefox(e);
    }
    static cancelPanelApproval() {
      this.#r?.outlivesPanel || this.#r?.cancel({
        isApproved: !1
      });
    }
    static openSidebarFirefox(e) {
      this.cancelPanelApproval(), Mt.sidebarAction.toggle().then(() => Mt.sidebarAction.isOpen({
        windowId: e
      })).then(n => {
        this.trackSidePanel(e, n);
      }).catch(() => {
        console.warn("[BrowserManager] Firefox sidebar toggle failed");
      });
    }
    static openSidePanelChrome(e) {
      if (this.cancelPanelApproval(), this.#t.has(e)) {
        this.closeSidePanelInWindow(e), this.trackSidePanel(e, !1);
        return;
      }
      const n = this.#n.then(() => this.#t.has(e));
      $.sidePanel.open({
        windowId: e
      }).then(async () => {
        if (await n) {
          await this.closeSidePanelInWindow(e), this.trackSidePanel(e, !1);
          return;
        }
        this.trackSidePanel(e, !0);
      }).catch(r => {
        console.error(`[BrowserManager] Failed to open side panel in window ${e}:`, r);
      });
    }
    static async createContextWindow(e, n) {
      if (n !== void 0 ? await this.isSidePanelOpenInWindow(n) : await this.isSidePanelOpen()) try {
        return await RuntimeMessenger.sendMessage("tickerNavigationIntentReady", {
          path: e
        }), {
          ok: !0,
          surface: "sidepanel"
        };
      } catch {}
      return await zd.set(e), (await this.tryOpenPopup()) ? {
        ok: !0,
        surface: "popup"
      } : (await zd.clear(), {
        ok: !1,
        surface: "popup"
      });
    }
    static async tryOpenPopup() {
      try {
        return await $.action.openPopup(), !0;
      } catch {}
      const e = await $.action.getPopup({});
      await $.action.setPopup({
        popup: "popup.html"
      });
      try {
        return await $.action.openPopup(), !0;
      } catch {
        return !1;
      } finally {
        await $.action.setPopup({
          popup: e
        });
      }
    }
    static async promptForUserApproval({
      requestId: e,
      origin: n,
      path: r,
      timeoutSeconds: s = 300,
      forcePopup: i = !1,
      validate
    }) {
      this.#r?.cancel({
        isApproved: !1
      });
      const {
          uiMode: o
        } = await WalletSettings.get(),
        a = !i && o === "sidepanel" && (await this.isSidePanelOpen()),
        c = a && !$n(n) && !(await WalletEncryption.get());
      if (a && !c) try {
        return await this.navigateSidePanel(e, n, r), this.waitForUserApprovalFromSidePanel(e, s, validate);
      } catch (u) {
        console.warn("[BrowserManager] Sidepanel navigation failed, using popup:", u);
      }
      const l = await this.createApprovalWindow(e, n, r);
      return this.waitForUserApproval(e, l, s, c, validate);
    }
  }
  const jd = (t, e) => typeof t == "number" && Number.isFinite(t) ? t : typeof e == "number" && Number.isFinite(e) ? e : void 0;
  class bn {
    static #e = 864e5;
    static #t = new fe();
    static #n = ExtensionStorage.defineItem("local:account_balances", {
      fallback: {
        balances: {}
      }
    });
    static async list() {
      return this.#t.runExclusive(async () => (await this.#n.getValue()).balances);
    }
    static async upsert(e, n) {
      return this.#t.runExclusive(async () => {
        if (!(await EncryptedAccountStore.get(e))) return;
        const r = await this.#n.getValue(),
          s = r.balances[e],
          i = jd(n.tokens, s?.tokens),
          o = jd(n.defi, s?.defi),
          a = n.hasTokens ?? s?.hasTokens;
        if (i === void 0 && o === void 0 && a === void 0) return Object.hasOwn(r.balances, e) ? (delete r.balances[e], this.#n.setValue(r)) : void 0;
        const c = {};
        return i !== void 0 && (c.tokens = i), o !== void 0 && (c.defi = o), a !== void 0 && (c.hasTokens = a), this.#n.setValue({
          ...r,
          balances: {
            ...r.balances,
            [e]: c
          }
        });
      });
    }
    static async claimDailyRefresh(e = Date.now()) {
      return this.#t.runExclusive(async () => {
        const n = await this.#n.getValue(),
          {
            lastDailyRefreshAttemptAt: r
          } = n;
        return r != null && e - r < this.#e ? !1 : (await this.#n.setValue({
          ...n,
          lastDailyRefreshAttemptAt: e
        }), !0);
      });
    }
    static async delete(e) {
      return this.#t.runExclusive(async () => {
        const n = await this.#n.getValue();
        return delete n.balances[e], this.#n.setValue(n);
      });
    }
    static async reset() {
      return this.#t.runExclusive(async () => {
        await this.#n.setValue({
          balances: {}
        });
      });
    }
  }
  class PendingMessages {
    static #e = 32;
    static #t = new fe();
    static #n = ExtensionStorage.defineItem("session:messages_cache", {
      fallback: []
    });
    static tryToUtf8(e) {
      const n = new TextDecoder("utf-8", {
        fatal: !0,
        ignoreBOM: !0
      });
      try {
        return n.decode(Encoding.unmarshalBase64(e));
      } catch {
        return e;
      }
    }
    static register(e, n) {
      const r = {
        ...n,
        id: e
      };
      return this.#t.runExclusive(async () => {
        const i = (await this.#n.getValue()).filter(o => o.id !== e);
        for (i.push({
          ...r,
          messages: r.messages.map(o => this.tryToUtf8(o))
        }); i.length > this.#e;) i.shift();
        await this.#n.setValue(i);
      });
    }
    static get(e) {
      return this.#t.runExclusive(async () => (await this.#n.getValue()).findLast(r => r.id === e));
    }
  }
  const Hd = "session:popup_cache:";
  class Wd {
    static set(e, n) {
      return ExtensionStorage.setItem(`${Hd}${e}`, n);
    }
    static get(e) {
      return ExtensionStorage.getItem(`${Hd}${e}`);
    }
  }
  class PendingTransactions {
    static #e = 64;
    static #t = new fe();
    static #n = ExtensionStorage.defineItem("session:transactions_cache", {
      fallback: []
    });
    static register(e, n) {
      const r = {
        ...n,
        id: e
      };
      return this.#t.runExclusive(async () => {
        const i = (await this.#n.getValue()).filter(o => o.id !== e);
        for (i.push(r); i.length > this.#e;) i.shift();
        await this.#n.setValue(i);
      });
    }
    static get(e) {
      return this.#t.runExclusive(async () => (await this.#n.getValue()).findLast(r => r.id === e));
    }
  }
  const JE = 10;
  class ks {
    static #e = new fe();
    static #t = ExtensionStorage.defineItem("session:trigger_jwt", {
      fallback: {}
    });
    static async get(e) {
      return this.#e.runExclusive(async () => {
        const n = await this.#t.getValue(),
          r = n[e];
        if (!r) return null;
        const s = Math.floor(Date.now() / 1e3);
        if (r.exp <= s + JE) {
          const i = {
            ...n
          };
          return delete i[e], await this.#t.setValue(i), null;
        }
        return r.token;
      });
    }
    static async set(e, n) {
      const r = this.#n(n);
      if (r === null) throw new Error("invalid trigger auth token");
      return this.#e.runExclusive(async () => {
        const s = await this.#t.getValue(),
          i = s[e];
        i?.token === n && i.exp === r || (await this.#t.setValue({
          ...s,
          [e]: {
            token: n,
            exp: r
          }
        }));
      });
    }
    static async clear(e) {
      return this.#e.runExclusive(async () => {
        const n = await this.#t.getValue();
        if (!(e in n)) return;
        const r = {
          ...n
        };
        delete r[e], await this.#t.setValue(r);
      });
    }
    static async clearAll() {
      return this.#e.runExclusive(async () => {
        await this.#t.setValue({});
      });
    }
    static #n(e) {
      const n = e.split(".");
      if (n.length !== 3) return null;
      try {
        const r = n[1].replace(/-/g, "+").replace(/_/g, "/"),
          s = (4 - r.length % 4) % 4,
          {
            exp: i
          } = JSON.parse(atob(r.padEnd(r.length + s, "=")));
        return typeof i == "number" ? i : null;
      } catch {
        return null;
      }
    }
  }
  class ca {
    static #e = new fe();
    static #t = ExtensionStorage.defineItem("session:trigger_vault", {
      fallback: {}
    });
    static async isRegistered(e) {
      return this.#e.runExclusive(async () => (await this.#t.getValue())[e] === !0);
    }
    static async markRegistered(e) {
      return this.#e.runExclusive(async () => {
        const n = await this.#t.getValue();
        n[e] !== !0 && (await this.#t.setValue({
          ...n,
          [e]: !0
        }));
      });
    }
    static async clearAll() {
      return this.#e.runExclusive(async () => {
        await this.#t.setValue({});
      });
    }
  }
  const qE = {
      STOCK_ISSUER_METADATA: "https://jup.ag/metadata/stock-issuer.json"
    },
    QE = 60 * 60 * 1e3;
  function eA(t) {
    if (!t || !Array.isArray(t.enabled)) throw new Error("Invalid stock issuer metadata");
  }
  class tA {
    static async getStockIssuers() {
      const e = await Bo.get(qE.STOCK_ISSUER_METADATA, {
        retry: 0
      }).json();
      return eA(e), e;
    }
  }
  class rA {
    #e;
    #t = new Map();
    constructor(e) {
      this.#e = e;
    }
    get(e) {
      const n = this.#t.get(e);
      if (n !== void 0) return this.#t.delete(e), this.#t.set(e, n), n;
    }
    set(e, n) {
      this.#t.delete(e), this.#t.set(e, n), this.#t.size > this.#e && this.#t.delete(this.#t.keys().next().value);
    }
    delete(e) {
      this.#t.delete(e);
    }
    get size() {
      return this.#t.size;
    }
  }
  class Jn {
    #e;
    #t = new Map();
    #n;
    constructor(e, n = Date.now) {
      this.#e = new rA(e), this.#n = n;
    }
    #r(e) {
      const n = this.#e.get(e);
      if (n) {
        if (n.expiresAt <= this.#n()) {
          this.#e.delete(e);
          return;
        }
        return n.value;
      }
    }
    #s(e, n, r) {
      this.#e.set(e, {
        value: n,
        expiresAt: this.#n() + r
      });
    }
    async load(e, n, r) {
      const s = this.#r(e);
      if (s !== void 0) return s;
      const i = this.#t.get(e);
      if (i) return i;
      const o = r();
      this.#t.set(e, o);
      try {
        const a = await o;
        return this.#s(e, a, n), a;
      } finally {
        this.#t.delete(e);
      }
    }
  }
  const sA = `So${"1".repeat(41)}`,
    iA = "So11111111111111111111111111111111111111112",
    oA = 12e4,
    aA = 15e4;
  class Gd {
    static #e = 864e5;
    static #t = new fe();
    static #n = ExtensionStorage.defineItem("session:cmc_token_index", {
      fallback: null
    });
    static get() {
      return this.#t.runExclusive(async () => {
        const e = await this.#n.getValue();
        return e && Date.now() - e.fetchedAt < this.#e ? e.rows : null;
      });
    }
    static async put(e) {
      const n = e.rows.reduce((s, [, i]) => s + i.length, 0);
      if (e.rows.length > oA || n > aA) throw new Error("CMC index too large");
      const r = this.toRows(e);
      return e.rows.length > 0 && r.length === 0 && console.warn(`CMC index yielded no Solana mints across ${e.rows.length} slugs`), this.#t.runExclusive(async () => (await this.#n.setValue({
        fetchedAt: Date.now(),
        rows: r
      }), r));
    }
    static toRows({
      rows: e
    }) {
      const n = new Set();
      return e.flatMap(([r, s]) => {
        if (n.has(r)) return [];
        n.add(r);
        const i = s.filter(o => !o.startsWith("0x") && ve(o)).map(o => o === sA ? iA : o);
        return i.length > 0 ? [[r, i]] : [];
      });
    }
  }
  class Cs {
    #e;
    constructor(e) {
      this.#e = new Jn(e);
    }
    load(e, n, r) {
      return this.#e.load(Cs.#t(e), n, r);
    }
    static #t({
      query: e,
      filters: n,
      limit: r,
      sortBy: s,
      searchFields: i
    }) {
      return JSON.stringify([e, n, r, s, i]);
    }
  }
  const cA = 6e4,
    lA = 1e4,
    Zd = 300,
    Yd = 100,
    Xd = 8,
    Jd = {
      FULL: 1,
      EXISTS: 0
    };
  // Recovered subsystem: BackgroundMessenger. 
  class BackgroundMessenger {
    static #e = new Cs(Zd);
    static #t = new Jn(Yd);
    static #n = new Zs(Xd);
    static #r = new Jn(1);
    static assertIsTickerSite(e) {
      if (Lo(e), !C0(e?.url) || !O0(e?.tab?.url) || e?.frameId !== 0) throw new Error("unauthorized");
    }
    static assertIsCoinMarketCap(e) {
      const n = e?.url;
      if (!n || !Un.coinMarketCap.test(n)) throw new Error("unauthorized");
    }
    static assertTickerMetricEvent(e) {
      if (e !== "hovered" && e !== "clicked" && e !== "opened" && e !== "cta_clicked" && e !== "popover_result" && e !== "popover_interaction") throw new Error("invalid ticker metric event");
    }
    static parseUrl(e) {
      try {
        return new URL(e);
      } catch {
        throw new Error("unauthorized");
      }
    }
    static getSenderTickerSite(e) {
      const n = Object.keys(Un).find(r => Un[r].test(e.url ?? ""));
      if (!n) throw new Error("unauthorized");
      return n;
    }
    static authenticateWalletRequest(request, sender) {
      return authorizeWalletRequest(request, sender, $.runtime);
    }
    static init() {
      this.#e = new Cs(Zd), this.#t = new Jn(Yd), this.#n = new Zs(Xd), this.#r = new Jn(1), RuntimeMessenger.onMessage("connect", ({
        data: e,
        sender: n
      }) => WalletService.connect(e, this.authenticateWalletRequest(e, n))), RuntimeMessenger.onMessage("disconnect", ({
        data: e,
        sender: n
      }) => (this.authenticateWalletRequest(e, n), WalletService.disconnect(e))), RuntimeMessenger.onMessage("signMessages", ({
        data: e,
        sender: n
      }) => WalletService.signMessages(e, this.authenticateWalletRequest(e, n))), RuntimeMessenger.onMessage("signOffchainMessage", ({
        data: e,
        sender: n
      }) => WalletService.signOffchainMessage(e, this.authenticateWalletRequest(e, n))), RuntimeMessenger.onMessage("signTransactions", ({
        data: e,
        sender: n
      }) => WalletService.signTransactions(e, this.authenticateWalletRequest(e, n))), RuntimeMessenger.onMessage("signAndSendTransactions", ({
        data: e,
        sender: n
      }) => WalletService.signAndSendTransactions(e, this.authenticateWalletRequest(e, n))), RuntimeMessenger.onMessage("signIn", ({
        data: e,
        sender: n
      }) => WalletService.signIn(e, this.authenticateWalletRequest(e, n))), RuntimeMessenger.onMessage("getWalletState", ({
        data: e,
        sender: n
      }) => (K(n), WalletService.getWalletState(e))), RuntimeMessenger.onMessage("previewMnemonicImport", ({
        data: request,
        sender
      }) => (K(sender), WalletService.previewMnemonicImport(request))), RuntimeMessenger.onMessage("import", async ({
        data: e,
        sender: n
      }) => {
        K(n);
        const r = await WalletService.import(e);
        return ApprovalWindowManager.notifyAccountListChanged(), r;
      }), RuntimeMessenger.onMessage("export", ({
        data: e,
        sender: n
      }) => (K(n), WalletService.export(e))), RuntimeMessenger.onMessage("lock", ({
        data: e,
        sender: n
      }) => (K(n), WalletService.lock(e))), RuntimeMessenger.onMessage("unlock", ({
        data: e,
        sender: n
      }) => (K(n), WalletService.unlock(e))), RuntimeMessenger.onMessage("verifyPassword", ({
        data: e,
        sender: n
      }) => (K(n), WalletService.verifyPassword(e))), RuntimeMessenger.onMessage("registerPasskey", ({
        data: e,
        sender: n
      }) => (K(n), WalletService.registerPasskey(e))), RuntimeMessenger.onMessage("unlockWithPasskey", ({
        data: e,
        sender: n
      }) => (K(n), WalletService.unlockWithPasskey(e))), RuntimeMessenger.onMessage("removePasskey", ({
        data: e,
        sender: n
      }) => (K(n), WalletService.removePasskey(e))), RuntimeMessenger.onMessage("registerPasskeyPopup", ({
        data: e,
        sender: n
      }) => (K(n), WalletService.registerPasskeyViaPopup(e))), RuntimeMessenger.onMessage("getAccounts", ({
        data: e,
        sender: n
      }) => (K(n), WalletService.getAccounts(e))), RuntimeMessenger.onMessage("getPendingTransaction", ({
        data: e,
        sender: n
      }) => (K(n), WalletService.getPendingTransaction(e))), RuntimeMessenger.onMessage("getPendingMessage", ({
        data: e,
        sender: n
      }) => (K(n), WalletService.getPendingMessage(e))), RuntimeMessenger.onMessage("updateUserSettings", ({
        data: e,
        sender: n
      }) => (K(n), WalletService.updateUserSettings(e))), RuntimeMessenger.onMessage("getUserSettings", ({
        data: e,
        sender: n
      }) => (K(n), WalletService.getUserSettings(e))), RuntimeMessenger.onMessage("getContentSettings", async ({
        sender: e
      }) => {
        Lo(e);
        const {
          phantomCompat: n,
          tickerWidget: r,
          tickerDisabledSites: s
        } = await WalletService.getUserSettings({});
        return {
          phantomCompat: n,
          tickerWidget: r,
          tickerDisabledSites: s
        };
      }), RuntimeMessenger.onMessage("getMetricsIdentity", ({
        data: e,
        sender: n
      }) => (K(n), WalletService.getMetricsIdentity(e))), RuntimeMessenger.onMessage("getPopupCache", ({
        data: e,
        sender: n
      }) => (K(n), WalletService.getPopupCache(e))), RuntimeMessenger.onMessage("setPopupCache", ({
        data: e,
        sender: n
      }) => (K(n), WalletService.setPopupCache(e))), RuntimeMessenger.onMessage("getCachedAccountBalances", ({
        sender: e
      }) => (K(e), WalletService.getCachedAccountBalances())), RuntimeMessenger.onMessage("refreshAccountBalances", ({
        sender: e
      }) => (K(e), WalletService.refreshAccountBalances())), RuntimeMessenger.onMessage("setCachedAccountBalance", ({
        data: e,
        sender: n
      }) => (K(n), WalletService.setCachedAccountBalance(e))), RuntimeMessenger.onMessage("getConnectedApps", ({
        data: e,
        sender: n
      }) => (K(n), WalletService.getConnectedApps(e))), RuntimeMessenger.onMessage("removeConnectedApps", ({
        data: e,
        sender: n
      }) => (K(n), WalletService.removeConnectedApps(e))), RuntimeMessenger.onMessage("listSavedContacts", ({
        sender: e
      }) => (K(e), WalletService.listSavedContacts())), RuntimeMessenger.onMessage("upsertSavedContact", ({
        data: e,
        sender: n
      }) => (K(n), WalletService.upsertSavedContact(e))), RuntimeMessenger.onMessage("deleteSavedContact", ({
        data: e,
        sender: n
      }) => (K(n), WalletService.deleteSavedContact(e))), RuntimeMessenger.onMessage("reorderSavedContacts", ({
        data: e,
        sender: n
      }) => (K(n), WalletService.reorderSavedContacts(e))), RuntimeMessenger.onMessage("listRecentContacts", ({
        sender: e
      }) => (K(e), WalletService.listRecentContacts())), RuntimeMessenger.onMessage("upsertRecentContact", ({
        data: e,
        sender: n
      }) => (K(n), WalletService.upsertRecentContact(e))), RuntimeMessenger.onMessage("deleteRecentContact", ({
        data: e,
        sender: n
      }) => (K(n), WalletService.deleteRecentContact(e))), RuntimeMessenger.onMessage("getRecentRecipientsCursor", ({
        data: e,
        sender: n
      }) => (K(n), WalletService.getRecentRecipientsCursor(e))), RuntimeMessenger.onMessage("recordRecentRecipients", ({
        data: e,
        sender: n
      }) => (K(n), WalletService.recordRecentRecipients(e))), RuntimeMessenger.onMessage("listGlobalSearchHistory", ({
        sender: e
      }) => (K(e), WalletService.listGlobalSearchHistory())), RuntimeMessenger.onMessage("upsertGlobalSearchHistory", ({
        data: e,
        sender: n
      }) => (K(n), WalletService.upsertGlobalSearchHistory(e))), RuntimeMessenger.onMessage("resetGlobalSearchHistory", ({
        sender: e
      }) => (K(e), WalletService.resetGlobalSearchHistory())), RuntimeMessenger.onMessage("getSearchVerifiedOnly", ({
        data: e,
        sender: n
      }) => (K(n), WalletService.getSearchVerifiedOnly(e))), RuntimeMessenger.onMessage("setSearchVerifiedOnly", ({
        data: e,
        sender: n
      }) => (K(n), WalletService.setSearchVerifiedOnly(e))), RuntimeMessenger.onMessage("getTriggerAuthToken", ({
        data: e,
        sender: n
      }) => (K(n), WalletService.getTriggerAuthToken(e))), RuntimeMessenger.onMessage("setTriggerAuthToken", ({
        data: e,
        sender: n
      }) => (K(n), WalletService.setTriggerAuthToken(e))), RuntimeMessenger.onMessage("clearTriggerAuthToken", ({
        data: e,
        sender: n
      }) => (K(n), WalletService.clearTriggerAuthToken(e))), RuntimeMessenger.onMessage("isTriggerVaultRegistered", ({
        data: e,
        sender: n
      }) => (K(n), WalletService.isTriggerVaultRegistered(e))), RuntimeMessenger.onMessage("markTriggerVaultRegistered", ({
        data: e,
        sender: n
      }) => (K(n), WalletService.markTriggerVaultRegistered(e))), RuntimeMessenger.onMessage("screenAddresses", async ({
        data: e,
        sender: n
      }) => (K(n), {
        flagged: await AddressScreening.screen(e.addresses)
      })), RuntimeMessenger.onMessage("trezor:getAddresses", ({
        data: e,
        sender: n
      }) => (K(n), WalletService.trezorGetAddresses(e))), RuntimeMessenger.onMessage("trezor:signTransaction", ({
        data: e,
        sender: n
      }) => (K(n), WalletService.trezorSignTransaction(e))), RuntimeMessenger.onMessage("trezor:signOffchainMessage", ({
        data: e,
        sender: n
      }) => (K(n), WalletService.trezorSignOffchainMessage(e))), RuntimeMessenger.onMessage("resetLockAlarm", ({
        data: e,
        sender: n
      }) => (K(n), WalletService.resetLockAlarm(e))), RuntimeMessenger.onMessage("updatePassword", ({
        data: e,
        sender: n
      }) => (K(n), WalletService.updatePassword(e))), RuntimeMessenger.onMessage("factoryReset", ({
        data: e,
        sender: n
      }) => (K(n), WalletService.factoryReset(e))), RuntimeMessenger.onMessage("getAutoEarnSettings", ({
        data: e,
        sender: n
      }) => (K(n), WalletService.getAutoEarnSettings(e))), RuntimeMessenger.onMessage("upsertAutoEarnSettings", ({
        data: e,
        sender: n
      }) => (K(n), WalletService.upsertAutoEarnSettings(e))), RuntimeMessenger.onMessage("getAutoApproveConfig", ({
        data: e,
        sender: n
      }) => (K(n), WalletService.getAutoApproveConfig(e))), RuntimeMessenger.onMessage("setAutoApproveConfig", ({
        data: e,
        sender: n
      }) => (K(n), WalletService.setAutoApproveConfig(e))), RuntimeMessenger.onMessage("openTickerWidget", ({
        data: e,
        sender: n
      }) => (this.assertIsTickerSite(n), WalletService.openTickerWidget(e, n.tab?.windowId))), RuntimeMessenger.onMessage("recordTickerWidgetMetric", ({
        data: e,
        sender: n
      }) => (this.assertIsTickerSite(n), this.assertTickerMetricEvent(e.event), WalletMetrics.recordTickerWidgetMetric(e, this.parseUrl(n.url).hostname))), RuntimeMessenger.onMessage("updateTickerSettings", ({
        data: e,
        sender: n
      }) => (this.assertIsTickerSite(n), WalletService.updateTickerSettings(e, this.getSenderTickerSite(n)))), RuntimeMessenger.onMessage("cmcIndex:get", async ({
        sender: e
      }) => (this.assertIsTickerSite(e), this.assertIsCoinMarketCap(e), {
        rows: await Gd.get()
      })), RuntimeMessenger.onMessage("cmcIndex:put", async ({
        data: e,
        sender: n
      }) => {
        if (this.assertIsTickerSite(n), this.assertIsCoinMarketCap(n), !Array.isArray(e?.rows) || e.rows.some(r => !Array.isArray(r) || r.length !== 2 || typeof r[0] != "string" || !Array.isArray(r[1]) || r[1].some(s => typeof s != "string"))) throw new Error("invalid CMC index");
        return {
          rows: await Gd.put(e)
        };
      }), RuntimeMessenger.onMessage("datapi:search", async ({
        data: e,
        sender: n
      }) => {
        if (this.assertIsTickerSite(n), typeof e?.query != "string") throw new Error("invalid datapi request");
        const r = e.detail === "full",
          s = e.query.split(",").every(ve),
          i = {
            query: e.query,
            limit: r ? "8" : e.sortBy === "stocks" ? "5" : "1",
            ...(!s && {
              searchFields: "symbol"
            }),
            ...(e.filters === "verified" && {
              filters: e.filters
            }),
            ...(e.sortBy === "stocks" && {
              sortBy: e.sortBy
            })
          };
        return {
          tokens: await this.#e.load(i, r ? lA : cA, () => this.#n.runExclusive(() => Vn.search(i, {
            throwHttpErrors: !0,
            retry: r ? {
              limit: 2,
              statusCodes: []
            } : 0
          }), 1, r ? Jd.FULL : Jd.EXISTS))
        };
      }), RuntimeMessenger.onMessage("datapi:getChart", ({
        data: e,
        sender: n
      }) => {
        if (this.assertIsTickerSite(n), typeof e?.mint != "string" || !ve(e.mint)) throw new Error("invalid datapi request");
        return Vn.getChart({
          mint: e.mint,
          interval: "5_MINUTE",
          candles: 288,
          type: "price",
          to: Date.now()
        });
      }), RuntimeMessenger.onMessage("datapi:getShield", ({
        data: e,
        sender: n
      }) => {
        if (this.assertIsTickerSite(n), !Array.isArray(e?.addresses) || !e.addresses.every(r => typeof r == "string" && ve(r))) throw new Error("invalid datapi request");
        return Vn.getShield(e.addresses);
      }), RuntimeMessenger.onMessage("datapi:getRwa", ({
        data: e,
        sender: n
      }) => {
        if (this.assertIsTickerSite(n), typeof e?.symbol != "string" || !id.test(e.symbol)) throw new Error("invalid datapi request");
        return this.#t.load(e.symbol.toLowerCase(), dv, () => Vn.getRwa(e.symbol));
      }), RuntimeMessenger.onMessage("jupiter:getStockIssuers", ({
        sender: e
      }) => (this.assertIsTickerSite(e), this.#r.load("issuers", QE, () => tA.getStockIssuers())));
    }
    static async broadcastAccountChanged(e, n) {
      const r = await $.tabs.query({});
      for (const {
        id: s,
        url: i
      } of r) {
        if (s == null || !i) continue;
        const {
          hostname: o
        } = new URL(i);
        n.includes(o) && RuntimeMessenger.sendMessage("accountChanged", e, {
          tabId: s,
          frameId: 0
        }).catch(a => {
          console.error("Failed to deliver account change to tab", s, a);
        });
      }
    }
  }
  const Bt = {
      jupiterAutoApprove: !0,
      meteoraAutoApprove: !1,
      orbAutoApprove: !1,
      autoApproveNotifications: !0,
      perTxUsd: 1e3
    },
    uA = t => {
      if (t.perTxUsd !== null && !(Number.isFinite(t.perTxUsd) && t.perTxUsd > 0)) throw new Error("Invalid auto-approve limit");
    };
  class AutoApproveSettings {
    static #e = new fe();
    static #t = ExtensionStorage.defineItem("local:auto_approve_config", {
      init: async () => {
        const e = await WalletSettings.get(),
          n = await ExtensionStorage.getItem("local:auto_approve_config");
        if (n != null) return n;
        const r = e;
        return r.jupiterAutoApprove !== void 0 || r.meteoraAutoApprove !== void 0 || r.orbAutoApprove !== void 0 || r.autoApproveNotifications !== void 0 ? {
          jupiterAutoApprove: r.jupiterAutoApprove ?? Bt.jupiterAutoApprove,
          meteoraAutoApprove: r.meteoraAutoApprove ?? Bt.meteoraAutoApprove,
          orbAutoApprove: r.orbAutoApprove ?? Bt.orbAutoApprove,
          autoApproveNotifications: r.autoApproveNotifications ?? Bt.autoApproveNotifications,
          perTxUsd: null
        } : Bt;
      }
    });
    static async get() {
      return this.#e.runExclusive(async () => ({
        ...Bt,
        ...(await this.#t.getValue())
      }));
    }
    static async update(e) {
      return this.#e.runExclusive(async () => {
        const n = await this.#t.getValue(),
          r = {
            ...Bt,
            ...n
          },
          s = {
            ...r,
            ...e
          };
        return uA(s), await this.#t.setValue(s), {
          previous: r,
          current: s
        };
      });
    }
    static async reset() {
      return this.#e.runExclusive(async () => {
        await this.#t.setValue(Bt);
      });
    }
  }
  class AutoEarnSettings {
    static #e = new fe();
    static #t = ExtensionStorage.defineItem("local:auto_earn_settings", {
      init: () => ({
        configs: {},
        riskAccepted: !1
      })
    });
    static async get(e) {
      return this.#e.runExclusive(async () => {
        const n = await this.#t.getValue();
        return {
          config: n.configs[e] ?? null,
          riskAccepted: n.riskAccepted
        };
      });
    }
    static async set(e, n) {
      return this.#e.runExclusive(async () => {
        const r = await this.#t.getValue(),
          s = r.configs[e] ?? null,
          i = {
            ...r.configs,
            [e]: n
          };
        return await this.#t.setValue({
          ...r,
          configs: i
        }), {
          previous: s,
          current: n
        };
      });
    }
    static async remove(e) {
      return this.#e.runExclusive(async () => {
        const n = await this.#t.getValue(),
          r = n.configs[e] ?? null,
          {
            [e]: s,
            ...i
          } = n.configs;
        return await this.#t.setValue({
          ...n,
          configs: i
        }), {
          previous: r,
          current: null
        };
      });
    }
    static async list() {
      return this.#e.runExclusive(async () => {
        const e = await this.#t.getValue();
        return Object.entries(e.configs).map(([n, r]) => ({
          address: n,
          config: r
        }));
      });
    }
    static async setRiskAccepted(e) {
      return this.#e.runExclusive(async () => {
        const n = await this.#t.getValue();
        return this.#t.setValue({
          ...n,
          riskAccepted: e
        });
      });
    }
    static async reset() {
      return this.#e.runExclusive(async () => {
        await this.#t.setValue({
          configs: {},
          riskAccepted: !1
        });
      });
    }
  }
  class ConnectedSites {
    static mutex = new fe();
    static #e = ExtensionStorage.defineItem("local:connected_domains", {
      init: () => [],
      version: 2,
      migrations: {
        2: e => e.map(n => Qe(n) || n)
      }
    });
    static async validate(e) {
      return e ? this.mutex.runExclusive(async () => (await this.#e.getValue()).includes(e)) : !1;
    }
    static async append(e) {
      if (e) return this.mutex.runExclusive(async () => {
        const n = await this.#e.getValue();
        n.includes(e) || this.#e.setValue([...n, e]);
      });
    }
    static async delete(e) {
      return this.mutex.runExclusive(async () => {
        const n = await this.#e.getValue();
        return this.#e.setValue(n.filter(r => !e.includes(r)));
      });
    }
    static async reset() {
      return this.mutex.runExclusive(async () => this.#e.setValue([]));
    }
    static async list() {
      return this.mutex.runExclusive(async () => this.#e.getValue());
    }
  }
  class vn {
    static #e = new fe();
    static #t = ExtensionStorage.defineItem("local:recent_contacts", {
      init: () => ({
        contacts: [],
        cursors: {},
        deleted: []
      }),
      version: 2,
      migrations: {
        2: e => Array.isArray(e) ? {
          contacts: e,
          cursors: {},
          deleted: []
        } : e
      }
    });
    static #n = 20;
    static #r = 100;
    static async list() {
      return this.#e.runExclusive(async () => {
        const {
          contacts: e
        } = await this.#t.getValue();
        return e;
      });
    }
    static async getCursor(e) {
      return this.#e.runExclusive(async () => {
        const {
          cursors: n
        } = await this.#t.getValue();
        return n[e];
      });
    }
    static async upsert(e) {
      return this.#e.runExclusive(async () => {
        const n = await this.#t.getValue(),
          r = Date.parse(n.contacts[0]?.lastInteraction ?? ""),
          s = new Date(Math.max(Date.now(), Number.isNaN(r) ? 0 : r + 1)).toISOString();
        return this.insert(n.contacts, e, s), n.deleted = n.deleted.filter(i => i !== e), this.#t.setValue(n);
      });
    }
    static async recordRecipients(e, n, r, s) {
      return this.#e.runExclusive(async () => {
        const i = await this.#t.getValue(),
          o = [...r, ...i.contacts.map(c => c.address), ...i.deleted],
          a = n.toReversed().toSorted((c, l) => Date.parse(c.timestamp) - Date.parse(l.timestamp));
        for (const {
          address: c,
          timestamp: l
        } of a) {
          const u = cs(c);
          i.deleted.includes(c) || !r.includes(c) && o.some(d => d !== c && cs(d) === u) || (o.push(c), this.insert(i.contacts, c, l));
        }
        return s && (i.cursors[e] = s), this.#t.setValue(i);
      });
    }
    static async delete(e) {
      return this.#e.runExclusive(async () => {
        const n = await this.#t.getValue(),
          r = n.contacts.filter(i => i.address !== e),
          s = [...n.deleted, e].slice(-this.#r);
        return this.#t.setValue({
          ...n,
          contacts: r,
          deleted: s
        });
      });
    }
    static async reset() {
      return this.#e.runExclusive(async () => this.#t.setValue({
        contacts: [],
        cursors: {},
        deleted: []
      }));
    }
    static insert(e, n, r) {
      const s = Date.parse(r),
        i = e.findIndex(a => a.address === n);
      if (i !== -1) {
        if (Date.parse(e[i].lastInteraction) >= s) return;
        e.splice(i, 1);
      }
      const o = e.findIndex(a => Date.parse(a.lastInteraction) <= s);
      e.splice(o === -1 ? e.length : o, 0, {
        address: n,
        lastInteraction: r
      }), e.length > this.#n && e.pop();
    }
  }
  class tn {
    static #e = new fe();
    static #t = ExtensionStorage.defineItem("local:saved_contacts", {
      init: () => []
    });
    static async list() {
      return this.#e.runExclusive(async () => this.#t.getValue());
    }
    static async upsert(e) {
      return this.#e.runExclusive(async () => {
        const n = await this.#t.getValue(),
          r = n.find(s => s.address === e.address);
        return r ? r.label = e.label : n.unshift(e), this.#t.setValue(n);
      });
    }
    static async delete(e) {
      return this.#e.runExclusive(async () => {
        const r = (await this.#t.getValue()).filter(s => s.address !== e);
        return this.#t.setValue(r);
      });
    }
    static async reorder(e) {
      return this.#e.runExclusive(async () => {
        const n = await this.#t.getValue(),
          r = [];
        for (const s of e) {
          const i = n.find(o => o.address === s);
          if (!i) throw new Error(`Failed to find contact with address ${s}`);
          r.push(i);
        }
        return this.#t.setValue(r);
      });
    }
    static async reset() {
      return this.#e.runExclusive(async () => this.#t.setValue([]));
    }
  }
  const Qn = {
    history: [],
    verifiedOnly: !1
  };
  class En {
    static #e = new fe();
    static #t = 5;
    static #n = ExtensionStorage.defineItem("local:global_search_history", {
      init: () => Qn,
      version: 3,
      migrations: {
        2: e => ({
          ...Qn,
          history: e
        }),
        3: ({
          history: e,
          verifiedOnly: n
        }) => Array.isArray(e) ? {
          history: e,
          verifiedOnly: n
        } : {
          history: Array.isArray(e?.history) ? e.history : Qn.history,
          verifiedOnly: n || (e?.verifiedOnly ?? Qn.verifiedOnly)
        }
      }
    });
    static async get() {
      return this.#e.runExclusive(async () => this.#n.getValue());
    }
    static async update(e) {
      return this.#e.runExclusive(async () => {
        const n = await this.#n.getValue(),
          r = {
            ...n,
            ...e
          };
        return await this.#n.setValue(r), {
          previous: n,
          current: r
        };
      });
    }
    static async upsertHistory(e) {
      return this.#e.runExclusive(async () => {
        const n = await this.#n.getValue(),
          r = n.history.filter(i => i.id !== e.id),
          s = new Date().toISOString();
        return r.unshift({
          ...e,
          lastClicked: s
        }), r.length > this.#t && r.pop(), this.#n.setValue({
          ...n,
          history: r
        });
      });
    }
    static async reset() {
      return this.#e.runExclusive(async () => this.#n.setValue(Qn));
    }
  }
  const dA = ["FY5hys2oTKTK43tobKL4EV3UDrUKrLC1kdcLeaZdumTx", "9oV7UamtqQEnejMgPvWfCuuiLEgahPb5kqbDaftNqwrn"];
  class TransactionRequest {
    static #e = new Set(dA);
    static #t = "11111111111111111111111111111111";
    static #n = "ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL";
    static sanitise(e, n) {
      const r = e.transactions.map(o => es.validate(o, n));
      if (e.skipApproval) return r;
      const s = [],
        i = [];
      return r.forEach((o, a) => {
        this.isTransferToPocketUniverse(o) || (s.push(e.transactions[a]), i.push(o));
      }), e.transactions = s, Object.freeze(i);
    }
    static isTransferToPocketUniverse(e) {
      for (const n of e.instructions) {
        const r = n.accountAddresses;
        if (n.programId === this.#t && n.data?.[0] === 2 && r.length >= 2) {
          const s = r[1];
          if (s && this.#e.has(s)) return !0;
        }
        if (n.programId === this.#n && r.length >= 3) {
          const s = r[2];
          if (s && this.#e.has(s)) return !0;
        }
      }
      return !1;
    }
  }
  const hA = "https://jup.ag",
    fA = 5,
    la = 2,
    gA = 1e3,
    pA = 64 * 1024;
  // Recovered subsystem: WalletService. 
  class WalletService {
    static #e = new fe();
    static #t = 0;
    static #passphrases = new PassphraseSession();
    static #passphrasePopup = new PassphrasePopup();

    static async previewMnemonicImport({ mnemonic, passphrase, path, limit = 20 }) {
      const phrase = this.validateMnemonicImport(mnemonic);
      if (!Number.isInteger(limit) || limit < 1 || limit > 20) throw new Error("Invalid account preview limit.");
      const seed = await deriveMnemonicSeed(phrase, passphrase);
      const candidates = [];
      try {
        if (path) {
          candidates.push({ path, derivationType: "slip10" });
        } else {
          for (const type of ["current", "legacy", "ledger-live", "backpack-legacy", "bip32"]) {
            for (let index = type === "backpack-legacy" ? 1 : 0; index < limit; index++) {
              candidates.push({
                path: ft.getDerivationPath({ type, index }),
                derivationType: type === "bip32" ? "bip32" : "slip10",
              });
            }
          }
          candidates.push({ path: ft.getDerivationPath({ type: "root" }), derivationType: "slip10" });
        }
        const accounts = [];
        const seen = new Set();
        for (const candidate of candidates) {
          const privateKey = ft.deriveFromSeed(seed, candidate.path, candidate.derivationType);
          try {
            const { address } = await SoftwareSigner.fromPrivateKey(privateKey);
            if (!seen.has(address)) {
              seen.add(address);
              accounts.push({ address, ...candidate });
            }
          } finally {
            privateKey.fill(0);
          }
        }
        return { accounts };
      } finally {
        seed.fill(0);
      }
    }
    static validateMnemonicImport(mnemonic) {
      const phrase = normalizeMnemonic(mnemonic);
      if (!dy(phrase, iu)) throw new Error("Invalid BIP-39 words or checksum.");
      return phrase;
    }
    static async deriveMnemonicPrivateKey(mnemonic, passphrase, { path, derivationType }) {
      const seed = await deriveMnemonicSeed(mnemonic, passphrase);
      try {
        return ft.deriveFromSeed(seed, path, derivationType);
      } finally {
        seed.fill(0);
      }
    }
    static async importDerivedMnemonic(request) {
      const mnemonic = this.validateMnemonicImport(request.mnemonic);
      const passphrase = normalizePassphrase(request.passphrase);
      const privateKey = await this.deriveMnemonicPrivateKey(mnemonic, passphrase, request);
      try {
        const { address } = await SoftwareSigner.fromPrivateKey(privateKey);
        if (address !== request.address) throw new Error("The seed phrase or passphrase does not match the selected account.");
        await this.assertNotFlagged([address]);
        if (request.password) await WalletEncryption.unlock(request.password);
        else await this.assertIsUnlocked();
        const mnemonicBytes = new TextEncoder().encode(mnemonic);
        try {
          const record = {
            type: "mnemonic", label: request.label, address,
            path: request.path, derivationType: request.derivationType,
            mnemonic: Encoding.marshalBase64(await WalletEncryption.encrypt(mnemonicBytes)),
          };
          if (passphrase.length) record.requiresPassphrase = true;
          else {
            record.privateKey = Encoding.marshalBase64(await WalletEncryption.encrypt(privateKey));
            record.mfp = ft.getFingerprint(mnemonic);
          }
          await EncryptedAccountStore.append(record);
        } finally {
          mnemonicBytes.fill(0);
        }
        await ApprovalWindowManager.updateIcon(false);
        WalletMetrics.recordWalletAdded({ type: "mnemonic", address });
        return {};
      } finally {
        privateKey.fill(0);
      }
    }
    static async withSoftwareSigner(account, operation, { purpose = "sign", passphrase, approvalSignal } = {}) {
      if (!account.requiresPassphrase) {
        const privateKey = await WalletEncryption.decrypt(Encoding.unmarshalBase64(account.privateKey));
        try {
          return await operation(await SoftwareSigner.fromPrivateKey(privateKey), privateKey);
        } finally {
          privateKey.fill(0);
        }
      }
      const sessionSignal = this.#passphrases.signal;
      const signal = approvalSignal ? AbortSignal.any([sessionSignal, approvalSignal]) : sessionSignal;
      await this.assertIsUnlocked();
      signal.throwIfAborted();
      if (purpose === "export") {
        passphrase = await this.#passphrasePopup.request({
          browser: $, messenger: RuntimeMessenger, isExtensionPage: zn,
          address: account.address, signal,
        });
      }
      const entered = passphrase !== undefined;
      if (entered && (typeof passphrase !== "string" || passphrase.length === 0)) {
        throw new SigningPassphraseError(PASSPHRASE_REQUIRED);
      }
      const bytes = entered ? new TextEncoder().encode(normalizePassphrase(passphrase))
        : await this.#passphrases.read(account.address, signal);
      if (!bytes) throw new SigningPassphraseError(PASSPHRASE_REQUIRED);
      let mnemonicBytes;
      let privateKey;
      try {
        signal.throwIfAborted();
        mnemonicBytes = await WalletEncryption.decrypt(Encoding.unmarshalBase64(account.mnemonic));
        privateKey = await this.deriveMnemonicPrivateKey(new TextDecoder().decode(mnemonicBytes), new TextDecoder().decode(bytes), account);
        const signer = await SoftwareSigner.fromPrivateKey(privateKey);
        if (signer.address !== account.address) throw new SigningPassphraseError(PASSPHRASE_MISMATCH);
        signal.throwIfAborted();
        const result = await operation(signer, privateKey);
        if (entered && purpose === "sign") await this.#passphrases.remember(account.address, bytes, signal);
        signal.throwIfAborted();
        return result;
      } finally {
        privateKey?.fill(0);
        mnemonicBytes?.fill(0);
        bytes.fill(0);
      }
    }

    static signingPassphraseApproval(account) {
      if (!account.requiresPassphrase) return;
      return async (passphrase, approvalSignal) => {
        if (passphrase === undefined && this.#passphrases.has(account.address)) return;
        await this.withSoftwareSigner(account, () => {}, { passphrase, approvalSignal });
      };
    }

    static toWalletStandardAccount(e, n) {
      const {
        address: r,
        label: s
      } = e;
      switch (e.type) {
        case "ledger":
        case "trezor":
          return {
            address: r,
            label: s,
            ...(n && {
              supportsSignMessage: !1
            }),
            supportsSignOffchainMessage: !0
          };
        case "standalone":
        case "mnemonic":
          return {
            address: r,
            label: s,
            supportsSignOffchainMessage: !0
          };
        case "keystone":
        case "readonly":
          return {
            address: r,
            label: s
          };
      }
    }
    static assertValidOffchainSignature(e, n, r, s) {
      if (e.length !== 64 || !Ht.verify(e, n, r)) throw new Error(s);
    }
    static async assertIsInitialised() {
      const {
        state: e
      } = await this.getWalletState({});
      if (e === Ne.CLEAN) throw new Error("A wallet must be created or imported first");
    }
    static async assertIsUnlocked() {
      const {
        state: e
      } = await this.getWalletState({});
      if (e !== Ne.UNLOCKED) throw new Error("unauthorized");
    }
    static async assertIsConnectedOrigin(e) {
      if (e === new URL($.runtime.getURL("")).origin) return;
      const n = Qe(e);
      if (!n) throw new Error(`Invalid origin: ${e}`);
      if (!(await ConnectedSites.validate(n))) throw new Error(`Wallet is not connected to ${e}`);
    }
    static getAutoApproveConfigKey(e) {
      return {
        "jup.ag": "jupiterAutoApprove",
        "vote.jup.ag": "jupiterAutoApprove",
        "lock.jup.ag": "jupiterAutoApprove",
        "verified.jup.ag": "jupiterAutoApprove",
        "www.meteora.ag": "meteoraAutoApprove",
        "app.meteora.ag": "meteoraAutoApprove",
        "orbmarkets.io": "orbAutoApprove"
      }[Qe(e)];
    }
    static async getAutoApproveSettings(e, n) {
      if (n.frameId !== 0) return {
        shouldAutoApprove: !1,
        shouldNotify: !1
      };
      if (!e.startsWith("https://")) return {
        shouldAutoApprove: !1,
        shouldNotify: !1
      };
      const r = await AutoApproveSettings.get(),
        s = this.getAutoApproveConfigKey(e);
      if (!s) return {
        shouldAutoApprove: !1,
        shouldNotify: !1
      };
      const i = r[s];
      return {
        shouldAutoApprove: i,
        shouldNotify: i && r.autoApproveNotifications
      };
    }
    static async getAutoApproveSettingsForTransactions(e, n, r, s) {
      const i = await this.getAutoApproveSettings(e, n);
      if (!i.shouldAutoApprove) return i;
      if (r.some(u => as.isDurableNonce(u))) return {
        shouldAutoApprove: !1,
        shouldNotify: !1
      };
      if (!(await this.isSelectedSigner(s))) return {
        shouldAutoApprove: !1,
        shouldNotify: !1
      };
      const {
          perTxUsd: a
        } = await AutoApproveSettings.get(),
        [c, l] = await Promise.all([a === null || vv.isWithinLimit(r, s, a), IE.isMalicious(e, r, s)]);
      return l && (await this.turnOffAutoApproveAfterMalicious(e)), c && !l ? i : {
        shouldAutoApprove: !1,
        shouldNotify: !1
      };
    }
    static async turnOffAutoApproveAfterMalicious(e) {
      const n = this.getAutoApproveConfigKey(e);
      if (n) try {
        await this.setAutoApproveConfig({
          [n]: !1
        }), await this.sendNotification({
          title: "Auto Approve turned off",
          description: `A request from ${Qe(e)} was flagged as malicious. Review it before approving.`
        });
      } catch (r) {
        console.error("Failed to turn off auto-approve or notify after a flagged request from", e, r);
      }
    }
    static shouldAutoConnect(e, n) {
      return N0(e) && n.frameId === 0;
    }
    static async isSelectedSigner(e) {
      const [{
        accounts: n
      }, {
        selectedAccountIdx: r
      }] = await Promise.all([this.listAccounts(), WalletSettings.get()]);
      return e === n[r]?.address;
    }
    static async assertCanSignForAccount(e, n) {
      const r = new URL($.runtime.getURL("")).origin;
      if (!(e === r || e === hA || (await this.isSelectedSigner(n)))) throw new Error("The requested signer is not the selected account");
    }
    static async assertSignerNotFlagged(e, n) {
      const r = await n;
      if (r) throw $n(e) ? new Cr(r) : (await ApprovalWindowManager.promptForUserApproval({
        requestId: crypto.randomUUID(),
        origin: e,
        path: WalletRoute.APPROVE_BLOCKED(r)
      }), new Error("unauthorized"));
    }
    static async assertNotFlagged(e) {
      const n = await AddressScreening.screen(e);
      if (n) throw new Cr(n);
    }
    static seedAddresses(e, n) {
      return e.flatMap(r => "mfp" in r && r.mfp === n ? [r.address] : []);
    }
    static sendNotification(e) {
      return $.notifications.create({
        type: "basic",
        iconUrl: "/icon/128.png",
        title: e.title,
        message: e.description
      });
    }
    static async getWalletState(e) {
      return (await WalletEncryption.get()) ? {
        state: Ne.UNLOCKED
      } : (await EncryptedAccountStore.list()).length === 0 ? {
        state: Ne.CLEAN
      } : {
        state: Ne.LOCKED
      };
    }
    static async import(e) {
      assertImportableAccount(e?.type);
      if ("address" in e && !ve(e.address)) throw new Error("Invalid account address");
      if (e.type === "mnemonic" && (e.derivationType !== undefined || e.passphrase !== undefined)) {
        return this.importDerivedMnemonic(e);
      }
      if ("privateKey" in e) {
        const {
          length: r
        } = Encoding.unmarshalBase64(e.privateKey);
        if (r !== 32) throw new Error(`Private key of length 32 expected (received ${r})`);
      }
      const n = e.type === "mnemonic" ? ft.getFingerprint(e.mnemonic) : void 0;
      if (e.type !== "mnemonic_existing" && e.type !== "readonly") {
        const r = "address" in e ? e.address : (await SoftwareSigner.fromPrivateKey(Encoding.unmarshalBase64(e.privateKey))).address,
          s = e.type === "keystone" ? e.mfp : n,
          i = s ? this.seedAddresses(await EncryptedAccountStore.list(), s) : [];
        await this.assertNotFlagged([r, ...i]);
      }
      switch (e.password ? await WalletEncryption.unlock(e.password) : await this.assertIsUnlocked(), await ApprovalWindowManager.updateIcon(!1), e.type) {
        case "ledger":
          return await EncryptedAccountStore.append({
            type: e.type,
            label: e.label,
            address: e.address,
            path: e.path
          }), WalletMetrics.recordWalletAdded({
            type: e.type,
            address: e.address,
            source: e.source
          }), {};
        case "keystone":
          return await EncryptedAccountStore.append({
            type: e.type,
            label: e.label,
            address: e.address,
            path: e.path,
            mfp: e.mfp
          }), WalletMetrics.recordWalletAdded({
            type: e.type,
            address: e.address,
            source: e.source
          }), {};
        case "trezor":
          return await EncryptedAccountStore.append({
            type: e.type,
            label: e.label,
            address: e.address,
            path: e.path
          }), WalletMetrics.recordWalletAdded({
            type: e.type,
            address: e.address,
            source: e.source
          }), {};
        case "readonly":
          return await EncryptedAccountStore.append({
            type: e.type,
            label: e.label,
            address: e.address
          }), WalletMetrics.recordWalletAdded({
            type: e.type,
            address: e.address,
            source: e.source
          }), {};
        case "standalone":
        case "mnemonic":
          {
            const r = Encoding.unmarshalBase64(e.privateKey),
              s = await SoftwareSigner.fromPrivateKey(r),
              i = await WalletEncryption.encrypt(r);
            if (e.type === "standalone") await EncryptedAccountStore.append({
              type: e.type,
              label: e.label,
              address: s.address,
              privateKey: Encoding.marshalBase64(i)
            });else if (e.type === "mnemonic") {
              const o = await WalletEncryption.encrypt(hr().encode(e.mnemonic));
              await EncryptedAccountStore.append({
                type: e.type,
                label: e.label,
                address: s.address,
                privateKey: Encoding.marshalBase64(i),
                path: e.path,
                mnemonic: Encoding.marshalBase64(o),
                mfp: n
              });
            }
            return WalletMetrics.recordWalletAdded({
              type: e.type,
              address: s.address,
              source: e.source
            }), {};
          }
        case "mnemonic_existing":
          {
            const r = await EncryptedAccountStore.list(),
              s = r.find(u => u.type === "mnemonic" && !u.requiresPassphrase && u.mfp && u.mfp === e.mfp)?.mnemonic;
            if (!s) throw new Error(`Mnemonic with fingerprint ${e.mfp} not found`);
            const i = await WalletEncryption.decrypt(Encoding.unmarshalBase64(s)),
              {
                privateKey: o,
                path: a
              } = e.customDerivationPath ? ft.derive(Cn().decode(i), {
                type: "custom",
                path: e.customDerivationPath
              }) : ft.derive(Cn().decode(i), {
                type: "current",
                index: 1 + Math.max(...r.map(u => u.type === "mnemonic" && u.mfp === e.mfp ? ft.parseIndex(u.path) : -1))
              }),
              c = await SoftwareSigner.fromPrivateKey(o);
            await this.assertNotFlagged([c.address, ...this.seedAddresses(r, e.mfp)]);
            const l = await WalletEncryption.encrypt(o);
            return await EncryptedAccountStore.append({
              type: "mnemonic",
              label: e.label,
              address: c.address,
              privateKey: Encoding.marshalBase64(l),
              path: a,
              mnemonic: s,
              mfp: e.mfp
            }), WalletMetrics.recordWalletAdded({
              type: e.type,
              address: c.address,
              source: e.source
            }), {};
          }
      }
    }
    static async export(e) {
      await this.assertIsUnlocked();
      const r = (await EncryptedAccountStore.list()).find(a => a.address === e.address);
      if (!r) throw new Error("Failed to find key with address " + e.address);
      if (r.type !== "mnemonic" && r.type !== "standalone") throw new Error("Hardware wallets cannot be exported");
      await WalletEncryption.verifyPassword(e.password);
      const i = await this.withSoftwareSigner(r, (_, privateKey) => Co.format64Bytes(privateKey, e.address), { purpose: "export" });
      if (r.type === "standalone") return {
        type: "standalone",
        privateKey: i
      };
      const o = Cn().decode(await WalletEncryption.decrypt(Encoding.unmarshalBase64(r.mnemonic)));
      return {
        type: "mnemonic",
        privateKey: i,
        mnemonic: o,
        path: r.path
      };
    }
    static async unlock({
      password: e
    }) {
      return e ? (await this.assertIsInitialised(), await WalletEncryption.unlock(e)) : await this.assertIsUnlocked(), await ApprovalWindowManager.updateIcon(!1), ApprovalWindowManager.notifyWalletLockStateChanged(), this.runAutoEarnDeposits(), {};
    }
    static async verifyPassword({
      password: e
    }) {
      return await this.assertIsInitialised(), await WalletEncryption.verifyPassword(e), {};
    }
    static async registerPasskey(e) {
      await this.assertIsUnlocked(), await WalletEncryption.verifyPassword(e.password);
      const n = Encoding.unmarshalBase64(e.prfOutput);
      try {
        await WalletEncryption.enablePasskey({
          credentialId: e.credentialId,
          kdfSalt: e.kdfSalt,
          secret: n
        });
      } finally {
        n.fill(0);
      }
      return WalletMetrics.sendEvent(q.BIOMETRIC_CHANGED, {
        enabled: !0,
        source: e.source
      }), {};
    }
    static async registerPasskeyViaPopup(e) {
      await this.assertIsUnlocked(), await WalletEncryption.verifyPassword(e.password);
      const n = await ApprovalWindowManager.runPasskeyPopup();
      if (!n.success) return n;
      const r = Encoding.unmarshalBase64(n.prfOutput);
      try {
        await WalletEncryption.enablePasskey({
          credentialId: n.credentialId,
          kdfSalt: n.kdfSalt,
          secret: r
        });
      } finally {
        r.fill(0);
      }
      return WalletMetrics.sendEvent(q.BIOMETRIC_CHANGED, {
        enabled: !0,
        source: e.source
      }), {
        success: !0,
        credentialId: n.credentialId
      };
    }
    static async unlockWithPasskey({
      prfOutput: e
    }) {
      await this.assertIsInitialised();
      const n = Encoding.unmarshalBase64(e);
      try {
        await WalletEncryption.unwrapFromPasskey(n);
      } finally {
        n.fill(0);
      }
      return await ApprovalWindowManager.updateIcon(!1), ApprovalWindowManager.notifyWalletLockStateChanged(), this.runAutoEarnDeposits(), {};
    }
    static async removePasskey(e) {
      await this.assertIsUnlocked(), await WalletEncryption.verifyPassword(e.password);
      const {
        wasEnabled: n
      } = await WalletEncryption.disablePasskey();
      return n && WalletMetrics.sendEvent(q.BIOMETRIC_CHANGED, {
        enabled: !1,
        source: e.source
      }), {};
    }
    static async lock(e) {
      this.#passphrases.clear();
      return await Promise.all([WalletEncryption.lock(), ks.clearAll(), ca.clearAll()]), await ApprovalWindowManager.updateIcon(!0), ApprovalWindowManager.notifyWalletLockStateChanged(), {};
    }
    static async connect(e, n) {
      const {
          state: r
        } = await this.getWalletState({}),
        s = Do(Qe(e.origin));
      if (r === Ne.CLEAN) return e.silent || (await $.tabs.create({
        url: `popup.html#${WalletRoute.ONBOARD}`,
        active: !0
      })), {
        accounts: []
      };
      const o = (await ConnectedSites.validate(Qe(e.origin) ?? "")) && n.frameId === 0;
      if (!o && e.silent) return {
        accounts: []
      };
      if (!o && !this.shouldAutoConnect(e.origin, n)) {
        const {
          isApproved: f
        } = await ApprovalWindowManager.promptForUserApproval({
          requestId: crypto.randomUUID(),
          origin: e.origin,
          path: WalletRoute.APPROVE_CONNECT
        });
        if (!f) throw new Error("User rejected the connection");
      }
      const [{
          accounts: a
        }, {
          selectedAccountIdx: c
        }] = await Promise.all([this.listAccounts(), WalletSettings.get()]),
        l = a.map(f => this.toWalletStandardAccount(f, s)),
        u = l[c],
        d = AddressScreening.screen([u.address]);
      if (!e.silent) await this.assertSignerNotFlagged(e.origin, d);else if (await d) return {
        accounts: []
      };
      await ConnectedSites.append(Qe(e.origin) ?? "");
      const h = Qe(e.origin) === "jup.ag" ? l.filter(f => f.address !== u.address) : [];
      return {
        accounts: [u, ...h]
      };
    }
    static async disconnect(e) {
      return {};
    }
    static async signAndSendTransactions(request, sender) {
      const { origin, signerAddress, transactions } = request;
      const supportedChain = chain => chain === "solana:mainnet" || chain === "solana:devnet";
      if (!Array.isArray(transactions) || transactions.length === 0 ||
          !transactions.every(entry => typeof entry?.transaction === "string" && supportedChain(entry.chain))) {
        throw new Error("invalid sign and send request");
      }

      await Promise.all([this.assertIsInitialised(), this.assertIsConnectedOrigin(origin)]);
      await this.assertCanSignForAccount(origin, signerAddress);

      const signingRequest = {
        origin, signerAddress, transactions: transactions.map(({ transaction }) => transaction),
      };
      TransactionRequest.sanitise(signingRequest, signerAddress);
      if (signingRequest.transactions.length !== transactions.length) {
        throw new Error("invalid sign and send request");
      }
      const { signedTransactions } = await this.signTransactions(signingRequest, sender);
      if (signedTransactions.length !== transactions.length) {
        throw new Error("invalid signed transaction response");
      }
      const broadcasts = await Promise.all(signedTransactions.map((transaction, index) => {
        const network = transactions[index].chain === "solana:mainnet" ? "mainnet" : "devnet";
        return WalletApi.postBroadcast(transaction, network);
      }));
      return { signatures: broadcasts.map(({ signature }) => signature) };
    }
    static async signTransactions(e, n) {
      await Promise.all([this.assertIsInitialised(), this.assertIsConnectedOrigin(e.origin)]), await this.assertCanSignForAccount(e.origin, e.signerAddress);
      const r = TransactionRequest.sanitise(e, e.signerAddress),
        s = crypto.randomUUID(),
        i = crypto.randomUUID(),
        o = await EncryptedAccountStore.mustGet(e.signerAddress),
        a = AddressScreening.screen([o.address]);
      if (Tu(r, o.type), e.refreshBlockhash && (e.transactions.length !== 1 || !["ledger", "keystone", "trezor"].includes(o.type))) throw new Error("Blockhash refresh requires a single hardware transaction");
      switch (o.type) {
        case "readonly":
          throw PendingTransactions.register(s, {
            type: o.type,
            signerAddress: o.address,
            transactions: e.transactions
          }), await ApprovalWindowManager.promptForUserApproval({
            requestId: s,
            origin: e.origin,
            path: WalletRoute.APPROVE_TRANSACTION
          }), new Error("Account is read-only and cannot sign transactions");
        case "ledger":
          {
            PendingTransactions.register(s, {
              type: "ledger",
              refreshBlockhash: e.refreshBlockhash,
              signerAddress: o.address,
              transactions: e.transactions,
              path: o.path
            });
            const {
              isApproved: c,
              signatures: l,
              viewMode: u,
              lastValidBlockHeight: d
            } = await ApprovalWindowManager.promptForUserApproval({
              requestId: s,
              origin: e.origin,
              path: WalletRoute.APPROVE_TRANSACTION,
              forcePopup: e.forcePopup ?? !1
            });
            if (!c || !l) throw new Error(In);
            return await this.assertSignerNotFlagged(e.origin, a), await Promise.all(l.map((h, f) => WalletMetrics.recordTransactionSigned({
              origin: e.origin,
              walletType: o.type,
              signerAddress: o.address,
              signingBatchId: i,
              transaction: e.refreshBlockhash ? h : e.transactions[f],
              signedTransaction: h,
              viewMode: u
            }))), {
              signedTransactions: l,
              lastValidBlockHeight: d
            };
          }
        case "keystone":
          {
            PendingTransactions.register(s, {
              type: "keystone",
              refreshBlockhash: e.refreshBlockhash,
              signerAddress: e.signerAddress,
              transactions: e.transactions,
              path: o.path,
              mfp: o.mfp
            });
            const {
              isApproved: c,
              signatures: l,
              viewMode: u,
              lastValidBlockHeight: d
            } = await ApprovalWindowManager.promptForUserApproval({
              requestId: s,
              origin: e.origin,
              path: WalletRoute.APPROVE_TRANSACTION,
              forcePopup: e.forcePopup ?? !1
            });
            if (!c || !l) throw new Error(In);
            return await this.assertSignerNotFlagged(e.origin, a), await Promise.all(l.map((h, f) => WalletMetrics.recordTransactionSigned({
              origin: e.origin,
              walletType: o.type,
              signerAddress: o.address,
              signingBatchId: i,
              transaction: e.refreshBlockhash ? h : e.transactions[f],
              signedTransaction: h,
              viewMode: u
            }))), {
              signedTransactions: l,
              lastValidBlockHeight: d
            };
          }
        case "trezor":
          {
            PendingTransactions.register(s, {
              type: "trezor",
              refreshBlockhash: e.refreshBlockhash,
              devicePrepared: e.devicePrepared,
              signerAddress: e.signerAddress,
              transactions: e.transactions,
              path: o.path
            });
            const {
              isApproved: c,
              signatures: l,
              viewMode: u,
              lastValidBlockHeight: d
            } = await ApprovalWindowManager.promptForUserApproval({
              requestId: s,
              origin: e.origin,
              path: WalletRoute.APPROVE_TRANSACTION,
              forcePopup: e.forcePopup ?? !1
            });
            if (!c || !l) throw new Error(In);
            return await this.assertSignerNotFlagged(e.origin, a), await Promise.all(l.map((h, f) => WalletMetrics.recordTransactionSigned({
              origin: e.origin,
              walletType: o.type,
              signerAddress: o.address,
              signingBatchId: i,
              transaction: e.refreshBlockhash ? h : e.transactions[f],
              signedTransaction: h,
              viewMode: u
            }))), {
              signedTransactions: l,
              lastValidBlockHeight: d
            };
          }
        case "standalone":
        case "mnemonic":
          {
            await PendingTransactions.register(s, {
              type: o.type,
              signerAddress: o.address,
              transactions: e.transactions
            });
            const c = e.skipApproval || o.requiresPassphrase && !this.#passphrases.has(o.address) ? {
              shouldAutoApprove: !1,
              shouldNotify: !1
            } : await this.getAutoApproveSettingsForTransactions(e.origin, n, e.transactions, e.signerAddress);
            let l;
            if (e.skipApproval || c.shouldAutoApprove) {
              const {
                state: f
              } = await this.getWalletState({});
              if (f === Ne.LOCKED) {
                const {
                  isApproved: p
                } = await ApprovalWindowManager.promptForUserApproval({
                  requestId: s,
                  origin: e.origin,
                  path: WalletRoute.UNLOCK
                });
                if (!p) throw new Error("Wallet is locked");
              }
            } else {
              const {
                isApproved: f,
                viewMode: p
              } = await ApprovalWindowManager.promptForUserApproval({
                requestId: s,
                origin: e.origin,
                path: WalletRoute.APPROVE_TRANSACTION,
                validate: this.signingPassphraseApproval(o)
              });
              if (!f) throw new Error(In);
              l = p;
            }
            await this.assertSignerNotFlagged(e.origin, a);
            const h = await this.withSoftwareSigner(o,
              signer => Promise.all(e.transactions.map(tx => signer.signTransaction(tx))), { passphrase: e.signingPassphrase });
            return await Promise.all(h.map((f, p) => WalletMetrics.recordTransactionSigned({
              origin: e.origin,
              walletType: o.type,
              signerAddress: o.address,
              signingBatchId: i,
              transaction: e.transactions[p],
              signedTransaction: f,
              viewMode: l
            }))), c.shouldAutoApprove && c.shouldNotify && this.sendNotification({
              title: "Transaction Signed",
              description: `Transaction signed successfully on ${e.origin}.`
            }), {
              signedTransactions: h
            };
          }
      }
    }
    static async signMessages(e, n, r) {
      await Promise.all([this.assertIsInitialised(), r ? Promise.resolve() : this.assertIsConnectedOrigin(e.origin)]), await this.assertCanSignForAccount(e.origin, e.signerAddress);
      let s;
      for (const c of e.messages) {
        const l = Encoding.unmarshalBase64(c);
        MessageValidation.assertDoesNotContainTransactionPayload(l);
        const u = MessageValidation.getSiwsMismatch(l, e.origin);
        u && (s = {
          ...s,
          ...u
        });
      }
      const i = crypto.randomUUID(),
        o = await EncryptedAccountStore.mustGet(e.signerAddress),
        a = AddressScreening.screen([o.address]);
      switch (o.type) {
        case "readonly":
          throw PendingMessages.register(i, {
            type: o.type,
            signerAddress: e.signerAddress,
            messages: e.messages,
            siwsMismatch: s
          }), await ApprovalWindowManager.promptForUserApproval({
            requestId: i,
            origin: e.origin,
            path: WalletRoute.APPROVE_MESSAGE
          }), new Error("Account is read-only and cannot sign messages");
        case "ledger":
          {
            PendingMessages.register(i, {
              type: "ledger",
              signerAddress: e.signerAddress,
              messages: e.messages,
              path: o.path,
              siwsMismatch: s
            });
            const {
              isApproved: c,
              signatures: l,
              viewMode: u
            } = await ApprovalWindowManager.promptForUserApproval({
              requestId: i,
              origin: e.origin,
              path: WalletRoute.APPROVE_MESSAGE,
              forcePopup: e.forcePopup ?? !1
            });
            if (!c || !l) throw new Error("User rejected the signing of the message");
            return await this.assertSignerNotFlagged(e.origin, a), l.forEach((d, h) => {
              WalletMetrics.recordMessageSigned({
                origin: e.origin,
                walletType: o.type,
                signerAddress: o.address,
                message: e.messages[h],
                viewMode: u
              });
            }), {
              signatures: l
            };
          }
        case "keystone":
          {
            PendingMessages.register(i, {
              type: "keystone",
              signerAddress: e.signerAddress,
              messages: e.messages,
              path: o.path,
              mfp: o.mfp,
              siwsMismatch: s
            });
            const {
              isApproved: c,
              signatures: l,
              viewMode: u
            } = await ApprovalWindowManager.promptForUserApproval({
              requestId: i,
              origin: e.origin,
              path: WalletRoute.APPROVE_MESSAGE,
              forcePopup: e.forcePopup ?? !1
            });
            if (!c || !l) throw new Error("User rejected the signing of the message");
            return await this.assertSignerNotFlagged(e.origin, a), l.forEach((d, h) => {
              WalletMetrics.recordMessageSigned({
                origin: e.origin,
                walletType: o.type,
                signerAddress: o.address,
                message: e.messages[h],
                viewMode: u
              });
            }), {
              signatures: l
            };
          }
        case "trezor":
          {
            PendingMessages.register(i, {
              type: "trezor",
              signerAddress: e.signerAddress,
              messages: e.messages,
              path: o.path,
              siwsMismatch: s
            });
            const {
              isApproved: c,
              signatures: l,
              viewMode: u
            } = await ApprovalWindowManager.promptForUserApproval({
              requestId: i,
              origin: e.origin,
              path: WalletRoute.APPROVE_MESSAGE,
              forcePopup: e.forcePopup ?? !1
            });
            if (!c || !l) throw new Error("User rejected the signing of the message");
            return await this.assertSignerNotFlagged(e.origin, a), l.forEach((d, h) => {
              WalletMetrics.recordMessageSigned({
                origin: e.origin,
                walletType: o.type,
                signerAddress: o.address,
                message: e.messages[h],
                viewMode: u
              });
            }), {
              signatures: l
            };
          }
        case "standalone":
        case "mnemonic":
          {
            await PendingMessages.register(i, {
              type: o.type,
              signerAddress: e.signerAddress,
              messages: e.messages,
              siwsMismatch: s
            });
            const c = e.skipApproval || o.requiresPassphrase && !this.#passphrases.has(o.address) ? {
                shouldAutoApprove: !1,
                shouldNotify: !1
              } : await this.getAutoApproveSettings(e.origin, n),
              l = await this.isSelectedSigner(e.signerAddress);
            let u;
            if (e.skipApproval || c.shouldAutoApprove && !s && l) {
              const {
                state: y
              } = await this.getWalletState({});
              if (y === Ne.LOCKED) {
                const {
                  isApproved: g
                } = await ApprovalWindowManager.promptForUserApproval({
                  requestId: i,
                  origin: e.origin,
                  path: WalletRoute.UNLOCK
                });
                if (!g) throw new Error("Wallet is locked");
              }
            } else {
              const {
                isApproved: y,
                viewMode: g
              } = await ApprovalWindowManager.promptForUserApproval({
                requestId: i,
                origin: e.origin,
                path: WalletRoute.APPROVE_MESSAGE,
                validate: this.signingPassphraseApproval(o)
              });
              if (!y) throw new Error("User rejected the signing of the message");
              u = g;
            }
            await this.assertSignerNotFlagged(e.origin, a);
            const p = await this.withSoftwareSigner(o,
              signer => Promise.all(e.messages.map(message => signer.signMessage(message))), { passphrase: e.signingPassphrase });
            return p.forEach((y, g) => {
              WalletMetrics.recordMessageSigned({
                origin: e.origin,
                walletType: o.type,
                signerAddress: o.address,
                message: e.messages[g],
                viewMode: u
              });
            }), c.shouldNotify && this.sendNotification({
              title: "Message Signed",
              description: `Message signed successfully on ${e.origin}.`
            }), {
              signatures: p
            };
          }
      }
    }
    static async signOffchainMessage(e, n) {
      if (e.messageVersion !== 1) throw new Error("Unsupported off-chain message version");
      await Promise.all([this.assertIsInitialised(), this.assertIsConnectedOrigin(e.origin)]), await this.assertCanSignForAccount(e.origin, e.signerAddress);
      const r = Encoding.unmarshalBase64(e.message);
      if (r.length === 0) throw new Error("Off-chain message must not be empty");
      if (r.length > pA) throw new Error("Off-chain message must not exceed 64 KiB");
      MessageValidation.assertDoesNotContainTransactionPayload(r);
      const s = MessageValidation.getSiwsMismatch(r, e.origin);
      let i;
      try {
        i = new TextDecoder("utf-8", {
          fatal: !0,
          ignoreBOM: !0
        }).decode(r);
      } catch {
        throw new Error("Off-chain message must be valid UTF-8");
      }
      if (e.requiredSigners.length === 0) throw new Error("Required signers must not be empty");
      if (e.requiredSigners.length > 255) throw new Error("Required signers must not contain more than 255 signers");
      const o = e.requiredSigners.map(p => Encoding.unmarshalBase64(p)),
        a = Encoding.unmarshalBase58(e.signerAddress),
        c = Ye(a),
        l = o.map(Ye);
      if (o.some(p => p.length !== 32)) throw new Error("Required signers must be 32-byte public keys");
      if (new Set(l).size !== l.length) throw new Error("Required signers must not contain duplicates");
      if (!l.includes(c)) throw new Error("Required signers must include the signer's public key");
      const u = e.requiredSigners.filter((p, y) => l[y] !== c),
        d = crypto.randomUUID(),
        h = await EncryptedAccountStore.mustGet(e.signerAddress),
        f = AddressScreening.screen([h.address]);
      switch (h.type) {
        case "ledger":
          {
            if (Ic().getSizeFromValue({
              version: 1,
              content: i,
              requiredSignatories: o.map(m => ({
                address: bt(Encoding.marshalBase58(m))
              }))
            }) > Ru) throw new Error(`Off-chain messages on Ledger must not exceed ${Ru} bytes including required signers`);
            await PendingMessages.register(d, {
              type: "ledger",
              signerAddress: e.signerAddress,
              messages: [e.message],
              path: h.path,
              additionalRequiredSigners: u,
              siwsMismatch: s
            });
            const {
              isApproved: y,
              signatures: g,
              viewMode: b
            } = await ApprovalWindowManager.promptForUserApproval({
              requestId: d,
              origin: e.origin,
              path: WalletRoute.APPROVE_MESSAGE,
              forcePopup: e.forcePopup ?? !1
            });
            if (!y || !g?.[0]) throw new Error("User rejected the signing of the message");
            await this.assertSignerNotFlagged(e.origin, f);
            const A = L0(Encoding.unmarshalBase64(g[0]));
            if (!D0(A.signedMessage, r)) throw new Error(B0);
            if (!U0(A.signedMessage, o) || !Ht.verify(A.signature, A.signedMessage, a)) throw new Error("The connected Ledger device does not match the requested account");
            const x = Encoding.marshalBase64(A.signature),
              E = Encoding.marshalBase64(A.signedMessage);
            return WalletMetrics.recordMessageSigned({
              origin: e.origin,
              walletType: h.type,
              signerAddress: h.address,
              message: e.message,
              viewMode: b
            }), {
              signature: x,
              signedOffchainMessage: E
            };
          }
        case "trezor":
          {
            const p = ki({
                version: 1,
                content: i,
                requiredSignatories: o.map(E => ({
                  address: bt(Encoding.marshalBase58(E))
                }))
              }),
              y = new Uint8Array(p.content);
            await PendingMessages.register(d, {
              type: "trezor",
              signerAddress: e.signerAddress,
              messages: [e.message],
              path: h.path,
              additionalRequiredSigners: u,
              siwsMismatch: s
            });
            const {
              isApproved: g,
              signatures: b,
              viewMode: A,
              ocmsUnsupported: x
            } = await ApprovalWindowManager.promptForUserApproval({
              requestId: d,
              origin: e.origin,
              path: WalletRoute.APPROVE_MESSAGE,
              forcePopup: e.forcePopup ?? !1
            });
            if (x && $n(e.origin)) throw new ed();
            if (!g || !b?.[0]) throw new Error("User rejected the signing of the message");
            return await this.assertSignerNotFlagged(e.origin, f), this.assertValidOffchainSignature(Encoding.unmarshalBase64(b[0]), y, a, "The connected Trezor does not match the requested off-chain message or account"), WalletMetrics.recordMessageSigned({
              origin: e.origin,
              walletType: h.type,
              signerAddress: h.address,
              message: e.message,
              viewMode: A
            }), {
              signature: b[0],
              signedOffchainMessage: Encoding.marshalBase64(y)
            };
          }
        case "standalone":
        case "mnemonic":
          {
            const p = ki({
                version: 1,
                content: i,
                requiredSignatories: o.map(m => ({
                  address: bt(Encoding.marshalBase58(m))
                }))
              }),
              y = new Uint8Array(p.content),
              g = Encoding.marshalBase64(y);
            await PendingMessages.register(d, {
              type: h.type,
              signerAddress: e.signerAddress,
              messages: [e.message],
              additionalRequiredSigners: u,
              siwsMismatch: s
            });
            const b = h.requiresPassphrase && !this.#passphrases.has(h.address) ? {
                shouldAutoApprove: !1,
                shouldNotify: !1
              } : await this.getAutoApproveSettings(e.origin, n),
              A = u.length === 0 && b.shouldAutoApprove && !s && (await this.isSelectedSigner(e.signerAddress));
            let x;
            if (A) {
              const {
                state: m
              } = await this.getWalletState({});
              if (m === Ne.LOCKED) {
                const {
                  isApproved: w
                } = await ApprovalWindowManager.promptForUserApproval({
                  requestId: d,
                  origin: e.origin,
                  path: WalletRoute.UNLOCK
                });
                if (!w) throw new Error("Wallet is locked");
              }
            } else {
              const {
                isApproved: m,
                viewMode: w
              } = await ApprovalWindowManager.promptForUserApproval({
                requestId: d,
                origin: e.origin,
                path: WalletRoute.APPROVE_MESSAGE,
                validate: this.signingPassphraseApproval(h)
              });
              if (!m) throw new Error("User rejected the signing of the message");
              x = w;
            }
            await this.assertSignerNotFlagged(e.origin, f);
            const E = await this.withSoftwareSigner(h, signer => signer.signMessage(g));
            return this.assertValidOffchainSignature(Encoding.unmarshalBase64(E), y, a, "The signing account produced an invalid off-chain message signature"), WalletMetrics.recordMessageSigned({
              origin: e.origin,
              walletType: h.type,
              signerAddress: h.address,
              message: e.message,
              viewMode: x
            }), A && b.shouldNotify && this.sendNotification({
              title: "Message Signed",
              description: `Message signed successfully on ${e.origin}.`
            }), {
              signature: E,
              signedOffchainMessage: g
            };
          }
        case "keystone":
        case "readonly":
          throw new Error("Account does not support off-chain message signing");
      }
    }
    static async signIn(e, n) {
      this.assertNoSignInLineBreaks(e), n.frameId !== 0 && (await this.assertIsConnectedOrigin(e.origin));
      const r = new URL(e.origin).host;
      if (e.uri) try {
        new URL(e.uri);
      } catch {
        throw new Error("Invalid sign-in URI");
      }
      const [{
          accounts: s
        }, {
          selectedAccountIdx: i
        }] = await Promise.all([this.listAccounts(), WalletSettings.get()]),
        o = {
          ...e,
          domain: e.domain || r,
          address: e.address || s[i].address
        },
        a = Encoding.marshalBase64(Bm(o)),
        {
          signatures: c
        } = await this.signMessages({
          origin: e.origin,
          signerAddress: o.address,
          messages: [a],
          forcePopup: e.forcePopup
        }, n, !0);
      return await ConnectedSites.append(Qe(e.origin) ?? ""), {
        signature: c[0],
        signedMessage: a
      };
    }
    static assertNoSignInLineBreaks(e) {
      if ([e.domain, e.address, e.statement, e.uri, e.version, e.chainId, e.nonce, e.issuedAt, e.expirationTime, e.notBefore, e.requestId, ...(e.resources ?? [])].some(r => r && /[\r\n]/.test(r))) throw new Error("Invalid sign-in request");
    }
    static async getAccounts(e) {
      return this.#e.runExclusive(async () => {
        const [{
          accounts: n
        }, {
          selectedAccountIdx: r
        }] = await Promise.all([this.listAccounts(), WalletSettings.get()]);
        return {
          accounts: n,
          selectedAddress: n[r]?.address
        };
      });
    }
    static async listAccounts() {
      return {
        accounts: (await EncryptedAccountStore.list()).map(n => n.type === "mnemonic" ? {
          type: n.type,
          label: n.label,
          address: n.address,
          mfp: n.mfp,
          ...(n.requiresPassphrase && { requiresPassphrase: true })
        } : {
          type: n.type,
          label: n.label,
          address: n.address
        })
      };
    }
    static async getPendingTransaction({
      id: e
    }) {
      const n = await PendingTransactions.get(e);
      if (!n) throw new Error(`Failed to find transaction ${e}`);
      return n;
    }
    static async getPendingMessage({
      id: e
    }) {
      const n = await PendingMessages.get(e);
      if (!n) throw new Error(`Failed to find message ${e}`);
      return n;
    }
    static async updateUserSettings(e) {
      switch (e.type) {
        case "setJupiterTelemetry":
          if (typeof e.value !== "boolean") throw new Error("Invalid telemetry preference.");
          await WalletSettings.update({ jupiterTelemetry: e.value });
          return {};
        case "setSelectedAccount":
          return this.#e.runExclusive(async () => {
            const [{
                accounts: n
              }, r] = await Promise.all([this.listAccounts(), ConnectedSites.list()]),
              s = n.findIndex(f => f.address === e.address);
            if (s === -1) throw new Error("Failed to find account");
            const {
                previous: i
              } = await WalletSettings.update({
                selectedAccountIdx: s
              }),
              o = n.at(i.selectedAccountIdx),
              a = n.map(f => this.toWalletStandardAccount(f, !1)),
              c = n.map(f => this.toWalletStandardAccount(f, !0)),
              l = a[s],
              u = c[s],
              d = c.filter(f => f.address !== u.address),
              h = ++this.#t;
            return AddressScreening.screen([l.address]).then(async f => {
              if (h === this.#t) {
                if (f) {
                  await BackgroundMessenger.broadcastAccountChanged({
                    accounts: []
                  }, r);
                  return;
                }
                await Promise.all([BackgroundMessenger.broadcastAccountChanged({
                  accounts: [u, ...d]
                }, r.filter(p => p === "jup.ag")), BackgroundMessenger.broadcastAccountChanged({
                  accounts: [u]
                }, r.filter(p => p !== "jup.ag" && Do(p))), BackgroundMessenger.broadcastAccountChanged({
                  accounts: [l]
                }, r.filter(p => !Do(p)))]);
              }
            }).catch(f => console.error("Failed to broadcast the account change", f)), o && o.address !== l.address && WalletMetrics.sendEvent(q.WALLET_SWITCHED, {
              previous: {
                address: o.address
              },
              current: {
                address: l.address
              },
              view_mode: e.sourceViewMode
            }), {};
          });
        case "setShowBalances":
          {
            const {
              previous: n,
              current: r
            } = await WalletSettings.update({
              showBalances: e.showBalances
            });
            return n.showBalances !== r.showBalances && WalletMetrics.sendEvent(q.SETTING_CHANGED, {
              key: "setShowBalances",
              previous: n.showBalances,
              current: r.showBalances,
              view_mode: e.sourceViewMode
            }), {};
          }
        case "deleteAccount":
          return this.#e.runExclusive(async () => {
            const [{
              accounts: n
            }, {
              selectedAccountIdx: r
            }] = await Promise.all([this.listAccounts(), WalletSettings.get()]);
            if (n.length === 1) throw new Error("Cannot delete last account");
            const s = n.findIndex(i => i.address === e.address);
            if (s === -1) throw new Error("Failed to find account to delete");
            this.#passphrases.forget(e.address);
            return await EncryptedAccountStore.delete(e.address), await Promise.all([AutoEarnSettings.remove(e.address), bn.delete(e.address), ur.reset()]), s < r && (await WalletSettings.update({
              selectedAccountIdx: r - 1
            })), s === r && (await WalletSettings.update({
              selectedAccountIdx: 0
            })), ApprovalWindowManager.notifyAccountListChanged(), {};
          });
        case "setAccountLabel":
          return await EncryptedAccountStore.update(e.address, {
            label: e.label
          }), ApprovalWindowManager.notifyAccountListChanged(), {};
        case "setAccountsOrder":
          return this.#e.runExclusive(async () => {
            const n = await WalletSettings.get(),
              {
                accounts: r
              } = await this.listAccounts(),
              s = r[n.selectedAccountIdx].address;
            return await EncryptedAccountStore.reorder(e.addresses), await WalletSettings.update({
              selectedAccountIdx: Math.max(e.addresses.findIndex(i => i === s), 0)
            }), ApprovalWindowManager.notifyAccountListChanged(), {};
          });
        case "setUiMode":
          {
            const {
              previous: n,
              current: r
            } = await ApprovalWindowManager.setUiMode(e.mode, e.windowId);
            return n !== r && WalletMetrics.sendEvent(q.SETTING_CHANGED, {
              key: "setUiMode",
              previous: n,
              current: r,
              view_mode: e.sourceViewMode
            }), {};
          }
        case "setLockDelayMinutes":
          {
            const {
              previous: n,
              current: r
            } = await WalletSettings.update({
              lockDelayMinutes: e.delay
            });
            return await AutoLockAlarm.reset(), n.lockDelayMinutes !== r.lockDelayMinutes && WalletMetrics.sendEvent(q.SETTING_CHANGED, {
              key: "setLockDelayMinutes",
              previous: n.lockDelayMinutes,
              current: r.lockDelayMinutes,
              view_mode: e.sourceViewMode
            }), {};
          }
        case "setExplorer":
          {
            const {
              previous: n,
              current: r
            } = await WalletSettings.update({
              explorer: e.explorer
            });
            return n.explorer !== r.explorer && WalletMetrics.sendEvent(q.SETTING_CHANGED, {
              key: "setExplorer",
              previous: n.explorer,
              current: r.explorer,
              view_mode: e.sourceViewMode
            }), {};
          }
        case "setPhantomCompat":
          {
            const {
              previous: n,
              current: r
            } = await WalletSettings.update({
              phantomCompat: e.value
            });
            return n.phantomCompat !== r.phantomCompat && WalletMetrics.sendEvent(q.SETTING_CHANGED, {
              key: "setPhantomCompat",
              previous: n.phantomCompat,
              current: r.phantomCompat,
              view_mode: e.sourceViewMode
            }), {};
          }
        case "setHoldingsValueFilter":
          {
            const {
              previous: n,
              current: r
            } = await WalletSettings.update({
              holdingsValueFilter: e.value
            });
            return n.holdingsValueFilter !== r.holdingsValueFilter && WalletMetrics.sendEvent(q.SETTING_CHANGED, {
              key: "setHoldingsValueFilter",
              previous: n.holdingsValueFilter,
              current: r.holdingsValueFilter,
              view_mode: e.sourceViewMode
            }), {};
          }
        case "setTickerWidget":
          {
            const {
              previous: n,
              current: r
            } = await WalletSettings.update({
              tickerWidget: e.value
            });
            return n.tickerWidget !== r.tickerWidget && WalletMetrics.sendEvent(q.SETTING_CHANGED, {
              key: "setTickerWidget",
              previous: n.tickerWidget,
              current: r.tickerWidget,
              view_mode: e.sourceViewMode
            }), {};
          }
        case "setTickerSiteEnabled":
          {
            if (!Object.keys(Un).includes(e.site)) throw new Error("invalid ticker site");
            return await this.setTickerSiteEnabled(e.site, e.enabled, e.sourceViewMode), {};
          }
      }
    }
    static async setTickerSiteEnabled(e, n, r) {
      const {
          previous: s,
          current: i
        } = await WalletSettings.update(({
          tickerDisabledSites: c
        }) => ({
          tickerDisabledSites: n ? c.filter(l => l !== e) : [...new Set([...c, e])]
        })),
        o = !s.tickerDisabledSites.includes(e),
        a = !i.tickerDisabledSites.includes(e);
      o !== a && WalletMetrics.sendEvent(q.SETTING_CHANGED, {
        key: "setTickerSiteEnabled",
        site: e,
        previous: o,
        current: a,
        view_mode: r
      });
    }
    static async updateTickerSettings(e, n) {
      if (typeof e.siteEnabled == "boolean") return await this.setTickerSiteEnabled(n, e.siteEnabled), {};
      if (typeof e.verifiedOnly != "boolean") throw new Error("invalid ticker settings");
      const r = e.verifiedOnly ? "verified" : "enable",
        {
          previous: s,
          current: i
        } = await WalletSettings.update(({
          tickerWidget: o
        }) => o === "disable" ? {} : {
          tickerWidget: r
        });
      if (s.tickerWidget === "disable") throw new Error("ticker widget is disabled");
      return s.tickerWidget !== i.tickerWidget && WalletMetrics.sendEvent(q.SETTING_CHANGED, {
        key: "setTickerWidget",
        previous: s.tickerWidget,
        current: i.tickerWidget
      }), {};
    }
    static async getUserSettings(e) {
      const {
        id: n,
        passwordSalt: r,
        selectedAccountIdx: s,
        ...i
      } = await WalletSettings.get();
      return { ...i, ...await WalletEncryption.getPasskeySettings() };
    }
    static async getMetricsIdentity(e) {
      const {
        id: n
      } = await WalletSettings.get();
      return {
        id: n
      };
    }
    static async getAutoApproveConfig(e) {
      return AutoApproveSettings.get();
    }
    static async setAutoApproveConfig(e) {
      const {
          sourceViewMode: n,
          ...r
        } = e,
        {
          previous: s,
          current: i
        } = await AutoApproveSettings.update(r);
      return Object.keys(r).some(a => s[a] !== i[a]) && WalletMetrics.sendEvent(q.AUTO_APPROVE_CHANGED, {
        previous: {
          jupiter_auto_approve: s.jupiterAutoApprove,
          meteora_auto_approve: s.meteoraAutoApprove,
          orb_auto_approve: s.orbAutoApprove,
          auto_approve_notifications: s.autoApproveNotifications,
          per_tx_usd: s.perTxUsd
        },
        current: {
          jupiter_auto_approve: i.jupiterAutoApprove,
          meteora_auto_approve: i.meteoraAutoApprove,
          orb_auto_approve: i.orbAutoApprove,
          auto_approve_notifications: i.autoApproveNotifications,
          per_tx_usd: i.perTxUsd
        },
        view_mode: n
      }), {};
    }
    static async getPopupCache(e) {
      return {
        value: await Wd.get(e.key)
      };
    }
    static async setPopupCache(e) {
      return await Wd.set(e.key, e.value), {};
    }
    static async getConnectedApps(e) {
      return {
        domains: await ConnectedSites.list()
      };
    }
    static async removeConnectedApps(e) {
      return e.domains === "__ALL__" ? await ConnectedSites.reset() : await ConnectedSites.delete(e.domains), {};
    }
    static async trezorGetAddresses(e) {
      return Go.getAddresses(e);
    }
    static async trezorSignTransaction(e) {
      return Go.signTransaction(e);
    }
    static async trezorSignOffchainMessage(e) {
      return Go.signOffchainMessage(e);
    }
    static resetLockAlarm(e) {
      return AutoLockAlarm.reset();
    }
    static async updatePassword({
      oldPassword: e,
      newPassword: n
    }) {
      await this.assertIsUnlocked(), await WalletEncryption.verifyPassword(e);
      const r = [],
        s = await EncryptedAccountStore.list();
      for (const o of s) if (o.type === "standalone") {
        const a = await WalletEncryption.decrypt(Encoding.unmarshalBase64(o.privateKey));
        r.push({
          type: "standalone",
          address: o.address,
          privateKey: a
        });
      } else if (o.type === "mnemonic") {
        const a = o.requiresPassphrase ? undefined : await WalletEncryption.decrypt(Encoding.unmarshalBase64(o.privateKey)),
          c = Cn().decode(await WalletEncryption.decrypt(Encoding.unmarshalBase64(o.mnemonic)));
        r.push({
          type: "mnemonic",
          address: o.address,
          privateKey: a,
          mnemonic: c
        });
      }
      await WalletEncryption.reset(n);
      for (const o of r) o.type === "standalone" ? await EncryptedAccountStore.update(o.address, {
        privateKey: Encoding.marshalBase64(await WalletEncryption.encrypt(o.privateKey))
      }) : o.type === "mnemonic" && (await EncryptedAccountStore.update(o.address, {
        ...(o.privateKey && { privateKey: Encoding.marshalBase64(await WalletEncryption.encrypt(o.privateKey)) }),
        mnemonic: Encoding.marshalBase64(await WalletEncryption.encrypt(hr().encode(o.mnemonic)))
      }));
      const {
        wasEnabled: i
      } = await WalletEncryption.disablePasskey();
      WalletMetrics.sendEvent(q.PASSWORD_CHANGED, {}), i && WalletMetrics.sendEvent(q.BIOMETRIC_CHANGED, {
        enabled: !1,
        source: "password_change"
      });
    }
    static async factoryReset(e) {
      this.#passphrases.clear();
      return await EncryptedAccountStore.reset(), await Promise.all([this.lock({}), WalletEncryption.resetHash(), WalletEncryption.clearWrappedKey(), ConnectedSites.reset(), WalletSettings.reset(), tn.reset(), vn.reset(), En.reset(), AutoEarnSettings.reset(), AutoApproveSettings.reset(), bn.reset(), ur.reset(), ApprovalWindowManager.updateIcon(!1)]), {};
    }
    static async listSavedContacts() {
      return await this.assertIsInitialised(), {
        contacts: await tn.list()
      };
    }
    static async upsertSavedContact({
      address: e,
      label: n
    }) {
      if (await this.assertIsInitialised(), !ve(e)) throw new Error("Invalid contact address");
      const r = n.trim();
      if (!r) throw new Error("Label cannot be empty");
      if (A0(r, m0)) throw new Error("Invalid contact label");
      return await tn.upsert({
        address: e,
        label: r
      }), {};
    }
    static async deleteSavedContact(e) {
      if (await this.assertIsInitialised(), !ve(e.address)) throw new Error("Invalid contact address");
      return await tn.delete(e.address), {};
    }
    static async reorderSavedContacts(e) {
      return await this.assertIsInitialised(), await tn.reorder(e.addresses), {};
    }
    static async listRecentContacts() {
      await this.assertIsInitialised();
      const [e, n, r] = await Promise.all([vn.list(), tn.list(), EncryptedAccountStore.list()]),
        s = new Map(n.filter(a => a.label).map(a => [a.address, a.label])),
        i = new Map(r.filter(a => a.label).map(a => [a.address, a.label]));
      return {
        contacts: e.filter(a => !g0(a.address, {
          recent: e,
          saved: n,
          wallets: r
        })).map(a => {
          const c = s.get(a.address) ?? i.get(a.address);
          return c ? {
            ...a,
            label: c
          } : a;
        })
      };
    }
    static async upsertRecentContact(e) {
      if (await this.assertIsInitialised(), !ve(e.address)) throw new Error("Invalid contact address");
      return await vn.upsert(e.address), {};
    }
    static async deleteRecentContact(e) {
      if (await this.assertIsInitialised(), !ve(e.address)) throw new Error("Invalid contact address");
      return await vn.delete(e.address), {};
    }
    static async getRecentRecipientsCursor(e) {
      if (await this.assertIsInitialised(), !ve(e.wallet)) throw new Error("Invalid wallet address");
      return {
        cursor: await vn.getCursor(e.wallet)
      };
    }
    static async recordRecentRecipients(e) {
      if (await this.assertIsInitialised(), !ve(e.wallet)) throw new Error("Invalid wallet address");
      if (!e.recipients.every(({
        address: i
      }) => ve(i))) throw new Error("Invalid contact address");
      if (e.recipients.some(({
        timestamp: i
      }) => Number.isNaN(Date.parse(i)))) throw new Error("Invalid contact timestamp");
      if (e.cursor !== void 0 && !p0(e.cursor)) throw new Error("Invalid recipients cursor");
      const [n, r] = await Promise.all([tn.list(), EncryptedAccountStore.list()]),
        s = r.find(({
          address: i
        }) => i === e.wallet);
      if (!s || s.type === "readonly") throw new Error("Invalid wallet address");
      return await vn.recordRecipients(e.wallet, e.recipients, [...n, ...r].map(({
        address: i
      }) => i), e.cursor), {};
    }
    static async listGlobalSearchHistory() {
      await this.assertIsInitialised();
      const {
        history: e
      } = await En.get();
      return {
        items: e
      };
    }
    static async upsertGlobalSearchHistory(e) {
      return await this.assertIsInitialised(), await En.upsertHistory(e), {};
    }
    static async resetGlobalSearchHistory() {
      return await this.assertIsInitialised(), await En.update({
        history: []
      }), {};
    }
    static async getSearchVerifiedOnly(e) {
      await this.assertIsInitialised();
      const {
        verifiedOnly: n
      } = await En.get();
      return {
        value: n
      };
    }
    static async setSearchVerifiedOnly(e) {
      await this.assertIsInitialised();
      const {
        previous: n,
        current: r
      } = await En.update({
        verifiedOnly: e.value
      });
      return n.verifiedOnly !== r.verifiedOnly && WalletMetrics.sendEvent(q.SETTING_CHANGED, {
        key: "setSearchVerifiedOnly",
        previous: n.verifiedOnly,
        current: r.verifiedOnly,
        view_mode: e.sourceViewMode
      }), {};
    }
    static async getTriggerAuthToken(e) {
      return await this.assertIsInitialised(), {
        token: await ks.get(e.address)
      };
    }
    static async setTriggerAuthToken(e) {
      return await this.assertIsInitialised(), await ks.set(e.address, e.token), {};
    }
    static async clearTriggerAuthToken(e) {
      return await this.assertIsInitialised(), await ks.clear(e.address), {};
    }
    static async isTriggerVaultRegistered(e) {
      return await this.assertIsInitialised(), {
        registered: await ca.isRegistered(e.address)
      };
    }
    static async markTriggerVaultRegistered(e) {
      return await this.assertIsInitialised(), await ca.markRegistered(e.address), {};
    }
    static async getAutoEarnSettings(e) {
      return await this.assertIsInitialised(), AutoEarnSettings.get(e.address);
    }
    static async upsertAutoEarnSettings(e) {
      await this.assertIsInitialised(), e.riskAccepted !== void 0 && (await AutoEarnSettings.setRiskAccepted(e.riskAccepted));
      let n = !1,
        r = 0,
        s = 0,
        i = !1;
      if (e.config !== void 0) {
        if (Object.keys(e.config.tokenConfigs).length && (await EncryptedAccountStore.get(e.address))?.requiresPassphrase) {
          throw new Error("Auto Earn is unavailable for accounts protected by a BIP-39 passphrase.");
        }
        const o = Object.keys(e.config.tokenConfigs).length,
          {
            previous: a,
            current: c
          } = o > 0 ? await AutoEarnSettings.set(e.address, e.config) : await AutoEarnSettings.remove(e.address);
        i = a !== null, s = a ? Object.keys(a.tokenConfigs).length : 0, r = c ? Object.keys(c.tokenConfigs).length : 0, n = c !== null;
      }
      return await ur.reset(), n && this.runAutoEarnDeposits(), e.config !== void 0 && (i !== n || s !== r) && WalletMetrics.sendEvent(q.AUTO_EARN_CHANGED, {
        address: e.address,
        previous: {
          enabled: i,
          token_count: s
        },
        current: {
          enabled: n,
          token_count: r
        },
        view_mode: e.sourceViewMode
      }), {};
    }
    static async depositToken(e, n, r, s, i) {
      const o = await is.getOrder({
        inputMint: s.id,
        outputMint: i,
        amount: s.rawAmount,
        taker: n,
        maxSupportedTransactionVersion: 1
      }, void 0, is.autoEarnHeader);
      if (o.error || !o.transaction) {
        console.error("Auto earn order failed", s.id, o.error);
        return;
      }
      const a = await e.signTransaction(o.transaction),
        c = await is.postExecute({
          requestId: o.requestId,
          signedTransaction: a
        }, is.autoEarnHeader);
      if (c.code !== 0) {
        console.error("Auto earn execute failed", s.id, c);
        return;
      }
      this.sendNotification({
        title: "Auto Earn Success",
        description: `Deposited ${s.symbol} into Jupiter Lend for ${r}.`
      }), await ApprovalWindowManager.notifyAutoEarnDeposit(n, [s.id, i]);
    }
    static async runAutoEarnDeposits() {
      try {
        const {
          state: e
        } = await this.getWalletState({});
        if (e !== Ne.UNLOCKED || (await AutoEarnSettings.list()).length === 0) return;
        const r = await WalletApi.getLendMarkets(),
          s = new Map(r.map(a => [a.mint, a])),
          o = (await EncryptedAccountStore.list()).filter(a => !a.requiresPassphrase && (a.type === "mnemonic" || a.type === "standalone"));
        for (const a of o) try {
          const {
            config: c
          } = await AutoEarnSettings.get(a.address);
          if (!c) continue;
          const u = (await WalletApi.getHoldings(a.address)).tokens.flatMap(({
            id: f,
            symbol: p,
            rawAmount: y
          }) => {
            const g = c.tokenConfigs[f];
            if (!g || !s.has(f)) return [];
            const b = BigInt(y),
              A = BigInt(g.reserveAmount ?? "0"),
              x = f === Fn.SOL.id ? b - (A > Ou ? A : Ou) : b;
            return b <= BigInt(g.thresholdAmount) || x <= 0n ? [] : [{
              id: f,
              symbol: p,
              rawAmount: x.toString()
            }];
          });
          if (u.length === 0) continue;
          if (await AddressScreening.screen([a.address])) {
            console.error("Auto earn skipped for flagged wallet", a.address);
            continue;
          }
          const d = await WalletEncryption.decrypt(Encoding.unmarshalBase64(a.privateKey)),
            h = await SoftwareSigner.fromPrivateKey(d);
          for (const f of u) try {
            const p = s.get(f.id);
            await this.depositToken(h, a.address, a.label, f, p.receiptMint);
          } catch (p) {
            console.error("Auto earn deposit failed", f.id, p);
          }
        } catch (c) {
          console.error("Auto earn failed for wallet", a.address, c);
        }
      } catch (e) {
        console.error("Auto earn deposit run failed", e);
      }
    }
    static async getCachedAccountBalances() {
      return {
        balances: await bn.list()
      };
    }
    static async refreshAccountBalances() {
      await this.assertIsUnlocked();
      const {
          accounts: e
        } = await this.listAccounts(),
        n = e.slice(0, fA).map(({
          address: s
        }) => s);
      if (n.length === 0 || !(await bn.claimDailyRefresh())) return {};
      const r = async s => {
        try {
          const [i, o] = await Promise.allSettled([WalletApi.getHoldings(s, {
              retry: 0
            }), WalletApi.getPositions(s, {
              retry: 0
            })]),
            a = {};
          i.status === "fulfilled" ? (a.tokens = i.value.totalValue, a.hasTokens = P0(i.value.tokens)) : console.error("Failed to refresh cached account token balance", s, i.reason), o.status === "fulfilled" && o.value.allFetchersSucceeded ? a.defi = o.value.totalValue : o.status === "rejected" && console.error("Failed to refresh cached account defi balance", s, o.reason), (a.tokens !== void 0 || a.defi !== void 0) && (await bn.upsert(s, a));
        } catch (i) {
          console.error("Failed to refresh cached account balance", s, i);
        }
      };
      for (let s = 0; s < n.length; s += la) await Promise.all(n.slice(s, s + la).map(r)), s + la < n.length && (await new Promise(i => setTimeout(i, gA)));
      return {};
    }
    static async setCachedAccountBalance(e) {
      await this.assertIsUnlocked();
      const {
        address: n,
        ...r
      } = e;
      return await bn.upsert(n, r), {};
    }
    static async openTickerWidget(e, n) {
      if (!ve(e.mintAddress)) return {};
      const r = new URLSearchParams({
          sell: M0(e.mintAddress),
          buy: e.mintAddress,
          source: e.source
        }),
        {
          ok: s,
          surface: i
        } = await ApprovalWindowManager.createContextWindow(`${WalletRoute.SWAP}?${r}`, n);
      try {
        const {
          state: o
        } = await this.getWalletState({});
        WalletMetrics.sendEvent(q.TICKER_WIDGET_WINDOW_RESULT, {
          ok: s,
          surface: i,
          mint: e.mintAddress,
          wallet_state: o
        });
      } catch (o) {
        console.error("Failed to record ticker widget window result", o);
      }
      return {};
    }
  }
  class mA {
    static async migrate() {
      return ExtensionStorage.removeItem("session:signers");
    }
  }
  const yA = th(() => {
    $.alarms.onAlarm.addListener(t => {
      switch (t.name) {
        case Ci:
          WalletService.lock({});
          break;
        case za:
          WalletService.runAutoEarnDeposits();
          break;
      }
    }), $.runtime.onInstalled.addListener(async t => {
      if (t.reason === "install") {
        try {
          await Lh.setValue($.runtime.getManifest().version);
        } catch (e) {
          console.error("Failed to seed the changelog version", e);
        }
        navigator.userAgent.includes("Firefox") || $.tabs.create({
          url: "popup.html#/onboard"
        });
      }
      AutoLockAlarm.reset(), ur.reset();
    }), Oh(), mA.migrate(), WalletEncryption.clearLegacyPasskey().catch(() => {
      console.warn("Could not remove the retired passkey wrapper.");
    }), ApprovalWindowManager.init(), BackgroundMessenger.init(), WalletMetrics.init(), WalletService.getWalletState({}).then(({
      state: t
    }) => {
      ApprovalWindowManager.updateIcon(t === Ne.LOCKED);
    });
  });
  function WA() {}
  function Os(t, ...e) {}
  const bA = {
    debug: (...t) => Os(console.debug, ...t),
    log: (...t) => Os(console.log, ...t),
    warn: (...t) => Os(console.warn, ...t),
    error: (...t) => Os(console.error, ...t)
  };
  let ua;
  try {
    ua = yA.main(), ua instanceof Promise && console.warn("The background's main() function return a promise, but it must be synchronous");
  } catch (t) {
    throw bA.error("The background crashed on startup!"), t;
  }
  return ua;
}();
