// Recovered from the supplied extension build. See README.md.
var injected = function () {
  "use strict";

  function Ws(t) {
    return t == null || typeof t == "function" ? {
      main: t
    } : t;
  }
  var Vs = function (t, e, r, n) {
      if (r === "a" && !n) throw new TypeError("Private accessor was defined without a getter");
      if (typeof e == "function" ? t !== e || !n : !e.has(t)) throw new TypeError("Cannot read private member from an object whose class did not declare it");
      return r === "m" ? n : r === "a" ? n.call(t) : n ? n.value : e.get(t);
    },
    Ys = function (t, e, r, n, a) {
      if (n === "m") throw new TypeError("Private method is not writable");
      if (n === "a" && !a) throw new TypeError("Private accessor was defined without a setter");
      if (typeof e == "function" ? t !== e || !a : !e.has(t)) throw new TypeError("Cannot write private member to an object whose class did not declare it");
      return n === "a" ? a.call(t, r) : a ? a.value = r : e.set(t, r), r;
    },
    Ar;
  function registerWalletStandard(t) {
    const e = ({
      register: r
    }) => r(t);
    try {
      window.dispatchEvent(new Xs(e));
    } catch (r) {
      console.error(`wallet-standard:register-wallet event could not be dispatched
`, r);
    }
    try {
      window.addEventListener("wallet-standard:app-ready", ({
        detail: r
      }) => e(r));
    } catch (r) {
      console.error(`wallet-standard:app-ready event listener could not be added
`, r);
    }
  }
  class Xs extends Event {
    get detail() {
      return Vs(this, Ar, "f");
    }
    get type() {
      return "wallet-standard:register-wallet";
    }
    constructor(e) {
      super("wallet-standard:register-wallet", {
        bubbles: !1,
        cancelable: !1,
        composed: !1
      }), Ar.set(this, void 0), Ys(this, Ar, e, "f");
    }
    preventDefault() {
      throw new Error("preventDefault cannot be called");
    }
    stopImmediatePropagation() {
      throw new Error("stopImmediatePropagation cannot be called");
    }
    stopPropagation() {
      throw new Error("stopPropagation cannot be called");
    }
  }
  Ar = new WeakMap();
  const Qs = (t, e, r, n) => {
      const a = t.data;
      return typeof a == "object" && a !== null && a.namespace === n ? t.source === e && t.origin === r ? "allow" : "block" : "ignore";
    },
    Js = [EvalError, RangeError, ReferenceError, SyntaxError, TypeError, URIError, globalThis.DOMException, globalThis.AssertionError, globalThis.SystemError].filter(Boolean).map(t => [t.name, t]),
    ta = new Map(Js);
  class ln extends Error {
    name = "NonError";
    constructor(e) {
      super(ln._prepareSuperMessage(e));
    }
    static _prepareSuperMessage(e) {
      try {
        return JSON.stringify(e);
      } catch {
        return String(e);
      }
    }
  }
  const ea = [{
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
    dn = new WeakSet(),
    ra = t => {
      dn.add(t);
      const e = t.toJSON();
      return dn.delete(t), e;
    },
    Ni = t => ta.get(t) ?? Error,
    pn = ({
      from: t,
      seen: e,
      to: r,
      forceEnumerable: n,
      maxDepth: a,
      depth: i,
      useToJSON: f,
      serialize: g
    }) => {
      if (!r) if (Array.isArray(t)) r = [];else if (!g && Ti(t)) {
        const A = Ni(t.name);
        r = new A();
      } else r = {};
      if (e.push(t), i >= a) return r;
      if (f && typeof t.toJSON == "function" && !dn.has(t)) return ra(t);
      const x = A => pn({
        from: A,
        seen: [...e],
        forceEnumerable: n,
        maxDepth: a,
        depth: i,
        useToJSON: f,
        serialize: g
      });
      for (const [A, w] of Object.entries(t)) {
        if (w && w instanceof Uint8Array && w.constructor.name === "Buffer") {
          r[A] = "[object Buffer]";
          continue;
        }
        if (w !== null && typeof w == "object" && typeof w.pipe == "function") {
          r[A] = "[object Stream]";
          continue;
        }
        if (typeof w != "function") {
          if (!w || typeof w != "object") {
            try {
              r[A] = w;
            } catch {}
            continue;
          }
          if (!e.includes(t[A])) {
            i++, r[A] = x(t[A]);
            continue;
          }
          r[A] = "[Circular]";
        }
      }
      for (const {
        property: A,
        enumerable: w
      } of ea) typeof t[A] < "u" && t[A] !== null && Object.defineProperty(r, A, {
        value: Ti(t[A]) ? x(t[A]) : t[A],
        enumerable: n ? !0 : w,
        configurable: !0,
        writable: !0
      });
      return r;
    };
  function na(t, e = {}) {
    const {
      maxDepth: r = Number.POSITIVE_INFINITY,
      useToJSON: n = !0
    } = e;
    return typeof t == "object" && t !== null ? pn({
      from: t,
      seen: [],
      forceEnumerable: !0,
      maxDepth: r,
      depth: 0,
      useToJSON: n,
      serialize: !0
    }) : typeof t == "function" ? `[Function: ${t.name || "anonymous"}]` : t;
  }
  function ia(t, e = {}) {
    const {
      maxDepth: r = Number.POSITIVE_INFINITY
    } = e;
    if (t instanceof Error) return t;
    if (oa(t)) {
      const n = Ni(t.name);
      return pn({
        from: t,
        seen: [],
        to: new n(),
        maxDepth: r,
        depth: 0,
        serialize: !1
      });
    }
    return new ln(t);
  }
  function Ti(t) {
    return !!t && typeof t == "object" && "name" in t && "message" in t && "stack" in t;
  }
  function oa(t) {
    return !!t && typeof t == "object" && "message" in t && !Array.isArray(t);
  }
  var sa = Object.defineProperty,
    aa = Object.defineProperties,
    ua = Object.getOwnPropertyDescriptors,
    ki = Object.getOwnPropertySymbols,
    ca = Object.prototype.hasOwnProperty,
    fa = Object.prototype.propertyIsEnumerable,
    Li = (t, e, r) => e in t ? sa(t, e, {
      enumerable: !0,
      configurable: !0,
      writable: !0,
      value: r
    }) : t[e] = r,
    Ri = (t, e) => {
      for (var r in e || (e = {})) ca.call(e, r) && Li(t, r, e[r]);
      if (ki) for (var r of ki(e)) fa.call(e, r) && Li(t, r, e[r]);
      return t;
    },
    Ui = (t, e) => aa(t, ua(e)),
    Fi = (t, e, r) => new Promise((n, a) => {
      var i = x => {
          try {
            g(r.next(x));
          } catch (A) {
            a(A);
          }
        },
        f = x => {
          try {
            g(r.throw(x));
          } catch (A) {
            a(A);
          }
        },
        g = x => x.done ? n(x.value) : Promise.resolve(x.value).then(i, f);
      g((r = r.apply(t, e)).next());
    });
  function ha(t) {
    let e,
      r = {};
    function n() {
      Object.entries(r).length === 0 && (e?.(), e = void 0);
    }
    let a = Math.floor(Math.random() * 1e4);
    function i() {
      return a++;
    }
    return {
      sendMessage(f, g, ...x) {
        return Fi(this, null, function* () {
          var A, w, N, K;
          const T = {
              id: i(),
              type: f,
              data: g,
              timestamp: Date.now()
            },
            $ = (w = yield (A = t.verifyMessageData) == null ? void 0 : A.call(t, T)) != null ? w : T;
          (N = t.logger) == null || N.debug(`[messaging] sendMessage {id=${$.id}} ─ᐅ`, $, ...x);
          const z = yield t.sendMessage($, ...x),
            {
              res: k,
              err: V
            } = z ?? {
              err: new Error("No response")
            };
          if ((K = t.logger) == null || K.debug(`[messaging] sendMessage {id=${$.id}} ᐊ─`, {
            res: k,
            err: V
          }), V != null) throw ia(V);
          return k;
        });
      },
      onMessage(f, g) {
        var x, A, w;
        if (e == null && ((x = t.logger) == null || x.debug(`[messaging] "${f}" initialized the message listener for this context`), e = t.addRootListener(N => {
          var K, T;
          if (typeof N.type != "string" || typeof N.timestamp != "number") {
            if (t.breakError) return;
            const k = Error(`[messaging] Unknown message format, must include the 'type' & 'timestamp' fields, received: ${JSON.stringify(N)}`);
            throw (K = t.logger) == null || K.error(k), k;
          }
          (T = t?.logger) == null || T.debug("[messaging] Received message", N);
          const $ = r[N.type];
          if ($ == null) return;
          const z = $(N);
          return Promise.resolve(z).then(k => {
            var V, G;
            return (G = (V = t.verifyMessageData) == null ? void 0 : V.call(t, k)) != null ? G : k;
          }).then(k => {
            var V;
            return (V = t?.logger) == null || V.debug(`[messaging] onMessage {id=${N.id}} ─ᐅ`, {
              res: k
            }), {
              res: k
            };
          }).catch(k => {
            var V;
            return (V = t?.logger) == null || V.debug(`[messaging] onMessage {id=${N.id}} ─ᐅ`, {
              err: k
            }), {
              err: na(k)
            };
          });
        })), r[f] != null) {
          const N = Error(`[messaging] In this JS context, only one listener can be setup for ${f}`);
          throw (A = t.logger) == null || A.error(N), N;
        }
        return r[f] = g, (w = t.logger) == null || w.log(`[messaging] Added listener for ${f}`), () => {
          delete r[f], n();
        };
      },
      removeAllListeners() {
        Object.keys(r).forEach(f => {
          delete r[f];
        }), n();
      }
    };
  }
  for (var Pe = 256, Di = [], Oi = 256, Sr; Pe--;) Di[Pe] = (Pe + 256).toString(16).substring(1);
  function la(t) {
    var e = 0,
      r = 11;
    if (!Sr || Pe + r > Oi * 2) for (Sr = "", Pe = 0; e < Oi; e++) Sr += Di[Math.random() * 256 | 0];
    return Sr.substring(Pe, Pe++ + r);
  }
  var zi = "@webext-core/messaging/window",
    Ci = "@webext-core/messaging/window/response";
  function da(t) {
    const e = t.namespace,
      r = la();
    let n = [];
    const a = (f, g) => new Promise(x => {
        const A = N => {
            N.data.type === Ci && N.data.namespace === e && N.data.instanceId !== r && N.data.message.type === f.type && (x(N.data.response), w());
          },
          w = () => window.removeEventListener("message", A);
        n.push(w), window.addEventListener("message", A), window.postMessage({
          type: zi,
          message: f,
          senderOrigin: location.origin,
          namespace: e,
          instanceId: r
        }, g ?? "*");
      }),
      i = ha(Ui(Ri({}, t), {
        sendMessage(f, g) {
          return a(f, g);
        },
        addRootListener(f) {
          const g = x => Fi(this, null, function* () {
            if (x.data.type !== zi || x.data.namespace !== e || x.data.instanceId === r) return;
            const A = yield f(x.data.message);
            window.postMessage({
              type: Ci,
              response: A,
              instanceId: r,
              message: x.data.message,
              namespace: e
            }, x.data.senderOrigin);
          });
          return window.addEventListener("message", g), () => window.removeEventListener("message", g);
        },
        verifyMessageData(f) {
          return structuredClone(f);
        }
      }));
    return Ui(Ri({}, i), {
      removeAllListeners() {
        i.removeAllListeners(), n.forEach(f => f()), n = [];
      }
    });
  }
  const ji = "meridia-wallet-v1.21.0",
    WindowMessenger = da({
      namespace: ji
    }),
    pa = 1e3;
  let Pi = 0;
  const offerReload = () => {
      if (window !== window.top) return;
      if (document.visibilityState === "hidden") {
        document.addEventListener("visibilitychange", offerReload, {
          once: !0
        });
        return;
      }
      if (Date.now() - Pi < pa) return;
      const t = window.confirm("Meridia Wallet was updated or reloaded, so this page can no longer sign or send transactions. Reload it now?");
      Pi = Date.now(), t && window.location.reload();
    },
    ga = 2e3;
  class ProviderMessenger {
    static #e = null;
    static init() {
      window.addEventListener("message", e => {
        Qs(e, window, window.location.origin, ji) === "block" && e.stopImmediatePropagation();
      }, {
        capture: !0
      }), WindowMessenger.onMessage("accountChanged", async ({
        data: e
      }) => (this.#e?.(e), {}));
    }
    static async #t(e, r) {
      try {
        await Promise.race([WindowMessenger.sendMessage("ping", {}), new Promise((n, a) => setTimeout(() => a(new Error("Jupiter extension can't be reached. Reload the page to continue.")), ga))]);
      } catch (n) {
        throw offerReload(), n;
      }
      return WindowMessenger.sendMessage(e, r);
    }
    static connect(e) {
      return this.#t("connect", e);
    }
    static disconnect(e) {
      return this.#t("disconnect", e);
    }
    static signTransactions(e) {
      return this.#t("signTransactions", e);
    }
    static signAndSendTransactions(e) {
      return this.#t("signAndSendTransactions", e);
    }
    static signMessages(e) {
      return this.#t("signMessages", e);
    }
    static signOffchainMessage(e) {
      return this.#t("signOffchainMessage", e);
    }
    static signIn(e) {
      return this.#t("signIn", e);
    }
    static getPhantomCompatSetting(e = {}) {
      return WindowMessenger.sendMessage("getPhantomCompatSetting", e);
    }
    static registerAccountChangedListener(e) {
      this.#e = e;
    }
  }
  const Ki = ["solana:mainnet", "solana:devnet", "solana:testnet", "solana:localnet"],
    $i = "solana:signAndSendTransaction",
    ya = "solana:signIn",
    Zi = "solana:signMessage",
    Hi = "solana:signTransaction",
    Wi = "solana:signOffchainMessage",
    Ve = typeof globalThis == "object" && "crypto" in globalThis ? globalThis.crypto : void 0; /*! noble-hashes - MIT License (c) 2022 Paul Miller (paulmillr.com) */
  function gn(t) {
    return t instanceof Uint8Array || ArrayBuffer.isView(t) && t.constructor.name === "Uint8Array";
  }
  function yn(t) {
    if (!Number.isSafeInteger(t) || t < 0) throw new Error("positive integer expected, got " + t);
  }
  function Ie(t, ...e) {
    if (!gn(t)) throw new Error("Uint8Array expected");
    if (e.length > 0 && !e.includes(t.length)) throw new Error("Uint8Array expected of length " + e + ", got length=" + t.length);
  }
  function wa(t) {
    if (typeof t != "function" || typeof t.create != "function") throw new Error("Hash should be wrapped by utils.createHasher");
    yn(t.outputLen), yn(t.blockLen);
  }
  function Nr(t, e = !0) {
    if (t.destroyed) throw new Error("Hash instance has been destroyed");
    if (e && t.finished) throw new Error("Hash#digest() has already been called");
  }
  function ma(t, e) {
    Ie(t);
    const r = e.outputLen;
    if (t.length < r) throw new Error("digestInto() expects output buffer of length at least " + r);
  }
  function Ye(...t) {
    for (let e = 0; e < t.length; e++) t[e].fill(0);
  }
  function wn(t) {
    return new DataView(t.buffer, t.byteOffset, t.byteLength);
  }
  function Me(t, e) {
    return t << 32 - e | t >>> e;
  }
  const Vi = typeof Uint8Array.from([]).toHex == "function" && typeof Uint8Array.fromHex == "function",
    xa = Array.from({
      length: 256
    }, (t, e) => e.toString(16).padStart(2, "0"));
  function Ge(t) {
    if (Ie(t), Vi) return t.toHex();
    let e = "";
    for (let r = 0; r < t.length; r++) e += xa[t[r]];
    return e;
  }
  const Ne = {
    _0: 48,
    _9: 57,
    A: 65,
    F: 70,
    a: 97,
    f: 102
  };
  function Yi(t) {
    if (t >= Ne._0 && t <= Ne._9) return t - Ne._0;
    if (t >= Ne.A && t <= Ne.F) return t - (Ne.A - 10);
    if (t >= Ne.a && t <= Ne.f) return t - (Ne.a - 10);
  }
  function mn(t) {
    if (typeof t != "string") throw new Error("hex string expected, got " + typeof t);
    if (Vi) return Uint8Array.fromHex(t);
    const e = t.length,
      r = e / 2;
    if (e % 2) throw new Error("hex string expected, got unpadded hex of length " + e);
    const n = new Uint8Array(r);
    for (let a = 0, i = 0; a < r; a++, i += 2) {
      const f = Yi(t.charCodeAt(i)),
        g = Yi(t.charCodeAt(i + 1));
      if (f === void 0 || g === void 0) {
        const x = t[i] + t[i + 1];
        throw new Error('hex string expected, got non-hex character "' + x + '" at index ' + i);
      }
      n[a] = f * 16 + g;
    }
    return n;
  }
  function ba(t) {
    if (typeof t != "string") throw new Error("string expected");
    return new Uint8Array(new TextEncoder().encode(t));
  }
  function xn(t) {
    return typeof t == "string" && (t = ba(t)), Ie(t), t;
  }
  function Te(...t) {
    let e = 0;
    for (let n = 0; n < t.length; n++) {
      const a = t[n];
      Ie(a), e += a.length;
    }
    const r = new Uint8Array(e);
    for (let n = 0, a = 0; n < t.length; n++) {
      const i = t[n];
      r.set(i, a), a += i.length;
    }
    return r;
  }
  class Gi {}
  function Xi(t) {
    const e = n => t().update(xn(n)).digest(),
      r = t();
    return e.outputLen = r.outputLen, e.blockLen = r.blockLen, e.create = () => t(), e;
  }
  function Qi(t = 32) {
    if (Ve && typeof Ve.getRandomValues == "function") return Ve.getRandomValues(new Uint8Array(t));
    if (Ve && typeof Ve.randomBytes == "function") return Uint8Array.from(Ve.randomBytes(t));
    throw new Error("crypto.getRandomValues must be defined");
  }
  function Ea(t, e, r, n) {
    if (typeof t.setBigUint64 == "function") return t.setBigUint64(e, r, n);
    const a = BigInt(32),
      i = BigInt(4294967295),
      f = Number(r >> a & i),
      g = Number(r & i),
      x = n ? 4 : 0,
      A = n ? 0 : 4;
    t.setUint32(e + x, f, n), t.setUint32(e + A, g, n);
  }
  function va(t, e, r) {
    return t & e ^ ~t & r;
  }
  function Ia(t, e, r) {
    return t & e ^ t & r ^ e & r;
  }
  class Ji extends Gi {
    constructor(e, r, n, a) {
      super(), this.finished = !1, this.length = 0, this.pos = 0, this.destroyed = !1, this.blockLen = e, this.outputLen = r, this.padOffset = n, this.isLE = a, this.buffer = new Uint8Array(e), this.view = wn(this.buffer);
    }
    update(e) {
      Nr(this), e = xn(e), Ie(e);
      const {
          view: r,
          buffer: n,
          blockLen: a
        } = this,
        i = e.length;
      for (let f = 0; f < i;) {
        const g = Math.min(a - this.pos, i - f);
        if (g === a) {
          const x = wn(e);
          for (; a <= i - f; f += a) this.process(x, f);
          continue;
        }
        n.set(e.subarray(f, f + g), this.pos), this.pos += g, f += g, this.pos === a && (this.process(r, 0), this.pos = 0);
      }
      return this.length += e.length, this.roundClean(), this;
    }
    digestInto(e) {
      Nr(this), ma(e, this), this.finished = !0;
      const {
        buffer: r,
        view: n,
        blockLen: a,
        isLE: i
      } = this;
      let {
        pos: f
      } = this;
      r[f++] = 128, Ye(this.buffer.subarray(f)), this.padOffset > a - f && (this.process(n, 0), f = 0);
      for (let N = f; N < a; N++) r[N] = 0;
      Ea(n, a - 8, BigInt(this.length * 8), i), this.process(n, 0);
      const g = wn(e),
        x = this.outputLen;
      if (x % 4) throw new Error("_sha2: outputLen should be aligned to 32bit");
      const A = x / 4,
        w = this.get();
      if (A > w.length) throw new Error("_sha2: outputLen bigger than state");
      for (let N = 0; N < A; N++) g.setUint32(4 * N, w[N], i);
    }
    digest() {
      const {
        buffer: e,
        outputLen: r
      } = this;
      this.digestInto(e);
      const n = e.slice(0, r);
      return this.destroy(), n;
    }
    _cloneInto(e) {
      e || (e = new this.constructor()), e.set(...this.get());
      const {
        blockLen: r,
        buffer: n,
        length: a,
        finished: i,
        destroyed: f,
        pos: g
      } = this;
      return e.destroyed = f, e.finished = i, e.length = a, e.pos = g, a % r && e.buffer.set(n), e;
    }
    clone() {
      return this._cloneInto();
    }
  }
  const Fe = Uint32Array.from([1779033703, 3144134277, 1013904242, 2773480762, 1359893119, 2600822924, 528734635, 1541459225]),
    re = Uint32Array.from([1779033703, 4089235720, 3144134277, 2227873595, 1013904242, 4271175723, 2773480762, 1595750129, 1359893119, 2917565137, 2600822924, 725511199, 528734635, 4215389547, 1541459225, 327033209]),
    Tr = BigInt(2 ** 32 - 1),
    to = BigInt(32);
  function Ma(t, e = !1) {
    return e ? {
      h: Number(t & Tr),
      l: Number(t >> to & Tr)
    } : {
      h: Number(t >> to & Tr) | 0,
      l: Number(t & Tr) | 0
    };
  }
  function Ba(t, e = !1) {
    const r = t.length;
    let n = new Uint32Array(r),
      a = new Uint32Array(r);
    for (let i = 0; i < r; i++) {
      const {
        h: f,
        l: g
      } = Ma(t[i], e);
      [n[i], a[i]] = [f, g];
    }
    return [n, a];
  }
  const eo = (t, e, r) => t >>> r,
    ro = (t, e, r) => t << 32 - r | e >>> r,
    Xe = (t, e, r) => t >>> r | e << 32 - r,
    Qe = (t, e, r) => t << 32 - r | e >>> r,
    kr = (t, e, r) => t << 64 - r | e >>> r - 32,
    Lr = (t, e, r) => t >>> r - 32 | e << 64 - r;
  function ke(t, e, r, n) {
    const a = (e >>> 0) + (n >>> 0);
    return {
      h: t + r + (a / 4294967296 | 0) | 0,
      l: a | 0
    };
  }
  const Aa = (t, e, r) => (t >>> 0) + (e >>> 0) + (r >>> 0),
    Sa = (t, e, r, n) => e + r + n + (t / 2 ** 32 | 0) | 0,
    _a = (t, e, r, n) => (t >>> 0) + (e >>> 0) + (r >>> 0) + (n >>> 0),
    Na = (t, e, r, n, a) => e + r + n + a + (t / 2 ** 32 | 0) | 0,
    Ta = (t, e, r, n, a) => (t >>> 0) + (e >>> 0) + (r >>> 0) + (n >>> 0) + (a >>> 0),
    ka = (t, e, r, n, a, i) => e + r + n + a + i + (t / 2 ** 32 | 0) | 0,
    La = Uint32Array.from([1116352408, 1899447441, 3049323471, 3921009573, 961987163, 1508970993, 2453635748, 2870763221, 3624381080, 310598401, 607225278, 1426881987, 1925078388, 2162078206, 2614888103, 3248222580, 3835390401, 4022224774, 264347078, 604807628, 770255983, 1249150122, 1555081692, 1996064986, 2554220882, 2821834349, 2952996808, 3210313671, 3336571891, 3584528711, 113926993, 338241895, 666307205, 773529912, 1294757372, 1396182291, 1695183700, 1986661051, 2177026350, 2456956037, 2730485921, 2820302411, 3259730800, 3345764771, 3516065817, 3600352804, 4094571909, 275423344, 430227734, 506948616, 659060556, 883997877, 958139571, 1322822218, 1537002063, 1747873779, 1955562222, 2024104815, 2227730452, 2361852424, 2428436474, 2756734187, 3204031479, 3329325298]),
    De = new Uint32Array(64);
  class Ra extends Ji {
    constructor(e = 32) {
      super(64, e, 8, !1), this.A = Fe[0] | 0, this.B = Fe[1] | 0, this.C = Fe[2] | 0, this.D = Fe[3] | 0, this.E = Fe[4] | 0, this.F = Fe[5] | 0, this.G = Fe[6] | 0, this.H = Fe[7] | 0;
    }
    get() {
      const {
        A: e,
        B: r,
        C: n,
        D: a,
        E: i,
        F: f,
        G: g,
        H: x
      } = this;
      return [e, r, n, a, i, f, g, x];
    }
    set(e, r, n, a, i, f, g, x) {
      this.A = e | 0, this.B = r | 0, this.C = n | 0, this.D = a | 0, this.E = i | 0, this.F = f | 0, this.G = g | 0, this.H = x | 0;
    }
    process(e, r) {
      for (let N = 0; N < 16; N++, r += 4) De[N] = e.getUint32(r, !1);
      for (let N = 16; N < 64; N++) {
        const K = De[N - 15],
          T = De[N - 2],
          $ = Me(K, 7) ^ Me(K, 18) ^ K >>> 3,
          z = Me(T, 17) ^ Me(T, 19) ^ T >>> 10;
        De[N] = z + De[N - 7] + $ + De[N - 16] | 0;
      }
      let {
        A: n,
        B: a,
        C: i,
        D: f,
        E: g,
        F: x,
        G: A,
        H: w
      } = this;
      for (let N = 0; N < 64; N++) {
        const K = Me(g, 6) ^ Me(g, 11) ^ Me(g, 25),
          T = w + K + va(g, x, A) + La[N] + De[N] | 0,
          z = (Me(n, 2) ^ Me(n, 13) ^ Me(n, 22)) + Ia(n, a, i) | 0;
        w = A, A = x, x = g, g = f + T | 0, f = i, i = a, a = n, n = T + z | 0;
      }
      n = n + this.A | 0, a = a + this.B | 0, i = i + this.C | 0, f = f + this.D | 0, g = g + this.E | 0, x = x + this.F | 0, A = A + this.G | 0, w = w + this.H | 0, this.set(n, a, i, f, g, x, A, w);
    }
    roundClean() {
      Ye(De);
    }
    destroy() {
      this.set(0, 0, 0, 0, 0, 0, 0, 0), Ye(this.buffer);
    }
  }
  const no = Ba(["0x428a2f98d728ae22", "0x7137449123ef65cd", "0xb5c0fbcfec4d3b2f", "0xe9b5dba58189dbbc", "0x3956c25bf348b538", "0x59f111f1b605d019", "0x923f82a4af194f9b", "0xab1c5ed5da6d8118", "0xd807aa98a3030242", "0x12835b0145706fbe", "0x243185be4ee4b28c", "0x550c7dc3d5ffb4e2", "0x72be5d74f27b896f", "0x80deb1fe3b1696b1", "0x9bdc06a725c71235", "0xc19bf174cf692694", "0xe49b69c19ef14ad2", "0xefbe4786384f25e3", "0x0fc19dc68b8cd5b5", "0x240ca1cc77ac9c65", "0x2de92c6f592b0275", "0x4a7484aa6ea6e483", "0x5cb0a9dcbd41fbd4", "0x76f988da831153b5", "0x983e5152ee66dfab", "0xa831c66d2db43210", "0xb00327c898fb213f", "0xbf597fc7beef0ee4", "0xc6e00bf33da88fc2", "0xd5a79147930aa725", "0x06ca6351e003826f", "0x142929670a0e6e70", "0x27b70a8546d22ffc", "0x2e1b21385c26c926", "0x4d2c6dfc5ac42aed", "0x53380d139d95b3df", "0x650a73548baf63de", "0x766a0abb3c77b2a8", "0x81c2c92e47edaee6", "0x92722c851482353b", "0xa2bfe8a14cf10364", "0xa81a664bbc423001", "0xc24b8b70d0f89791", "0xc76c51a30654be30", "0xd192e819d6ef5218", "0xd69906245565a910", "0xf40e35855771202a", "0x106aa07032bbd1b8", "0x19a4c116b8d2d0c8", "0x1e376c085141ab53", "0x2748774cdf8eeb99", "0x34b0bcb5e19b48a8", "0x391c0cb3c5c95a63", "0x4ed8aa4ae3418acb", "0x5b9cca4f7763e373", "0x682e6ff3d6b2b8a3", "0x748f82ee5defb2fc", "0x78a5636f43172f60", "0x84c87814a1f0ab72", "0x8cc702081a6439ec", "0x90befffa23631e28", "0xa4506cebde82bde9", "0xbef9a3f7b2c67915", "0xc67178f2e372532b", "0xca273eceea26619c", "0xd186b8c721c0c207", "0xeada7dd6cde0eb1e", "0xf57d4f7fee6ed178", "0x06f067aa72176fba", "0x0a637dc5a2c898a6", "0x113f9804bef90dae", "0x1b710b35131c471b", "0x28db77f523047d84", "0x32caab7b40c72493", "0x3c9ebe0a15c9bebc", "0x431d67c49c100d4c", "0x4cc5d4becb3e42b6", "0x597f299cfc657e2a", "0x5fcb6fab3ad6faec", "0x6c44198c4a475817"].map(t => BigInt(t))),
    Ua = no[0],
    Fa = no[1],
    Oe = new Uint32Array(80),
    ze = new Uint32Array(80);
  class Da extends Ji {
    constructor(e = 64) {
      super(128, e, 16, !1), this.Ah = re[0] | 0, this.Al = re[1] | 0, this.Bh = re[2] | 0, this.Bl = re[3] | 0, this.Ch = re[4] | 0, this.Cl = re[5] | 0, this.Dh = re[6] | 0, this.Dl = re[7] | 0, this.Eh = re[8] | 0, this.El = re[9] | 0, this.Fh = re[10] | 0, this.Fl = re[11] | 0, this.Gh = re[12] | 0, this.Gl = re[13] | 0, this.Hh = re[14] | 0, this.Hl = re[15] | 0;
    }
    get() {
      const {
        Ah: e,
        Al: r,
        Bh: n,
        Bl: a,
        Ch: i,
        Cl: f,
        Dh: g,
        Dl: x,
        Eh: A,
        El: w,
        Fh: N,
        Fl: K,
        Gh: T,
        Gl: $,
        Hh: z,
        Hl: k
      } = this;
      return [e, r, n, a, i, f, g, x, A, w, N, K, T, $, z, k];
    }
    set(e, r, n, a, i, f, g, x, A, w, N, K, T, $, z, k) {
      this.Ah = e | 0, this.Al = r | 0, this.Bh = n | 0, this.Bl = a | 0, this.Ch = i | 0, this.Cl = f | 0, this.Dh = g | 0, this.Dl = x | 0, this.Eh = A | 0, this.El = w | 0, this.Fh = N | 0, this.Fl = K | 0, this.Gh = T | 0, this.Gl = $ | 0, this.Hh = z | 0, this.Hl = k | 0;
    }
    process(e, r) {
      for (let X = 0; X < 16; X++, r += 4) Oe[X] = e.getUint32(r), ze[X] = e.getUint32(r += 4);
      for (let X = 16; X < 80; X++) {
        const nt = Oe[X - 15] | 0,
          Y = ze[X - 15] | 0,
          tt = Xe(nt, Y, 1) ^ Xe(nt, Y, 8) ^ eo(nt, Y, 7),
          st = Qe(nt, Y, 1) ^ Qe(nt, Y, 8) ^ ro(nt, Y, 7),
          et = Oe[X - 2] | 0,
          F = ze[X - 2] | 0,
          U = Xe(et, F, 19) ^ kr(et, F, 61) ^ eo(et, F, 6),
          D = Qe(et, F, 19) ^ Lr(et, F, 61) ^ ro(et, F, 6),
          j = _a(st, D, ze[X - 7], ze[X - 16]),
          v = Na(j, tt, U, Oe[X - 7], Oe[X - 16]);
        Oe[X] = v | 0, ze[X] = j | 0;
      }
      let {
        Ah: n,
        Al: a,
        Bh: i,
        Bl: f,
        Ch: g,
        Cl: x,
        Dh: A,
        Dl: w,
        Eh: N,
        El: K,
        Fh: T,
        Fl: $,
        Gh: z,
        Gl: k,
        Hh: V,
        Hl: G
      } = this;
      for (let X = 0; X < 80; X++) {
        const nt = Xe(N, K, 14) ^ Xe(N, K, 18) ^ kr(N, K, 41),
          Y = Qe(N, K, 14) ^ Qe(N, K, 18) ^ Lr(N, K, 41),
          tt = N & T ^ ~N & z,
          st = K & $ ^ ~K & k,
          et = Ta(G, Y, st, Fa[X], ze[X]),
          F = ka(et, V, nt, tt, Ua[X], Oe[X]),
          U = et | 0,
          D = Xe(n, a, 28) ^ kr(n, a, 34) ^ kr(n, a, 39),
          j = Qe(n, a, 28) ^ Lr(n, a, 34) ^ Lr(n, a, 39),
          v = n & i ^ n & g ^ i & g,
          s = a & f ^ a & x ^ f & x;
        V = z | 0, G = k | 0, z = T | 0, k = $ | 0, T = N | 0, $ = K | 0, {
          h: N,
          l: K
        } = ke(A | 0, w | 0, F | 0, U | 0), A = g | 0, w = x | 0, g = i | 0, x = f | 0, i = n | 0, f = a | 0;
        const y = Aa(U, j, s);
        n = Sa(y, F, D, v), a = y | 0;
      }
      ({
        h: n,
        l: a
      } = ke(this.Ah | 0, this.Al | 0, n | 0, a | 0)), {
        h: i,
        l: f
      } = ke(this.Bh | 0, this.Bl | 0, i | 0, f | 0), {
        h: g,
        l: x
      } = ke(this.Ch | 0, this.Cl | 0, g | 0, x | 0), {
        h: A,
        l: w
      } = ke(this.Dh | 0, this.Dl | 0, A | 0, w | 0), {
        h: N,
        l: K
      } = ke(this.Eh | 0, this.El | 0, N | 0, K | 0), {
        h: T,
        l: $
      } = ke(this.Fh | 0, this.Fl | 0, T | 0, $ | 0), {
        h: z,
        l: k
      } = ke(this.Gh | 0, this.Gl | 0, z | 0, k | 0), {
        h: V,
        l: G
      } = ke(this.Hh | 0, this.Hl | 0, V | 0, G | 0), this.set(n, a, i, f, g, x, A, w, N, K, T, $, z, k, V, G);
    }
    roundClean() {
      Ye(Oe, ze);
    }
    destroy() {
      Ye(this.buffer), this.set(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0);
    }
  }
  const io = Xi(() => new Ra()),
    Oa = Xi(() => new Da()); /*! noble-curves - MIT License (c) 2022 Paul Miller (paulmillr.com) */
  const bn = BigInt(0),
    En = BigInt(1);
  function qe(t, e) {
    if (typeof e != "boolean") throw new Error(t + " boolean expected, got " + e);
  }
  function Rr(t) {
    const e = t.toString(16);
    return e.length & 1 ? "0" + e : e;
  }
  function oo(t) {
    if (typeof t != "string") throw new Error("hex string expected, got " + typeof t);
    return t === "" ? bn : BigInt("0x" + t);
  }
  function Ur(t) {
    return oo(Ge(t));
  }
  function dr(t) {
    return Ie(t), oo(Ge(Uint8Array.from(t).reverse()));
  }
  function vn(t, e) {
    return mn(t.toString(16).padStart(e * 2, "0"));
  }
  function Fr(t, e) {
    return vn(t, e).reverse();
  }
  function Ft(t, e, r) {
    let n;
    if (typeof e == "string") try {
      n = mn(e);
    } catch (i) {
      throw new Error(t + " must be hex string or Uint8Array, cause: " + i);
    } else if (gn(e)) n = Uint8Array.from(e);else throw new Error(t + " must be hex string or Uint8Array");
    const a = n.length;
    if (typeof r == "number" && a !== r) throw new Error(t + " of length " + r + " expected, got " + a);
    return n;
  }
  const In = t => typeof t == "bigint" && bn <= t;
  function za(t, e, r) {
    return In(t) && In(e) && In(r) && e <= t && t < r;
  }
  function Je(t, e, r, n) {
    if (!za(e, r, n)) throw new Error("expected valid " + t + ": " + r + " <= n < " + n + ", got " + e);
  }
  function Ca(t) {
    let e;
    for (e = 0; t > bn; t >>= En, e += 1);
    return e;
  }
  const Dr = t => (En << BigInt(t)) - En;
  function ja(t, e, r) {
    if (typeof t != "number" || t < 2) throw new Error("hashLen must be a number");
    if (typeof e != "number" || e < 2) throw new Error("qByteLen must be a number");
    if (typeof r != "function") throw new Error("hmacFn must be a function");
    const n = T => new Uint8Array(T),
      a = T => Uint8Array.of(T);
    let i = n(t),
      f = n(t),
      g = 0;
    const x = () => {
        i.fill(1), f.fill(0), g = 0;
      },
      A = (...T) => r(f, i, ...T),
      w = (T = n(0)) => {
        f = A(a(0), T), i = A(), T.length !== 0 && (f = A(a(1), T), i = A());
      },
      N = () => {
        if (g++ >= 1e3) throw new Error("drbg: tried 1000 values");
        let T = 0;
        const $ = [];
        for (; T < e;) {
          i = A();
          const z = i.slice();
          $.push(z), T += i.length;
        }
        return Te(...$);
      };
    return (T, $) => {
      x(), w(T);
      let z;
      for (; !(z = $(N()));) w();
      return x(), z;
    };
  }
  function pr(t, e, r = {}) {
    if (!t || typeof t != "object") throw new Error("expected valid options object");
    function n(a, i, f) {
      const g = t[a];
      if (f && g === void 0) return;
      const x = typeof g;
      if (x !== i || g === null) throw new Error(`param "${a}" is invalid: expected ${i}, got ${x}`);
    }
    Object.entries(e).forEach(([a, i]) => n(a, i, !1)), Object.entries(r).forEach(([a, i]) => n(a, i, !0));
  }
  function Or(t) {
    const e = new WeakMap();
    return (r, ...n) => {
      const a = e.get(r);
      if (a !== void 0) return a;
      const i = t(r, ...n);
      return e.set(r, i), i;
    };
  } /*! noble-curves - MIT License (c) 2022 Paul Miller (paulmillr.com) */
  const le = BigInt(0),
    te = BigInt(1),
    Ke = BigInt(2),
    Pa = BigInt(3),
    so = BigInt(4),
    ao = BigInt(5),
    uo = BigInt(8);
  function Dt(t, e) {
    const r = t % e;
    return r >= le ? r : e + r;
  }
  function Lt(t, e, r) {
    let n = t;
    for (; e-- > le;) n *= n, n %= r;
    return n;
  }
  function co(t, e) {
    if (t === le) throw new Error("invert: expected non-zero number");
    if (e <= le) throw new Error("invert: expected positive modulus, got " + e);
    let r = Dt(t, e),
      n = e,
      a = le,
      i = te;
    for (; r !== le;) {
      const g = n / r,
        x = n % r,
        A = a - i * g;
      n = r, r = x, a = i, i = A;
    }
    if (n !== te) throw new Error("invert: does not exist");
    return Dt(a, e);
  }
  function fo(t, e) {
    const r = (t.ORDER + te) / so,
      n = t.pow(e, r);
    if (!t.eql(t.sqr(n), e)) throw new Error("Cannot find square root");
    return n;
  }
  function qa(t, e) {
    const r = (t.ORDER - ao) / uo,
      n = t.mul(e, Ke),
      a = t.pow(n, r),
      i = t.mul(e, a),
      f = t.mul(t.mul(i, Ke), a),
      g = t.mul(i, t.sub(f, t.ONE));
    if (!t.eql(t.sqr(g), e)) throw new Error("Cannot find square root");
    return g;
  }
  function Ka(t) {
    if (t < BigInt(3)) throw new Error("sqrt is not defined for small field");
    let e = t - te,
      r = 0;
    for (; e % Ke === le;) e /= Ke, r++;
    let n = Ke;
    const a = tr(t);
    for (; lo(a, n) === 1;) if (n++ > 1e3) throw new Error("Cannot find square root: probably non-prime P");
    if (r === 1) return fo;
    let i = a.pow(n, e);
    const f = (e + te) / Ke;
    return function (x, A) {
      if (x.is0(A)) return A;
      if (lo(x, A) !== 1) throw new Error("Cannot find square root");
      let w = r,
        N = x.mul(x.ONE, i),
        K = x.pow(A, e),
        T = x.pow(A, f);
      for (; !x.eql(K, x.ONE);) {
        if (x.is0(K)) return x.ZERO;
        let $ = 1,
          z = x.sqr(K);
        for (; !x.eql(z, x.ONE);) if ($++, z = x.sqr(z), $ === w) throw new Error("Cannot find square root");
        const k = te << BigInt(w - $ - 1),
          V = x.pow(N, k);
        w = $, N = x.sqr(V), K = x.mul(K, N), T = x.mul(T, V);
      }
      return T;
    };
  }
  function $a(t) {
    return t % so === Pa ? fo : t % uo === ao ? qa : Ka(t);
  }
  const Za = (t, e) => (Dt(t, e) & te) === te,
    Ha = ["create", "isValid", "is0", "neg", "inv", "sqrt", "sqr", "eql", "add", "sub", "mul", "pow", "div", "addN", "subN", "mulN", "sqrN"];
  function Wa(t) {
    const e = {
        ORDER: "bigint",
        MASK: "bigint",
        BYTES: "number",
        BITS: "number"
      },
      r = Ha.reduce((n, a) => (n[a] = "function", n), e);
    return pr(t, r), t;
  }
  function Va(t, e, r) {
    if (r < le) throw new Error("invalid exponent, negatives unsupported");
    if (r === le) return t.ONE;
    if (r === te) return e;
    let n = t.ONE,
      a = e;
    for (; r > le;) r & te && (n = t.mul(n, a)), a = t.sqr(a), r >>= te;
    return n;
  }
  function ho(t, e, r = !1) {
    const n = new Array(e.length).fill(r ? t.ZERO : void 0),
      a = e.reduce((f, g, x) => t.is0(g) ? f : (n[x] = f, t.mul(f, g)), t.ONE),
      i = t.inv(a);
    return e.reduceRight((f, g, x) => t.is0(g) ? f : (n[x] = t.mul(f, n[x]), t.mul(f, g)), i), n;
  }
  function lo(t, e) {
    const r = (t.ORDER - te) / Ke,
      n = t.pow(e, r),
      a = t.eql(n, t.ONE),
      i = t.eql(n, t.ZERO),
      f = t.eql(n, t.neg(t.ONE));
    if (!a && !i && !f) throw new Error("invalid Legendre symbol result");
    return a ? 1 : i ? 0 : -1;
  }
  function Ya(t, e) {
    e !== void 0 && yn(e);
    const r = e !== void 0 ? e : t.toString(2).length,
      n = Math.ceil(r / 8);
    return {
      nBitLength: r,
      nByteLength: n
    };
  }
  function tr(t, e, r = !1, n = {}) {
    if (t <= le) throw new Error("invalid field: expected ORDER > 0, got " + t);
    let a, i;
    if (typeof e == "object" && e != null) {
      if (n.sqrt || r) throw new Error("cannot specify opts in two arguments");
      const w = e;
      w.BITS && (a = w.BITS), w.sqrt && (i = w.sqrt), typeof w.isLE == "boolean" && (r = w.isLE);
    } else typeof e == "number" && (a = e), n.sqrt && (i = n.sqrt);
    const {
      nBitLength: f,
      nByteLength: g
    } = Ya(t, a);
    if (g > 2048) throw new Error("invalid field: expected ORDER of <= 2048 bytes");
    let x;
    const A = Object.freeze({
      ORDER: t,
      isLE: r,
      BITS: f,
      BYTES: g,
      MASK: Dr(f),
      ZERO: le,
      ONE: te,
      create: w => Dt(w, t),
      isValid: w => {
        if (typeof w != "bigint") throw new Error("invalid field element: expected bigint, got " + typeof w);
        return le <= w && w < t;
      },
      is0: w => w === le,
      isValidNot0: w => !A.is0(w) && A.isValid(w),
      isOdd: w => (w & te) === te,
      neg: w => Dt(-w, t),
      eql: (w, N) => w === N,
      sqr: w => Dt(w * w, t),
      add: (w, N) => Dt(w + N, t),
      sub: (w, N) => Dt(w - N, t),
      mul: (w, N) => Dt(w * N, t),
      pow: (w, N) => Va(A, w, N),
      div: (w, N) => Dt(w * co(N, t), t),
      sqrN: w => w * w,
      addN: (w, N) => w + N,
      subN: (w, N) => w - N,
      mulN: (w, N) => w * N,
      inv: w => co(w, t),
      sqrt: i || (w => (x || (x = $a(t)), x(A, w))),
      toBytes: w => r ? Fr(w, g) : vn(w, g),
      fromBytes: w => {
        if (w.length !== g) throw new Error("Field.fromBytes: expected " + g + " bytes, got " + w.length);
        return r ? dr(w) : Ur(w);
      },
      invertBatch: w => ho(A, w),
      cmov: (w, N, K) => K ? N : w
    });
    return Object.freeze(A);
  }
  function po(t) {
    if (typeof t != "bigint") throw new Error("field order must be bigint");
    const e = t.toString(2).length;
    return Math.ceil(e / 8);
  }
  function go(t) {
    const e = po(t);
    return e + Math.ceil(e / 2);
  }
  function Ga(t, e, r = !1) {
    const n = t.length,
      a = po(e),
      i = go(e);
    if (n < 16 || n < i || n > 1024) throw new Error("expected " + i + "-1024 bytes of input, got " + n);
    const f = r ? dr(t) : Ur(t),
      g = Dt(f, e - te) + te;
    return r ? Fr(g, a) : vn(g, a);
  } /*! noble-curves - MIT License (c) 2022 Paul Miller (paulmillr.com) */
  const er = BigInt(0),
    $e = BigInt(1);
  function gr(t, e) {
    const r = e.negate();
    return t ? r : e;
  }
  function yo(t, e, r) {
    const n = e === "pz" ? f => f.pz : f => f.ez,
      a = ho(t.Fp, r.map(n));
    return r.map((f, g) => f.toAffine(a[g])).map(t.fromAffine);
  }
  function wo(t, e) {
    if (!Number.isSafeInteger(t) || t <= 0 || t > e) throw new Error("invalid window size, expected [1.." + e + "], got W=" + t);
  }
  function Mn(t, e) {
    wo(t, e);
    const r = Math.ceil(e / t) + 1,
      n = 2 ** (t - 1),
      a = 2 ** t,
      i = Dr(t),
      f = BigInt(t);
    return {
      windows: r,
      windowSize: n,
      mask: i,
      maxNumber: a,
      shiftBy: f
    };
  }
  function mo(t, e, r) {
    const {
      windowSize: n,
      mask: a,
      maxNumber: i,
      shiftBy: f
    } = r;
    let g = Number(t & a),
      x = t >> f;
    g > n && (g -= i, x += $e);
    const A = e * n,
      w = A + Math.abs(g) - 1,
      N = g === 0,
      K = g < 0,
      T = e % 2 !== 0;
    return {
      nextN: x,
      offset: w,
      isZero: N,
      isNeg: K,
      isNegF: T,
      offsetF: A
    };
  }
  function Xa(t, e) {
    if (!Array.isArray(t)) throw new Error("array expected");
    t.forEach((r, n) => {
      if (!(r instanceof e)) throw new Error("invalid point at index " + n);
    });
  }
  function Qa(t, e) {
    if (!Array.isArray(t)) throw new Error("array of scalars expected");
    t.forEach((r, n) => {
      if (!e.isValid(r)) throw new Error("invalid scalar at index " + n);
    });
  }
  const Bn = new WeakMap(),
    xo = new WeakMap();
  function An(t) {
    return xo.get(t) || 1;
  }
  function bo(t) {
    if (t !== er) throw new Error("invalid wNAF");
  }
  function Eo(t, e) {
    return {
      constTimeNegate: gr,
      hasPrecomputes(r) {
        return An(r) !== 1;
      },
      unsafeLadder(r, n, a = t.ZERO) {
        let i = r;
        for (; n > er;) n & $e && (a = a.add(i)), i = i.double(), n >>= $e;
        return a;
      },
      precomputeWindow(r, n) {
        const {
            windows: a,
            windowSize: i
          } = Mn(n, e),
          f = [];
        let g = r,
          x = g;
        for (let A = 0; A < a; A++) {
          x = g, f.push(x);
          for (let w = 1; w < i; w++) x = x.add(g), f.push(x);
          g = x.double();
        }
        return f;
      },
      wNAF(r, n, a) {
        let i = t.ZERO,
          f = t.BASE;
        const g = Mn(r, e);
        for (let x = 0; x < g.windows; x++) {
          const {
            nextN: A,
            offset: w,
            isZero: N,
            isNeg: K,
            isNegF: T,
            offsetF: $
          } = mo(a, x, g);
          a = A, N ? f = f.add(gr(T, n[$])) : i = i.add(gr(K, n[w]));
        }
        return bo(a), {
          p: i,
          f
        };
      },
      wNAFUnsafe(r, n, a, i = t.ZERO) {
        const f = Mn(r, e);
        for (let g = 0; g < f.windows && a !== er; g++) {
          const {
            nextN: x,
            offset: A,
            isZero: w,
            isNeg: N
          } = mo(a, g, f);
          if (a = x, !w) {
            const K = n[A];
            i = i.add(N ? K.negate() : K);
          }
        }
        return bo(a), i;
      },
      getPrecomputes(r, n, a) {
        let i = Bn.get(n);
        return i || (i = this.precomputeWindow(n, r), r !== 1 && (typeof a == "function" && (i = a(i)), Bn.set(n, i))), i;
      },
      wNAFCached(r, n, a) {
        const i = An(r);
        return this.wNAF(i, this.getPrecomputes(i, r, a), n);
      },
      wNAFCachedUnsafe(r, n, a, i) {
        const f = An(r);
        return f === 1 ? this.unsafeLadder(r, n, i) : this.wNAFUnsafe(f, this.getPrecomputes(f, r, a), n, i);
      },
      setWindowSize(r, n) {
        wo(n, e), xo.set(r, n), Bn.delete(r);
      }
    };
  }
  function Ja(t, e, r, n) {
    let a = e,
      i = t.ZERO,
      f = t.ZERO;
    for (; r > er || n > er;) r & $e && (i = i.add(a)), n & $e && (f = f.add(a)), a = a.double(), r >>= $e, n >>= $e;
    return {
      p1: i,
      p2: f
    };
  }
  function vo(t, e, r, n) {
    Xa(r, t), Qa(n, e);
    const a = r.length,
      i = n.length;
    if (a !== i) throw new Error("arrays of points and scalars must have equal length");
    const f = t.ZERO,
      g = Ca(BigInt(a));
    let x = 1;
    g > 12 ? x = g - 3 : g > 4 ? x = g - 2 : g > 0 && (x = 2);
    const A = Dr(x),
      w = new Array(Number(A) + 1).fill(f),
      N = Math.floor((e.BITS - 1) / x) * x;
    let K = f;
    for (let T = N; T >= 0; T -= x) {
      w.fill(f);
      for (let z = 0; z < i; z++) {
        const k = n[z],
          V = Number(k >> BigInt(T) & A);
        w[V] = w[V].add(r[z]);
      }
      let $ = f;
      for (let z = w.length - 1, k = f; z > 0; z--) k = k.add(w[z]), $ = $.add(k);
      if (K = K.add($), T !== 0) for (let z = 0; z < x; z++) K = K.double();
    }
    return K;
  }
  function Io(t, e) {
    if (e) {
      if (e.ORDER !== t) throw new Error("Field.ORDER must match order: Fp == p, Fn == n");
      return Wa(e), e;
    } else return tr(t);
  }
  function Mo(t, e, r = {}) {
    if (!e || typeof e != "object") throw new Error(`expected valid ${t} CURVE object`);
    for (const g of ["p", "n", "h"]) {
      const x = e[g];
      if (!(typeof x == "bigint" && x > er)) throw new Error(`CURVE.${g} must be positive bigint`);
    }
    const n = Io(e.p, r.Fp),
      a = Io(e.n, r.Fn),
      f = ["Gx", "Gy", "a", t === "weierstrass" ? "b" : "d"];
    for (const g of f) if (!n.isValid(e[g])) throw new Error(`CURVE.${g} must be valid field element of CURVE.Fp`);
    return {
      Fp: n,
      Fn: a
    };
  } /*! noble-curves - MIT License (c) 2022 Paul Miller (paulmillr.com) */
  const Be = BigInt(0),
    ae = BigInt(1),
    Sn = BigInt(2),
    tu = BigInt(8),
    eu = {
      zip215: !0
    };
  function ru(t, e, r, n) {
    const a = t.sqr(r),
      i = t.sqr(n),
      f = t.add(t.mul(e.a, a), i),
      g = t.add(t.ONE, t.mul(e.d, t.mul(a, i)));
    return t.eql(f, g);
  }
  function nu(t, e = {}) {
    const {
        Fp: r,
        Fn: n
      } = Mo("edwards", t, e),
      {
        h: a,
        n: i
      } = t;
    pr(e, {}, {
      uvRatio: "function"
    });
    const f = Sn << BigInt(n.BYTES * 8) - ae,
      g = z => r.create(z),
      x = e.uvRatio || ((z, k) => {
        try {
          return {
            isValid: !0,
            value: r.sqrt(r.div(z, k))
          };
        } catch {
          return {
            isValid: !1,
            value: Be
          };
        }
      });
    if (!ru(r, t, t.Gx, t.Gy)) throw new Error("bad curve params: generator point");
    function A(z, k, V = !1) {
      const G = V ? ae : Be;
      return Je("coordinate " + z, k, G, f), k;
    }
    function w(z) {
      if (!(z instanceof T)) throw new Error("ExtendedPoint expected");
    }
    const N = Or((z, k) => {
        const {
            ex: V,
            ey: G,
            ez: X
          } = z,
          nt = z.is0();
        k == null && (k = nt ? tu : r.inv(X));
        const Y = g(V * k),
          tt = g(G * k),
          st = g(X * k);
        if (nt) return {
          x: Be,
          y: ae
        };
        if (st !== ae) throw new Error("invZ was invalid");
        return {
          x: Y,
          y: tt
        };
      }),
      K = Or(z => {
        const {
          a: k,
          d: V
        } = t;
        if (z.is0()) throw new Error("bad point: ZERO");
        const {
            ex: G,
            ey: X,
            ez: nt,
            et: Y
          } = z,
          tt = g(G * G),
          st = g(X * X),
          et = g(nt * nt),
          F = g(et * et),
          U = g(tt * k),
          D = g(et * g(U + st)),
          j = g(F + g(V * g(tt * st)));
        if (D !== j) throw new Error("bad point: equation left != right (1)");
        const v = g(G * X),
          s = g(nt * Y);
        if (v !== s) throw new Error("bad point: equation left != right (2)");
        return !0;
      });
    class T {
      constructor(k, V, G, X) {
        this.ex = A("x", k), this.ey = A("y", V), this.ez = A("z", G, !0), this.et = A("t", X), Object.freeze(this);
      }
      get x() {
        return this.toAffine().x;
      }
      get y() {
        return this.toAffine().y;
      }
      static fromAffine(k) {
        if (k instanceof T) throw new Error("extended point not allowed");
        const {
          x: V,
          y: G
        } = k || {};
        return A("x", V), A("y", G), new T(V, G, ae, g(V * G));
      }
      static normalizeZ(k) {
        return yo(T, "ez", k);
      }
      static msm(k, V) {
        return vo(T, n, k, V);
      }
      _setWindowSize(k) {
        this.precompute(k);
      }
      precompute(k = 8, V = !0) {
        return $.setWindowSize(this, k), V || this.multiply(Sn), this;
      }
      assertValidity() {
        K(this);
      }
      equals(k) {
        w(k);
        const {
            ex: V,
            ey: G,
            ez: X
          } = this,
          {
            ex: nt,
            ey: Y,
            ez: tt
          } = k,
          st = g(V * tt),
          et = g(nt * X),
          F = g(G * tt),
          U = g(Y * X);
        return st === et && F === U;
      }
      is0() {
        return this.equals(T.ZERO);
      }
      negate() {
        return new T(g(-this.ex), this.ey, this.ez, g(-this.et));
      }
      double() {
        const {
            a: k
          } = t,
          {
            ex: V,
            ey: G,
            ez: X
          } = this,
          nt = g(V * V),
          Y = g(G * G),
          tt = g(Sn * g(X * X)),
          st = g(k * nt),
          et = V + G,
          F = g(g(et * et) - nt - Y),
          U = st + Y,
          D = U - tt,
          j = st - Y,
          v = g(F * D),
          s = g(U * j),
          y = g(F * j),
          b = g(D * U);
        return new T(v, s, b, y);
      }
      add(k) {
        w(k);
        const {
            a: V,
            d: G
          } = t,
          {
            ex: X,
            ey: nt,
            ez: Y,
            et: tt
          } = this,
          {
            ex: st,
            ey: et,
            ez: F,
            et: U
          } = k,
          D = g(X * st),
          j = g(nt * et),
          v = g(tt * G * U),
          s = g(Y * F),
          y = g((X + nt) * (st + et) - D - j),
          b = s - v,
          B = s + v,
          S = g(j - V * D),
          O = g(y * b),
          C = g(B * S),
          M = g(y * S),
          c = g(b * B);
        return new T(O, C, c, M);
      }
      subtract(k) {
        return this.add(k.negate());
      }
      multiply(k) {
        const V = k;
        Je("scalar", V, ae, i);
        const {
          p: G,
          f: X
        } = $.wNAFCached(this, V, T.normalizeZ);
        return T.normalizeZ([G, X])[0];
      }
      multiplyUnsafe(k, V = T.ZERO) {
        const G = k;
        return Je("scalar", G, Be, i), G === Be ? T.ZERO : this.is0() || G === ae ? this : $.wNAFCachedUnsafe(this, G, T.normalizeZ, V);
      }
      isSmallOrder() {
        return this.multiplyUnsafe(a).is0();
      }
      isTorsionFree() {
        return $.wNAFCachedUnsafe(this, i).is0();
      }
      toAffine(k) {
        return N(this, k);
      }
      clearCofactor() {
        return a === ae ? this : this.multiplyUnsafe(a);
      }
      static fromBytes(k, V = !1) {
        return Ie(k), this.fromHex(k, V);
      }
      static fromHex(k, V = !1) {
        const {
            d: G,
            a: X
          } = t,
          nt = r.BYTES;
        k = Ft("pointHex", k, nt), qe("zip215", V);
        const Y = k.slice(),
          tt = k[nt - 1];
        Y[nt - 1] = tt & -129;
        const st = dr(Y),
          et = V ? f : r.ORDER;
        Je("pointHex.y", st, Be, et);
        const F = g(st * st),
          U = g(F - ae),
          D = g(G * F - X);
        let {
          isValid: j,
          value: v
        } = x(U, D);
        if (!j) throw new Error("Point.fromHex: invalid y coordinate");
        const s = (v & ae) === ae,
          y = (tt & 128) !== 0;
        if (!V && v === Be && y) throw new Error("Point.fromHex: x=0 and x_0=1");
        return y !== s && (v = g(-v)), T.fromAffine({
          x: v,
          y: st
        });
      }
      static fromPrivateScalar(k) {
        return T.BASE.multiply(k);
      }
      toBytes() {
        const {
            x: k,
            y: V
          } = this.toAffine(),
          G = Fr(V, r.BYTES);
        return G[G.length - 1] |= k & ae ? 128 : 0, G;
      }
      toRawBytes() {
        return this.toBytes();
      }
      toHex() {
        return Ge(this.toBytes());
      }
      toString() {
        return `<Point ${this.is0() ? "ZERO" : this.toHex()}>`;
      }
    }
    T.BASE = new T(t.Gx, t.Gy, ae, g(t.Gx * t.Gy)), T.ZERO = new T(Be, ae, ae, Be), T.Fp = r, T.Fn = n;
    const $ = Eo(T, n.BYTES * 8);
    return T;
  }
  function iu(t, e) {
    pr(e, {
      hash: "function"
    }, {
      adjustScalarBytes: "function",
      randomBytes: "function",
      domain: "function",
      prehash: "function",
      mapToCurve: "function"
    });
    const {
        prehash: r,
        hash: n
      } = e,
      {
        BASE: a,
        Fp: i,
        Fn: f
      } = t,
      g = f.ORDER,
      x = e.randomBytes || Qi,
      A = e.adjustScalarBytes || (Y => Y),
      w = e.domain || ((Y, tt, st) => {
        if (qe("phflag", st), tt.length || st) throw new Error("Contexts/pre-hash are not supported");
        return Y;
      });
    function N(Y) {
      return f.create(Y);
    }
    function K(Y) {
      return N(dr(Y));
    }
    function T(Y) {
      const tt = i.BYTES;
      Y = Ft("private key", Y, tt);
      const st = Ft("hashed private key", n(Y), 2 * tt),
        et = A(st.slice(0, tt)),
        F = st.slice(tt, 2 * tt),
        U = K(et);
      return {
        head: et,
        prefix: F,
        scalar: U
      };
    }
    function $(Y) {
      const {
          head: tt,
          prefix: st,
          scalar: et
        } = T(Y),
        F = a.multiply(et),
        U = F.toBytes();
      return {
        head: tt,
        prefix: st,
        scalar: et,
        point: F,
        pointBytes: U
      };
    }
    function z(Y) {
      return $(Y).pointBytes;
    }
    function k(Y = Uint8Array.of(), ...tt) {
      const st = Te(...tt);
      return K(n(w(st, Ft("context", Y), !!r)));
    }
    function V(Y, tt, st = {}) {
      Y = Ft("message", Y), r && (Y = r(Y));
      const {
          prefix: et,
          scalar: F,
          pointBytes: U
        } = $(tt),
        D = k(st.context, et, Y),
        j = a.multiply(D).toBytes(),
        v = k(st.context, j, U, Y),
        s = N(D + v * F);
      Je("signature.s", s, Be, g);
      const y = i.BYTES,
        b = Te(j, Fr(s, y));
      return Ft("result", b, y * 2);
    }
    const G = eu;
    function X(Y, tt, st, et = G) {
      const {
          context: F,
          zip215: U
        } = et,
        D = i.BYTES;
      Y = Ft("signature", Y, 2 * D), tt = Ft("message", tt), st = Ft("publicKey", st, D), U !== void 0 && qe("zip215", U), r && (tt = r(tt));
      const j = dr(Y.slice(D, 2 * D));
      let v, s, y;
      try {
        v = t.fromHex(st, U), s = t.fromHex(Y.slice(0, D), U), y = a.multiplyUnsafe(j);
      } catch {
        return !1;
      }
      if (!U && v.isSmallOrder()) return !1;
      const b = k(F, s.toBytes(), v.toBytes(), tt);
      return s.add(v.multiplyUnsafe(b)).subtract(y).clearCofactor().is0();
    }
    return a.precompute(8), {
      getPublicKey: z,
      sign: V,
      verify: X,
      utils: {
        getExtendedPublicKey: $,
        randomPrivateKey: () => x(i.BYTES),
        precompute(Y = 8, tt = t.BASE) {
          return tt.precompute(Y, !1);
        }
      },
      Point: t
    };
  }
  function ou(t) {
    const e = {
        a: t.a,
        d: t.d,
        p: t.Fp.ORDER,
        n: t.n,
        h: t.h,
        Gx: t.Gx,
        Gy: t.Gy
      },
      r = t.Fp,
      n = tr(e.n, t.nBitLength, !0),
      a = {
        Fp: r,
        Fn: n,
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
      curveOpts: a,
      eddsaOpts: i
    };
  }
  function su(t, e) {
    return Object.assign({}, e, {
      ExtendedPoint: e.Point,
      CURVE: t
    });
  }
  function au(t) {
    const {
        CURVE: e,
        curveOpts: r,
        eddsaOpts: n
      } = ou(t),
      a = nu(e, r),
      i = iu(a, n);
    return su(t, i);
  } /*! noble-curves - MIT License (c) 2022 Paul Miller (paulmillr.com) */
  BigInt(0);
  const uu = BigInt(1),
    Bo = BigInt(2);
  BigInt(3);
  const cu = BigInt(5),
    fu = BigInt(8),
    zr = {
      p: BigInt("0x7fffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffed"),
      n: BigInt("0x1000000000000000000000000000000014def9dea2f79cd65812631a5cf5d3ed"),
      h: fu,
      a: BigInt("0x7fffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffec"),
      d: BigInt("0x52036cee2b6ffe738cc740797779e89800700a4d4141d8ab75eb4dca135978a3"),
      Gx: BigInt("0x216936d3cd6e53fec0a4e231fdd6dc5c692cc7609525a7b2c9562d608f25d51a"),
      Gy: BigInt("0x6666666666666666666666666666666666666666666666666666666666666658")
    };
  function hu(t) {
    const e = BigInt(10),
      r = BigInt(20),
      n = BigInt(40),
      a = BigInt(80),
      i = zr.p,
      g = t * t % i * t % i,
      x = Lt(g, Bo, i) * g % i,
      A = Lt(x, uu, i) * t % i,
      w = Lt(A, cu, i) * A % i,
      N = Lt(w, e, i) * w % i,
      K = Lt(N, r, i) * N % i,
      T = Lt(K, n, i) * K % i,
      $ = Lt(T, a, i) * T % i,
      z = Lt($, a, i) * T % i,
      k = Lt(z, e, i) * w % i;
    return {
      pow_p_5_8: Lt(k, Bo, i) * t % i,
      b2: g
    };
  }
  function lu(t) {
    return t[0] &= 248, t[31] &= 127, t[31] |= 64, t;
  }
  const Ao = BigInt("19681161376707505956807079304988542015446066515923890162744021073123829784752");
  function du(t, e) {
    const r = zr.p,
      n = Dt(e * e * e, r),
      a = Dt(n * n * e, r),
      i = hu(t * a).pow_p_5_8;
    let f = Dt(t * n * i, r);
    const g = Dt(e * f * f, r),
      x = f,
      A = Dt(f * Ao, r),
      w = g === t,
      N = g === Dt(-t, r),
      K = g === Dt(-t * Ao, r);
    return w && (f = x), (N || K) && (f = A), Za(f, r) && (f = Dt(-f, r)), {
      isValid: w || N,
      value: f
    };
  }
  const pu = tr(zr.p, void 0, !0),
    gu = {
      ...zr,
      Fp: pu,
      hash: Oa,
      adjustScalarBytes: lu,
      uvRatio: du
    },
    yr = au(gu);
  function So(t) {
    return t && t.__esModule && Object.prototype.hasOwnProperty.call(t, "default") ? t.default : t;
  }
  function _n(t) {
    if (Object.prototype.hasOwnProperty.call(t, "__esModule")) return t;
    var e = t.default;
    if (typeof e == "function") {
      var r = function n() {
        return this instanceof n ? Reflect.construct(e, arguments, this.constructor) : e.apply(this, arguments);
      };
      r.prototype = e.prototype;
    } else r = {};
    return Object.defineProperty(r, "__esModule", {
      value: !0
    }), Object.keys(t).forEach(function (n) {
      var a = Object.getOwnPropertyDescriptor(t, n);
      Object.defineProperty(r, n, a.get ? a : {
        enumerable: !0,
        get: function () {
          return t[n];
        }
      });
    }), r;
  }
  var Nn = {
      exports: {}
    },
    _o;
  function yu() {
    return _o || (_o = 1, function (t) {
      var e = Object.prototype.hasOwnProperty,
        r = "~";
      function n() {}
      Object.create && (n.prototype = Object.create(null), new n().__proto__ || (r = !1));
      function a(x, A, w) {
        this.fn = x, this.context = A, this.once = w || !1;
      }
      function i(x, A, w, N, K) {
        if (typeof w != "function") throw new TypeError("The listener must be a function");
        var T = new a(w, N || x, K),
          $ = r ? r + A : A;
        return x._events[$] ? x._events[$].fn ? x._events[$] = [x._events[$], T] : x._events[$].push(T) : (x._events[$] = T, x._eventsCount++), x;
      }
      function f(x, A) {
        --x._eventsCount === 0 ? x._events = new n() : delete x._events[A];
      }
      function g() {
        this._events = new n(), this._eventsCount = 0;
      }
      g.prototype.eventNames = function () {
        var A = [],
          w,
          N;
        if (this._eventsCount === 0) return A;
        for (N in w = this._events) e.call(w, N) && A.push(r ? N.slice(1) : N);
        return Object.getOwnPropertySymbols ? A.concat(Object.getOwnPropertySymbols(w)) : A;
      }, g.prototype.listeners = function (A) {
        var w = r ? r + A : A,
          N = this._events[w];
        if (!N) return [];
        if (N.fn) return [N.fn];
        for (var K = 0, T = N.length, $ = new Array(T); K < T; K++) $[K] = N[K].fn;
        return $;
      }, g.prototype.listenerCount = function (A) {
        var w = r ? r + A : A,
          N = this._events[w];
        return N ? N.fn ? 1 : N.length : 0;
      }, g.prototype.emit = function (A, w, N, K, T, $) {
        var z = r ? r + A : A;
        if (!this._events[z]) return !1;
        var k = this._events[z],
          V = arguments.length,
          G,
          X;
        if (k.fn) {
          switch (k.once && this.removeListener(A, k.fn, void 0, !0), V) {
            case 1:
              return k.fn.call(k.context), !0;
            case 2:
              return k.fn.call(k.context, w), !0;
            case 3:
              return k.fn.call(k.context, w, N), !0;
            case 4:
              return k.fn.call(k.context, w, N, K), !0;
            case 5:
              return k.fn.call(k.context, w, N, K, T), !0;
            case 6:
              return k.fn.call(k.context, w, N, K, T, $), !0;
          }
          for (X = 1, G = new Array(V - 1); X < V; X++) G[X - 1] = arguments[X];
          k.fn.apply(k.context, G);
        } else {
          var nt = k.length,
            Y;
          for (X = 0; X < nt; X++) switch (k[X].once && this.removeListener(A, k[X].fn, void 0, !0), V) {
            case 1:
              k[X].fn.call(k[X].context);
              break;
            case 2:
              k[X].fn.call(k[X].context, w);
              break;
            case 3:
              k[X].fn.call(k[X].context, w, N);
              break;
            case 4:
              k[X].fn.call(k[X].context, w, N, K);
              break;
            default:
              if (!G) for (Y = 1, G = new Array(V - 1); Y < V; Y++) G[Y - 1] = arguments[Y];
              k[X].fn.apply(k[X].context, G);
          }
        }
        return !0;
      }, g.prototype.on = function (A, w, N) {
        return i(this, A, w, N, !1);
      }, g.prototype.once = function (A, w, N) {
        return i(this, A, w, N, !0);
      }, g.prototype.removeListener = function (A, w, N, K) {
        var T = r ? r + A : A;
        if (!this._events[T]) return this;
        if (!w) return f(this, T), this;
        var $ = this._events[T];
        if ($.fn) $.fn === w && (!K || $.once) && (!N || $.context === N) && f(this, T);else {
          for (var z = 0, k = [], V = $.length; z < V; z++) ($[z].fn !== w || K && !$[z].once || N && $[z].context !== N) && k.push($[z]);
          k.length ? this._events[T] = k.length === 1 ? k[0] : k : f(this, T);
        }
        return this;
      }, g.prototype.removeAllListeners = function (A) {
        var w;
        return A ? (w = r ? r + A : A, this._events[w] && f(this, w)) : (this._events = new n(), this._eventsCount = 0), this;
      }, g.prototype.off = g.prototype.removeListener, g.prototype.addListener = g.prototype.on, g.prefixed = r, g.EventEmitter = g, t.exports = g;
    }(Nn)), Nn.exports;
  }
  yu();
  const No = "standard:connect",
    wu = "standard:disconnect",
    mu = "standard:events";
  var Tn = {},
    wr = {},
    To;
  function xu() {
    if (To) return wr;
    To = 1, wr.byteLength = g, wr.toByteArray = A, wr.fromByteArray = K;
    for (var t = [], e = [], r = typeof Uint8Array < "u" ? Uint8Array : Array, n = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/", a = 0, i = n.length; a < i; ++a) t[a] = n[a], e[n.charCodeAt(a)] = a;
    e[45] = 62, e[95] = 63;
    function f(T) {
      var $ = T.length;
      if ($ % 4 > 0) throw new Error("Invalid string. Length must be a multiple of 4");
      var z = T.indexOf("=");
      z === -1 && (z = $);
      var k = z === $ ? 0 : 4 - z % 4;
      return [z, k];
    }
    function g(T) {
      var $ = f(T),
        z = $[0],
        k = $[1];
      return (z + k) * 3 / 4 - k;
    }
    function x(T, $, z) {
      return ($ + z) * 3 / 4 - z;
    }
    function A(T) {
      var $,
        z = f(T),
        k = z[0],
        V = z[1],
        G = new r(x(T, k, V)),
        X = 0,
        nt = V > 0 ? k - 4 : k,
        Y;
      for (Y = 0; Y < nt; Y += 4) $ = e[T.charCodeAt(Y)] << 18 | e[T.charCodeAt(Y + 1)] << 12 | e[T.charCodeAt(Y + 2)] << 6 | e[T.charCodeAt(Y + 3)], G[X++] = $ >> 16 & 255, G[X++] = $ >> 8 & 255, G[X++] = $ & 255;
      return V === 2 && ($ = e[T.charCodeAt(Y)] << 2 | e[T.charCodeAt(Y + 1)] >> 4, G[X++] = $ & 255), V === 1 && ($ = e[T.charCodeAt(Y)] << 10 | e[T.charCodeAt(Y + 1)] << 4 | e[T.charCodeAt(Y + 2)] >> 2, G[X++] = $ >> 8 & 255, G[X++] = $ & 255), G;
    }
    function w(T) {
      return t[T >> 18 & 63] + t[T >> 12 & 63] + t[T >> 6 & 63] + t[T & 63];
    }
    function N(T, $, z) {
      for (var k, V = [], G = $; G < z; G += 3) k = (T[G] << 16 & 16711680) + (T[G + 1] << 8 & 65280) + (T[G + 2] & 255), V.push(w(k));
      return V.join("");
    }
    function K(T) {
      for (var $, z = T.length, k = z % 3, V = [], G = 16383, X = 0, nt = z - k; X < nt; X += G) V.push(N(T, X, X + G > nt ? nt : X + G));
      return k === 1 ? ($ = T[z - 1], V.push(t[$ >> 2] + t[$ << 4 & 63] + "==")) : k === 2 && ($ = (T[z - 2] << 8) + T[z - 1], V.push(t[$ >> 10] + t[$ >> 4 & 63] + t[$ << 2 & 63] + "=")), V.join("");
    }
    return wr;
  }
  var Cr = {}; /*! ieee754. BSD-3-Clause License. Feross Aboukhadijeh <https://feross.org/opensource> */
  var ko;
  function bu() {
    return ko || (ko = 1, Cr.read = function (t, e, r, n, a) {
      var i,
        f,
        g = a * 8 - n - 1,
        x = (1 << g) - 1,
        A = x >> 1,
        w = -7,
        N = r ? a - 1 : 0,
        K = r ? -1 : 1,
        T = t[e + N];
      for (N += K, i = T & (1 << -w) - 1, T >>= -w, w += g; w > 0; i = i * 256 + t[e + N], N += K, w -= 8);
      for (f = i & (1 << -w) - 1, i >>= -w, w += n; w > 0; f = f * 256 + t[e + N], N += K, w -= 8);
      if (i === 0) i = 1 - A;else {
        if (i === x) return f ? NaN : (T ? -1 : 1) * (1 / 0);
        f = f + Math.pow(2, n), i = i - A;
      }
      return (T ? -1 : 1) * f * Math.pow(2, i - n);
    }, Cr.write = function (t, e, r, n, a, i) {
      var f,
        g,
        x,
        A = i * 8 - a - 1,
        w = (1 << A) - 1,
        N = w >> 1,
        K = a === 23 ? Math.pow(2, -24) - Math.pow(2, -77) : 0,
        T = n ? 0 : i - 1,
        $ = n ? 1 : -1,
        z = e < 0 || e === 0 && 1 / e < 0 ? 1 : 0;
      for (e = Math.abs(e), isNaN(e) || e === 1 / 0 ? (g = isNaN(e) ? 1 : 0, f = w) : (f = Math.floor(Math.log(e) / Math.LN2), e * (x = Math.pow(2, -f)) < 1 && (f--, x *= 2), f + N >= 1 ? e += K / x : e += K * Math.pow(2, 1 - N), e * x >= 2 && (f++, x /= 2), f + N >= w ? (g = 0, f = w) : f + N >= 1 ? (g = (e * x - 1) * Math.pow(2, a), f = f + N) : (g = e * Math.pow(2, N - 1) * Math.pow(2, a), f = 0)); a >= 8; t[r + T] = g & 255, T += $, g /= 256, a -= 8);
      for (f = f << a | g, A += a; A > 0; t[r + T] = f & 255, T += $, f /= 256, A -= 8);
      t[r + T - $] |= z * 128;
    }), Cr;
  } /*!
    * The buffer module from node.js, for the browser.
    *
    * @author   Feross Aboukhadijeh <https://feross.org>
    * @license  MIT
    */
  var Lo;
  function kn() {
    return Lo || (Lo = 1, function (t) {
      const e = xu(),
        r = bu(),
        n = typeof Symbol == "function" && typeof Symbol.for == "function" ? Symbol.for("nodejs.util.inspect.custom") : null;
      t.Buffer = g, t.SlowBuffer = G, t.INSPECT_MAX_BYTES = 50;
      const a = 2147483647;
      t.kMaxLength = a, g.TYPED_ARRAY_SUPPORT = i(), !g.TYPED_ARRAY_SUPPORT && typeof console < "u" && typeof console.error == "function" && console.error("This browser lacks typed array (Uint8Array) support which is required by `buffer` v5.x. Use `buffer` v4.x if you require old browser support.");
      function i() {
        try {
          const E = new Uint8Array(1),
            d = {
              foo: function () {
                return 42;
              }
            };
          return Object.setPrototypeOf(d, Uint8Array.prototype), Object.setPrototypeOf(E, d), E.foo() === 42;
        } catch {
          return !1;
        }
      }
      Object.defineProperty(g.prototype, "parent", {
        enumerable: !0,
        get: function () {
          if (g.isBuffer(this)) return this.buffer;
        }
      }), Object.defineProperty(g.prototype, "offset", {
        enumerable: !0,
        get: function () {
          if (g.isBuffer(this)) return this.byteOffset;
        }
      });
      function f(E) {
        if (E > a) throw new RangeError('The value "' + E + '" is invalid for option "size"');
        const d = new Uint8Array(E);
        return Object.setPrototypeOf(d, g.prototype), d;
      }
      function g(E, d, p) {
        if (typeof E == "number") {
          if (typeof d == "string") throw new TypeError('The "string" argument must be of type string. Received type number');
          return N(E);
        }
        return x(E, d, p);
      }
      g.poolSize = 8192;
      function x(E, d, p) {
        if (typeof E == "string") return K(E, d);
        if (ArrayBuffer.isView(E)) return $(E);
        if (E == null) throw new TypeError("The first argument must be one of type string, Buffer, ArrayBuffer, Array, or Array-like Object. Received type " + typeof E);
        if (he(E, ArrayBuffer) || E && he(E.buffer, ArrayBuffer) || typeof SharedArrayBuffer < "u" && (he(E, SharedArrayBuffer) || E && he(E.buffer, SharedArrayBuffer))) return z(E, d, p);
        if (typeof E == "number") throw new TypeError('The "value" argument must not be of type number. Received type number');
        const h = E.valueOf && E.valueOf();
        if (h != null && h !== E) return g.from(h, d, p);
        const o = k(E);
        if (o) return o;
        if (typeof Symbol < "u" && Symbol.toPrimitive != null && typeof E[Symbol.toPrimitive] == "function") return g.from(E[Symbol.toPrimitive]("string"), d, p);
        throw new TypeError("The first argument must be one of type string, Buffer, ArrayBuffer, Array, or Array-like Object. Received type " + typeof E);
      }
      g.from = function (E, d, p) {
        return x(E, d, p);
      }, Object.setPrototypeOf(g.prototype, Uint8Array.prototype), Object.setPrototypeOf(g, Uint8Array);
      function A(E) {
        if (typeof E != "number") throw new TypeError('"size" argument must be of type number');
        if (E < 0) throw new RangeError('The value "' + E + '" is invalid for option "size"');
      }
      function w(E, d, p) {
        return A(E), E <= 0 ? f(E) : d !== void 0 ? typeof p == "string" ? f(E).fill(d, p) : f(E).fill(d) : f(E);
      }
      g.alloc = function (E, d, p) {
        return w(E, d, p);
      };
      function N(E) {
        return A(E), f(E < 0 ? 0 : V(E) | 0);
      }
      g.allocUnsafe = function (E) {
        return N(E);
      }, g.allocUnsafeSlow = function (E) {
        return N(E);
      };
      function K(E, d) {
        if ((typeof d != "string" || d === "") && (d = "utf8"), !g.isEncoding(d)) throw new TypeError("Unknown encoding: " + d);
        const p = X(E, d) | 0;
        let h = f(p);
        const o = h.write(E, d);
        return o !== p && (h = h.slice(0, o)), h;
      }
      function T(E) {
        const d = E.length < 0 ? 0 : V(E.length) | 0,
          p = f(d);
        for (let h = 0; h < d; h += 1) p[h] = E[h] & 255;
        return p;
      }
      function $(E) {
        if (he(E, Uint8Array)) {
          const d = new Uint8Array(E);
          return z(d.buffer, d.byteOffset, d.byteLength);
        }
        return T(E);
      }
      function z(E, d, p) {
        if (d < 0 || E.byteLength < d) throw new RangeError('"offset" is outside of buffer bounds');
        if (E.byteLength < d + (p || 0)) throw new RangeError('"length" is outside of buffer bounds');
        let h;
        return d === void 0 && p === void 0 ? h = new Uint8Array(E) : p === void 0 ? h = new Uint8Array(E, d) : h = new Uint8Array(E, d, p), Object.setPrototypeOf(h, g.prototype), h;
      }
      function k(E) {
        if (g.isBuffer(E)) {
          const d = V(E.length) | 0,
            p = f(d);
          return p.length === 0 || E.copy(p, 0, 0, d), p;
        }
        if (E.length !== void 0) return typeof E.length != "number" || Mt(E.length) ? f(0) : T(E);
        if (E.type === "Buffer" && Array.isArray(E.data)) return T(E.data);
      }
      function V(E) {
        if (E >= a) throw new RangeError("Attempt to allocate Buffer larger than maximum size: 0x" + a.toString(16) + " bytes");
        return E | 0;
      }
      function G(E) {
        return +E != E && (E = 0), g.alloc(+E);
      }
      g.isBuffer = function (d) {
        return d != null && d._isBuffer === !0 && d !== g.prototype;
      }, g.compare = function (d, p) {
        if (he(d, Uint8Array) && (d = g.from(d, d.offset, d.byteLength)), he(p, Uint8Array) && (p = g.from(p, p.offset, p.byteLength)), !g.isBuffer(d) || !g.isBuffer(p)) throw new TypeError('The "buf1", "buf2" arguments must be one of type Buffer or Uint8Array');
        if (d === p) return 0;
        let h = d.length,
          o = p.length;
        for (let u = 0, m = Math.min(h, o); u < m; ++u) if (d[u] !== p[u]) {
          h = d[u], o = p[u];
          break;
        }
        return h < o ? -1 : o < h ? 1 : 0;
      }, g.isEncoding = function (d) {
        switch (String(d).toLowerCase()) {
          case "hex":
          case "utf8":
          case "utf-8":
          case "ascii":
          case "latin1":
          case "binary":
          case "base64":
          case "ucs2":
          case "ucs-2":
          case "utf16le":
          case "utf-16le":
            return !0;
          default:
            return !1;
        }
      }, g.concat = function (d, p) {
        if (!Array.isArray(d)) throw new TypeError('"list" argument must be an Array of Buffers');
        if (d.length === 0) return g.alloc(0);
        let h;
        if (p === void 0) for (p = 0, h = 0; h < d.length; ++h) p += d[h].length;
        const o = g.allocUnsafe(p);
        let u = 0;
        for (h = 0; h < d.length; ++h) {
          let m = d[h];
          if (he(m, Uint8Array)) u + m.length > o.length ? (g.isBuffer(m) || (m = g.from(m)), m.copy(o, u)) : Uint8Array.prototype.set.call(o, m, u);else if (g.isBuffer(m)) m.copy(o, u);else throw new TypeError('"list" argument must be an Array of Buffers');
          u += m.length;
        }
        return o;
      };
      function X(E, d) {
        if (g.isBuffer(E)) return E.length;
        if (ArrayBuffer.isView(E) || he(E, ArrayBuffer)) return E.byteLength;
        if (typeof E != "string") throw new TypeError('The "string" argument must be one of type string, Buffer, or ArrayBuffer. Received type ' + typeof E);
        const p = E.length,
          h = arguments.length > 2 && arguments[2] === !0;
        if (!h && p === 0) return 0;
        let o = !1;
        for (;;) switch (d) {
          case "ascii":
          case "latin1":
          case "binary":
            return p;
          case "utf8":
          case "utf-8":
            return mt(E).length;
          case "ucs2":
          case "ucs-2":
          case "utf16le":
          case "utf-16le":
            return p * 2;
          case "hex":
            return p >>> 1;
          case "base64":
            return vt(E).length;
          default:
            if (o) return h ? -1 : mt(E).length;
            d = ("" + d).toLowerCase(), o = !0;
        }
      }
      g.byteLength = X;
      function nt(E, d, p) {
        let h = !1;
        if ((d === void 0 || d < 0) && (d = 0), d > this.length || ((p === void 0 || p > this.length) && (p = this.length), p <= 0) || (p >>>= 0, d >>>= 0, p <= d)) return "";
        for (E || (E = "utf8");;) switch (E) {
          case "hex":
            return O(this, d, p);
          case "utf8":
          case "utf-8":
            return s(this, d, p);
          case "ascii":
            return B(this, d, p);
          case "latin1":
          case "binary":
            return S(this, d, p);
          case "base64":
            return v(this, d, p);
          case "ucs2":
          case "ucs-2":
          case "utf16le":
          case "utf-16le":
            return C(this, d, p);
          default:
            if (h) throw new TypeError("Unknown encoding: " + E);
            E = (E + "").toLowerCase(), h = !0;
        }
      }
      g.prototype._isBuffer = !0;
      function Y(E, d, p) {
        const h = E[d];
        E[d] = E[p], E[p] = h;
      }
      g.prototype.swap16 = function () {
        const d = this.length;
        if (d % 2 !== 0) throw new RangeError("Buffer size must be a multiple of 16-bits");
        for (let p = 0; p < d; p += 2) Y(this, p, p + 1);
        return this;
      }, g.prototype.swap32 = function () {
        const d = this.length;
        if (d % 4 !== 0) throw new RangeError("Buffer size must be a multiple of 32-bits");
        for (let p = 0; p < d; p += 4) Y(this, p, p + 3), Y(this, p + 1, p + 2);
        return this;
      }, g.prototype.swap64 = function () {
        const d = this.length;
        if (d % 8 !== 0) throw new RangeError("Buffer size must be a multiple of 64-bits");
        for (let p = 0; p < d; p += 8) Y(this, p, p + 7), Y(this, p + 1, p + 6), Y(this, p + 2, p + 5), Y(this, p + 3, p + 4);
        return this;
      }, g.prototype.toString = function () {
        const d = this.length;
        return d === 0 ? "" : arguments.length === 0 ? s(this, 0, d) : nt.apply(this, arguments);
      }, g.prototype.toLocaleString = g.prototype.toString, g.prototype.equals = function (d) {
        if (!g.isBuffer(d)) throw new TypeError("Argument must be a Buffer");
        return this === d ? !0 : g.compare(this, d) === 0;
      }, g.prototype.inspect = function () {
        let d = "";
        const p = t.INSPECT_MAX_BYTES;
        return d = this.toString("hex", 0, p).replace(/(.{2})/g, "$1 ").trim(), this.length > p && (d += " ... "), "<Buffer " + d + ">";
      }, n && (g.prototype[n] = g.prototype.inspect), g.prototype.compare = function (d, p, h, o, u) {
        if (he(d, Uint8Array) && (d = g.from(d, d.offset, d.byteLength)), !g.isBuffer(d)) throw new TypeError('The "target" argument must be one of type Buffer or Uint8Array. Received type ' + typeof d);
        if (p === void 0 && (p = 0), h === void 0 && (h = d ? d.length : 0), o === void 0 && (o = 0), u === void 0 && (u = this.length), p < 0 || h > d.length || o < 0 || u > this.length) throw new RangeError("out of range index");
        if (o >= u && p >= h) return 0;
        if (o >= u) return -1;
        if (p >= h) return 1;
        if (p >>>= 0, h >>>= 0, o >>>= 0, u >>>= 0, this === d) return 0;
        let m = u - o,
          L = h - p;
        const P = Math.min(m, L),
          Z = this.slice(o, u),
          ct = d.slice(p, h);
        for (let ot = 0; ot < P; ++ot) if (Z[ot] !== ct[ot]) {
          m = Z[ot], L = ct[ot];
          break;
        }
        return m < L ? -1 : L < m ? 1 : 0;
      };
      function tt(E, d, p, h, o) {
        if (E.length === 0) return -1;
        if (typeof p == "string" ? (h = p, p = 0) : p > 2147483647 ? p = 2147483647 : p < -2147483648 && (p = -2147483648), p = +p, Mt(p) && (p = o ? 0 : E.length - 1), p < 0 && (p = E.length + p), p >= E.length) {
          if (o) return -1;
          p = E.length - 1;
        } else if (p < 0) if (o) p = 0;else return -1;
        if (typeof d == "string" && (d = g.from(d, h)), g.isBuffer(d)) return d.length === 0 ? -1 : st(E, d, p, h, o);
        if (typeof d == "number") return d = d & 255, typeof Uint8Array.prototype.indexOf == "function" ? o ? Uint8Array.prototype.indexOf.call(E, d, p) : Uint8Array.prototype.lastIndexOf.call(E, d, p) : st(E, [d], p, h, o);
        throw new TypeError("val must be string, number or Buffer");
      }
      function st(E, d, p, h, o) {
        let u = 1,
          m = E.length,
          L = d.length;
        if (h !== void 0 && (h = String(h).toLowerCase(), h === "ucs2" || h === "ucs-2" || h === "utf16le" || h === "utf-16le")) {
          if (E.length < 2 || d.length < 2) return -1;
          u = 2, m /= 2, L /= 2, p /= 2;
        }
        function P(ct, ot) {
          return u === 1 ? ct[ot] : ct.readUInt16BE(ot * u);
        }
        let Z;
        if (o) {
          let ct = -1;
          for (Z = p; Z < m; Z++) if (P(E, Z) === P(d, ct === -1 ? 0 : Z - ct)) {
            if (ct === -1 && (ct = Z), Z - ct + 1 === L) return ct * u;
          } else ct !== -1 && (Z -= Z - ct), ct = -1;
        } else for (p + L > m && (p = m - L), Z = p; Z >= 0; Z--) {
          let ct = !0;
          for (let ot = 0; ot < L; ot++) if (P(E, Z + ot) !== P(d, ot)) {
            ct = !1;
            break;
          }
          if (ct) return Z;
        }
        return -1;
      }
      g.prototype.includes = function (d, p, h) {
        return this.indexOf(d, p, h) !== -1;
      }, g.prototype.indexOf = function (d, p, h) {
        return tt(this, d, p, h, !0);
      }, g.prototype.lastIndexOf = function (d, p, h) {
        return tt(this, d, p, h, !1);
      };
      function et(E, d, p, h) {
        p = Number(p) || 0;
        const o = E.length - p;
        h ? (h = Number(h), h > o && (h = o)) : h = o;
        const u = d.length;
        h > u / 2 && (h = u / 2);
        let m;
        for (m = 0; m < h; ++m) {
          const L = parseInt(d.substr(m * 2, 2), 16);
          if (Mt(L)) return m;
          E[p + m] = L;
        }
        return m;
      }
      function F(E, d, p, h) {
        return It(mt(d, E.length - p), E, p, h);
      }
      function U(E, d, p, h) {
        return It(Tt(d), E, p, h);
      }
      function D(E, d, p, h) {
        return It(vt(d), E, p, h);
      }
      function j(E, d, p, h) {
        return It(lr(d, E.length - p), E, p, h);
      }
      g.prototype.write = function (d, p, h, o) {
        if (p === void 0) o = "utf8", h = this.length, p = 0;else if (h === void 0 && typeof p == "string") o = p, h = this.length, p = 0;else if (isFinite(p)) p = p >>> 0, isFinite(h) ? (h = h >>> 0, o === void 0 && (o = "utf8")) : (o = h, h = void 0);else throw new Error("Buffer.write(string, encoding, offset[, length]) is no longer supported");
        const u = this.length - p;
        if ((h === void 0 || h > u) && (h = u), d.length > 0 && (h < 0 || p < 0) || p > this.length) throw new RangeError("Attempt to write outside buffer bounds");
        o || (o = "utf8");
        let m = !1;
        for (;;) switch (o) {
          case "hex":
            return et(this, d, p, h);
          case "utf8":
          case "utf-8":
            return F(this, d, p, h);
          case "ascii":
          case "latin1":
          case "binary":
            return U(this, d, p, h);
          case "base64":
            return D(this, d, p, h);
          case "ucs2":
          case "ucs-2":
          case "utf16le":
          case "utf-16le":
            return j(this, d, p, h);
          default:
            if (m) throw new TypeError("Unknown encoding: " + o);
            o = ("" + o).toLowerCase(), m = !0;
        }
      }, g.prototype.toJSON = function () {
        return {
          type: "Buffer",
          data: Array.prototype.slice.call(this._arr || this, 0)
        };
      };
      function v(E, d, p) {
        return d === 0 && p === E.length ? e.fromByteArray(E) : e.fromByteArray(E.slice(d, p));
      }
      function s(E, d, p) {
        p = Math.min(E.length, p);
        const h = [];
        let o = d;
        for (; o < p;) {
          const u = E[o];
          let m = null,
            L = u > 239 ? 4 : u > 223 ? 3 : u > 191 ? 2 : 1;
          if (o + L <= p) {
            let P, Z, ct, ot;
            switch (L) {
              case 1:
                u < 128 && (m = u);
                break;
              case 2:
                P = E[o + 1], (P & 192) === 128 && (ot = (u & 31) << 6 | P & 63, ot > 127 && (m = ot));
                break;
              case 3:
                P = E[o + 1], Z = E[o + 2], (P & 192) === 128 && (Z & 192) === 128 && (ot = (u & 15) << 12 | (P & 63) << 6 | Z & 63, ot > 2047 && (ot < 55296 || ot > 57343) && (m = ot));
                break;
              case 4:
                P = E[o + 1], Z = E[o + 2], ct = E[o + 3], (P & 192) === 128 && (Z & 192) === 128 && (ct & 192) === 128 && (ot = (u & 15) << 18 | (P & 63) << 12 | (Z & 63) << 6 | ct & 63, ot > 65535 && ot < 1114112 && (m = ot));
            }
          }
          m === null ? (m = 65533, L = 1) : m > 65535 && (m -= 65536, h.push(m >>> 10 & 1023 | 55296), m = 56320 | m & 1023), h.push(m), o += L;
        }
        return b(h);
      }
      const y = 4096;
      function b(E) {
        const d = E.length;
        if (d <= y) return String.fromCharCode.apply(String, E);
        let p = "",
          h = 0;
        for (; h < d;) p += String.fromCharCode.apply(String, E.slice(h, h += y));
        return p;
      }
      function B(E, d, p) {
        let h = "";
        p = Math.min(E.length, p);
        for (let o = d; o < p; ++o) h += String.fromCharCode(E[o] & 127);
        return h;
      }
      function S(E, d, p) {
        let h = "";
        p = Math.min(E.length, p);
        for (let o = d; o < p; ++o) h += String.fromCharCode(E[o]);
        return h;
      }
      function O(E, d, p) {
        const h = E.length;
        (!d || d < 0) && (d = 0), (!p || p < 0 || p > h) && (p = h);
        let o = "";
        for (let u = d; u < p; ++u) o += Bt[E[u]];
        return o;
      }
      function C(E, d, p) {
        const h = E.slice(d, p);
        let o = "";
        for (let u = 0; u < h.length - 1; u += 2) o += String.fromCharCode(h[u] + h[u + 1] * 256);
        return o;
      }
      g.prototype.slice = function (d, p) {
        const h = this.length;
        d = ~~d, p = p === void 0 ? h : ~~p, d < 0 ? (d += h, d < 0 && (d = 0)) : d > h && (d = h), p < 0 ? (p += h, p < 0 && (p = 0)) : p > h && (p = h), p < d && (p = d);
        const o = this.subarray(d, p);
        return Object.setPrototypeOf(o, g.prototype), o;
      };
      function M(E, d, p) {
        if (E % 1 !== 0 || E < 0) throw new RangeError("offset is not uint");
        if (E + d > p) throw new RangeError("Trying to access beyond buffer length");
      }
      g.prototype.readUintLE = g.prototype.readUIntLE = function (d, p, h) {
        d = d >>> 0, p = p >>> 0, h || M(d, p, this.length);
        let o = this[d],
          u = 1,
          m = 0;
        for (; ++m < p && (u *= 256);) o += this[d + m] * u;
        return o;
      }, g.prototype.readUintBE = g.prototype.readUIntBE = function (d, p, h) {
        d = d >>> 0, p = p >>> 0, h || M(d, p, this.length);
        let o = this[d + --p],
          u = 1;
        for (; p > 0 && (u *= 256);) o += this[d + --p] * u;
        return o;
      }, g.prototype.readUint8 = g.prototype.readUInt8 = function (d, p) {
        return d = d >>> 0, p || M(d, 1, this.length), this[d];
      }, g.prototype.readUint16LE = g.prototype.readUInt16LE = function (d, p) {
        return d = d >>> 0, p || M(d, 2, this.length), this[d] | this[d + 1] << 8;
      }, g.prototype.readUint16BE = g.prototype.readUInt16BE = function (d, p) {
        return d = d >>> 0, p || M(d, 2, this.length), this[d] << 8 | this[d + 1];
      }, g.prototype.readUint32LE = g.prototype.readUInt32LE = function (d, p) {
        return d = d >>> 0, p || M(d, 4, this.length), (this[d] | this[d + 1] << 8 | this[d + 2] << 16) + this[d + 3] * 16777216;
      }, g.prototype.readUint32BE = g.prototype.readUInt32BE = function (d, p) {
        return d = d >>> 0, p || M(d, 4, this.length), this[d] * 16777216 + (this[d + 1] << 16 | this[d + 2] << 8 | this[d + 3]);
      }, g.prototype.readBigUInt64LE = Ut(function (d) {
        d = d >>> 0, me(d, "offset");
        const p = this[d],
          h = this[d + 7];
        (p === void 0 || h === void 0) && bt(d, this.length - 8);
        const o = p + this[++d] * 2 ** 8 + this[++d] * 2 ** 16 + this[++d] * 2 ** 24,
          u = this[++d] + this[++d] * 2 ** 8 + this[++d] * 2 ** 16 + h * 2 ** 24;
        return BigInt(o) + (BigInt(u) << BigInt(32));
      }), g.prototype.readBigUInt64BE = Ut(function (d) {
        d = d >>> 0, me(d, "offset");
        const p = this[d],
          h = this[d + 7];
        (p === void 0 || h === void 0) && bt(d, this.length - 8);
        const o = p * 2 ** 24 + this[++d] * 2 ** 16 + this[++d] * 2 ** 8 + this[++d],
          u = this[++d] * 2 ** 24 + this[++d] * 2 ** 16 + this[++d] * 2 ** 8 + h;
        return (BigInt(o) << BigInt(32)) + BigInt(u);
      }), g.prototype.readIntLE = function (d, p, h) {
        d = d >>> 0, p = p >>> 0, h || M(d, p, this.length);
        let o = this[d],
          u = 1,
          m = 0;
        for (; ++m < p && (u *= 256);) o += this[d + m] * u;
        return u *= 128, o >= u && (o -= Math.pow(2, 8 * p)), o;
      }, g.prototype.readIntBE = function (d, p, h) {
        d = d >>> 0, p = p >>> 0, h || M(d, p, this.length);
        let o = p,
          u = 1,
          m = this[d + --o];
        for (; o > 0 && (u *= 256);) m += this[d + --o] * u;
        return u *= 128, m >= u && (m -= Math.pow(2, 8 * p)), m;
      }, g.prototype.readInt8 = function (d, p) {
        return d = d >>> 0, p || M(d, 1, this.length), this[d] & 128 ? (255 - this[d] + 1) * -1 : this[d];
      }, g.prototype.readInt16LE = function (d, p) {
        d = d >>> 0, p || M(d, 2, this.length);
        const h = this[d] | this[d + 1] << 8;
        return h & 32768 ? h | 4294901760 : h;
      }, g.prototype.readInt16BE = function (d, p) {
        d = d >>> 0, p || M(d, 2, this.length);
        const h = this[d + 1] | this[d] << 8;
        return h & 32768 ? h | 4294901760 : h;
      }, g.prototype.readInt32LE = function (d, p) {
        return d = d >>> 0, p || M(d, 4, this.length), this[d] | this[d + 1] << 8 | this[d + 2] << 16 | this[d + 3] << 24;
      }, g.prototype.readInt32BE = function (d, p) {
        return d = d >>> 0, p || M(d, 4, this.length), this[d] << 24 | this[d + 1] << 16 | this[d + 2] << 8 | this[d + 3];
      }, g.prototype.readBigInt64LE = Ut(function (d) {
        d = d >>> 0, me(d, "offset");
        const p = this[d],
          h = this[d + 7];
        (p === void 0 || h === void 0) && bt(d, this.length - 8);
        const o = this[d + 4] + this[d + 5] * 2 ** 8 + this[d + 6] * 2 ** 16 + (h << 24);
        return (BigInt(o) << BigInt(32)) + BigInt(p + this[++d] * 256 + this[++d] * 65536 + this[++d] * 16777216);
      }), g.prototype.readBigInt64BE = Ut(function (d) {
        d = d >>> 0, me(d, "offset");
        const p = this[d],
          h = this[d + 7];
        (p === void 0 || h === void 0) && bt(d, this.length - 8);
        const o = (p << 24) + this[++d] * 2 ** 16 + this[++d] * 2 ** 8 + this[++d];
        return (BigInt(o) << BigInt(32)) + BigInt(this[++d] * 16777216 + this[++d] * 65536 + this[++d] * 256 + h);
      }), g.prototype.readFloatLE = function (d, p) {
        return d = d >>> 0, p || M(d, 4, this.length), r.read(this, d, !0, 23, 4);
      }, g.prototype.readFloatBE = function (d, p) {
        return d = d >>> 0, p || M(d, 4, this.length), r.read(this, d, !1, 23, 4);
      }, g.prototype.readDoubleLE = function (d, p) {
        return d = d >>> 0, p || M(d, 8, this.length), r.read(this, d, !0, 52, 8);
      }, g.prototype.readDoubleBE = function (d, p) {
        return d = d >>> 0, p || M(d, 8, this.length), r.read(this, d, !1, 52, 8);
      };
      function c(E, d, p, h, o, u) {
        if (!g.isBuffer(E)) throw new TypeError('"buffer" argument must be a Buffer instance');
        if (d > o || d < u) throw new RangeError('"value" argument is out of bounds');
        if (p + h > E.length) throw new RangeError("Index out of range");
      }
      g.prototype.writeUintLE = g.prototype.writeUIntLE = function (d, p, h, o) {
        if (d = +d, p = p >>> 0, h = h >>> 0, !o) {
          const L = Math.pow(2, 8 * h) - 1;
          c(this, d, p, h, L, 0);
        }
        let u = 1,
          m = 0;
        for (this[p] = d & 255; ++m < h && (u *= 256);) this[p + m] = d / u & 255;
        return p + h;
      }, g.prototype.writeUintBE = g.prototype.writeUIntBE = function (d, p, h, o) {
        if (d = +d, p = p >>> 0, h = h >>> 0, !o) {
          const L = Math.pow(2, 8 * h) - 1;
          c(this, d, p, h, L, 0);
        }
        let u = h - 1,
          m = 1;
        for (this[p + u] = d & 255; --u >= 0 && (m *= 256);) this[p + u] = d / m & 255;
        return p + h;
      }, g.prototype.writeUint8 = g.prototype.writeUInt8 = function (d, p, h) {
        return d = +d, p = p >>> 0, h || c(this, d, p, 1, 255, 0), this[p] = d & 255, p + 1;
      }, g.prototype.writeUint16LE = g.prototype.writeUInt16LE = function (d, p, h) {
        return d = +d, p = p >>> 0, h || c(this, d, p, 2, 65535, 0), this[p] = d & 255, this[p + 1] = d >>> 8, p + 2;
      }, g.prototype.writeUint16BE = g.prototype.writeUInt16BE = function (d, p, h) {
        return d = +d, p = p >>> 0, h || c(this, d, p, 2, 65535, 0), this[p] = d >>> 8, this[p + 1] = d & 255, p + 2;
      }, g.prototype.writeUint32LE = g.prototype.writeUInt32LE = function (d, p, h) {
        return d = +d, p = p >>> 0, h || c(this, d, p, 4, 4294967295, 0), this[p + 3] = d >>> 24, this[p + 2] = d >>> 16, this[p + 1] = d >>> 8, this[p] = d & 255, p + 4;
      }, g.prototype.writeUint32BE = g.prototype.writeUInt32BE = function (d, p, h) {
        return d = +d, p = p >>> 0, h || c(this, d, p, 4, 4294967295, 0), this[p] = d >>> 24, this[p + 1] = d >>> 16, this[p + 2] = d >>> 8, this[p + 3] = d & 255, p + 4;
      };
      function l(E, d, p, h, o) {
        Et(d, h, o, E, p, 7);
        let u = Number(d & BigInt(4294967295));
        E[p++] = u, u = u >> 8, E[p++] = u, u = u >> 8, E[p++] = u, u = u >> 8, E[p++] = u;
        let m = Number(d >> BigInt(32) & BigInt(4294967295));
        return E[p++] = m, m = m >> 8, E[p++] = m, m = m >> 8, E[p++] = m, m = m >> 8, E[p++] = m, p;
      }
      function I(E, d, p, h, o) {
        Et(d, h, o, E, p, 7);
        let u = Number(d & BigInt(4294967295));
        E[p + 7] = u, u = u >> 8, E[p + 6] = u, u = u >> 8, E[p + 5] = u, u = u >> 8, E[p + 4] = u;
        let m = Number(d >> BigInt(32) & BigInt(4294967295));
        return E[p + 3] = m, m = m >> 8, E[p + 2] = m, m = m >> 8, E[p + 1] = m, m = m >> 8, E[p] = m, p + 8;
      }
      g.prototype.writeBigUInt64LE = Ut(function (d, p = 0) {
        return l(this, d, p, BigInt(0), BigInt("0xffffffffffffffff"));
      }), g.prototype.writeBigUInt64BE = Ut(function (d, p = 0) {
        return I(this, d, p, BigInt(0), BigInt("0xffffffffffffffff"));
      }), g.prototype.writeIntLE = function (d, p, h, o) {
        if (d = +d, p = p >>> 0, !o) {
          const P = Math.pow(2, 8 * h - 1);
          c(this, d, p, h, P - 1, -P);
        }
        let u = 0,
          m = 1,
          L = 0;
        for (this[p] = d & 255; ++u < h && (m *= 256);) d < 0 && L === 0 && this[p + u - 1] !== 0 && (L = 1), this[p + u] = (d / m >> 0) - L & 255;
        return p + h;
      }, g.prototype.writeIntBE = function (d, p, h, o) {
        if (d = +d, p = p >>> 0, !o) {
          const P = Math.pow(2, 8 * h - 1);
          c(this, d, p, h, P - 1, -P);
        }
        let u = h - 1,
          m = 1,
          L = 0;
        for (this[p + u] = d & 255; --u >= 0 && (m *= 256);) d < 0 && L === 0 && this[p + u + 1] !== 0 && (L = 1), this[p + u] = (d / m >> 0) - L & 255;
        return p + h;
      }, g.prototype.writeInt8 = function (d, p, h) {
        return d = +d, p = p >>> 0, h || c(this, d, p, 1, 127, -128), d < 0 && (d = 255 + d + 1), this[p] = d & 255, p + 1;
      }, g.prototype.writeInt16LE = function (d, p, h) {
        return d = +d, p = p >>> 0, h || c(this, d, p, 2, 32767, -32768), this[p] = d & 255, this[p + 1] = d >>> 8, p + 2;
      }, g.prototype.writeInt16BE = function (d, p, h) {
        return d = +d, p = p >>> 0, h || c(this, d, p, 2, 32767, -32768), this[p] = d >>> 8, this[p + 1] = d & 255, p + 2;
      }, g.prototype.writeInt32LE = function (d, p, h) {
        return d = +d, p = p >>> 0, h || c(this, d, p, 4, 2147483647, -2147483648), this[p] = d & 255, this[p + 1] = d >>> 8, this[p + 2] = d >>> 16, this[p + 3] = d >>> 24, p + 4;
      }, g.prototype.writeInt32BE = function (d, p, h) {
        return d = +d, p = p >>> 0, h || c(this, d, p, 4, 2147483647, -2147483648), d < 0 && (d = 4294967295 + d + 1), this[p] = d >>> 24, this[p + 1] = d >>> 16, this[p + 2] = d >>> 8, this[p + 3] = d & 255, p + 4;
      }, g.prototype.writeBigInt64LE = Ut(function (d, p = 0) {
        return l(this, d, p, -BigInt("0x8000000000000000"), BigInt("0x7fffffffffffffff"));
      }), g.prototype.writeBigInt64BE = Ut(function (d, p = 0) {
        return I(this, d, p, -BigInt("0x8000000000000000"), BigInt("0x7fffffffffffffff"));
      });
      function _(E, d, p, h, o, u) {
        if (p + h > E.length) throw new RangeError("Index out of range");
        if (p < 0) throw new RangeError("Index out of range");
      }
      function q(E, d, p, h, o) {
        return d = +d, p = p >>> 0, o || _(E, d, p, 4), r.write(E, d, p, h, 23, 4), p + 4;
      }
      g.prototype.writeFloatLE = function (d, p, h) {
        return q(this, d, p, !0, h);
      }, g.prototype.writeFloatBE = function (d, p, h) {
        return q(this, d, p, !1, h);
      };
      function Q(E, d, p, h, o) {
        return d = +d, p = p >>> 0, o || _(E, d, p, 8), r.write(E, d, p, h, 52, 8), p + 8;
      }
      g.prototype.writeDoubleLE = function (d, p, h) {
        return Q(this, d, p, !0, h);
      }, g.prototype.writeDoubleBE = function (d, p, h) {
        return Q(this, d, p, !1, h);
      }, g.prototype.copy = function (d, p, h, o) {
        if (!g.isBuffer(d)) throw new TypeError("argument should be a Buffer");
        if (h || (h = 0), !o && o !== 0 && (o = this.length), p >= d.length && (p = d.length), p || (p = 0), o > 0 && o < h && (o = h), o === h || d.length === 0 || this.length === 0) return 0;
        if (p < 0) throw new RangeError("targetStart out of bounds");
        if (h < 0 || h >= this.length) throw new RangeError("Index out of range");
        if (o < 0) throw new RangeError("sourceEnd out of bounds");
        o > this.length && (o = this.length), d.length - p < o - h && (o = d.length - p + h);
        const u = o - h;
        return this === d && typeof Uint8Array.prototype.copyWithin == "function" ? this.copyWithin(p, h, o) : Uint8Array.prototype.set.call(d, this.subarray(h, o), p), u;
      }, g.prototype.fill = function (d, p, h, o) {
        if (typeof d == "string") {
          if (typeof p == "string" ? (o = p, p = 0, h = this.length) : typeof h == "string" && (o = h, h = this.length), o !== void 0 && typeof o != "string") throw new TypeError("encoding must be a string");
          if (typeof o == "string" && !g.isEncoding(o)) throw new TypeError("Unknown encoding: " + o);
          if (d.length === 1) {
            const m = d.charCodeAt(0);
            (o === "utf8" && m < 128 || o === "latin1") && (d = m);
          }
        } else typeof d == "number" ? d = d & 255 : typeof d == "boolean" && (d = Number(d));
        if (p < 0 || this.length < p || this.length < h) throw new RangeError("Out of range index");
        if (h <= p) return this;
        p = p >>> 0, h = h === void 0 ? this.length : h >>> 0, d || (d = 0);
        let u;
        if (typeof d == "number") for (u = p; u < h; ++u) this[u] = d;else {
          const m = g.isBuffer(d) ? d : g.from(d, o),
            L = m.length;
          if (L === 0) throw new TypeError('The value "' + d + '" is invalid for argument "value"');
          for (u = 0; u < h - p; ++u) this[u + p] = m[u % L];
        }
        return this;
      };
      const it = {};
      function ft(E, d, p) {
        it[E] = class extends p {
          constructor() {
            super(), Object.defineProperty(this, "message", {
              value: d.apply(this, arguments),
              writable: !0,
              configurable: !0
            }), this.name = `${this.name} [${E}]`, this.stack, delete this.name;
          }
          get code() {
            return E;
          }
          set code(o) {
            Object.defineProperty(this, "code", {
              configurable: !0,
              enumerable: !0,
              value: o,
              writable: !0
            });
          }
          toString() {
            return `${this.name} [${E}]: ${this.message}`;
          }
        };
      }
      ft("ERR_BUFFER_OUT_OF_BOUNDS", function (E) {
        return E ? `${E} is outside of buffer bounds` : "Attempt to access memory outside buffer bounds";
      }, RangeError), ft("ERR_INVALID_ARG_TYPE", function (E, d) {
        return `The "${E}" argument must be of type number. Received type ${typeof d}`;
      }, TypeError), ft("ERR_OUT_OF_RANGE", function (E, d, p) {
        let h = `The value of "${E}" is out of range.`,
          o = p;
        return Number.isInteger(p) && Math.abs(p) > 4294967296 ? o = Ot(String(p)) : typeof p == "bigint" && (o = String(p), (p > BigInt(2) ** BigInt(32) || p < -(BigInt(2) ** BigInt(32))) && (o = Ot(o)), o += "n"), h += ` It must be ${d}. Received ${o}`, h;
      }, RangeError);
      function Ot(E) {
        let d = "",
          p = E.length;
        const h = E[0] === "-" ? 1 : 0;
        for (; p >= h + 4; p -= 3) d = `_${E.slice(p - 3, p)}${d}`;
        return `${E.slice(0, p)}${d}`;
      }
      function gt(E, d, p) {
        me(d, "offset"), (E[d] === void 0 || E[d + p] === void 0) && bt(d, E.length - (p + 1));
      }
      function Et(E, d, p, h, o, u) {
        if (E > p || E < d) {
          const m = typeof d == "bigint" ? "n" : "";
          let L;
          throw d === 0 || d === BigInt(0) ? L = `>= 0${m} and < 2${m} ** ${(u + 1) * 8}${m}` : L = `>= -(2${m} ** ${(u + 1) * 8 - 1}${m}) and < 2 ** ${(u + 1) * 8 - 1}${m}`, new it.ERR_OUT_OF_RANGE("value", L, E);
        }
        gt(h, o, u);
      }
      function me(E, d) {
        if (typeof E != "number") throw new it.ERR_INVALID_ARG_TYPE(d, "number", E);
      }
      function bt(E, d, p) {
        throw Math.floor(E) !== E ? (me(E, p), new it.ERR_OUT_OF_RANGE("offset", "an integer", E)) : d < 0 ? new it.ERR_BUFFER_OUT_OF_BOUNDS() : new it.ERR_OUT_OF_RANGE("offset", `>= 0 and <= ${d}`, E);
      }
      const _t = /[^+/0-9A-Za-z-_]/g;
      function Ee(E) {
        if (E = E.split("=")[0], E = E.trim().replace(_t, ""), E.length < 2) return "";
        for (; E.length % 4 !== 0;) E = E + "=";
        return E;
      }
      function mt(E, d) {
        d = d || 1 / 0;
        let p;
        const h = E.length;
        let o = null;
        const u = [];
        for (let m = 0; m < h; ++m) {
          if (p = E.charCodeAt(m), p > 55295 && p < 57344) {
            if (!o) {
              if (p > 56319) {
                (d -= 3) > -1 && u.push(239, 191, 189);
                continue;
              } else if (m + 1 === h) {
                (d -= 3) > -1 && u.push(239, 191, 189);
                continue;
              }
              o = p;
              continue;
            }
            if (p < 56320) {
              (d -= 3) > -1 && u.push(239, 191, 189), o = p;
              continue;
            }
            p = (o - 55296 << 10 | p - 56320) + 65536;
          } else o && (d -= 3) > -1 && u.push(239, 191, 189);
          if (o = null, p < 128) {
            if ((d -= 1) < 0) break;
            u.push(p);
          } else if (p < 2048) {
            if ((d -= 2) < 0) break;
            u.push(p >> 6 | 192, p & 63 | 128);
          } else if (p < 65536) {
            if ((d -= 3) < 0) break;
            u.push(p >> 12 | 224, p >> 6 & 63 | 128, p & 63 | 128);
          } else if (p < 1114112) {
            if ((d -= 4) < 0) break;
            u.push(p >> 18 | 240, p >> 12 & 63 | 128, p >> 6 & 63 | 128, p & 63 | 128);
          } else throw new Error("Invalid code point");
        }
        return u;
      }
      function Tt(E) {
        const d = [];
        for (let p = 0; p < E.length; ++p) d.push(E.charCodeAt(p) & 255);
        return d;
      }
      function lr(E, d) {
        let p, h, o;
        const u = [];
        for (let m = 0; m < E.length && !((d -= 2) < 0); ++m) p = E.charCodeAt(m), h = p >> 8, o = p % 256, u.push(o), u.push(h);
        return u;
      }
      function vt(E) {
        return e.toByteArray(Ee(E));
      }
      function It(E, d, p, h) {
        let o;
        for (o = 0; o < h && !(o + p >= d.length || o >= E.length); ++o) d[o + p] = E[o];
        return o;
      }
      function he(E, d) {
        return E instanceof d || E != null && E.constructor != null && E.constructor.name != null && E.constructor.name === d.name;
      }
      function Mt(E) {
        return E !== E;
      }
      const Bt = function () {
        const E = "0123456789abcdef",
          d = new Array(256);
        for (let p = 0; p < 16; ++p) {
          const h = p * 16;
          for (let o = 0; o < 16; ++o) d[h + o] = E[p] + E[o];
        }
        return d;
      }();
      function Ut(E) {
        return typeof BigInt > "u" ? St : E;
      }
      function St() {
        throw new Error("BigInt not supported");
      }
    }(Tn)), Tn;
  }
  var yt = kn(),
    jr = {
      exports: {}
    };
  const Eu = _n(Object.freeze(Object.defineProperty({
    __proto__: null,
    default: {}
  }, Symbol.toStringTag, {
    value: "Module"
  })));
  var vu = jr.exports,
    Ro;
  function Uo() {
    return Ro || (Ro = 1, function (t) {
      (function (e, r) {
        function n(v, s) {
          if (!v) throw new Error(s || "Assertion failed");
        }
        function a(v, s) {
          v.super_ = s;
          var y = function () {};
          y.prototype = s.prototype, v.prototype = new y(), v.prototype.constructor = v;
        }
        function i(v, s, y) {
          if (i.isBN(v)) return v;
          this.negative = 0, this.words = null, this.length = 0, this.red = null, v !== null && ((s === "le" || s === "be") && (y = s, s = 10), this._init(v || 0, s || 10, y || "be"));
        }
        typeof e == "object" ? e.exports = i : r.BN = i, i.BN = i, i.wordSize = 26;
        var f;
        try {
          typeof window < "u" && typeof window.Buffer < "u" ? f = window.Buffer : f = Eu.Buffer;
        } catch {}
        i.isBN = function (s) {
          return s instanceof i ? !0 : s !== null && typeof s == "object" && s.constructor.wordSize === i.wordSize && Array.isArray(s.words);
        }, i.max = function (s, y) {
          return s.cmp(y) > 0 ? s : y;
        }, i.min = function (s, y) {
          return s.cmp(y) < 0 ? s : y;
        }, i.prototype._init = function (s, y, b) {
          if (typeof s == "number") return this._initNumber(s, y, b);
          if (typeof s == "object") return this._initArray(s, y, b);
          y === "hex" && (y = 16), n(y === (y | 0) && y >= 2 && y <= 36), s = s.toString().replace(/\s+/g, "");
          var B = 0;
          s[0] === "-" && (B++, this.negative = 1), B < s.length && (y === 16 ? this._parseHex(s, B, b) : (this._parseBase(s, y, B), b === "le" && this._initArray(this.toArray(), y, b)));
        }, i.prototype._initNumber = function (s, y, b) {
          s < 0 && (this.negative = 1, s = -s), s < 67108864 ? (this.words = [s & 67108863], this.length = 1) : s < 4503599627370496 ? (this.words = [s & 67108863, s / 67108864 & 67108863], this.length = 2) : (n(s < 9007199254740992), this.words = [s & 67108863, s / 67108864 & 67108863, 1], this.length = 3), b === "le" && this._initArray(this.toArray(), y, b);
        }, i.prototype._initArray = function (s, y, b) {
          if (n(typeof s.length == "number"), s.length <= 0) return this.words = [0], this.length = 1, this;
          this.length = Math.ceil(s.length / 3), this.words = new Array(this.length);
          for (var B = 0; B < this.length; B++) this.words[B] = 0;
          var S,
            O,
            C = 0;
          if (b === "be") for (B = s.length - 1, S = 0; B >= 0; B -= 3) O = s[B] | s[B - 1] << 8 | s[B - 2] << 16, this.words[S] |= O << C & 67108863, this.words[S + 1] = O >>> 26 - C & 67108863, C += 24, C >= 26 && (C -= 26, S++);else if (b === "le") for (B = 0, S = 0; B < s.length; B += 3) O = s[B] | s[B + 1] << 8 | s[B + 2] << 16, this.words[S] |= O << C & 67108863, this.words[S + 1] = O >>> 26 - C & 67108863, C += 24, C >= 26 && (C -= 26, S++);
          return this._strip();
        };
        function g(v, s) {
          var y = v.charCodeAt(s);
          if (y >= 48 && y <= 57) return y - 48;
          if (y >= 65 && y <= 70) return y - 55;
          if (y >= 97 && y <= 102) return y - 87;
          n(!1, "Invalid character in " + v);
        }
        function x(v, s, y) {
          var b = g(v, y);
          return y - 1 >= s && (b |= g(v, y - 1) << 4), b;
        }
        i.prototype._parseHex = function (s, y, b) {
          this.length = Math.ceil((s.length - y) / 6), this.words = new Array(this.length);
          for (var B = 0; B < this.length; B++) this.words[B] = 0;
          var S = 0,
            O = 0,
            C;
          if (b === "be") for (B = s.length - 1; B >= y; B -= 2) C = x(s, y, B) << S, this.words[O] |= C & 67108863, S >= 18 ? (S -= 18, O += 1, this.words[O] |= C >>> 26) : S += 8;else {
            var M = s.length - y;
            for (B = M % 2 === 0 ? y + 1 : y; B < s.length; B += 2) C = x(s, y, B) << S, this.words[O] |= C & 67108863, S >= 18 ? (S -= 18, O += 1, this.words[O] |= C >>> 26) : S += 8;
          }
          this._strip();
        };
        function A(v, s, y, b) {
          for (var B = 0, S = 0, O = Math.min(v.length, y), C = s; C < O; C++) {
            var M = v.charCodeAt(C) - 48;
            B *= b, M >= 49 ? S = M - 49 + 10 : M >= 17 ? S = M - 17 + 10 : S = M, n(M >= 0 && S < b, "Invalid character"), B += S;
          }
          return B;
        }
        i.prototype._parseBase = function (s, y, b) {
          this.words = [0], this.length = 1;
          for (var B = 0, S = 1; S <= 67108863; S *= y) B++;
          B--, S = S / y | 0;
          for (var O = s.length - b, C = O % B, M = Math.min(O, O - C) + b, c = 0, l = b; l < M; l += B) c = A(s, l, l + B, y), this.imuln(S), this.words[0] + c < 67108864 ? this.words[0] += c : this._iaddn(c);
          if (C !== 0) {
            var I = 1;
            for (c = A(s, l, s.length, y), l = 0; l < C; l++) I *= y;
            this.imuln(I), this.words[0] + c < 67108864 ? this.words[0] += c : this._iaddn(c);
          }
          this._strip();
        }, i.prototype.copy = function (s) {
          s.words = new Array(this.length);
          for (var y = 0; y < this.length; y++) s.words[y] = this.words[y];
          s.length = this.length, s.negative = this.negative, s.red = this.red;
        };
        function w(v, s) {
          v.words = s.words, v.length = s.length, v.negative = s.negative, v.red = s.red;
        }
        if (i.prototype._move = function (s) {
          w(s, this);
        }, i.prototype.clone = function () {
          var s = new i(null);
          return this.copy(s), s;
        }, i.prototype._expand = function (s) {
          for (; this.length < s;) this.words[this.length++] = 0;
          return this;
        }, i.prototype._strip = function () {
          for (; this.length > 1 && this.words[this.length - 1] === 0;) this.length--;
          return this._normSign();
        }, i.prototype._normSign = function () {
          return this.length === 1 && this.words[0] === 0 && (this.negative = 0), this;
        }, typeof Symbol < "u" && typeof Symbol.for == "function") try {
          i.prototype[Symbol.for("nodejs.util.inspect.custom")] = N;
        } catch {
          i.prototype.inspect = N;
        } else i.prototype.inspect = N;
        function N() {
          return (this.red ? "<BN-R: " : "<BN: ") + this.toString(16) + ">";
        }
        var K = ["", "0", "00", "000", "0000", "00000", "000000", "0000000", "00000000", "000000000", "0000000000", "00000000000", "000000000000", "0000000000000", "00000000000000", "000000000000000", "0000000000000000", "00000000000000000", "000000000000000000", "0000000000000000000", "00000000000000000000", "000000000000000000000", "0000000000000000000000", "00000000000000000000000", "000000000000000000000000", "0000000000000000000000000"],
          T = [0, 0, 25, 16, 12, 11, 10, 9, 8, 8, 7, 7, 7, 7, 6, 6, 6, 6, 6, 6, 6, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5],
          $ = [0, 0, 33554432, 43046721, 16777216, 48828125, 60466176, 40353607, 16777216, 43046721, 1e7, 19487171, 35831808, 62748517, 7529536, 11390625, 16777216, 24137569, 34012224, 47045881, 64e6, 4084101, 5153632, 6436343, 7962624, 9765625, 11881376, 14348907, 17210368, 20511149, 243e5, 28629151, 33554432, 39135393, 45435424, 52521875, 60466176];
        i.prototype.toString = function (s, y) {
          s = s || 10, y = y | 0 || 1;
          var b;
          if (s === 16 || s === "hex") {
            b = "";
            for (var B = 0, S = 0, O = 0; O < this.length; O++) {
              var C = this.words[O],
                M = ((C << B | S) & 16777215).toString(16);
              S = C >>> 24 - B & 16777215, B += 2, B >= 26 && (B -= 26, O--), S !== 0 || O !== this.length - 1 ? b = K[6 - M.length] + M + b : b = M + b;
            }
            for (S !== 0 && (b = S.toString(16) + b); b.length % y !== 0;) b = "0" + b;
            return this.negative !== 0 && (b = "-" + b), b;
          }
          if (s === (s | 0) && s >= 2 && s <= 36) {
            var c = T[s],
              l = $[s];
            b = "";
            var I = this.clone();
            for (I.negative = 0; !I.isZero();) {
              var _ = I.modrn(l).toString(s);
              I = I.idivn(l), I.isZero() ? b = _ + b : b = K[c - _.length] + _ + b;
            }
            for (this.isZero() && (b = "0" + b); b.length % y !== 0;) b = "0" + b;
            return this.negative !== 0 && (b = "-" + b), b;
          }
          n(!1, "Base should be between 2 and 36");
        }, i.prototype.toNumber = function () {
          var s = this.words[0];
          return this.length === 2 ? s += this.words[1] * 67108864 : this.length === 3 && this.words[2] === 1 ? s += 4503599627370496 + this.words[1] * 67108864 : this.length > 2 && n(!1, "Number can only safely store up to 53 bits"), this.negative !== 0 ? -s : s;
        }, i.prototype.toJSON = function () {
          return this.toString(16, 2);
        }, f && (i.prototype.toBuffer = function (s, y) {
          return this.toArrayLike(f, s, y);
        }), i.prototype.toArray = function (s, y) {
          return this.toArrayLike(Array, s, y);
        };
        var z = function (s, y) {
          return s.allocUnsafe ? s.allocUnsafe(y) : new s(y);
        };
        i.prototype.toArrayLike = function (s, y, b) {
          this._strip();
          var B = this.byteLength(),
            S = b || Math.max(1, B);
          n(B <= S, "byte array longer than desired length"), n(S > 0, "Requested array length <= 0");
          var O = z(s, S),
            C = y === "le" ? "LE" : "BE";
          return this["_toArrayLike" + C](O, B), O;
        }, i.prototype._toArrayLikeLE = function (s, y) {
          for (var b = 0, B = 0, S = 0, O = 0; S < this.length; S++) {
            var C = this.words[S] << O | B;
            s[b++] = C & 255, b < s.length && (s[b++] = C >> 8 & 255), b < s.length && (s[b++] = C >> 16 & 255), O === 6 ? (b < s.length && (s[b++] = C >> 24 & 255), B = 0, O = 0) : (B = C >>> 24, O += 2);
          }
          if (b < s.length) for (s[b++] = B; b < s.length;) s[b++] = 0;
        }, i.prototype._toArrayLikeBE = function (s, y) {
          for (var b = s.length - 1, B = 0, S = 0, O = 0; S < this.length; S++) {
            var C = this.words[S] << O | B;
            s[b--] = C & 255, b >= 0 && (s[b--] = C >> 8 & 255), b >= 0 && (s[b--] = C >> 16 & 255), O === 6 ? (b >= 0 && (s[b--] = C >> 24 & 255), B = 0, O = 0) : (B = C >>> 24, O += 2);
          }
          if (b >= 0) for (s[b--] = B; b >= 0;) s[b--] = 0;
        }, Math.clz32 ? i.prototype._countBits = function (s) {
          return 32 - Math.clz32(s);
        } : i.prototype._countBits = function (s) {
          var y = s,
            b = 0;
          return y >= 4096 && (b += 13, y >>>= 13), y >= 64 && (b += 7, y >>>= 7), y >= 8 && (b += 4, y >>>= 4), y >= 2 && (b += 2, y >>>= 2), b + y;
        }, i.prototype._zeroBits = function (s) {
          if (s === 0) return 26;
          var y = s,
            b = 0;
          return (y & 8191) === 0 && (b += 13, y >>>= 13), (y & 127) === 0 && (b += 7, y >>>= 7), (y & 15) === 0 && (b += 4, y >>>= 4), (y & 3) === 0 && (b += 2, y >>>= 2), (y & 1) === 0 && b++, b;
        }, i.prototype.bitLength = function () {
          var s = this.words[this.length - 1],
            y = this._countBits(s);
          return (this.length - 1) * 26 + y;
        };
        function k(v) {
          for (var s = new Array(v.bitLength()), y = 0; y < s.length; y++) {
            var b = y / 26 | 0,
              B = y % 26;
            s[y] = v.words[b] >>> B & 1;
          }
          return s;
        }
        i.prototype.zeroBits = function () {
          if (this.isZero()) return 0;
          for (var s = 0, y = 0; y < this.length; y++) {
            var b = this._zeroBits(this.words[y]);
            if (s += b, b !== 26) break;
          }
          return s;
        }, i.prototype.byteLength = function () {
          return Math.ceil(this.bitLength() / 8);
        }, i.prototype.toTwos = function (s) {
          return this.negative !== 0 ? this.abs().inotn(s).iaddn(1) : this.clone();
        }, i.prototype.fromTwos = function (s) {
          return this.testn(s - 1) ? this.notn(s).iaddn(1).ineg() : this.clone();
        }, i.prototype.isNeg = function () {
          return this.negative !== 0;
        }, i.prototype.neg = function () {
          return this.clone().ineg();
        }, i.prototype.ineg = function () {
          return this.isZero() || (this.negative ^= 1), this;
        }, i.prototype.iuor = function (s) {
          for (; this.length < s.length;) this.words[this.length++] = 0;
          for (var y = 0; y < s.length; y++) this.words[y] = this.words[y] | s.words[y];
          return this._strip();
        }, i.prototype.ior = function (s) {
          return n((this.negative | s.negative) === 0), this.iuor(s);
        }, i.prototype.or = function (s) {
          return this.length > s.length ? this.clone().ior(s) : s.clone().ior(this);
        }, i.prototype.uor = function (s) {
          return this.length > s.length ? this.clone().iuor(s) : s.clone().iuor(this);
        }, i.prototype.iuand = function (s) {
          var y;
          this.length > s.length ? y = s : y = this;
          for (var b = 0; b < y.length; b++) this.words[b] = this.words[b] & s.words[b];
          return this.length = y.length, this._strip();
        }, i.prototype.iand = function (s) {
          return n((this.negative | s.negative) === 0), this.iuand(s);
        }, i.prototype.and = function (s) {
          return this.length > s.length ? this.clone().iand(s) : s.clone().iand(this);
        }, i.prototype.uand = function (s) {
          return this.length > s.length ? this.clone().iuand(s) : s.clone().iuand(this);
        }, i.prototype.iuxor = function (s) {
          var y, b;
          this.length > s.length ? (y = this, b = s) : (y = s, b = this);
          for (var B = 0; B < b.length; B++) this.words[B] = y.words[B] ^ b.words[B];
          if (this !== y) for (; B < y.length; B++) this.words[B] = y.words[B];
          return this.length = y.length, this._strip();
        }, i.prototype.ixor = function (s) {
          return n((this.negative | s.negative) === 0), this.iuxor(s);
        }, i.prototype.xor = function (s) {
          return this.length > s.length ? this.clone().ixor(s) : s.clone().ixor(this);
        }, i.prototype.uxor = function (s) {
          return this.length > s.length ? this.clone().iuxor(s) : s.clone().iuxor(this);
        }, i.prototype.inotn = function (s) {
          n(typeof s == "number" && s >= 0);
          var y = Math.ceil(s / 26) | 0,
            b = s % 26;
          this._expand(y), b > 0 && y--;
          for (var B = 0; B < y; B++) this.words[B] = ~this.words[B] & 67108863;
          return b > 0 && (this.words[B] = ~this.words[B] & 67108863 >> 26 - b), this._strip();
        }, i.prototype.notn = function (s) {
          return this.clone().inotn(s);
        }, i.prototype.setn = function (s, y) {
          n(typeof s == "number" && s >= 0);
          var b = s / 26 | 0,
            B = s % 26;
          return this._expand(b + 1), y ? this.words[b] = this.words[b] | 1 << B : this.words[b] = this.words[b] & ~(1 << B), this._strip();
        }, i.prototype.iadd = function (s) {
          var y;
          if (this.negative !== 0 && s.negative === 0) return this.negative = 0, y = this.isub(s), this.negative ^= 1, this._normSign();
          if (this.negative === 0 && s.negative !== 0) return s.negative = 0, y = this.isub(s), s.negative = 1, y._normSign();
          var b, B;
          this.length > s.length ? (b = this, B = s) : (b = s, B = this);
          for (var S = 0, O = 0; O < B.length; O++) y = (b.words[O] | 0) + (B.words[O] | 0) + S, this.words[O] = y & 67108863, S = y >>> 26;
          for (; S !== 0 && O < b.length; O++) y = (b.words[O] | 0) + S, this.words[O] = y & 67108863, S = y >>> 26;
          if (this.length = b.length, S !== 0) this.words[this.length] = S, this.length++;else if (b !== this) for (; O < b.length; O++) this.words[O] = b.words[O];
          return this;
        }, i.prototype.add = function (s) {
          var y;
          return s.negative !== 0 && this.negative === 0 ? (s.negative = 0, y = this.sub(s), s.negative ^= 1, y) : s.negative === 0 && this.negative !== 0 ? (this.negative = 0, y = s.sub(this), this.negative = 1, y) : this.length > s.length ? this.clone().iadd(s) : s.clone().iadd(this);
        }, i.prototype.isub = function (s) {
          if (s.negative !== 0) {
            s.negative = 0;
            var y = this.iadd(s);
            return s.negative = 1, y._normSign();
          } else if (this.negative !== 0) return this.negative = 0, this.iadd(s), this.negative = 1, this._normSign();
          var b = this.cmp(s);
          if (b === 0) return this.negative = 0, this.length = 1, this.words[0] = 0, this;
          var B, S;
          b > 0 ? (B = this, S = s) : (B = s, S = this);
          for (var O = 0, C = 0; C < S.length; C++) y = (B.words[C] | 0) - (S.words[C] | 0) + O, O = y >> 26, this.words[C] = y & 67108863;
          for (; O !== 0 && C < B.length; C++) y = (B.words[C] | 0) + O, O = y >> 26, this.words[C] = y & 67108863;
          if (O === 0 && C < B.length && B !== this) for (; C < B.length; C++) this.words[C] = B.words[C];
          return this.length = Math.max(this.length, C), B !== this && (this.negative = 1), this._strip();
        }, i.prototype.sub = function (s) {
          return this.clone().isub(s);
        };
        function V(v, s, y) {
          y.negative = s.negative ^ v.negative;
          var b = v.length + s.length | 0;
          y.length = b, b = b - 1 | 0;
          var B = v.words[0] | 0,
            S = s.words[0] | 0,
            O = B * S,
            C = O & 67108863,
            M = O / 67108864 | 0;
          y.words[0] = C;
          for (var c = 1; c < b; c++) {
            for (var l = M >>> 26, I = M & 67108863, _ = Math.min(c, s.length - 1), q = Math.max(0, c - v.length + 1); q <= _; q++) {
              var Q = c - q | 0;
              B = v.words[Q] | 0, S = s.words[q] | 0, O = B * S + I, l += O / 67108864 | 0, I = O & 67108863;
            }
            y.words[c] = I | 0, M = l | 0;
          }
          return M !== 0 ? y.words[c] = M | 0 : y.length--, y._strip();
        }
        var G = function (s, y, b) {
          var B = s.words,
            S = y.words,
            O = b.words,
            C = 0,
            M,
            c,
            l,
            I = B[0] | 0,
            _ = I & 8191,
            q = I >>> 13,
            Q = B[1] | 0,
            it = Q & 8191,
            ft = Q >>> 13,
            Ot = B[2] | 0,
            gt = Ot & 8191,
            Et = Ot >>> 13,
            me = B[3] | 0,
            bt = me & 8191,
            _t = me >>> 13,
            Ee = B[4] | 0,
            mt = Ee & 8191,
            Tt = Ee >>> 13,
            lr = B[5] | 0,
            vt = lr & 8191,
            It = lr >>> 13,
            he = B[6] | 0,
            Mt = he & 8191,
            Bt = he >>> 13,
            Ut = B[7] | 0,
            St = Ut & 8191,
            E = Ut >>> 13,
            d = B[8] | 0,
            p = d & 8191,
            h = d >>> 13,
            o = B[9] | 0,
            u = o & 8191,
            m = o >>> 13,
            L = S[0] | 0,
            P = L & 8191,
            Z = L >>> 13,
            ct = S[1] | 0,
            ot = ct & 8191,
            pt = ct >>> 13,
            Nt = S[2] | 0,
            lt = Nt & 8191,
            zt = Nt >>> 13,
            js = S[3] | 0,
            Ct = js & 8191,
            jt = js >>> 13,
            Ps = S[4] | 0,
            Pt = Ps & 8191,
            qt = Ps >>> 13,
            qs = S[5] | 0,
            Kt = qs & 8191,
            $t = qs >>> 13,
            Ks = S[6] | 0,
            Zt = Ks & 8191,
            Ht = Ks >>> 13,
            $s = S[7] | 0,
            Wt = $s & 8191,
            Vt = $s >>> 13,
            Zs = S[8] | 0,
            Yt = Zs & 8191,
            Gt = Zs >>> 13,
            Hs = S[9] | 0,
            Xt = Hs & 8191,
            Qt = Hs >>> 13;
          b.negative = s.negative ^ y.negative, b.length = 19, M = Math.imul(_, P), c = Math.imul(_, Z), c = c + Math.imul(q, P) | 0, l = Math.imul(q, Z);
          var fi = (C + M | 0) + ((c & 8191) << 13) | 0;
          C = (l + (c >>> 13) | 0) + (fi >>> 26) | 0, fi &= 67108863, M = Math.imul(it, P), c = Math.imul(it, Z), c = c + Math.imul(ft, P) | 0, l = Math.imul(ft, Z), M = M + Math.imul(_, ot) | 0, c = c + Math.imul(_, pt) | 0, c = c + Math.imul(q, ot) | 0, l = l + Math.imul(q, pt) | 0;
          var hi = (C + M | 0) + ((c & 8191) << 13) | 0;
          C = (l + (c >>> 13) | 0) + (hi >>> 26) | 0, hi &= 67108863, M = Math.imul(gt, P), c = Math.imul(gt, Z), c = c + Math.imul(Et, P) | 0, l = Math.imul(Et, Z), M = M + Math.imul(it, ot) | 0, c = c + Math.imul(it, pt) | 0, c = c + Math.imul(ft, ot) | 0, l = l + Math.imul(ft, pt) | 0, M = M + Math.imul(_, lt) | 0, c = c + Math.imul(_, zt) | 0, c = c + Math.imul(q, lt) | 0, l = l + Math.imul(q, zt) | 0;
          var li = (C + M | 0) + ((c & 8191) << 13) | 0;
          C = (l + (c >>> 13) | 0) + (li >>> 26) | 0, li &= 67108863, M = Math.imul(bt, P), c = Math.imul(bt, Z), c = c + Math.imul(_t, P) | 0, l = Math.imul(_t, Z), M = M + Math.imul(gt, ot) | 0, c = c + Math.imul(gt, pt) | 0, c = c + Math.imul(Et, ot) | 0, l = l + Math.imul(Et, pt) | 0, M = M + Math.imul(it, lt) | 0, c = c + Math.imul(it, zt) | 0, c = c + Math.imul(ft, lt) | 0, l = l + Math.imul(ft, zt) | 0, M = M + Math.imul(_, Ct) | 0, c = c + Math.imul(_, jt) | 0, c = c + Math.imul(q, Ct) | 0, l = l + Math.imul(q, jt) | 0;
          var di = (C + M | 0) + ((c & 8191) << 13) | 0;
          C = (l + (c >>> 13) | 0) + (di >>> 26) | 0, di &= 67108863, M = Math.imul(mt, P), c = Math.imul(mt, Z), c = c + Math.imul(Tt, P) | 0, l = Math.imul(Tt, Z), M = M + Math.imul(bt, ot) | 0, c = c + Math.imul(bt, pt) | 0, c = c + Math.imul(_t, ot) | 0, l = l + Math.imul(_t, pt) | 0, M = M + Math.imul(gt, lt) | 0, c = c + Math.imul(gt, zt) | 0, c = c + Math.imul(Et, lt) | 0, l = l + Math.imul(Et, zt) | 0, M = M + Math.imul(it, Ct) | 0, c = c + Math.imul(it, jt) | 0, c = c + Math.imul(ft, Ct) | 0, l = l + Math.imul(ft, jt) | 0, M = M + Math.imul(_, Pt) | 0, c = c + Math.imul(_, qt) | 0, c = c + Math.imul(q, Pt) | 0, l = l + Math.imul(q, qt) | 0;
          var pi = (C + M | 0) + ((c & 8191) << 13) | 0;
          C = (l + (c >>> 13) | 0) + (pi >>> 26) | 0, pi &= 67108863, M = Math.imul(vt, P), c = Math.imul(vt, Z), c = c + Math.imul(It, P) | 0, l = Math.imul(It, Z), M = M + Math.imul(mt, ot) | 0, c = c + Math.imul(mt, pt) | 0, c = c + Math.imul(Tt, ot) | 0, l = l + Math.imul(Tt, pt) | 0, M = M + Math.imul(bt, lt) | 0, c = c + Math.imul(bt, zt) | 0, c = c + Math.imul(_t, lt) | 0, l = l + Math.imul(_t, zt) | 0, M = M + Math.imul(gt, Ct) | 0, c = c + Math.imul(gt, jt) | 0, c = c + Math.imul(Et, Ct) | 0, l = l + Math.imul(Et, jt) | 0, M = M + Math.imul(it, Pt) | 0, c = c + Math.imul(it, qt) | 0, c = c + Math.imul(ft, Pt) | 0, l = l + Math.imul(ft, qt) | 0, M = M + Math.imul(_, Kt) | 0, c = c + Math.imul(_, $t) | 0, c = c + Math.imul(q, Kt) | 0, l = l + Math.imul(q, $t) | 0;
          var gi = (C + M | 0) + ((c & 8191) << 13) | 0;
          C = (l + (c >>> 13) | 0) + (gi >>> 26) | 0, gi &= 67108863, M = Math.imul(Mt, P), c = Math.imul(Mt, Z), c = c + Math.imul(Bt, P) | 0, l = Math.imul(Bt, Z), M = M + Math.imul(vt, ot) | 0, c = c + Math.imul(vt, pt) | 0, c = c + Math.imul(It, ot) | 0, l = l + Math.imul(It, pt) | 0, M = M + Math.imul(mt, lt) | 0, c = c + Math.imul(mt, zt) | 0, c = c + Math.imul(Tt, lt) | 0, l = l + Math.imul(Tt, zt) | 0, M = M + Math.imul(bt, Ct) | 0, c = c + Math.imul(bt, jt) | 0, c = c + Math.imul(_t, Ct) | 0, l = l + Math.imul(_t, jt) | 0, M = M + Math.imul(gt, Pt) | 0, c = c + Math.imul(gt, qt) | 0, c = c + Math.imul(Et, Pt) | 0, l = l + Math.imul(Et, qt) | 0, M = M + Math.imul(it, Kt) | 0, c = c + Math.imul(it, $t) | 0, c = c + Math.imul(ft, Kt) | 0, l = l + Math.imul(ft, $t) | 0, M = M + Math.imul(_, Zt) | 0, c = c + Math.imul(_, Ht) | 0, c = c + Math.imul(q, Zt) | 0, l = l + Math.imul(q, Ht) | 0;
          var yi = (C + M | 0) + ((c & 8191) << 13) | 0;
          C = (l + (c >>> 13) | 0) + (yi >>> 26) | 0, yi &= 67108863, M = Math.imul(St, P), c = Math.imul(St, Z), c = c + Math.imul(E, P) | 0, l = Math.imul(E, Z), M = M + Math.imul(Mt, ot) | 0, c = c + Math.imul(Mt, pt) | 0, c = c + Math.imul(Bt, ot) | 0, l = l + Math.imul(Bt, pt) | 0, M = M + Math.imul(vt, lt) | 0, c = c + Math.imul(vt, zt) | 0, c = c + Math.imul(It, lt) | 0, l = l + Math.imul(It, zt) | 0, M = M + Math.imul(mt, Ct) | 0, c = c + Math.imul(mt, jt) | 0, c = c + Math.imul(Tt, Ct) | 0, l = l + Math.imul(Tt, jt) | 0, M = M + Math.imul(bt, Pt) | 0, c = c + Math.imul(bt, qt) | 0, c = c + Math.imul(_t, Pt) | 0, l = l + Math.imul(_t, qt) | 0, M = M + Math.imul(gt, Kt) | 0, c = c + Math.imul(gt, $t) | 0, c = c + Math.imul(Et, Kt) | 0, l = l + Math.imul(Et, $t) | 0, M = M + Math.imul(it, Zt) | 0, c = c + Math.imul(it, Ht) | 0, c = c + Math.imul(ft, Zt) | 0, l = l + Math.imul(ft, Ht) | 0, M = M + Math.imul(_, Wt) | 0, c = c + Math.imul(_, Vt) | 0, c = c + Math.imul(q, Wt) | 0, l = l + Math.imul(q, Vt) | 0;
          var wi = (C + M | 0) + ((c & 8191) << 13) | 0;
          C = (l + (c >>> 13) | 0) + (wi >>> 26) | 0, wi &= 67108863, M = Math.imul(p, P), c = Math.imul(p, Z), c = c + Math.imul(h, P) | 0, l = Math.imul(h, Z), M = M + Math.imul(St, ot) | 0, c = c + Math.imul(St, pt) | 0, c = c + Math.imul(E, ot) | 0, l = l + Math.imul(E, pt) | 0, M = M + Math.imul(Mt, lt) | 0, c = c + Math.imul(Mt, zt) | 0, c = c + Math.imul(Bt, lt) | 0, l = l + Math.imul(Bt, zt) | 0, M = M + Math.imul(vt, Ct) | 0, c = c + Math.imul(vt, jt) | 0, c = c + Math.imul(It, Ct) | 0, l = l + Math.imul(It, jt) | 0, M = M + Math.imul(mt, Pt) | 0, c = c + Math.imul(mt, qt) | 0, c = c + Math.imul(Tt, Pt) | 0, l = l + Math.imul(Tt, qt) | 0, M = M + Math.imul(bt, Kt) | 0, c = c + Math.imul(bt, $t) | 0, c = c + Math.imul(_t, Kt) | 0, l = l + Math.imul(_t, $t) | 0, M = M + Math.imul(gt, Zt) | 0, c = c + Math.imul(gt, Ht) | 0, c = c + Math.imul(Et, Zt) | 0, l = l + Math.imul(Et, Ht) | 0, M = M + Math.imul(it, Wt) | 0, c = c + Math.imul(it, Vt) | 0, c = c + Math.imul(ft, Wt) | 0, l = l + Math.imul(ft, Vt) | 0, M = M + Math.imul(_, Yt) | 0, c = c + Math.imul(_, Gt) | 0, c = c + Math.imul(q, Yt) | 0, l = l + Math.imul(q, Gt) | 0;
          var mi = (C + M | 0) + ((c & 8191) << 13) | 0;
          C = (l + (c >>> 13) | 0) + (mi >>> 26) | 0, mi &= 67108863, M = Math.imul(u, P), c = Math.imul(u, Z), c = c + Math.imul(m, P) | 0, l = Math.imul(m, Z), M = M + Math.imul(p, ot) | 0, c = c + Math.imul(p, pt) | 0, c = c + Math.imul(h, ot) | 0, l = l + Math.imul(h, pt) | 0, M = M + Math.imul(St, lt) | 0, c = c + Math.imul(St, zt) | 0, c = c + Math.imul(E, lt) | 0, l = l + Math.imul(E, zt) | 0, M = M + Math.imul(Mt, Ct) | 0, c = c + Math.imul(Mt, jt) | 0, c = c + Math.imul(Bt, Ct) | 0, l = l + Math.imul(Bt, jt) | 0, M = M + Math.imul(vt, Pt) | 0, c = c + Math.imul(vt, qt) | 0, c = c + Math.imul(It, Pt) | 0, l = l + Math.imul(It, qt) | 0, M = M + Math.imul(mt, Kt) | 0, c = c + Math.imul(mt, $t) | 0, c = c + Math.imul(Tt, Kt) | 0, l = l + Math.imul(Tt, $t) | 0, M = M + Math.imul(bt, Zt) | 0, c = c + Math.imul(bt, Ht) | 0, c = c + Math.imul(_t, Zt) | 0, l = l + Math.imul(_t, Ht) | 0, M = M + Math.imul(gt, Wt) | 0, c = c + Math.imul(gt, Vt) | 0, c = c + Math.imul(Et, Wt) | 0, l = l + Math.imul(Et, Vt) | 0, M = M + Math.imul(it, Yt) | 0, c = c + Math.imul(it, Gt) | 0, c = c + Math.imul(ft, Yt) | 0, l = l + Math.imul(ft, Gt) | 0, M = M + Math.imul(_, Xt) | 0, c = c + Math.imul(_, Qt) | 0, c = c + Math.imul(q, Xt) | 0, l = l + Math.imul(q, Qt) | 0;
          var xi = (C + M | 0) + ((c & 8191) << 13) | 0;
          C = (l + (c >>> 13) | 0) + (xi >>> 26) | 0, xi &= 67108863, M = Math.imul(u, ot), c = Math.imul(u, pt), c = c + Math.imul(m, ot) | 0, l = Math.imul(m, pt), M = M + Math.imul(p, lt) | 0, c = c + Math.imul(p, zt) | 0, c = c + Math.imul(h, lt) | 0, l = l + Math.imul(h, zt) | 0, M = M + Math.imul(St, Ct) | 0, c = c + Math.imul(St, jt) | 0, c = c + Math.imul(E, Ct) | 0, l = l + Math.imul(E, jt) | 0, M = M + Math.imul(Mt, Pt) | 0, c = c + Math.imul(Mt, qt) | 0, c = c + Math.imul(Bt, Pt) | 0, l = l + Math.imul(Bt, qt) | 0, M = M + Math.imul(vt, Kt) | 0, c = c + Math.imul(vt, $t) | 0, c = c + Math.imul(It, Kt) | 0, l = l + Math.imul(It, $t) | 0, M = M + Math.imul(mt, Zt) | 0, c = c + Math.imul(mt, Ht) | 0, c = c + Math.imul(Tt, Zt) | 0, l = l + Math.imul(Tt, Ht) | 0, M = M + Math.imul(bt, Wt) | 0, c = c + Math.imul(bt, Vt) | 0, c = c + Math.imul(_t, Wt) | 0, l = l + Math.imul(_t, Vt) | 0, M = M + Math.imul(gt, Yt) | 0, c = c + Math.imul(gt, Gt) | 0, c = c + Math.imul(Et, Yt) | 0, l = l + Math.imul(Et, Gt) | 0, M = M + Math.imul(it, Xt) | 0, c = c + Math.imul(it, Qt) | 0, c = c + Math.imul(ft, Xt) | 0, l = l + Math.imul(ft, Qt) | 0;
          var bi = (C + M | 0) + ((c & 8191) << 13) | 0;
          C = (l + (c >>> 13) | 0) + (bi >>> 26) | 0, bi &= 67108863, M = Math.imul(u, lt), c = Math.imul(u, zt), c = c + Math.imul(m, lt) | 0, l = Math.imul(m, zt), M = M + Math.imul(p, Ct) | 0, c = c + Math.imul(p, jt) | 0, c = c + Math.imul(h, Ct) | 0, l = l + Math.imul(h, jt) | 0, M = M + Math.imul(St, Pt) | 0, c = c + Math.imul(St, qt) | 0, c = c + Math.imul(E, Pt) | 0, l = l + Math.imul(E, qt) | 0, M = M + Math.imul(Mt, Kt) | 0, c = c + Math.imul(Mt, $t) | 0, c = c + Math.imul(Bt, Kt) | 0, l = l + Math.imul(Bt, $t) | 0, M = M + Math.imul(vt, Zt) | 0, c = c + Math.imul(vt, Ht) | 0, c = c + Math.imul(It, Zt) | 0, l = l + Math.imul(It, Ht) | 0, M = M + Math.imul(mt, Wt) | 0, c = c + Math.imul(mt, Vt) | 0, c = c + Math.imul(Tt, Wt) | 0, l = l + Math.imul(Tt, Vt) | 0, M = M + Math.imul(bt, Yt) | 0, c = c + Math.imul(bt, Gt) | 0, c = c + Math.imul(_t, Yt) | 0, l = l + Math.imul(_t, Gt) | 0, M = M + Math.imul(gt, Xt) | 0, c = c + Math.imul(gt, Qt) | 0, c = c + Math.imul(Et, Xt) | 0, l = l + Math.imul(Et, Qt) | 0;
          var Ei = (C + M | 0) + ((c & 8191) << 13) | 0;
          C = (l + (c >>> 13) | 0) + (Ei >>> 26) | 0, Ei &= 67108863, M = Math.imul(u, Ct), c = Math.imul(u, jt), c = c + Math.imul(m, Ct) | 0, l = Math.imul(m, jt), M = M + Math.imul(p, Pt) | 0, c = c + Math.imul(p, qt) | 0, c = c + Math.imul(h, Pt) | 0, l = l + Math.imul(h, qt) | 0, M = M + Math.imul(St, Kt) | 0, c = c + Math.imul(St, $t) | 0, c = c + Math.imul(E, Kt) | 0, l = l + Math.imul(E, $t) | 0, M = M + Math.imul(Mt, Zt) | 0, c = c + Math.imul(Mt, Ht) | 0, c = c + Math.imul(Bt, Zt) | 0, l = l + Math.imul(Bt, Ht) | 0, M = M + Math.imul(vt, Wt) | 0, c = c + Math.imul(vt, Vt) | 0, c = c + Math.imul(It, Wt) | 0, l = l + Math.imul(It, Vt) | 0, M = M + Math.imul(mt, Yt) | 0, c = c + Math.imul(mt, Gt) | 0, c = c + Math.imul(Tt, Yt) | 0, l = l + Math.imul(Tt, Gt) | 0, M = M + Math.imul(bt, Xt) | 0, c = c + Math.imul(bt, Qt) | 0, c = c + Math.imul(_t, Xt) | 0, l = l + Math.imul(_t, Qt) | 0;
          var vi = (C + M | 0) + ((c & 8191) << 13) | 0;
          C = (l + (c >>> 13) | 0) + (vi >>> 26) | 0, vi &= 67108863, M = Math.imul(u, Pt), c = Math.imul(u, qt), c = c + Math.imul(m, Pt) | 0, l = Math.imul(m, qt), M = M + Math.imul(p, Kt) | 0, c = c + Math.imul(p, $t) | 0, c = c + Math.imul(h, Kt) | 0, l = l + Math.imul(h, $t) | 0, M = M + Math.imul(St, Zt) | 0, c = c + Math.imul(St, Ht) | 0, c = c + Math.imul(E, Zt) | 0, l = l + Math.imul(E, Ht) | 0, M = M + Math.imul(Mt, Wt) | 0, c = c + Math.imul(Mt, Vt) | 0, c = c + Math.imul(Bt, Wt) | 0, l = l + Math.imul(Bt, Vt) | 0, M = M + Math.imul(vt, Yt) | 0, c = c + Math.imul(vt, Gt) | 0, c = c + Math.imul(It, Yt) | 0, l = l + Math.imul(It, Gt) | 0, M = M + Math.imul(mt, Xt) | 0, c = c + Math.imul(mt, Qt) | 0, c = c + Math.imul(Tt, Xt) | 0, l = l + Math.imul(Tt, Qt) | 0;
          var Ii = (C + M | 0) + ((c & 8191) << 13) | 0;
          C = (l + (c >>> 13) | 0) + (Ii >>> 26) | 0, Ii &= 67108863, M = Math.imul(u, Kt), c = Math.imul(u, $t), c = c + Math.imul(m, Kt) | 0, l = Math.imul(m, $t), M = M + Math.imul(p, Zt) | 0, c = c + Math.imul(p, Ht) | 0, c = c + Math.imul(h, Zt) | 0, l = l + Math.imul(h, Ht) | 0, M = M + Math.imul(St, Wt) | 0, c = c + Math.imul(St, Vt) | 0, c = c + Math.imul(E, Wt) | 0, l = l + Math.imul(E, Vt) | 0, M = M + Math.imul(Mt, Yt) | 0, c = c + Math.imul(Mt, Gt) | 0, c = c + Math.imul(Bt, Yt) | 0, l = l + Math.imul(Bt, Gt) | 0, M = M + Math.imul(vt, Xt) | 0, c = c + Math.imul(vt, Qt) | 0, c = c + Math.imul(It, Xt) | 0, l = l + Math.imul(It, Qt) | 0;
          var Mi = (C + M | 0) + ((c & 8191) << 13) | 0;
          C = (l + (c >>> 13) | 0) + (Mi >>> 26) | 0, Mi &= 67108863, M = Math.imul(u, Zt), c = Math.imul(u, Ht), c = c + Math.imul(m, Zt) | 0, l = Math.imul(m, Ht), M = M + Math.imul(p, Wt) | 0, c = c + Math.imul(p, Vt) | 0, c = c + Math.imul(h, Wt) | 0, l = l + Math.imul(h, Vt) | 0, M = M + Math.imul(St, Yt) | 0, c = c + Math.imul(St, Gt) | 0, c = c + Math.imul(E, Yt) | 0, l = l + Math.imul(E, Gt) | 0, M = M + Math.imul(Mt, Xt) | 0, c = c + Math.imul(Mt, Qt) | 0, c = c + Math.imul(Bt, Xt) | 0, l = l + Math.imul(Bt, Qt) | 0;
          var Bi = (C + M | 0) + ((c & 8191) << 13) | 0;
          C = (l + (c >>> 13) | 0) + (Bi >>> 26) | 0, Bi &= 67108863, M = Math.imul(u, Wt), c = Math.imul(u, Vt), c = c + Math.imul(m, Wt) | 0, l = Math.imul(m, Vt), M = M + Math.imul(p, Yt) | 0, c = c + Math.imul(p, Gt) | 0, c = c + Math.imul(h, Yt) | 0, l = l + Math.imul(h, Gt) | 0, M = M + Math.imul(St, Xt) | 0, c = c + Math.imul(St, Qt) | 0, c = c + Math.imul(E, Xt) | 0, l = l + Math.imul(E, Qt) | 0;
          var Ai = (C + M | 0) + ((c & 8191) << 13) | 0;
          C = (l + (c >>> 13) | 0) + (Ai >>> 26) | 0, Ai &= 67108863, M = Math.imul(u, Yt), c = Math.imul(u, Gt), c = c + Math.imul(m, Yt) | 0, l = Math.imul(m, Gt), M = M + Math.imul(p, Xt) | 0, c = c + Math.imul(p, Qt) | 0, c = c + Math.imul(h, Xt) | 0, l = l + Math.imul(h, Qt) | 0;
          var Si = (C + M | 0) + ((c & 8191) << 13) | 0;
          C = (l + (c >>> 13) | 0) + (Si >>> 26) | 0, Si &= 67108863, M = Math.imul(u, Xt), c = Math.imul(u, Qt), c = c + Math.imul(m, Xt) | 0, l = Math.imul(m, Qt);
          var _i = (C + M | 0) + ((c & 8191) << 13) | 0;
          return C = (l + (c >>> 13) | 0) + (_i >>> 26) | 0, _i &= 67108863, O[0] = fi, O[1] = hi, O[2] = li, O[3] = di, O[4] = pi, O[5] = gi, O[6] = yi, O[7] = wi, O[8] = mi, O[9] = xi, O[10] = bi, O[11] = Ei, O[12] = vi, O[13] = Ii, O[14] = Mi, O[15] = Bi, O[16] = Ai, O[17] = Si, O[18] = _i, C !== 0 && (O[19] = C, b.length++), b;
        };
        Math.imul || (G = V);
        function X(v, s, y) {
          y.negative = s.negative ^ v.negative, y.length = v.length + s.length;
          for (var b = 0, B = 0, S = 0; S < y.length - 1; S++) {
            var O = B;
            B = 0;
            for (var C = b & 67108863, M = Math.min(S, s.length - 1), c = Math.max(0, S - v.length + 1); c <= M; c++) {
              var l = S - c,
                I = v.words[l] | 0,
                _ = s.words[c] | 0,
                q = I * _,
                Q = q & 67108863;
              O = O + (q / 67108864 | 0) | 0, Q = Q + C | 0, C = Q & 67108863, O = O + (Q >>> 26) | 0, B += O >>> 26, O &= 67108863;
            }
            y.words[S] = C, b = O, O = B;
          }
          return b !== 0 ? y.words[S] = b : y.length--, y._strip();
        }
        function nt(v, s, y) {
          return X(v, s, y);
        }
        i.prototype.mulTo = function (s, y) {
          var b,
            B = this.length + s.length;
          return this.length === 10 && s.length === 10 ? b = G(this, s, y) : B < 63 ? b = V(this, s, y) : B < 1024 ? b = X(this, s, y) : b = nt(this, s, y), b;
        }, i.prototype.mul = function (s) {
          var y = new i(null);
          return y.words = new Array(this.length + s.length), this.mulTo(s, y);
        }, i.prototype.mulf = function (s) {
          var y = new i(null);
          return y.words = new Array(this.length + s.length), nt(this, s, y);
        }, i.prototype.imul = function (s) {
          return this.clone().mulTo(s, this);
        }, i.prototype.imuln = function (s) {
          var y = s < 0;
          y && (s = -s), n(typeof s == "number"), n(s < 67108864);
          for (var b = 0, B = 0; B < this.length; B++) {
            var S = (this.words[B] | 0) * s,
              O = (S & 67108863) + (b & 67108863);
            b >>= 26, b += S / 67108864 | 0, b += O >>> 26, this.words[B] = O & 67108863;
          }
          return b !== 0 && (this.words[B] = b, this.length++), this.length = s === 0 ? 1 : this.length, y ? this.ineg() : this;
        }, i.prototype.muln = function (s) {
          return this.clone().imuln(s);
        }, i.prototype.sqr = function () {
          return this.mul(this);
        }, i.prototype.isqr = function () {
          return this.imul(this.clone());
        }, i.prototype.pow = function (s) {
          var y = k(s);
          if (y.length === 0) return new i(1);
          for (var b = this, B = 0; B < y.length && y[B] === 0; B++, b = b.sqr());
          if (++B < y.length) for (var S = b.sqr(); B < y.length; B++, S = S.sqr()) y[B] !== 0 && (b = b.mul(S));
          return b;
        }, i.prototype.iushln = function (s) {
          n(typeof s == "number" && s >= 0);
          var y = s % 26,
            b = (s - y) / 26,
            B = 67108863 >>> 26 - y << 26 - y,
            S;
          if (y !== 0) {
            var O = 0;
            for (S = 0; S < this.length; S++) {
              var C = this.words[S] & B,
                M = (this.words[S] | 0) - C << y;
              this.words[S] = M | O, O = C >>> 26 - y;
            }
            O && (this.words[S] = O, this.length++);
          }
          if (b !== 0) {
            for (S = this.length - 1; S >= 0; S--) this.words[S + b] = this.words[S];
            for (S = 0; S < b; S++) this.words[S] = 0;
            this.length += b;
          }
          return this._strip();
        }, i.prototype.ishln = function (s) {
          return n(this.negative === 0), this.iushln(s);
        }, i.prototype.iushrn = function (s, y, b) {
          n(typeof s == "number" && s >= 0);
          var B;
          y ? B = (y - y % 26) / 26 : B = 0;
          var S = s % 26,
            O = Math.min((s - S) / 26, this.length),
            C = 67108863 ^ 67108863 >>> S << S,
            M = b;
          if (B -= O, B = Math.max(0, B), M) {
            for (var c = 0; c < O; c++) M.words[c] = this.words[c];
            M.length = O;
          }
          if (O !== 0) if (this.length > O) for (this.length -= O, c = 0; c < this.length; c++) this.words[c] = this.words[c + O];else this.words[0] = 0, this.length = 1;
          var l = 0;
          for (c = this.length - 1; c >= 0 && (l !== 0 || c >= B); c--) {
            var I = this.words[c] | 0;
            this.words[c] = l << 26 - S | I >>> S, l = I & C;
          }
          return M && l !== 0 && (M.words[M.length++] = l), this.length === 0 && (this.words[0] = 0, this.length = 1), this._strip();
        }, i.prototype.ishrn = function (s, y, b) {
          return n(this.negative === 0), this.iushrn(s, y, b);
        }, i.prototype.shln = function (s) {
          return this.clone().ishln(s);
        }, i.prototype.ushln = function (s) {
          return this.clone().iushln(s);
        }, i.prototype.shrn = function (s) {
          return this.clone().ishrn(s);
        }, i.prototype.ushrn = function (s) {
          return this.clone().iushrn(s);
        }, i.prototype.testn = function (s) {
          n(typeof s == "number" && s >= 0);
          var y = s % 26,
            b = (s - y) / 26,
            B = 1 << y;
          if (this.length <= b) return !1;
          var S = this.words[b];
          return !!(S & B);
        }, i.prototype.imaskn = function (s) {
          n(typeof s == "number" && s >= 0);
          var y = s % 26,
            b = (s - y) / 26;
          if (n(this.negative === 0, "imaskn works only with positive numbers"), this.length <= b) return this;
          if (y !== 0 && b++, this.length = Math.min(b, this.length), y !== 0) {
            var B = 67108863 ^ 67108863 >>> y << y;
            this.words[this.length - 1] &= B;
          }
          return this._strip();
        }, i.prototype.maskn = function (s) {
          return this.clone().imaskn(s);
        }, i.prototype.iaddn = function (s) {
          return n(typeof s == "number"), n(s < 67108864), s < 0 ? this.isubn(-s) : this.negative !== 0 ? this.length === 1 && (this.words[0] | 0) <= s ? (this.words[0] = s - (this.words[0] | 0), this.negative = 0, this) : (this.negative = 0, this.isubn(s), this.negative = 1, this) : this._iaddn(s);
        }, i.prototype._iaddn = function (s) {
          this.words[0] += s;
          for (var y = 0; y < this.length && this.words[y] >= 67108864; y++) this.words[y] -= 67108864, y === this.length - 1 ? this.words[y + 1] = 1 : this.words[y + 1]++;
          return this.length = Math.max(this.length, y + 1), this;
        }, i.prototype.isubn = function (s) {
          if (n(typeof s == "number"), n(s < 67108864), s < 0) return this.iaddn(-s);
          if (this.negative !== 0) return this.negative = 0, this.iaddn(s), this.negative = 1, this;
          if (this.words[0] -= s, this.length === 1 && this.words[0] < 0) this.words[0] = -this.words[0], this.negative = 1;else for (var y = 0; y < this.length && this.words[y] < 0; y++) this.words[y] += 67108864, this.words[y + 1] -= 1;
          return this._strip();
        }, i.prototype.addn = function (s) {
          return this.clone().iaddn(s);
        }, i.prototype.subn = function (s) {
          return this.clone().isubn(s);
        }, i.prototype.iabs = function () {
          return this.negative = 0, this;
        }, i.prototype.abs = function () {
          return this.clone().iabs();
        }, i.prototype._ishlnsubmul = function (s, y, b) {
          var B = s.length + b,
            S;
          this._expand(B);
          var O,
            C = 0;
          for (S = 0; S < s.length; S++) {
            O = (this.words[S + b] | 0) + C;
            var M = (s.words[S] | 0) * y;
            O -= M & 67108863, C = (O >> 26) - (M / 67108864 | 0), this.words[S + b] = O & 67108863;
          }
          for (; S < this.length - b; S++) O = (this.words[S + b] | 0) + C, C = O >> 26, this.words[S + b] = O & 67108863;
          if (C === 0) return this._strip();
          for (n(C === -1), C = 0, S = 0; S < this.length; S++) O = -(this.words[S] | 0) + C, C = O >> 26, this.words[S] = O & 67108863;
          return this.negative = 1, this._strip();
        }, i.prototype._wordDiv = function (s, y) {
          var b = this.length - s.length,
            B = this.clone(),
            S = s,
            O = S.words[S.length - 1] | 0,
            C = this._countBits(O);
          b = 26 - C, b !== 0 && (S = S.ushln(b), B.iushln(b), O = S.words[S.length - 1] | 0);
          var M = B.length - S.length,
            c;
          if (y !== "mod") {
            c = new i(null), c.length = M + 1, c.words = new Array(c.length);
            for (var l = 0; l < c.length; l++) c.words[l] = 0;
          }
          var I = B.clone()._ishlnsubmul(S, 1, M);
          I.negative === 0 && (B = I, c && (c.words[M] = 1));
          for (var _ = M - 1; _ >= 0; _--) {
            var q = (B.words[S.length + _] | 0) * 67108864 + (B.words[S.length + _ - 1] | 0);
            for (q = Math.min(q / O | 0, 67108863), B._ishlnsubmul(S, q, _); B.negative !== 0;) q--, B.negative = 0, B._ishlnsubmul(S, 1, _), B.isZero() || (B.negative ^= 1);
            c && (c.words[_] = q);
          }
          return c && c._strip(), B._strip(), y !== "div" && b !== 0 && B.iushrn(b), {
            div: c || null,
            mod: B
          };
        }, i.prototype.divmod = function (s, y, b) {
          if (n(!s.isZero()), this.isZero()) return {
            div: new i(0),
            mod: new i(0)
          };
          var B, S, O;
          return this.negative !== 0 && s.negative === 0 ? (O = this.neg().divmod(s, y), y !== "mod" && (B = O.div.neg()), y !== "div" && (S = O.mod.neg(), b && S.negative !== 0 && S.iadd(s)), {
            div: B,
            mod: S
          }) : this.negative === 0 && s.negative !== 0 ? (O = this.divmod(s.neg(), y), y !== "mod" && (B = O.div.neg()), {
            div: B,
            mod: O.mod
          }) : (this.negative & s.negative) !== 0 ? (O = this.neg().divmod(s.neg(), y), y !== "div" && (S = O.mod.neg(), b && S.negative !== 0 && S.isub(s)), {
            div: O.div,
            mod: S
          }) : s.length > this.length || this.cmp(s) < 0 ? {
            div: new i(0),
            mod: this
          } : s.length === 1 ? y === "div" ? {
            div: this.divn(s.words[0]),
            mod: null
          } : y === "mod" ? {
            div: null,
            mod: new i(this.modrn(s.words[0]))
          } : {
            div: this.divn(s.words[0]),
            mod: new i(this.modrn(s.words[0]))
          } : this._wordDiv(s, y);
        }, i.prototype.div = function (s) {
          return this.divmod(s, "div", !1).div;
        }, i.prototype.mod = function (s) {
          return this.divmod(s, "mod", !1).mod;
        }, i.prototype.umod = function (s) {
          return this.divmod(s, "mod", !0).mod;
        }, i.prototype.divRound = function (s) {
          var y = this.divmod(s);
          if (y.mod.isZero()) return y.div;
          var b = y.div.negative !== 0 ? y.mod.isub(s) : y.mod,
            B = s.ushrn(1),
            S = s.andln(1),
            O = b.cmp(B);
          return O < 0 || S === 1 && O === 0 ? y.div : y.div.negative !== 0 ? y.div.isubn(1) : y.div.iaddn(1);
        }, i.prototype.modrn = function (s) {
          var y = s < 0;
          y && (s = -s), n(s <= 67108863);
          for (var b = (1 << 26) % s, B = 0, S = this.length - 1; S >= 0; S--) B = (b * B + (this.words[S] | 0)) % s;
          return y ? -B : B;
        }, i.prototype.modn = function (s) {
          return this.modrn(s);
        }, i.prototype.idivn = function (s) {
          var y = s < 0;
          y && (s = -s), n(s <= 67108863);
          for (var b = 0, B = this.length - 1; B >= 0; B--) {
            var S = (this.words[B] | 0) + b * 67108864;
            this.words[B] = S / s | 0, b = S % s;
          }
          return this._strip(), y ? this.ineg() : this;
        }, i.prototype.divn = function (s) {
          return this.clone().idivn(s);
        }, i.prototype.egcd = function (s) {
          n(s.negative === 0), n(!s.isZero());
          var y = this,
            b = s.clone();
          y.negative !== 0 ? y = y.umod(s) : y = y.clone();
          for (var B = new i(1), S = new i(0), O = new i(0), C = new i(1), M = 0; y.isEven() && b.isEven();) y.iushrn(1), b.iushrn(1), ++M;
          for (var c = b.clone(), l = y.clone(); !y.isZero();) {
            for (var I = 0, _ = 1; (y.words[0] & _) === 0 && I < 26; ++I, _ <<= 1);
            if (I > 0) for (y.iushrn(I); I-- > 0;) (B.isOdd() || S.isOdd()) && (B.iadd(c), S.isub(l)), B.iushrn(1), S.iushrn(1);
            for (var q = 0, Q = 1; (b.words[0] & Q) === 0 && q < 26; ++q, Q <<= 1);
            if (q > 0) for (b.iushrn(q); q-- > 0;) (O.isOdd() || C.isOdd()) && (O.iadd(c), C.isub(l)), O.iushrn(1), C.iushrn(1);
            y.cmp(b) >= 0 ? (y.isub(b), B.isub(O), S.isub(C)) : (b.isub(y), O.isub(B), C.isub(S));
          }
          return {
            a: O,
            b: C,
            gcd: b.iushln(M)
          };
        }, i.prototype._invmp = function (s) {
          n(s.negative === 0), n(!s.isZero());
          var y = this,
            b = s.clone();
          y.negative !== 0 ? y = y.umod(s) : y = y.clone();
          for (var B = new i(1), S = new i(0), O = b.clone(); y.cmpn(1) > 0 && b.cmpn(1) > 0;) {
            for (var C = 0, M = 1; (y.words[0] & M) === 0 && C < 26; ++C, M <<= 1);
            if (C > 0) for (y.iushrn(C); C-- > 0;) B.isOdd() && B.iadd(O), B.iushrn(1);
            for (var c = 0, l = 1; (b.words[0] & l) === 0 && c < 26; ++c, l <<= 1);
            if (c > 0) for (b.iushrn(c); c-- > 0;) S.isOdd() && S.iadd(O), S.iushrn(1);
            y.cmp(b) >= 0 ? (y.isub(b), B.isub(S)) : (b.isub(y), S.isub(B));
          }
          var I;
          return y.cmpn(1) === 0 ? I = B : I = S, I.cmpn(0) < 0 && I.iadd(s), I;
        }, i.prototype.gcd = function (s) {
          if (this.isZero()) return s.abs();
          if (s.isZero()) return this.abs();
          var y = this.clone(),
            b = s.clone();
          y.negative = 0, b.negative = 0;
          for (var B = 0; y.isEven() && b.isEven(); B++) y.iushrn(1), b.iushrn(1);
          do {
            for (; y.isEven();) y.iushrn(1);
            for (; b.isEven();) b.iushrn(1);
            var S = y.cmp(b);
            if (S < 0) {
              var O = y;
              y = b, b = O;
            } else if (S === 0 || b.cmpn(1) === 0) break;
            y.isub(b);
          } while (!0);
          return b.iushln(B);
        }, i.prototype.invm = function (s) {
          return this.egcd(s).a.umod(s);
        }, i.prototype.isEven = function () {
          return (this.words[0] & 1) === 0;
        }, i.prototype.isOdd = function () {
          return (this.words[0] & 1) === 1;
        }, i.prototype.andln = function (s) {
          return this.words[0] & s;
        }, i.prototype.bincn = function (s) {
          n(typeof s == "number");
          var y = s % 26,
            b = (s - y) / 26,
            B = 1 << y;
          if (this.length <= b) return this._expand(b + 1), this.words[b] |= B, this;
          for (var S = B, O = b; S !== 0 && O < this.length; O++) {
            var C = this.words[O] | 0;
            C += S, S = C >>> 26, C &= 67108863, this.words[O] = C;
          }
          return S !== 0 && (this.words[O] = S, this.length++), this;
        }, i.prototype.isZero = function () {
          return this.length === 1 && this.words[0] === 0;
        }, i.prototype.cmpn = function (s) {
          var y = s < 0;
          if (this.negative !== 0 && !y) return -1;
          if (this.negative === 0 && y) return 1;
          this._strip();
          var b;
          if (this.length > 1) b = 1;else {
            y && (s = -s), n(s <= 67108863, "Number is too big");
            var B = this.words[0] | 0;
            b = B === s ? 0 : B < s ? -1 : 1;
          }
          return this.negative !== 0 ? -b | 0 : b;
        }, i.prototype.cmp = function (s) {
          if (this.negative !== 0 && s.negative === 0) return -1;
          if (this.negative === 0 && s.negative !== 0) return 1;
          var y = this.ucmp(s);
          return this.negative !== 0 ? -y | 0 : y;
        }, i.prototype.ucmp = function (s) {
          if (this.length > s.length) return 1;
          if (this.length < s.length) return -1;
          for (var y = 0, b = this.length - 1; b >= 0; b--) {
            var B = this.words[b] | 0,
              S = s.words[b] | 0;
            if (B !== S) {
              B < S ? y = -1 : B > S && (y = 1);
              break;
            }
          }
          return y;
        }, i.prototype.gtn = function (s) {
          return this.cmpn(s) === 1;
        }, i.prototype.gt = function (s) {
          return this.cmp(s) === 1;
        }, i.prototype.gten = function (s) {
          return this.cmpn(s) >= 0;
        }, i.prototype.gte = function (s) {
          return this.cmp(s) >= 0;
        }, i.prototype.ltn = function (s) {
          return this.cmpn(s) === -1;
        }, i.prototype.lt = function (s) {
          return this.cmp(s) === -1;
        }, i.prototype.lten = function (s) {
          return this.cmpn(s) <= 0;
        }, i.prototype.lte = function (s) {
          return this.cmp(s) <= 0;
        }, i.prototype.eqn = function (s) {
          return this.cmpn(s) === 0;
        }, i.prototype.eq = function (s) {
          return this.cmp(s) === 0;
        }, i.red = function (s) {
          return new D(s);
        }, i.prototype.toRed = function (s) {
          return n(!this.red, "Already a number in reduction context"), n(this.negative === 0, "red works only with positives"), s.convertTo(this)._forceRed(s);
        }, i.prototype.fromRed = function () {
          return n(this.red, "fromRed works only with numbers in reduction context"), this.red.convertFrom(this);
        }, i.prototype._forceRed = function (s) {
          return this.red = s, this;
        }, i.prototype.forceRed = function (s) {
          return n(!this.red, "Already a number in reduction context"), this._forceRed(s);
        }, i.prototype.redAdd = function (s) {
          return n(this.red, "redAdd works only with red numbers"), this.red.add(this, s);
        }, i.prototype.redIAdd = function (s) {
          return n(this.red, "redIAdd works only with red numbers"), this.red.iadd(this, s);
        }, i.prototype.redSub = function (s) {
          return n(this.red, "redSub works only with red numbers"), this.red.sub(this, s);
        }, i.prototype.redISub = function (s) {
          return n(this.red, "redISub works only with red numbers"), this.red.isub(this, s);
        }, i.prototype.redShl = function (s) {
          return n(this.red, "redShl works only with red numbers"), this.red.shl(this, s);
        }, i.prototype.redMul = function (s) {
          return n(this.red, "redMul works only with red numbers"), this.red._verify2(this, s), this.red.mul(this, s);
        }, i.prototype.redIMul = function (s) {
          return n(this.red, "redMul works only with red numbers"), this.red._verify2(this, s), this.red.imul(this, s);
        }, i.prototype.redSqr = function () {
          return n(this.red, "redSqr works only with red numbers"), this.red._verify1(this), this.red.sqr(this);
        }, i.prototype.redISqr = function () {
          return n(this.red, "redISqr works only with red numbers"), this.red._verify1(this), this.red.isqr(this);
        }, i.prototype.redSqrt = function () {
          return n(this.red, "redSqrt works only with red numbers"), this.red._verify1(this), this.red.sqrt(this);
        }, i.prototype.redInvm = function () {
          return n(this.red, "redInvm works only with red numbers"), this.red._verify1(this), this.red.invm(this);
        }, i.prototype.redNeg = function () {
          return n(this.red, "redNeg works only with red numbers"), this.red._verify1(this), this.red.neg(this);
        }, i.prototype.redPow = function (s) {
          return n(this.red && !s.red, "redPow(normalNum)"), this.red._verify1(this), this.red.pow(this, s);
        };
        var Y = {
          k256: null,
          p224: null,
          p192: null,
          p25519: null
        };
        function tt(v, s) {
          this.name = v, this.p = new i(s, 16), this.n = this.p.bitLength(), this.k = new i(1).iushln(this.n).isub(this.p), this.tmp = this._tmp();
        }
        tt.prototype._tmp = function () {
          var s = new i(null);
          return s.words = new Array(Math.ceil(this.n / 13)), s;
        }, tt.prototype.ireduce = function (s) {
          var y = s,
            b;
          do this.split(y, this.tmp), y = this.imulK(y), y = y.iadd(this.tmp), b = y.bitLength(); while (b > this.n);
          var B = b < this.n ? -1 : y.ucmp(this.p);
          return B === 0 ? (y.words[0] = 0, y.length = 1) : B > 0 ? y.isub(this.p) : y.strip !== void 0 ? y.strip() : y._strip(), y;
        }, tt.prototype.split = function (s, y) {
          s.iushrn(this.n, 0, y);
        }, tt.prototype.imulK = function (s) {
          return s.imul(this.k);
        };
        function st() {
          tt.call(this, "k256", "ffffffff ffffffff ffffffff ffffffff ffffffff ffffffff fffffffe fffffc2f");
        }
        a(st, tt), st.prototype.split = function (s, y) {
          for (var b = 4194303, B = Math.min(s.length, 9), S = 0; S < B; S++) y.words[S] = s.words[S];
          if (y.length = B, s.length <= 9) {
            s.words[0] = 0, s.length = 1;
            return;
          }
          var O = s.words[9];
          for (y.words[y.length++] = O & b, S = 10; S < s.length; S++) {
            var C = s.words[S] | 0;
            s.words[S - 10] = (C & b) << 4 | O >>> 22, O = C;
          }
          O >>>= 22, s.words[S - 10] = O, O === 0 && s.length > 10 ? s.length -= 10 : s.length -= 9;
        }, st.prototype.imulK = function (s) {
          s.words[s.length] = 0, s.words[s.length + 1] = 0, s.length += 2;
          for (var y = 0, b = 0; b < s.length; b++) {
            var B = s.words[b] | 0;
            y += B * 977, s.words[b] = y & 67108863, y = B * 64 + (y / 67108864 | 0);
          }
          return s.words[s.length - 1] === 0 && (s.length--, s.words[s.length - 1] === 0 && s.length--), s;
        };
        function et() {
          tt.call(this, "p224", "ffffffff ffffffff ffffffff ffffffff 00000000 00000000 00000001");
        }
        a(et, tt);
        function F() {
          tt.call(this, "p192", "ffffffff ffffffff ffffffff fffffffe ffffffff ffffffff");
        }
        a(F, tt);
        function U() {
          tt.call(this, "25519", "7fffffffffffffff ffffffffffffffff ffffffffffffffff ffffffffffffffed");
        }
        a(U, tt), U.prototype.imulK = function (s) {
          for (var y = 0, b = 0; b < s.length; b++) {
            var B = (s.words[b] | 0) * 19 + y,
              S = B & 67108863;
            B >>>= 26, s.words[b] = S, y = B;
          }
          return y !== 0 && (s.words[s.length++] = y), s;
        }, i._prime = function (s) {
          if (Y[s]) return Y[s];
          var y;
          if (s === "k256") y = new st();else if (s === "p224") y = new et();else if (s === "p192") y = new F();else if (s === "p25519") y = new U();else throw new Error("Unknown prime " + s);
          return Y[s] = y, y;
        };
        function D(v) {
          if (typeof v == "string") {
            var s = i._prime(v);
            this.m = s.p, this.prime = s;
          } else n(v.gtn(1), "modulus must be greater than 1"), this.m = v, this.prime = null;
        }
        D.prototype._verify1 = function (s) {
          n(s.negative === 0, "red works only with positives"), n(s.red, "red works only with red numbers");
        }, D.prototype._verify2 = function (s, y) {
          n((s.negative | y.negative) === 0, "red works only with positives"), n(s.red && s.red === y.red, "red works only with red numbers");
        }, D.prototype.imod = function (s) {
          return this.prime ? this.prime.ireduce(s)._forceRed(this) : (w(s, s.umod(this.m)._forceRed(this)), s);
        }, D.prototype.neg = function (s) {
          return s.isZero() ? s.clone() : this.m.sub(s)._forceRed(this);
        }, D.prototype.add = function (s, y) {
          this._verify2(s, y);
          var b = s.add(y);
          return b.cmp(this.m) >= 0 && b.isub(this.m), b._forceRed(this);
        }, D.prototype.iadd = function (s, y) {
          this._verify2(s, y);
          var b = s.iadd(y);
          return b.cmp(this.m) >= 0 && b.isub(this.m), b;
        }, D.prototype.sub = function (s, y) {
          this._verify2(s, y);
          var b = s.sub(y);
          return b.cmpn(0) < 0 && b.iadd(this.m), b._forceRed(this);
        }, D.prototype.isub = function (s, y) {
          this._verify2(s, y);
          var b = s.isub(y);
          return b.cmpn(0) < 0 && b.iadd(this.m), b;
        }, D.prototype.shl = function (s, y) {
          return this._verify1(s), this.imod(s.ushln(y));
        }, D.prototype.imul = function (s, y) {
          return this._verify2(s, y), this.imod(s.imul(y));
        }, D.prototype.mul = function (s, y) {
          return this._verify2(s, y), this.imod(s.mul(y));
        }, D.prototype.isqr = function (s) {
          return this.imul(s, s.clone());
        }, D.prototype.sqr = function (s) {
          return this.mul(s, s);
        }, D.prototype.sqrt = function (s) {
          if (s.isZero()) return s.clone();
          var y = this.m.andln(3);
          if (n(y % 2 === 1), y === 3) {
            var b = this.m.add(new i(1)).iushrn(2);
            return this.pow(s, b);
          }
          for (var B = this.m.subn(1), S = 0; !B.isZero() && B.andln(1) === 0;) S++, B.iushrn(1);
          n(!B.isZero());
          var O = new i(1).toRed(this),
            C = O.redNeg(),
            M = this.m.subn(1).iushrn(1),
            c = this.m.bitLength();
          for (c = new i(2 * c * c).toRed(this); this.pow(c, M).cmp(C) !== 0;) c.redIAdd(C);
          for (var l = this.pow(c, B), I = this.pow(s, B.addn(1).iushrn(1)), _ = this.pow(s, B), q = S; _.cmp(O) !== 0;) {
            for (var Q = _, it = 0; Q.cmp(O) !== 0; it++) Q = Q.redSqr();
            n(it < q);
            var ft = this.pow(l, new i(1).iushln(q - it - 1));
            I = I.redMul(ft), l = ft.redSqr(), _ = _.redMul(l), q = it;
          }
          return I;
        }, D.prototype.invm = function (s) {
          var y = s._invmp(this.m);
          return y.negative !== 0 ? (y.negative = 0, this.imod(y).redNeg()) : this.imod(y);
        }, D.prototype.pow = function (s, y) {
          if (y.isZero()) return new i(1).toRed(this);
          if (y.cmpn(1) === 0) return s.clone();
          var b = 4,
            B = new Array(1 << b);
          B[0] = new i(1).toRed(this), B[1] = s;
          for (var S = 2; S < B.length; S++) B[S] = this.mul(B[S - 1], s);
          var O = B[0],
            C = 0,
            M = 0,
            c = y.bitLength() % 26;
          for (c === 0 && (c = 26), S = y.length - 1; S >= 0; S--) {
            for (var l = y.words[S], I = c - 1; I >= 0; I--) {
              var _ = l >> I & 1;
              if (O !== B[0] && (O = this.sqr(O)), _ === 0 && C === 0) {
                M = 0;
                continue;
              }
              C <<= 1, C |= _, M++, !(M !== b && (S !== 0 || I !== 0)) && (O = this.mul(O, B[C]), M = 0, C = 0);
            }
            c = 26;
          }
          return O;
        }, D.prototype.convertTo = function (s) {
          var y = s.umod(this.m);
          return y === s ? y.clone() : y;
        }, D.prototype.convertFrom = function (s) {
          var y = s.clone();
          return y.red = null, y;
        }, i.mont = function (s) {
          return new j(s);
        };
        function j(v) {
          D.call(this, v), this.shift = this.m.bitLength(), this.shift % 26 !== 0 && (this.shift += 26 - this.shift % 26), this.r = new i(1).iushln(this.shift), this.r2 = this.imod(this.r.sqr()), this.rinv = this.r._invmp(this.m), this.minv = this.rinv.mul(this.r).isubn(1).div(this.m), this.minv = this.minv.umod(this.r), this.minv = this.r.sub(this.minv);
        }
        a(j, D), j.prototype.convertTo = function (s) {
          return this.imod(s.ushln(this.shift));
        }, j.prototype.convertFrom = function (s) {
          var y = this.imod(s.mul(this.rinv));
          return y.red = null, y;
        }, j.prototype.imul = function (s, y) {
          if (s.isZero() || y.isZero()) return s.words[0] = 0, s.length = 1, s;
          var b = s.imul(y),
            B = b.maskn(this.shift).mul(this.minv).imaskn(this.shift).mul(this.m),
            S = b.isub(B).iushrn(this.shift),
            O = S;
          return S.cmp(this.m) >= 0 ? O = S.isub(this.m) : S.cmpn(0) < 0 && (O = S.iadd(this.m)), O._forceRed(this);
        }, j.prototype.mul = function (s, y) {
          if (s.isZero() || y.isZero()) return new i(0)._forceRed(this);
          var b = s.mul(y),
            B = b.maskn(this.shift).mul(this.minv).imaskn(this.shift).mul(this.m),
            S = b.isub(B).iushrn(this.shift),
            O = S;
          return S.cmp(this.m) >= 0 ? O = S.isub(this.m) : S.cmpn(0) < 0 && (O = S.iadd(this.m)), O._forceRed(this);
        }, j.prototype.invm = function (s) {
          var y = this.imod(s._invmp(this.m).mul(this.r2));
          return y._forceRed(this);
        };
      })(t, vu);
    }(jr)), jr.exports;
  }
  var Iu = Uo();
  const Fo = So(Iu);
  var Pr = {
    exports: {}
  }; /*! safe-buffer. MIT License. Feross Aboukhadijeh <https://feross.org/opensource> */
  var Do;
  function Mu() {
    return Do || (Do = 1, function (t, e) {
      var r = kn(),
        n = r.Buffer;
      function a(f, g) {
        for (var x in f) g[x] = f[x];
      }
      n.from && n.alloc && n.allocUnsafe && n.allocUnsafeSlow ? t.exports = r : (a(r, e), e.Buffer = i);
      function i(f, g, x) {
        return n(f, g, x);
      }
      i.prototype = Object.create(n.prototype), a(n, i), i.from = function (f, g, x) {
        if (typeof f == "number") throw new TypeError("Argument must not be a number");
        return n(f, g, x);
      }, i.alloc = function (f, g, x) {
        if (typeof f != "number") throw new TypeError("Argument must be a number");
        var A = n(f);
        return g !== void 0 ? typeof x == "string" ? A.fill(g, x) : A.fill(g) : A.fill(0), A;
      }, i.allocUnsafe = function (f) {
        if (typeof f != "number") throw new TypeError("Argument must be a number");
        return n(f);
      }, i.allocUnsafeSlow = function (f) {
        if (typeof f != "number") throw new TypeError("Argument must be a number");
        return r.SlowBuffer(f);
      };
    }(Pr, Pr.exports)), Pr.exports;
  }
  var Ln, Oo;
  function Bu() {
    if (Oo) return Ln;
    Oo = 1;
    var t = Mu().Buffer;
    function e(r) {
      if (r.length >= 255) throw new TypeError("Alphabet too long");
      for (var n = new Uint8Array(256), a = 0; a < n.length; a++) n[a] = 255;
      for (var i = 0; i < r.length; i++) {
        var f = r.charAt(i),
          g = f.charCodeAt(0);
        if (n[g] !== 255) throw new TypeError(f + " is ambiguous");
        n[g] = i;
      }
      var x = r.length,
        A = r.charAt(0),
        w = Math.log(x) / Math.log(256),
        N = Math.log(256) / Math.log(x);
      function K(z) {
        if ((Array.isArray(z) || z instanceof Uint8Array) && (z = t.from(z)), !t.isBuffer(z)) throw new TypeError("Expected Buffer");
        if (z.length === 0) return "";
        for (var k = 0, V = 0, G = 0, X = z.length; G !== X && z[G] === 0;) G++, k++;
        for (var nt = (X - G) * N + 1 >>> 0, Y = new Uint8Array(nt); G !== X;) {
          for (var tt = z[G], st = 0, et = nt - 1; (tt !== 0 || st < V) && et !== -1; et--, st++) tt += 256 * Y[et] >>> 0, Y[et] = tt % x >>> 0, tt = tt / x >>> 0;
          if (tt !== 0) throw new Error("Non-zero carry");
          V = st, G++;
        }
        for (var F = nt - V; F !== nt && Y[F] === 0;) F++;
        for (var U = A.repeat(k); F < nt; ++F) U += r.charAt(Y[F]);
        return U;
      }
      function T(z) {
        if (typeof z != "string") throw new TypeError("Expected String");
        if (z.length === 0) return t.alloc(0);
        for (var k = 0, V = 0, G = 0; z[k] === A;) V++, k++;
        for (var X = (z.length - k) * w + 1 >>> 0, nt = new Uint8Array(X); k < z.length;) {
          var Y = z.charCodeAt(k);
          if (Y > 255) return;
          var tt = n[Y];
          if (tt === 255) return;
          for (var st = 0, et = X - 1; (tt !== 0 || st < G) && et !== -1; et--, st++) tt += x * nt[et] >>> 0, nt[et] = tt % 256 >>> 0, tt = tt / 256 >>> 0;
          if (tt !== 0) throw new Error("Non-zero carry");
          G = st, k++;
        }
        for (var F = X - G; F !== X && nt[F] === 0;) F++;
        var U = t.allocUnsafe(V + (X - F));
        U.fill(0, 0, V);
        for (var D = V; F !== X;) U[D++] = nt[F++];
        return U;
      }
      function $(z) {
        var k = T(z);
        if (k) return k;
        throw new Error("Non-base" + x + " character");
      }
      return {
        encode: K,
        decodeUnsafe: T,
        decode: $
      };
    }
    return Ln = e, Ln;
  }
  var Rn, zo;
  function Co() {
    if (zo) return Rn;
    zo = 1;
    var t = Bu(),
      e = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
    return Rn = t(e), Rn;
  }
  var Au = Co();
  const ue = So(Au),
    jo = io;
  var Po = {},
    qr = {};
  qr.byteLength = Nu, qr.toByteArray = ku, qr.fromByteArray = Uu;
  for (var Ae = [], we = [], Su = typeof Uint8Array < "u" ? Uint8Array : Array, Un = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/", rr = 0, _u = Un.length; rr < _u; ++rr) Ae[rr] = Un[rr], we[Un.charCodeAt(rr)] = rr;
  we[45] = 62, we[95] = 63;
  function qo(t) {
    var e = t.length;
    if (e % 4 > 0) throw new Error("Invalid string. Length must be a multiple of 4");
    var r = t.indexOf("=");
    r === -1 && (r = e);
    var n = r === e ? 0 : 4 - r % 4;
    return [r, n];
  }
  function Nu(t) {
    var e = qo(t),
      r = e[0],
      n = e[1];
    return (r + n) * 3 / 4 - n;
  }
  function Tu(t, e, r) {
    return (e + r) * 3 / 4 - r;
  }
  function ku(t) {
    var e,
      r = qo(t),
      n = r[0],
      a = r[1],
      i = new Su(Tu(t, n, a)),
      f = 0,
      g = a > 0 ? n - 4 : n,
      x;
    for (x = 0; x < g; x += 4) e = we[t.charCodeAt(x)] << 18 | we[t.charCodeAt(x + 1)] << 12 | we[t.charCodeAt(x + 2)] << 6 | we[t.charCodeAt(x + 3)], i[f++] = e >> 16 & 255, i[f++] = e >> 8 & 255, i[f++] = e & 255;
    return a === 2 && (e = we[t.charCodeAt(x)] << 2 | we[t.charCodeAt(x + 1)] >> 4, i[f++] = e & 255), a === 1 && (e = we[t.charCodeAt(x)] << 10 | we[t.charCodeAt(x + 1)] << 4 | we[t.charCodeAt(x + 2)] >> 2, i[f++] = e >> 8 & 255, i[f++] = e & 255), i;
  }
  function Lu(t) {
    return Ae[t >> 18 & 63] + Ae[t >> 12 & 63] + Ae[t >> 6 & 63] + Ae[t & 63];
  }
  function Ru(t, e, r) {
    for (var n, a = [], i = e; i < r; i += 3) n = (t[i] << 16 & 16711680) + (t[i + 1] << 8 & 65280) + (t[i + 2] & 255), a.push(Lu(n));
    return a.join("");
  }
  function Uu(t) {
    for (var e, r = t.length, n = r % 3, a = [], i = 16383, f = 0, g = r - n; f < g; f += i) a.push(Ru(t, f, f + i > g ? g : f + i));
    return n === 1 ? (e = t[r - 1], a.push(Ae[e >> 2] + Ae[e << 4 & 63] + "==")) : n === 2 && (e = (t[r - 2] << 8) + t[r - 1], a.push(Ae[e >> 10] + Ae[e >> 4 & 63] + Ae[e << 2 & 63] + "=")), a.join("");
  }
  var Fn = {}; /*! ieee754. BSD-3-Clause License. Feross Aboukhadijeh <https://feross.org/opensource> */
  Fn.read = function (t, e, r, n, a) {
    var i,
      f,
      g = a * 8 - n - 1,
      x = (1 << g) - 1,
      A = x >> 1,
      w = -7,
      N = r ? a - 1 : 0,
      K = r ? -1 : 1,
      T = t[e + N];
    for (N += K, i = T & (1 << -w) - 1, T >>= -w, w += g; w > 0; i = i * 256 + t[e + N], N += K, w -= 8);
    for (f = i & (1 << -w) - 1, i >>= -w, w += n; w > 0; f = f * 256 + t[e + N], N += K, w -= 8);
    if (i === 0) i = 1 - A;else {
      if (i === x) return f ? NaN : (T ? -1 : 1) * (1 / 0);
      f = f + Math.pow(2, n), i = i - A;
    }
    return (T ? -1 : 1) * f * Math.pow(2, i - n);
  }, Fn.write = function (t, e, r, n, a, i) {
    var f,
      g,
      x,
      A = i * 8 - a - 1,
      w = (1 << A) - 1,
      N = w >> 1,
      K = a === 23 ? Math.pow(2, -24) - Math.pow(2, -77) : 0,
      T = n ? 0 : i - 1,
      $ = n ? 1 : -1,
      z = e < 0 || e === 0 && 1 / e < 0 ? 1 : 0;
    for (e = Math.abs(e), isNaN(e) || e === 1 / 0 ? (g = isNaN(e) ? 1 : 0, f = w) : (f = Math.floor(Math.log(e) / Math.LN2), e * (x = Math.pow(2, -f)) < 1 && (f--, x *= 2), f + N >= 1 ? e += K / x : e += K * Math.pow(2, 1 - N), e * x >= 2 && (f++, x /= 2), f + N >= w ? (g = 0, f = w) : f + N >= 1 ? (g = (e * x - 1) * Math.pow(2, a), f = f + N) : (g = e * Math.pow(2, N - 1) * Math.pow(2, a), f = 0)); a >= 8; t[r + T] = g & 255, T += $, g /= 256, a -= 8);
    for (f = f << a | g, A += a; A > 0; t[r + T] = f & 255, T += $, f /= 256, A -= 8);
    t[r + T - $] |= z * 128;
  }; /*!
     * The buffer module from node.js, for the browser.
     *
     * @author   Feross Aboukhadijeh <https://feross.org>
     * @license  MIT
     */
  (function (t) {
    const e = qr,
      r = Fn,
      n = typeof Symbol == "function" && typeof Symbol.for == "function" ? Symbol.for("nodejs.util.inspect.custom") : null;
    t.Buffer = w, t.SlowBuffer = Y, t.INSPECT_MAX_BYTES = 50;
    const a = 2147483647;
    t.kMaxLength = a;
    const {
      Uint8Array: i,
      ArrayBuffer: f,
      SharedArrayBuffer: g
    } = globalThis;
    w.TYPED_ARRAY_SUPPORT = x(), !w.TYPED_ARRAY_SUPPORT && typeof console < "u" && typeof console.error == "function" && console.error("This browser lacks typed array (Uint8Array) support which is required by `buffer` v5.x. Use `buffer` v4.x if you require old browser support.");
    function x() {
      try {
        const h = new i(1),
          o = {
            foo: function () {
              return 42;
            }
          };
        return Object.setPrototypeOf(o, i.prototype), Object.setPrototypeOf(h, o), h.foo() === 42;
      } catch {
        return !1;
      }
    }
    Object.defineProperty(w.prototype, "parent", {
      enumerable: !0,
      get: function () {
        if (w.isBuffer(this)) return this.buffer;
      }
    }), Object.defineProperty(w.prototype, "offset", {
      enumerable: !0,
      get: function () {
        if (w.isBuffer(this)) return this.byteOffset;
      }
    });
    function A(h) {
      if (h > a) throw new RangeError('The value "' + h + '" is invalid for option "size"');
      const o = new i(h);
      return Object.setPrototypeOf(o, w.prototype), o;
    }
    function w(h, o, u) {
      if (typeof h == "number") {
        if (typeof o == "string") throw new TypeError('The "string" argument must be of type string. Received type number');
        return $(h);
      }
      return N(h, o, u);
    }
    w.poolSize = 8192;
    function N(h, o, u) {
      if (typeof h == "string") return z(h, o);
      if (f.isView(h)) return V(h);
      if (h == null) throw new TypeError("The first argument must be one of type string, Buffer, ArrayBuffer, Array, or Array-like Object. Received type " + typeof h);
      if (Ut(h, f) || h && Ut(h.buffer, f) || typeof g < "u" && (Ut(h, g) || h && Ut(h.buffer, g))) return G(h, o, u);
      if (typeof h == "number") throw new TypeError('The "value" argument must not be of type number. Received type number');
      const m = h.valueOf && h.valueOf();
      if (m != null && m !== h) return w.from(m, o, u);
      const L = X(h);
      if (L) return L;
      if (typeof Symbol < "u" && Symbol.toPrimitive != null && typeof h[Symbol.toPrimitive] == "function") return w.from(h[Symbol.toPrimitive]("string"), o, u);
      throw new TypeError("The first argument must be one of type string, Buffer, ArrayBuffer, Array, or Array-like Object. Received type " + typeof h);
    }
    w.from = function (h, o, u) {
      return N(h, o, u);
    }, Object.setPrototypeOf(w.prototype, i.prototype), Object.setPrototypeOf(w, i);
    function K(h) {
      if (typeof h != "number") throw new TypeError('"size" argument must be of type number');
      if (h < 0) throw new RangeError('The value "' + h + '" is invalid for option "size"');
    }
    function T(h, o, u) {
      return K(h), h <= 0 ? A(h) : o !== void 0 ? typeof u == "string" ? A(h).fill(o, u) : A(h).fill(o) : A(h);
    }
    w.alloc = function (h, o, u) {
      return T(h, o, u);
    };
    function $(h) {
      return K(h), A(h < 0 ? 0 : nt(h) | 0);
    }
    w.allocUnsafe = function (h) {
      return $(h);
    }, w.allocUnsafeSlow = function (h) {
      return $(h);
    };
    function z(h, o) {
      if ((typeof o != "string" || o === "") && (o = "utf8"), !w.isEncoding(o)) throw new TypeError("Unknown encoding: " + o);
      const u = tt(h, o) | 0;
      let m = A(u);
      const L = m.write(h, o);
      return L !== u && (m = m.slice(0, L)), m;
    }
    function k(h) {
      const o = h.length < 0 ? 0 : nt(h.length) | 0,
        u = A(o);
      for (let m = 0; m < o; m += 1) u[m] = h[m] & 255;
      return u;
    }
    function V(h) {
      if (Ut(h, i)) {
        const o = new i(h);
        return G(o.buffer, o.byteOffset, o.byteLength);
      }
      return k(h);
    }
    function G(h, o, u) {
      if (o < 0 || h.byteLength < o) throw new RangeError('"offset" is outside of buffer bounds');
      if (h.byteLength < o + (u || 0)) throw new RangeError('"length" is outside of buffer bounds');
      let m;
      return o === void 0 && u === void 0 ? m = new i(h) : u === void 0 ? m = new i(h, o) : m = new i(h, o, u), Object.setPrototypeOf(m, w.prototype), m;
    }
    function X(h) {
      if (w.isBuffer(h)) {
        const o = nt(h.length) | 0,
          u = A(o);
        return u.length === 0 || h.copy(u, 0, 0, o), u;
      }
      if (h.length !== void 0) return typeof h.length != "number" || St(h.length) ? A(0) : k(h);
      if (h.type === "Buffer" && Array.isArray(h.data)) return k(h.data);
    }
    function nt(h) {
      if (h >= a) throw new RangeError("Attempt to allocate Buffer larger than maximum size: 0x" + a.toString(16) + " bytes");
      return h | 0;
    }
    function Y(h) {
      return +h != h && (h = 0), w.alloc(+h);
    }
    w.isBuffer = function (o) {
      return o != null && o._isBuffer === !0 && o !== w.prototype;
    }, w.compare = function (o, u) {
      if (Ut(o, i) && (o = w.from(o, o.offset, o.byteLength)), Ut(u, i) && (u = w.from(u, u.offset, u.byteLength)), !w.isBuffer(o) || !w.isBuffer(u)) throw new TypeError('The "buf1", "buf2" arguments must be one of type Buffer or Uint8Array');
      if (o === u) return 0;
      let m = o.length,
        L = u.length;
      for (let P = 0, Z = Math.min(m, L); P < Z; ++P) if (o[P] !== u[P]) {
        m = o[P], L = u[P];
        break;
      }
      return m < L ? -1 : L < m ? 1 : 0;
    }, w.isEncoding = function (o) {
      switch (String(o).toLowerCase()) {
        case "hex":
        case "utf8":
        case "utf-8":
        case "ascii":
        case "latin1":
        case "binary":
        case "base64":
        case "ucs2":
        case "ucs-2":
        case "utf16le":
        case "utf-16le":
          return !0;
        default:
          return !1;
      }
    }, w.concat = function (o, u) {
      if (!Array.isArray(o)) throw new TypeError('"list" argument must be an Array of Buffers');
      if (o.length === 0) return w.alloc(0);
      let m;
      if (u === void 0) for (u = 0, m = 0; m < o.length; ++m) u += o[m].length;
      const L = w.allocUnsafe(u);
      let P = 0;
      for (m = 0; m < o.length; ++m) {
        let Z = o[m];
        if (Ut(Z, i)) P + Z.length > L.length ? (w.isBuffer(Z) || (Z = w.from(Z)), Z.copy(L, P)) : i.prototype.set.call(L, Z, P);else if (w.isBuffer(Z)) Z.copy(L, P);else throw new TypeError('"list" argument must be an Array of Buffers');
        P += Z.length;
      }
      return L;
    };
    function tt(h, o) {
      if (w.isBuffer(h)) return h.length;
      if (f.isView(h) || Ut(h, f)) return h.byteLength;
      if (typeof h != "string") throw new TypeError('The "string" argument must be one of type string, Buffer, or ArrayBuffer. Received type ' + typeof h);
      const u = h.length,
        m = arguments.length > 2 && arguments[2] === !0;
      if (!m && u === 0) return 0;
      let L = !1;
      for (;;) switch (o) {
        case "ascii":
        case "latin1":
        case "binary":
          return u;
        case "utf8":
        case "utf-8":
          return vt(h).length;
        case "ucs2":
        case "ucs-2":
        case "utf16le":
        case "utf-16le":
          return u * 2;
        case "hex":
          return u >>> 1;
        case "base64":
          return Mt(h).length;
        default:
          if (L) return m ? -1 : vt(h).length;
          o = ("" + o).toLowerCase(), L = !0;
      }
    }
    w.byteLength = tt;
    function st(h, o, u) {
      let m = !1;
      if ((o === void 0 || o < 0) && (o = 0), o > this.length || ((u === void 0 || u > this.length) && (u = this.length), u <= 0) || (u >>>= 0, o >>>= 0, u <= o)) return "";
      for (h || (h = "utf8");;) switch (h) {
        case "hex":
          return c(this, o, u);
        case "utf8":
        case "utf-8":
          return B(this, o, u);
        case "ascii":
          return C(this, o, u);
        case "latin1":
        case "binary":
          return M(this, o, u);
        case "base64":
          return b(this, o, u);
        case "ucs2":
        case "ucs-2":
        case "utf16le":
        case "utf-16le":
          return l(this, o, u);
        default:
          if (m) throw new TypeError("Unknown encoding: " + h);
          h = (h + "").toLowerCase(), m = !0;
      }
    }
    w.prototype._isBuffer = !0;
    function et(h, o, u) {
      const m = h[o];
      h[o] = h[u], h[u] = m;
    }
    w.prototype.swap16 = function () {
      const o = this.length;
      if (o % 2 !== 0) throw new RangeError("Buffer size must be a multiple of 16-bits");
      for (let u = 0; u < o; u += 2) et(this, u, u + 1);
      return this;
    }, w.prototype.swap32 = function () {
      const o = this.length;
      if (o % 4 !== 0) throw new RangeError("Buffer size must be a multiple of 32-bits");
      for (let u = 0; u < o; u += 4) et(this, u, u + 3), et(this, u + 1, u + 2);
      return this;
    }, w.prototype.swap64 = function () {
      const o = this.length;
      if (o % 8 !== 0) throw new RangeError("Buffer size must be a multiple of 64-bits");
      for (let u = 0; u < o; u += 8) et(this, u, u + 7), et(this, u + 1, u + 6), et(this, u + 2, u + 5), et(this, u + 3, u + 4);
      return this;
    }, w.prototype.toString = function () {
      const o = this.length;
      return o === 0 ? "" : arguments.length === 0 ? B(this, 0, o) : st.apply(this, arguments);
    }, w.prototype.toLocaleString = w.prototype.toString, w.prototype.equals = function (o) {
      if (!w.isBuffer(o)) throw new TypeError("Argument must be a Buffer");
      return this === o ? !0 : w.compare(this, o) === 0;
    }, w.prototype.inspect = function () {
      let o = "";
      const u = t.INSPECT_MAX_BYTES;
      return o = this.toString("hex", 0, u).replace(/(.{2})/g, "$1 ").trim(), this.length > u && (o += " ... "), "<Buffer " + o + ">";
    }, n && (w.prototype[n] = w.prototype.inspect), w.prototype.compare = function (o, u, m, L, P) {
      if (Ut(o, i) && (o = w.from(o, o.offset, o.byteLength)), !w.isBuffer(o)) throw new TypeError('The "target" argument must be one of type Buffer or Uint8Array. Received type ' + typeof o);
      if (u === void 0 && (u = 0), m === void 0 && (m = o ? o.length : 0), L === void 0 && (L = 0), P === void 0 && (P = this.length), u < 0 || m > o.length || L < 0 || P > this.length) throw new RangeError("out of range index");
      if (L >= P && u >= m) return 0;
      if (L >= P) return -1;
      if (u >= m) return 1;
      if (u >>>= 0, m >>>= 0, L >>>= 0, P >>>= 0, this === o) return 0;
      let Z = P - L,
        ct = m - u;
      const ot = Math.min(Z, ct),
        pt = this.slice(L, P),
        Nt = o.slice(u, m);
      for (let lt = 0; lt < ot; ++lt) if (pt[lt] !== Nt[lt]) {
        Z = pt[lt], ct = Nt[lt];
        break;
      }
      return Z < ct ? -1 : ct < Z ? 1 : 0;
    };
    function F(h, o, u, m, L) {
      if (h.length === 0) return -1;
      if (typeof u == "string" ? (m = u, u = 0) : u > 2147483647 ? u = 2147483647 : u < -2147483648 && (u = -2147483648), u = +u, St(u) && (u = L ? 0 : h.length - 1), u < 0 && (u = h.length + u), u >= h.length) {
        if (L) return -1;
        u = h.length - 1;
      } else if (u < 0) if (L) u = 0;else return -1;
      if (typeof o == "string" && (o = w.from(o, m)), w.isBuffer(o)) return o.length === 0 ? -1 : U(h, o, u, m, L);
      if (typeof o == "number") return o = o & 255, typeof i.prototype.indexOf == "function" ? L ? i.prototype.indexOf.call(h, o, u) : i.prototype.lastIndexOf.call(h, o, u) : U(h, [o], u, m, L);
      throw new TypeError("val must be string, number or Buffer");
    }
    function U(h, o, u, m, L) {
      let P = 1,
        Z = h.length,
        ct = o.length;
      if (m !== void 0 && (m = String(m).toLowerCase(), m === "ucs2" || m === "ucs-2" || m === "utf16le" || m === "utf-16le")) {
        if (h.length < 2 || o.length < 2) return -1;
        P = 2, Z /= 2, ct /= 2, u /= 2;
      }
      function ot(Nt, lt) {
        return P === 1 ? Nt[lt] : Nt.readUInt16BE(lt * P);
      }
      let pt;
      if (L) {
        let Nt = -1;
        for (pt = u; pt < Z; pt++) if (ot(h, pt) === ot(o, Nt === -1 ? 0 : pt - Nt)) {
          if (Nt === -1 && (Nt = pt), pt - Nt + 1 === ct) return Nt * P;
        } else Nt !== -1 && (pt -= pt - Nt), Nt = -1;
      } else for (u + ct > Z && (u = Z - ct), pt = u; pt >= 0; pt--) {
        let Nt = !0;
        for (let lt = 0; lt < ct; lt++) if (ot(h, pt + lt) !== ot(o, lt)) {
          Nt = !1;
          break;
        }
        if (Nt) return pt;
      }
      return -1;
    }
    w.prototype.includes = function (o, u, m) {
      return this.indexOf(o, u, m) !== -1;
    }, w.prototype.indexOf = function (o, u, m) {
      return F(this, o, u, m, !0);
    }, w.prototype.lastIndexOf = function (o, u, m) {
      return F(this, o, u, m, !1);
    };
    function D(h, o, u, m) {
      u = Number(u) || 0;
      const L = h.length - u;
      m ? (m = Number(m), m > L && (m = L)) : m = L;
      const P = o.length;
      m > P / 2 && (m = P / 2);
      let Z;
      for (Z = 0; Z < m; ++Z) {
        const ct = parseInt(o.substr(Z * 2, 2), 16);
        if (St(ct)) return Z;
        h[u + Z] = ct;
      }
      return Z;
    }
    function j(h, o, u, m) {
      return Bt(vt(o, h.length - u), h, u, m);
    }
    function v(h, o, u, m) {
      return Bt(It(o), h, u, m);
    }
    function s(h, o, u, m) {
      return Bt(Mt(o), h, u, m);
    }
    function y(h, o, u, m) {
      return Bt(he(o, h.length - u), h, u, m);
    }
    w.prototype.write = function (o, u, m, L) {
      if (u === void 0) L = "utf8", m = this.length, u = 0;else if (m === void 0 && typeof u == "string") L = u, m = this.length, u = 0;else if (isFinite(u)) u = u >>> 0, isFinite(m) ? (m = m >>> 0, L === void 0 && (L = "utf8")) : (L = m, m = void 0);else throw new Error("Buffer.write(string, encoding, offset[, length]) is no longer supported");
      const P = this.length - u;
      if ((m === void 0 || m > P) && (m = P), o.length > 0 && (m < 0 || u < 0) || u > this.length) throw new RangeError("Attempt to write outside buffer bounds");
      L || (L = "utf8");
      let Z = !1;
      for (;;) switch (L) {
        case "hex":
          return D(this, o, u, m);
        case "utf8":
        case "utf-8":
          return j(this, o, u, m);
        case "ascii":
        case "latin1":
        case "binary":
          return v(this, o, u, m);
        case "base64":
          return s(this, o, u, m);
        case "ucs2":
        case "ucs-2":
        case "utf16le":
        case "utf-16le":
          return y(this, o, u, m);
        default:
          if (Z) throw new TypeError("Unknown encoding: " + L);
          L = ("" + L).toLowerCase(), Z = !0;
      }
    }, w.prototype.toJSON = function () {
      return {
        type: "Buffer",
        data: Array.prototype.slice.call(this._arr || this, 0)
      };
    };
    function b(h, o, u) {
      return o === 0 && u === h.length ? e.fromByteArray(h) : e.fromByteArray(h.slice(o, u));
    }
    function B(h, o, u) {
      u = Math.min(h.length, u);
      const m = [];
      let L = o;
      for (; L < u;) {
        const P = h[L];
        let Z = null,
          ct = P > 239 ? 4 : P > 223 ? 3 : P > 191 ? 2 : 1;
        if (L + ct <= u) {
          let ot, pt, Nt, lt;
          switch (ct) {
            case 1:
              P < 128 && (Z = P);
              break;
            case 2:
              ot = h[L + 1], (ot & 192) === 128 && (lt = (P & 31) << 6 | ot & 63, lt > 127 && (Z = lt));
              break;
            case 3:
              ot = h[L + 1], pt = h[L + 2], (ot & 192) === 128 && (pt & 192) === 128 && (lt = (P & 15) << 12 | (ot & 63) << 6 | pt & 63, lt > 2047 && (lt < 55296 || lt > 57343) && (Z = lt));
              break;
            case 4:
              ot = h[L + 1], pt = h[L + 2], Nt = h[L + 3], (ot & 192) === 128 && (pt & 192) === 128 && (Nt & 192) === 128 && (lt = (P & 15) << 18 | (ot & 63) << 12 | (pt & 63) << 6 | Nt & 63, lt > 65535 && lt < 1114112 && (Z = lt));
          }
        }
        Z === null ? (Z = 65533, ct = 1) : Z > 65535 && (Z -= 65536, m.push(Z >>> 10 & 1023 | 55296), Z = 56320 | Z & 1023), m.push(Z), L += ct;
      }
      return O(m);
    }
    const S = 4096;
    function O(h) {
      const o = h.length;
      if (o <= S) return String.fromCharCode.apply(String, h);
      let u = "",
        m = 0;
      for (; m < o;) u += String.fromCharCode.apply(String, h.slice(m, m += S));
      return u;
    }
    function C(h, o, u) {
      let m = "";
      u = Math.min(h.length, u);
      for (let L = o; L < u; ++L) m += String.fromCharCode(h[L] & 127);
      return m;
    }
    function M(h, o, u) {
      let m = "";
      u = Math.min(h.length, u);
      for (let L = o; L < u; ++L) m += String.fromCharCode(h[L]);
      return m;
    }
    function c(h, o, u) {
      const m = h.length;
      (!o || o < 0) && (o = 0), (!u || u < 0 || u > m) && (u = m);
      let L = "";
      for (let P = o; P < u; ++P) L += E[h[P]];
      return L;
    }
    function l(h, o, u) {
      const m = h.slice(o, u);
      let L = "";
      for (let P = 0; P < m.length - 1; P += 2) L += String.fromCharCode(m[P] + m[P + 1] * 256);
      return L;
    }
    w.prototype.slice = function (o, u) {
      const m = this.length;
      o = ~~o, u = u === void 0 ? m : ~~u, o < 0 ? (o += m, o < 0 && (o = 0)) : o > m && (o = m), u < 0 ? (u += m, u < 0 && (u = 0)) : u > m && (u = m), u < o && (u = o);
      const L = this.subarray(o, u);
      return Object.setPrototypeOf(L, w.prototype), L;
    };
    function I(h, o, u) {
      if (h % 1 !== 0 || h < 0) throw new RangeError("offset is not uint");
      if (h + o > u) throw new RangeError("Trying to access beyond buffer length");
    }
    w.prototype.readUintLE = w.prototype.readUIntLE = function (o, u, m) {
      o = o >>> 0, u = u >>> 0, m || I(o, u, this.length);
      let L = this[o],
        P = 1,
        Z = 0;
      for (; ++Z < u && (P *= 256);) L += this[o + Z] * P;
      return L;
    }, w.prototype.readUintBE = w.prototype.readUIntBE = function (o, u, m) {
      o = o >>> 0, u = u >>> 0, m || I(o, u, this.length);
      let L = this[o + --u],
        P = 1;
      for (; u > 0 && (P *= 256);) L += this[o + --u] * P;
      return L;
    }, w.prototype.readUint8 = w.prototype.readUInt8 = function (o, u) {
      return o = o >>> 0, u || I(o, 1, this.length), this[o];
    }, w.prototype.readUint16LE = w.prototype.readUInt16LE = function (o, u) {
      return o = o >>> 0, u || I(o, 2, this.length), this[o] | this[o + 1] << 8;
    }, w.prototype.readUint16BE = w.prototype.readUInt16BE = function (o, u) {
      return o = o >>> 0, u || I(o, 2, this.length), this[o] << 8 | this[o + 1];
    }, w.prototype.readUint32LE = w.prototype.readUInt32LE = function (o, u) {
      return o = o >>> 0, u || I(o, 4, this.length), (this[o] | this[o + 1] << 8 | this[o + 2] << 16) + this[o + 3] * 16777216;
    }, w.prototype.readUint32BE = w.prototype.readUInt32BE = function (o, u) {
      return o = o >>> 0, u || I(o, 4, this.length), this[o] * 16777216 + (this[o + 1] << 16 | this[o + 2] << 8 | this[o + 3]);
    }, w.prototype.readBigUInt64LE = d(function (o) {
      o = o >>> 0, Ee(o, "offset");
      const u = this[o],
        m = this[o + 7];
      (u === void 0 || m === void 0) && mt(o, this.length - 8);
      const L = u + this[++o] * 2 ** 8 + this[++o] * 2 ** 16 + this[++o] * 2 ** 24,
        P = this[++o] + this[++o] * 2 ** 8 + this[++o] * 2 ** 16 + m * 2 ** 24;
      return BigInt(L) + (BigInt(P) << BigInt(32));
    }), w.prototype.readBigUInt64BE = d(function (o) {
      o = o >>> 0, Ee(o, "offset");
      const u = this[o],
        m = this[o + 7];
      (u === void 0 || m === void 0) && mt(o, this.length - 8);
      const L = u * 2 ** 24 + this[++o] * 2 ** 16 + this[++o] * 2 ** 8 + this[++o],
        P = this[++o] * 2 ** 24 + this[++o] * 2 ** 16 + this[++o] * 2 ** 8 + m;
      return (BigInt(L) << BigInt(32)) + BigInt(P);
    }), w.prototype.readIntLE = function (o, u, m) {
      o = o >>> 0, u = u >>> 0, m || I(o, u, this.length);
      let L = this[o],
        P = 1,
        Z = 0;
      for (; ++Z < u && (P *= 256);) L += this[o + Z] * P;
      return P *= 128, L >= P && (L -= Math.pow(2, 8 * u)), L;
    }, w.prototype.readIntBE = function (o, u, m) {
      o = o >>> 0, u = u >>> 0, m || I(o, u, this.length);
      let L = u,
        P = 1,
        Z = this[o + --L];
      for (; L > 0 && (P *= 256);) Z += this[o + --L] * P;
      return P *= 128, Z >= P && (Z -= Math.pow(2, 8 * u)), Z;
    }, w.prototype.readInt8 = function (o, u) {
      return o = o >>> 0, u || I(o, 1, this.length), this[o] & 128 ? (255 - this[o] + 1) * -1 : this[o];
    }, w.prototype.readInt16LE = function (o, u) {
      o = o >>> 0, u || I(o, 2, this.length);
      const m = this[o] | this[o + 1] << 8;
      return m & 32768 ? m | 4294901760 : m;
    }, w.prototype.readInt16BE = function (o, u) {
      o = o >>> 0, u || I(o, 2, this.length);
      const m = this[o + 1] | this[o] << 8;
      return m & 32768 ? m | 4294901760 : m;
    }, w.prototype.readInt32LE = function (o, u) {
      return o = o >>> 0, u || I(o, 4, this.length), this[o] | this[o + 1] << 8 | this[o + 2] << 16 | this[o + 3] << 24;
    }, w.prototype.readInt32BE = function (o, u) {
      return o = o >>> 0, u || I(o, 4, this.length), this[o] << 24 | this[o + 1] << 16 | this[o + 2] << 8 | this[o + 3];
    }, w.prototype.readBigInt64LE = d(function (o) {
      o = o >>> 0, Ee(o, "offset");
      const u = this[o],
        m = this[o + 7];
      (u === void 0 || m === void 0) && mt(o, this.length - 8);
      const L = this[o + 4] + this[o + 5] * 2 ** 8 + this[o + 6] * 2 ** 16 + (m << 24);
      return (BigInt(L) << BigInt(32)) + BigInt(u + this[++o] * 256 + this[++o] * 65536 + this[++o] * 16777216);
    }), w.prototype.readBigInt64BE = d(function (o) {
      o = o >>> 0, Ee(o, "offset");
      const u = this[o],
        m = this[o + 7];
      (u === void 0 || m === void 0) && mt(o, this.length - 8);
      const L = (u << 24) + this[++o] * 2 ** 16 + this[++o] * 2 ** 8 + this[++o];
      return (BigInt(L) << BigInt(32)) + BigInt(this[++o] * 16777216 + this[++o] * 65536 + this[++o] * 256 + m);
    }), w.prototype.readFloatLE = function (o, u) {
      return o = o >>> 0, u || I(o, 4, this.length), r.read(this, o, !0, 23, 4);
    }, w.prototype.readFloatBE = function (o, u) {
      return o = o >>> 0, u || I(o, 4, this.length), r.read(this, o, !1, 23, 4);
    }, w.prototype.readDoubleLE = function (o, u) {
      return o = o >>> 0, u || I(o, 8, this.length), r.read(this, o, !0, 52, 8);
    }, w.prototype.readDoubleBE = function (o, u) {
      return o = o >>> 0, u || I(o, 8, this.length), r.read(this, o, !1, 52, 8);
    };
    function _(h, o, u, m, L, P) {
      if (!w.isBuffer(h)) throw new TypeError('"buffer" argument must be a Buffer instance');
      if (o > L || o < P) throw new RangeError('"value" argument is out of bounds');
      if (u + m > h.length) throw new RangeError("Index out of range");
    }
    w.prototype.writeUintLE = w.prototype.writeUIntLE = function (o, u, m, L) {
      if (o = +o, u = u >>> 0, m = m >>> 0, !L) {
        const ct = Math.pow(2, 8 * m) - 1;
        _(this, o, u, m, ct, 0);
      }
      let P = 1,
        Z = 0;
      for (this[u] = o & 255; ++Z < m && (P *= 256);) this[u + Z] = o / P & 255;
      return u + m;
    }, w.prototype.writeUintBE = w.prototype.writeUIntBE = function (o, u, m, L) {
      if (o = +o, u = u >>> 0, m = m >>> 0, !L) {
        const ct = Math.pow(2, 8 * m) - 1;
        _(this, o, u, m, ct, 0);
      }
      let P = m - 1,
        Z = 1;
      for (this[u + P] = o & 255; --P >= 0 && (Z *= 256);) this[u + P] = o / Z & 255;
      return u + m;
    }, w.prototype.writeUint8 = w.prototype.writeUInt8 = function (o, u, m) {
      return o = +o, u = u >>> 0, m || _(this, o, u, 1, 255, 0), this[u] = o & 255, u + 1;
    }, w.prototype.writeUint16LE = w.prototype.writeUInt16LE = function (o, u, m) {
      return o = +o, u = u >>> 0, m || _(this, o, u, 2, 65535, 0), this[u] = o & 255, this[u + 1] = o >>> 8, u + 2;
    }, w.prototype.writeUint16BE = w.prototype.writeUInt16BE = function (o, u, m) {
      return o = +o, u = u >>> 0, m || _(this, o, u, 2, 65535, 0), this[u] = o >>> 8, this[u + 1] = o & 255, u + 2;
    }, w.prototype.writeUint32LE = w.prototype.writeUInt32LE = function (o, u, m) {
      return o = +o, u = u >>> 0, m || _(this, o, u, 4, 4294967295, 0), this[u + 3] = o >>> 24, this[u + 2] = o >>> 16, this[u + 1] = o >>> 8, this[u] = o & 255, u + 4;
    }, w.prototype.writeUint32BE = w.prototype.writeUInt32BE = function (o, u, m) {
      return o = +o, u = u >>> 0, m || _(this, o, u, 4, 4294967295, 0), this[u] = o >>> 24, this[u + 1] = o >>> 16, this[u + 2] = o >>> 8, this[u + 3] = o & 255, u + 4;
    };
    function q(h, o, u, m, L) {
      _t(o, m, L, h, u, 7);
      let P = Number(o & BigInt(4294967295));
      h[u++] = P, P = P >> 8, h[u++] = P, P = P >> 8, h[u++] = P, P = P >> 8, h[u++] = P;
      let Z = Number(o >> BigInt(32) & BigInt(4294967295));
      return h[u++] = Z, Z = Z >> 8, h[u++] = Z, Z = Z >> 8, h[u++] = Z, Z = Z >> 8, h[u++] = Z, u;
    }
    function Q(h, o, u, m, L) {
      _t(o, m, L, h, u, 7);
      let P = Number(o & BigInt(4294967295));
      h[u + 7] = P, P = P >> 8, h[u + 6] = P, P = P >> 8, h[u + 5] = P, P = P >> 8, h[u + 4] = P;
      let Z = Number(o >> BigInt(32) & BigInt(4294967295));
      return h[u + 3] = Z, Z = Z >> 8, h[u + 2] = Z, Z = Z >> 8, h[u + 1] = Z, Z = Z >> 8, h[u] = Z, u + 8;
    }
    w.prototype.writeBigUInt64LE = d(function (o, u = 0) {
      return q(this, o, u, BigInt(0), BigInt("0xffffffffffffffff"));
    }), w.prototype.writeBigUInt64BE = d(function (o, u = 0) {
      return Q(this, o, u, BigInt(0), BigInt("0xffffffffffffffff"));
    }), w.prototype.writeIntLE = function (o, u, m, L) {
      if (o = +o, u = u >>> 0, !L) {
        const ot = Math.pow(2, 8 * m - 1);
        _(this, o, u, m, ot - 1, -ot);
      }
      let P = 0,
        Z = 1,
        ct = 0;
      for (this[u] = o & 255; ++P < m && (Z *= 256);) o < 0 && ct === 0 && this[u + P - 1] !== 0 && (ct = 1), this[u + P] = (o / Z >> 0) - ct & 255;
      return u + m;
    }, w.prototype.writeIntBE = function (o, u, m, L) {
      if (o = +o, u = u >>> 0, !L) {
        const ot = Math.pow(2, 8 * m - 1);
        _(this, o, u, m, ot - 1, -ot);
      }
      let P = m - 1,
        Z = 1,
        ct = 0;
      for (this[u + P] = o & 255; --P >= 0 && (Z *= 256);) o < 0 && ct === 0 && this[u + P + 1] !== 0 && (ct = 1), this[u + P] = (o / Z >> 0) - ct & 255;
      return u + m;
    }, w.prototype.writeInt8 = function (o, u, m) {
      return o = +o, u = u >>> 0, m || _(this, o, u, 1, 127, -128), o < 0 && (o = 255 + o + 1), this[u] = o & 255, u + 1;
    }, w.prototype.writeInt16LE = function (o, u, m) {
      return o = +o, u = u >>> 0, m || _(this, o, u, 2, 32767, -32768), this[u] = o & 255, this[u + 1] = o >>> 8, u + 2;
    }, w.prototype.writeInt16BE = function (o, u, m) {
      return o = +o, u = u >>> 0, m || _(this, o, u, 2, 32767, -32768), this[u] = o >>> 8, this[u + 1] = o & 255, u + 2;
    }, w.prototype.writeInt32LE = function (o, u, m) {
      return o = +o, u = u >>> 0, m || _(this, o, u, 4, 2147483647, -2147483648), this[u] = o & 255, this[u + 1] = o >>> 8, this[u + 2] = o >>> 16, this[u + 3] = o >>> 24, u + 4;
    }, w.prototype.writeInt32BE = function (o, u, m) {
      return o = +o, u = u >>> 0, m || _(this, o, u, 4, 2147483647, -2147483648), o < 0 && (o = 4294967295 + o + 1), this[u] = o >>> 24, this[u + 1] = o >>> 16, this[u + 2] = o >>> 8, this[u + 3] = o & 255, u + 4;
    }, w.prototype.writeBigInt64LE = d(function (o, u = 0) {
      return q(this, o, u, -BigInt("0x8000000000000000"), BigInt("0x7fffffffffffffff"));
    }), w.prototype.writeBigInt64BE = d(function (o, u = 0) {
      return Q(this, o, u, -BigInt("0x8000000000000000"), BigInt("0x7fffffffffffffff"));
    });
    function it(h, o, u, m, L, P) {
      if (u + m > h.length) throw new RangeError("Index out of range");
      if (u < 0) throw new RangeError("Index out of range");
    }
    function ft(h, o, u, m, L) {
      return o = +o, u = u >>> 0, L || it(h, o, u, 4), r.write(h, o, u, m, 23, 4), u + 4;
    }
    w.prototype.writeFloatLE = function (o, u, m) {
      return ft(this, o, u, !0, m);
    }, w.prototype.writeFloatBE = function (o, u, m) {
      return ft(this, o, u, !1, m);
    };
    function Ot(h, o, u, m, L) {
      return o = +o, u = u >>> 0, L || it(h, o, u, 8), r.write(h, o, u, m, 52, 8), u + 8;
    }
    w.prototype.writeDoubleLE = function (o, u, m) {
      return Ot(this, o, u, !0, m);
    }, w.prototype.writeDoubleBE = function (o, u, m) {
      return Ot(this, o, u, !1, m);
    }, w.prototype.copy = function (o, u, m, L) {
      if (!w.isBuffer(o)) throw new TypeError("argument should be a Buffer");
      if (m || (m = 0), !L && L !== 0 && (L = this.length), u >= o.length && (u = o.length), u || (u = 0), L > 0 && L < m && (L = m), L === m || o.length === 0 || this.length === 0) return 0;
      if (u < 0) throw new RangeError("targetStart out of bounds");
      if (m < 0 || m >= this.length) throw new RangeError("Index out of range");
      if (L < 0) throw new RangeError("sourceEnd out of bounds");
      L > this.length && (L = this.length), o.length - u < L - m && (L = o.length - u + m);
      const P = L - m;
      return this === o && typeof i.prototype.copyWithin == "function" ? this.copyWithin(u, m, L) : i.prototype.set.call(o, this.subarray(m, L), u), P;
    }, w.prototype.fill = function (o, u, m, L) {
      if (typeof o == "string") {
        if (typeof u == "string" ? (L = u, u = 0, m = this.length) : typeof m == "string" && (L = m, m = this.length), L !== void 0 && typeof L != "string") throw new TypeError("encoding must be a string");
        if (typeof L == "string" && !w.isEncoding(L)) throw new TypeError("Unknown encoding: " + L);
        if (o.length === 1) {
          const Z = o.charCodeAt(0);
          (L === "utf8" && Z < 128 || L === "latin1") && (o = Z);
        }
      } else typeof o == "number" ? o = o & 255 : typeof o == "boolean" && (o = Number(o));
      if (u < 0 || this.length < u || this.length < m) throw new RangeError("Out of range index");
      if (m <= u) return this;
      u = u >>> 0, m = m === void 0 ? this.length : m >>> 0, o || (o = 0);
      let P;
      if (typeof o == "number") for (P = u; P < m; ++P) this[P] = o;else {
        const Z = w.isBuffer(o) ? o : w.from(o, L),
          ct = Z.length;
        if (ct === 0) throw new TypeError('The value "' + o + '" is invalid for argument "value"');
        for (P = 0; P < m - u; ++P) this[P + u] = Z[P % ct];
      }
      return this;
    };
    const gt = {};
    function Et(h, o, u) {
      gt[h] = class extends u {
        constructor() {
          super(), Object.defineProperty(this, "message", {
            value: o.apply(this, arguments),
            writable: !0,
            configurable: !0
          }), this.name = `${this.name} [${h}]`, this.stack, delete this.name;
        }
        get code() {
          return h;
        }
        set code(L) {
          Object.defineProperty(this, "code", {
            configurable: !0,
            enumerable: !0,
            value: L,
            writable: !0
          });
        }
        toString() {
          return `${this.name} [${h}]: ${this.message}`;
        }
      };
    }
    Et("ERR_BUFFER_OUT_OF_BOUNDS", function (h) {
      return h ? `${h} is outside of buffer bounds` : "Attempt to access memory outside buffer bounds";
    }, RangeError), Et("ERR_INVALID_ARG_TYPE", function (h, o) {
      return `The "${h}" argument must be of type number. Received type ${typeof o}`;
    }, TypeError), Et("ERR_OUT_OF_RANGE", function (h, o, u) {
      let m = `The value of "${h}" is out of range.`,
        L = u;
      return Number.isInteger(u) && Math.abs(u) > 4294967296 ? L = me(String(u)) : typeof u == "bigint" && (L = String(u), (u > BigInt(2) ** BigInt(32) || u < -(BigInt(2) ** BigInt(32))) && (L = me(L)), L += "n"), m += ` It must be ${o}. Received ${L}`, m;
    }, RangeError);
    function me(h) {
      let o = "",
        u = h.length;
      const m = h[0] === "-" ? 1 : 0;
      for (; u >= m + 4; u -= 3) o = `_${h.slice(u - 3, u)}${o}`;
      return `${h.slice(0, u)}${o}`;
    }
    function bt(h, o, u) {
      Ee(o, "offset"), (h[o] === void 0 || h[o + u] === void 0) && mt(o, h.length - (u + 1));
    }
    function _t(h, o, u, m, L, P) {
      if (h > u || h < o) {
        const Z = typeof o == "bigint" ? "n" : "";
        let ct;
        throw o === 0 || o === BigInt(0) ? ct = `>= 0${Z} and < 2${Z} ** ${(P + 1) * 8}${Z}` : ct = `>= -(2${Z} ** ${(P + 1) * 8 - 1}${Z}) and < 2 ** ${(P + 1) * 8 - 1}${Z}`, new gt.ERR_OUT_OF_RANGE("value", ct, h);
      }
      bt(m, L, P);
    }
    function Ee(h, o) {
      if (typeof h != "number") throw new gt.ERR_INVALID_ARG_TYPE(o, "number", h);
    }
    function mt(h, o, u) {
      throw Math.floor(h) !== h ? (Ee(h, u), new gt.ERR_OUT_OF_RANGE("offset", "an integer", h)) : o < 0 ? new gt.ERR_BUFFER_OUT_OF_BOUNDS() : new gt.ERR_OUT_OF_RANGE("offset", `>= 0 and <= ${o}`, h);
    }
    const Tt = /[^+/0-9A-Za-z-_]/g;
    function lr(h) {
      if (h = h.split("=")[0], h = h.trim().replace(Tt, ""), h.length < 2) return "";
      for (; h.length % 4 !== 0;) h = h + "=";
      return h;
    }
    function vt(h, o) {
      o = o || 1 / 0;
      let u;
      const m = h.length;
      let L = null;
      const P = [];
      for (let Z = 0; Z < m; ++Z) {
        if (u = h.charCodeAt(Z), u > 55295 && u < 57344) {
          if (!L) {
            if (u > 56319) {
              (o -= 3) > -1 && P.push(239, 191, 189);
              continue;
            } else if (Z + 1 === m) {
              (o -= 3) > -1 && P.push(239, 191, 189);
              continue;
            }
            L = u;
            continue;
          }
          if (u < 56320) {
            (o -= 3) > -1 && P.push(239, 191, 189), L = u;
            continue;
          }
          u = (L - 55296 << 10 | u - 56320) + 65536;
        } else L && (o -= 3) > -1 && P.push(239, 191, 189);
        if (L = null, u < 128) {
          if ((o -= 1) < 0) break;
          P.push(u);
        } else if (u < 2048) {
          if ((o -= 2) < 0) break;
          P.push(u >> 6 | 192, u & 63 | 128);
        } else if (u < 65536) {
          if ((o -= 3) < 0) break;
          P.push(u >> 12 | 224, u >> 6 & 63 | 128, u & 63 | 128);
        } else if (u < 1114112) {
          if ((o -= 4) < 0) break;
          P.push(u >> 18 | 240, u >> 12 & 63 | 128, u >> 6 & 63 | 128, u & 63 | 128);
        } else throw new Error("Invalid code point");
      }
      return P;
    }
    function It(h) {
      const o = [];
      for (let u = 0; u < h.length; ++u) o.push(h.charCodeAt(u) & 255);
      return o;
    }
    function he(h, o) {
      let u, m, L;
      const P = [];
      for (let Z = 0; Z < h.length && !((o -= 2) < 0); ++Z) u = h.charCodeAt(Z), m = u >> 8, L = u % 256, P.push(L), P.push(m);
      return P;
    }
    function Mt(h) {
      return e.toByteArray(lr(h));
    }
    function Bt(h, o, u, m) {
      let L;
      for (L = 0; L < m && !(L + u >= o.length || L >= h.length); ++L) o[L + u] = h[L];
      return L;
    }
    function Ut(h, o) {
      return h instanceof o || h != null && h.constructor != null && h.constructor.name != null && h.constructor.name === o.name;
    }
    function St(h) {
      return h !== h;
    }
    const E = function () {
      const h = "0123456789abcdef",
        o = new Array(256);
      for (let u = 0; u < 16; ++u) {
        const m = u * 16;
        for (let L = 0; L < 16; ++L) o[m + L] = h[u] + h[L];
      }
      return o;
    }();
    function d(h) {
      return typeof BigInt > "u" ? p : h;
    }
    function p() {
      throw new Error("BigInt not supported");
    }
  })(Po);
  const ce = Po.Buffer;
  var xt = {};
  function Le(t, e, r) {
    return e <= t && t <= r;
  }
  function Kr(t) {
    if (t === void 0) return {};
    if (t === Object(t)) return t;
    throw TypeError("Could not convert argument to dictionary");
  }
  function Fu(t) {
    for (var e = String(t), r = e.length, n = 0, a = []; n < r;) {
      var i = e.charCodeAt(n);
      if (i < 55296 || i > 57343) a.push(i);else if (56320 <= i && i <= 57343) a.push(65533);else if (55296 <= i && i <= 56319) if (n === r - 1) a.push(65533);else {
        var f = t.charCodeAt(n + 1);
        if (56320 <= f && f <= 57343) {
          var g = i & 1023,
            x = f & 1023;
          a.push(65536 + (g << 10) + x), n += 1;
        } else a.push(65533);
      }
      n += 1;
    }
    return a;
  }
  function Du(t) {
    for (var e = "", r = 0; r < t.length; ++r) {
      var n = t[r];
      n <= 65535 ? e += String.fromCharCode(n) : (n -= 65536, e += String.fromCharCode((n >> 10) + 55296, (n & 1023) + 56320));
    }
    return e;
  }
  var $r = -1;
  function Dn(t) {
    this.tokens = [].slice.call(t);
  }
  Dn.prototype = {
    endOfStream: function () {
      return !this.tokens.length;
    },
    read: function () {
      return this.tokens.length ? this.tokens.shift() : $r;
    },
    prepend: function (t) {
      if (Array.isArray(t)) for (var e = t; e.length;) this.tokens.unshift(e.pop());else this.tokens.unshift(t);
    },
    push: function (t) {
      if (Array.isArray(t)) for (var e = t; e.length;) this.tokens.push(e.shift());else this.tokens.push(t);
    }
  };
  var nr = -1;
  function On(t, e) {
    if (t) throw TypeError("Decoder error");
    return e || 65533;
  }
  var Zr = "utf-8";
  function Hr(t, e) {
    if (!(this instanceof Hr)) return new Hr(t, e);
    if (t = t !== void 0 ? String(t).toLowerCase() : Zr, t !== Zr) throw new Error("Encoding not supported. Only utf-8 is supported");
    e = Kr(e), this._streaming = !1, this._BOMseen = !1, this._decoder = null, this._fatal = !!e.fatal, this._ignoreBOM = !!e.ignoreBOM, Object.defineProperty(this, "encoding", {
      value: "utf-8"
    }), Object.defineProperty(this, "fatal", {
      value: this._fatal
    }), Object.defineProperty(this, "ignoreBOM", {
      value: this._ignoreBOM
    });
  }
  Hr.prototype = {
    decode: function (e, r) {
      var n;
      typeof e == "object" && e instanceof ArrayBuffer ? n = new Uint8Array(e) : typeof e == "object" && "buffer" in e && e.buffer instanceof ArrayBuffer ? n = new Uint8Array(e.buffer, e.byteOffset, e.byteLength) : n = new Uint8Array(0), r = Kr(r), this._streaming || (this._decoder = new Ou({
        fatal: this._fatal
      }), this._BOMseen = !1), this._streaming = !!r.stream;
      for (var a = new Dn(n), i = [], f; !a.endOfStream() && (f = this._decoder.handler(a, a.read()), f !== nr);) f !== null && (Array.isArray(f) ? i.push.apply(i, f) : i.push(f));
      if (!this._streaming) {
        do {
          if (f = this._decoder.handler(a, a.read()), f === nr) break;
          f !== null && (Array.isArray(f) ? i.push.apply(i, f) : i.push(f));
        } while (!a.endOfStream());
        this._decoder = null;
      }
      return i.length && ["utf-8"].indexOf(this.encoding) !== -1 && !this._ignoreBOM && !this._BOMseen && (i[0] === 65279 ? (this._BOMseen = !0, i.shift()) : this._BOMseen = !0), Du(i);
    }
  };
  function Wr(t, e) {
    if (!(this instanceof Wr)) return new Wr(t, e);
    if (t = t !== void 0 ? String(t).toLowerCase() : Zr, t !== Zr) throw new Error("Encoding not supported. Only utf-8 is supported");
    e = Kr(e), this._streaming = !1, this._encoder = null, this._options = {
      fatal: !!e.fatal
    }, Object.defineProperty(this, "encoding", {
      value: "utf-8"
    });
  }
  Wr.prototype = {
    encode: function (e, r) {
      e = e ? String(e) : "", r = Kr(r), this._streaming || (this._encoder = new zu(this._options)), this._streaming = !!r.stream;
      for (var n = [], a = new Dn(Fu(e)), i; !a.endOfStream() && (i = this._encoder.handler(a, a.read()), i !== nr);) Array.isArray(i) ? n.push.apply(n, i) : n.push(i);
      if (!this._streaming) {
        for (; i = this._encoder.handler(a, a.read()), i !== nr;) Array.isArray(i) ? n.push.apply(n, i) : n.push(i);
        this._encoder = null;
      }
      return new Uint8Array(n);
    }
  };
  function Ou(t) {
    var e = t.fatal,
      r = 0,
      n = 0,
      a = 0,
      i = 128,
      f = 191;
    this.handler = function (g, x) {
      if (x === $r && a !== 0) return a = 0, On(e);
      if (x === $r) return nr;
      if (a === 0) {
        if (Le(x, 0, 127)) return x;
        if (Le(x, 194, 223)) a = 1, r = x - 192;else if (Le(x, 224, 239)) x === 224 && (i = 160), x === 237 && (f = 159), a = 2, r = x - 224;else if (Le(x, 240, 244)) x === 240 && (i = 144), x === 244 && (f = 143), a = 3, r = x - 240;else return On(e);
        return r = r << 6 * a, null;
      }
      if (!Le(x, i, f)) return r = a = n = 0, i = 128, f = 191, g.prepend(x), On(e);
      if (i = 128, f = 191, n += 1, r += x - 128 << 6 * (a - n), n !== a) return null;
      var A = r;
      return r = a = n = 0, A;
    };
  }
  function zu(t) {
    t.fatal, this.handler = function (e, r) {
      if (r === $r) return nr;
      if (Le(r, 0, 127)) return r;
      var n, a;
      Le(r, 128, 2047) ? (n = 1, a = 192) : Le(r, 2048, 65535) ? (n = 2, a = 224) : Le(r, 65536, 1114111) && (n = 3, a = 240);
      for (var i = [(r >> 6 * n) + a]; n > 0;) {
        var f = r >> 6 * (n - 1);
        i.push(128 | f & 63), n -= 1;
      }
      return i;
    };
  }
  const Cu = _n(Object.freeze(Object.defineProperty({
    __proto__: null,
    TextDecoder: Hr,
    TextEncoder: Wr
  }, Symbol.toStringTag, {
    value: "Module"
  })));
  var Ko;
  function ju() {
    if (Ko) return xt;
    Ko = 1;
    var t = xt && xt.__createBinding || (Object.create ? function (F, U, D, j) {
        j === void 0 && (j = D), Object.defineProperty(F, j, {
          enumerable: !0,
          get: function () {
            return U[D];
          }
        });
      } : function (F, U, D, j) {
        j === void 0 && (j = D), F[j] = U[D];
      }),
      e = xt && xt.__setModuleDefault || (Object.create ? function (F, U) {
        Object.defineProperty(F, "default", {
          enumerable: !0,
          value: U
        });
      } : function (F, U) {
        F.default = U;
      }),
      r = xt && xt.__decorate || function (F, U, D, j) {
        var v = arguments.length,
          s = v < 3 ? U : j === null ? j = Object.getOwnPropertyDescriptor(U, D) : j,
          y;
        if (typeof Reflect == "object" && typeof Reflect.decorate == "function") s = Reflect.decorate(F, U, D, j);else for (var b = F.length - 1; b >= 0; b--) (y = F[b]) && (s = (v < 3 ? y(s) : v > 3 ? y(U, D, s) : y(U, D)) || s);
        return v > 3 && s && Object.defineProperty(U, D, s), s;
      },
      n = xt && xt.__importStar || function (F) {
        if (F && F.__esModule) return F;
        var U = {};
        if (F != null) for (var D in F) D !== "default" && Object.hasOwnProperty.call(F, D) && t(U, F, D);
        return e(U, F), U;
      },
      a = xt && xt.__importDefault || function (F) {
        return F && F.__esModule ? F : {
          default: F
        };
      };
    Object.defineProperty(xt, "__esModule", {
      value: !0
    }), xt.deserializeUnchecked = xt.deserialize = xt.serialize = xt.BinaryReader = xt.BinaryWriter = xt.BorshError = xt.baseDecode = xt.baseEncode = void 0;
    const i = a(Uo()),
      f = a(Co()),
      g = n(Cu),
      x = typeof TextDecoder != "function" ? g.TextDecoder : TextDecoder,
      A = new x("utf-8", {
        fatal: !0
      });
    function w(F) {
      return typeof F == "string" && (F = ce.from(F, "utf8")), f.default.encode(ce.from(F));
    }
    xt.baseEncode = w;
    function N(F) {
      return ce.from(f.default.decode(F));
    }
    xt.baseDecode = N;
    const K = 1024;
    class T extends Error {
      constructor(U) {
        super(U), this.fieldPath = [], this.originalMessage = U;
      }
      addToFieldPath(U) {
        this.fieldPath.splice(0, 0, U), this.message = this.originalMessage + ": " + this.fieldPath.join(".");
      }
    }
    xt.BorshError = T;
    class $ {
      constructor() {
        this.buf = ce.alloc(K), this.length = 0;
      }
      maybeResize() {
        this.buf.length < 16 + this.length && (this.buf = ce.concat([this.buf, ce.alloc(K)]));
      }
      writeU8(U) {
        this.maybeResize(), this.buf.writeUInt8(U, this.length), this.length += 1;
      }
      writeU16(U) {
        this.maybeResize(), this.buf.writeUInt16LE(U, this.length), this.length += 2;
      }
      writeU32(U) {
        this.maybeResize(), this.buf.writeUInt32LE(U, this.length), this.length += 4;
      }
      writeU64(U) {
        this.maybeResize(), this.writeBuffer(ce.from(new i.default(U).toArray("le", 8)));
      }
      writeU128(U) {
        this.maybeResize(), this.writeBuffer(ce.from(new i.default(U).toArray("le", 16)));
      }
      writeU256(U) {
        this.maybeResize(), this.writeBuffer(ce.from(new i.default(U).toArray("le", 32)));
      }
      writeU512(U) {
        this.maybeResize(), this.writeBuffer(ce.from(new i.default(U).toArray("le", 64)));
      }
      writeBuffer(U) {
        this.buf = ce.concat([ce.from(this.buf.subarray(0, this.length)), U, ce.alloc(K)]), this.length += U.length;
      }
      writeString(U) {
        this.maybeResize();
        const D = ce.from(U, "utf8");
        this.writeU32(D.length), this.writeBuffer(D);
      }
      writeFixedArray(U) {
        this.writeBuffer(ce.from(U));
      }
      writeArray(U, D) {
        this.maybeResize(), this.writeU32(U.length);
        for (const j of U) this.maybeResize(), D(j);
      }
      toArray() {
        return this.buf.subarray(0, this.length);
      }
    }
    xt.BinaryWriter = $;
    function z(F, U, D) {
      const j = D.value;
      D.value = function (...v) {
        try {
          return j.apply(this, v);
        } catch (s) {
          if (s instanceof RangeError) {
            const y = s.code;
            if (["ERR_BUFFER_OUT_OF_BOUNDS", "ERR_OUT_OF_RANGE"].indexOf(y) >= 0) throw new T("Reached the end of buffer when deserializing");
          }
          throw s;
        }
      };
    }
    class k {
      constructor(U) {
        this.buf = U, this.offset = 0;
      }
      readU8() {
        const U = this.buf.readUInt8(this.offset);
        return this.offset += 1, U;
      }
      readU16() {
        const U = this.buf.readUInt16LE(this.offset);
        return this.offset += 2, U;
      }
      readU32() {
        const U = this.buf.readUInt32LE(this.offset);
        return this.offset += 4, U;
      }
      readU64() {
        const U = this.readBuffer(8);
        return new i.default(U, "le");
      }
      readU128() {
        const U = this.readBuffer(16);
        return new i.default(U, "le");
      }
      readU256() {
        const U = this.readBuffer(32);
        return new i.default(U, "le");
      }
      readU512() {
        const U = this.readBuffer(64);
        return new i.default(U, "le");
      }
      readBuffer(U) {
        if (this.offset + U > this.buf.length) throw new T(`Expected buffer length ${U} isn't within bounds`);
        const D = this.buf.slice(this.offset, this.offset + U);
        return this.offset += U, D;
      }
      readString() {
        const U = this.readU32(),
          D = this.readBuffer(U);
        try {
          return A.decode(D);
        } catch (j) {
          throw new T(`Error decoding UTF-8 string: ${j}`);
        }
      }
      readFixedArray(U) {
        return new Uint8Array(this.readBuffer(U));
      }
      readArray(U) {
        const D = this.readU32(),
          j = Array();
        for (let v = 0; v < D; ++v) j.push(U());
        return j;
      }
    }
    r([z], k.prototype, "readU8", null), r([z], k.prototype, "readU16", null), r([z], k.prototype, "readU32", null), r([z], k.prototype, "readU64", null), r([z], k.prototype, "readU128", null), r([z], k.prototype, "readU256", null), r([z], k.prototype, "readU512", null), r([z], k.prototype, "readString", null), r([z], k.prototype, "readFixedArray", null), r([z], k.prototype, "readArray", null), xt.BinaryReader = k;
    function V(F) {
      return F.charAt(0).toUpperCase() + F.slice(1);
    }
    function G(F, U, D, j, v) {
      try {
        if (typeof j == "string") v[`write${V(j)}`](D);else if (j instanceof Array) {
          if (typeof j[0] == "number") {
            if (D.length !== j[0]) throw new T(`Expecting byte array of length ${j[0]}, but got ${D.length} bytes`);
            v.writeFixedArray(D);
          } else if (j.length === 2 && typeof j[1] == "number") {
            if (D.length !== j[1]) throw new T(`Expecting byte array of length ${j[1]}, but got ${D.length} bytes`);
            for (let s = 0; s < j[1]; s++) G(F, null, D[s], j[0], v);
          } else v.writeArray(D, s => {
            G(F, U, s, j[0], v);
          });
        } else if (j.kind !== void 0) switch (j.kind) {
          case "option":
            {
              D == null ? v.writeU8(0) : (v.writeU8(1), G(F, U, D, j.type, v));
              break;
            }
          case "map":
            {
              v.writeU32(D.size), D.forEach((s, y) => {
                G(F, U, y, j.key, v), G(F, U, s, j.value, v);
              });
              break;
            }
          default:
            throw new T(`FieldType ${j} unrecognized`);
        } else X(F, D, v);
      } catch (s) {
        throw s instanceof T && s.addToFieldPath(U), s;
      }
    }
    function X(F, U, D) {
      if (typeof U.borshSerialize == "function") {
        U.borshSerialize(D);
        return;
      }
      const j = F.get(U.constructor);
      if (!j) throw new T(`Class ${U.constructor.name} is missing in schema`);
      if (j.kind === "struct") j.fields.map(([v, s]) => {
        G(F, v, U[v], s, D);
      });else if (j.kind === "enum") {
        const v = U[j.field];
        for (let s = 0; s < j.values.length; ++s) {
          const [y, b] = j.values[s];
          if (y === v) {
            D.writeU8(s), G(F, y, U[y], b, D);
            break;
          }
        }
      } else throw new T(`Unexpected schema kind: ${j.kind} for ${U.constructor.name}`);
    }
    function nt(F, U, D = $) {
      const j = new D();
      return X(F, U, j), j.toArray();
    }
    xt.serialize = nt;
    function Y(F, U, D, j) {
      try {
        if (typeof D == "string") return j[`read${V(D)}`]();
        if (D instanceof Array) {
          if (typeof D[0] == "number") return j.readFixedArray(D[0]);
          if (typeof D[1] == "number") {
            const v = [];
            for (let s = 0; s < D[1]; s++) v.push(Y(F, null, D[0], j));
            return v;
          } else return j.readArray(() => Y(F, U, D[0], j));
        }
        if (D.kind === "option") return j.readU8() ? Y(F, U, D.type, j) : void 0;
        if (D.kind === "map") {
          let v = new Map();
          const s = j.readU32();
          for (let y = 0; y < s; y++) {
            const b = Y(F, U, D.key, j),
              B = Y(F, U, D.value, j);
            v.set(b, B);
          }
          return v;
        }
        return tt(F, D, j);
      } catch (v) {
        throw v instanceof T && v.addToFieldPath(U), v;
      }
    }
    function tt(F, U, D) {
      if (typeof U.borshDeserialize == "function") return U.borshDeserialize(D);
      const j = F.get(U);
      if (!j) throw new T(`Class ${U.name} is missing in schema`);
      if (j.kind === "struct") {
        const v = {};
        for (const [s, y] of F.get(U).fields) v[s] = Y(F, s, y, D);
        return new U(v);
      }
      if (j.kind === "enum") {
        const v = D.readU8();
        if (v >= j.values.length) throw new T(`Enum index: ${v} is out of range`);
        const [s, y] = j.values[v],
          b = Y(F, s, y, D);
        return new U({
          [s]: b
        });
      }
      throw new T(`Unexpected schema kind: ${j.kind} for ${U.constructor.name}`);
    }
    function st(F, U, D, j = k) {
      const v = new j(D),
        s = tt(F, U, v);
      if (v.offset < D.length) throw new T(`Unexpected ${D.length - v.offset} bytes after deserialized data`);
      return s;
    }
    xt.deserialize = st;
    function et(F, U, D, j = k) {
      const v = new j(D);
      return tt(F, U, v);
    }
    return xt.deserializeUnchecked = et, xt;
  }
  var zn = ju(),
    W = {},
    $o;
  function Pu() {
    if ($o) return W;
    $o = 1, Object.defineProperty(W, "__esModule", {
      value: !0
    }), W.s16 = W.s8 = W.nu64be = W.u48be = W.u40be = W.u32be = W.u24be = W.u16be = W.nu64 = W.u48 = W.u40 = W.u32 = W.u24 = W.u16 = W.u8 = W.offset = W.greedy = W.Constant = W.UTF8 = W.CString = W.Blob = W.Boolean = W.BitField = W.BitStructure = W.VariantLayout = W.Union = W.UnionLayoutDiscriminator = W.UnionDiscriminator = W.Structure = W.Sequence = W.DoubleBE = W.Double = W.FloatBE = W.Float = W.NearInt64BE = W.NearInt64 = W.NearUInt64BE = W.NearUInt64 = W.IntBE = W.Int = W.UIntBE = W.UInt = W.OffsetLayout = W.GreedyCount = W.ExternalLayout = W.bindConstructorLayout = W.nameWithProperty = W.Layout = W.uint8ArrayToBuffer = W.checkUint8Array = void 0, W.constant = W.utf8 = W.cstr = W.blob = W.unionLayoutDiscriminator = W.union = W.seq = W.bits = W.struct = W.f64be = W.f64 = W.f32be = W.f32 = W.ns64be = W.s48be = W.s40be = W.s32be = W.s24be = W.s16be = W.ns64 = W.s48 = W.s40 = W.s32 = W.s24 = void 0;
    const t = kn();
    function e(c) {
      if (!(c instanceof Uint8Array)) throw new TypeError("b must be a Uint8Array");
    }
    W.checkUint8Array = e;
    function r(c) {
      return e(c), t.Buffer.from(c.buffer, c.byteOffset, c.length);
    }
    W.uint8ArrayToBuffer = r;
    let n = class {
      constructor(l, I) {
        if (!Number.isInteger(l)) throw new TypeError("span must be an integer");
        this.span = l, this.property = I;
      }
      makeDestinationObject() {
        return {};
      }
      getSpan(l, I) {
        if (0 > this.span) throw new RangeError("indeterminate span");
        return this.span;
      }
      replicate(l) {
        const I = Object.create(this.constructor.prototype);
        return Object.assign(I, this), I.property = l, I;
      }
      fromArray(l) {}
    };
    W.Layout = n;
    function a(c, l) {
      return l.property ? c + "[" + l.property + "]" : c;
    }
    W.nameWithProperty = a;
    function i(c, l) {
      if (typeof c != "function") throw new TypeError("Class must be constructor");
      if (Object.prototype.hasOwnProperty.call(c, "layout_")) throw new Error("Class is already bound to a layout");
      if (!(l && l instanceof n)) throw new TypeError("layout must be a Layout");
      if (Object.prototype.hasOwnProperty.call(l, "boundConstructor_")) throw new Error("layout is already bound to a constructor");
      c.layout_ = l, l.boundConstructor_ = c, l.makeDestinationObject = () => new c(), Object.defineProperty(c.prototype, "encode", {
        value(I, _) {
          return l.encode(this, I, _);
        },
        writable: !0
      }), Object.defineProperty(c, "decode", {
        value(I, _) {
          return l.decode(I, _);
        },
        writable: !0
      });
    }
    W.bindConstructorLayout = i;
    class f extends n {
      isCount() {
        throw new Error("ExternalLayout is abstract");
      }
    }
    W.ExternalLayout = f;
    class g extends f {
      constructor(l = 1, I) {
        if (!Number.isInteger(l) || 0 >= l) throw new TypeError("elementSpan must be a (positive) integer");
        super(-1, I), this.elementSpan = l;
      }
      isCount() {
        return !0;
      }
      decode(l, I = 0) {
        e(l);
        const _ = l.length - I;
        return Math.floor(_ / this.elementSpan);
      }
      encode(l, I, _) {
        return 0;
      }
    }
    W.GreedyCount = g;
    class x extends f {
      constructor(l, I = 0, _) {
        if (!(l instanceof n)) throw new TypeError("layout must be a Layout");
        if (!Number.isInteger(I)) throw new TypeError("offset must be integer or undefined");
        super(l.span, _ || l.property), this.layout = l, this.offset = I;
      }
      isCount() {
        return this.layout instanceof A || this.layout instanceof w;
      }
      decode(l, I = 0) {
        return this.layout.decode(l, I + this.offset);
      }
      encode(l, I, _ = 0) {
        return this.layout.encode(l, I, _ + this.offset);
      }
    }
    W.OffsetLayout = x;
    class A extends n {
      constructor(l, I) {
        if (super(l, I), 6 < this.span) throw new RangeError("span must not exceed 6 bytes");
      }
      decode(l, I = 0) {
        return r(l).readUIntLE(I, this.span);
      }
      encode(l, I, _ = 0) {
        return r(I).writeUIntLE(l, _, this.span), this.span;
      }
    }
    W.UInt = A;
    class w extends n {
      constructor(l, I) {
        if (super(l, I), 6 < this.span) throw new RangeError("span must not exceed 6 bytes");
      }
      decode(l, I = 0) {
        return r(l).readUIntBE(I, this.span);
      }
      encode(l, I, _ = 0) {
        return r(I).writeUIntBE(l, _, this.span), this.span;
      }
    }
    W.UIntBE = w;
    class N extends n {
      constructor(l, I) {
        if (super(l, I), 6 < this.span) throw new RangeError("span must not exceed 6 bytes");
      }
      decode(l, I = 0) {
        return r(l).readIntLE(I, this.span);
      }
      encode(l, I, _ = 0) {
        return r(I).writeIntLE(l, _, this.span), this.span;
      }
    }
    W.Int = N;
    class K extends n {
      constructor(l, I) {
        if (super(l, I), 6 < this.span) throw new RangeError("span must not exceed 6 bytes");
      }
      decode(l, I = 0) {
        return r(l).readIntBE(I, this.span);
      }
      encode(l, I, _ = 0) {
        return r(I).writeIntBE(l, _, this.span), this.span;
      }
    }
    W.IntBE = K;
    const T = Math.pow(2, 32);
    function $(c) {
      const l = Math.floor(c / T),
        I = c - l * T;
      return {
        hi32: l,
        lo32: I
      };
    }
    function z(c, l) {
      return c * T + l;
    }
    class k extends n {
      constructor(l) {
        super(8, l);
      }
      decode(l, I = 0) {
        const _ = r(l),
          q = _.readUInt32LE(I),
          Q = _.readUInt32LE(I + 4);
        return z(Q, q);
      }
      encode(l, I, _ = 0) {
        const q = $(l),
          Q = r(I);
        return Q.writeUInt32LE(q.lo32, _), Q.writeUInt32LE(q.hi32, _ + 4), 8;
      }
    }
    W.NearUInt64 = k;
    class V extends n {
      constructor(l) {
        super(8, l);
      }
      decode(l, I = 0) {
        const _ = r(l),
          q = _.readUInt32BE(I),
          Q = _.readUInt32BE(I + 4);
        return z(q, Q);
      }
      encode(l, I, _ = 0) {
        const q = $(l),
          Q = r(I);
        return Q.writeUInt32BE(q.hi32, _), Q.writeUInt32BE(q.lo32, _ + 4), 8;
      }
    }
    W.NearUInt64BE = V;
    class G extends n {
      constructor(l) {
        super(8, l);
      }
      decode(l, I = 0) {
        const _ = r(l),
          q = _.readUInt32LE(I),
          Q = _.readInt32LE(I + 4);
        return z(Q, q);
      }
      encode(l, I, _ = 0) {
        const q = $(l),
          Q = r(I);
        return Q.writeUInt32LE(q.lo32, _), Q.writeInt32LE(q.hi32, _ + 4), 8;
      }
    }
    W.NearInt64 = G;
    class X extends n {
      constructor(l) {
        super(8, l);
      }
      decode(l, I = 0) {
        const _ = r(l),
          q = _.readInt32BE(I),
          Q = _.readUInt32BE(I + 4);
        return z(q, Q);
      }
      encode(l, I, _ = 0) {
        const q = $(l),
          Q = r(I);
        return Q.writeInt32BE(q.hi32, _), Q.writeUInt32BE(q.lo32, _ + 4), 8;
      }
    }
    W.NearInt64BE = X;
    class nt extends n {
      constructor(l) {
        super(4, l);
      }
      decode(l, I = 0) {
        return r(l).readFloatLE(I);
      }
      encode(l, I, _ = 0) {
        return r(I).writeFloatLE(l, _), 4;
      }
    }
    W.Float = nt;
    class Y extends n {
      constructor(l) {
        super(4, l);
      }
      decode(l, I = 0) {
        return r(l).readFloatBE(I);
      }
      encode(l, I, _ = 0) {
        return r(I).writeFloatBE(l, _), 4;
      }
    }
    W.FloatBE = Y;
    class tt extends n {
      constructor(l) {
        super(8, l);
      }
      decode(l, I = 0) {
        return r(l).readDoubleLE(I);
      }
      encode(l, I, _ = 0) {
        return r(I).writeDoubleLE(l, _), 8;
      }
    }
    W.Double = tt;
    class st extends n {
      constructor(l) {
        super(8, l);
      }
      decode(l, I = 0) {
        return r(l).readDoubleBE(I);
      }
      encode(l, I, _ = 0) {
        return r(I).writeDoubleBE(l, _), 8;
      }
    }
    W.DoubleBE = st;
    class et extends n {
      constructor(l, I, _) {
        if (!(l instanceof n)) throw new TypeError("elementLayout must be a Layout");
        if (!(I instanceof f && I.isCount() || Number.isInteger(I) && 0 <= I)) throw new TypeError("count must be non-negative integer or an unsigned integer ExternalLayout");
        let q = -1;
        !(I instanceof f) && 0 < l.span && (q = I * l.span), super(q, _), this.elementLayout = l, this.count = I;
      }
      getSpan(l, I = 0) {
        if (0 <= this.span) return this.span;
        let _ = 0,
          q = this.count;
        if (q instanceof f && (q = q.decode(l, I)), 0 < this.elementLayout.span) _ = q * this.elementLayout.span;else {
          let Q = 0;
          for (; Q < q;) _ += this.elementLayout.getSpan(l, I + _), ++Q;
        }
        return _;
      }
      decode(l, I = 0) {
        const _ = [];
        let q = 0,
          Q = this.count;
        for (Q instanceof f && (Q = Q.decode(l, I)); q < Q;) _.push(this.elementLayout.decode(l, I)), I += this.elementLayout.getSpan(l, I), q += 1;
        return _;
      }
      encode(l, I, _ = 0) {
        const q = this.elementLayout,
          Q = l.reduce((it, ft) => it + q.encode(ft, I, _ + it), 0);
        return this.count instanceof f && this.count.encode(l.length, I, _), Q;
      }
    }
    W.Sequence = et;
    class F extends n {
      constructor(l, I, _) {
        if (!(Array.isArray(l) && l.reduce((Q, it) => Q && it instanceof n, !0))) throw new TypeError("fields must be array of Layout instances");
        typeof I == "boolean" && _ === void 0 && (_ = I, I = void 0);
        for (const Q of l) if (0 > Q.span && Q.property === void 0) throw new Error("fields cannot contain unnamed variable-length layout");
        let q = -1;
        try {
          q = l.reduce((Q, it) => Q + it.getSpan(), 0);
        } catch {}
        super(q, I), this.fields = l, this.decodePrefixes = !!_;
      }
      getSpan(l, I = 0) {
        if (0 <= this.span) return this.span;
        let _ = 0;
        try {
          _ = this.fields.reduce((q, Q) => {
            const it = Q.getSpan(l, I);
            return I += it, q + it;
          }, 0);
        } catch {
          throw new RangeError("indeterminate span");
        }
        return _;
      }
      decode(l, I = 0) {
        e(l);
        const _ = this.makeDestinationObject();
        for (const q of this.fields) if (q.property !== void 0 && (_[q.property] = q.decode(l, I)), I += q.getSpan(l, I), this.decodePrefixes && l.length === I) break;
        return _;
      }
      encode(l, I, _ = 0) {
        const q = _;
        let Q = 0,
          it = 0;
        for (const ft of this.fields) {
          let Ot = ft.span;
          if (it = 0 < Ot ? Ot : 0, ft.property !== void 0) {
            const gt = l[ft.property];
            gt !== void 0 && (it = ft.encode(gt, I, _), 0 > Ot && (Ot = ft.getSpan(I, _)));
          }
          Q = _, _ += Ot;
        }
        return Q + it - q;
      }
      fromArray(l) {
        const I = this.makeDestinationObject();
        for (const _ of this.fields) _.property !== void 0 && 0 < l.length && (I[_.property] = l.shift());
        return I;
      }
      layoutFor(l) {
        if (typeof l != "string") throw new TypeError("property must be string");
        for (const I of this.fields) if (I.property === l) return I;
      }
      offsetOf(l) {
        if (typeof l != "string") throw new TypeError("property must be string");
        let I = 0;
        for (const _ of this.fields) {
          if (_.property === l) return I;
          0 > _.span ? I = -1 : 0 <= I && (I += _.span);
        }
      }
    }
    W.Structure = F;
    class U {
      constructor(l) {
        this.property = l;
      }
      decode(l, I) {
        throw new Error("UnionDiscriminator is abstract");
      }
      encode(l, I, _) {
        throw new Error("UnionDiscriminator is abstract");
      }
    }
    W.UnionDiscriminator = U;
    class D extends U {
      constructor(l, I) {
        if (!(l instanceof f && l.isCount())) throw new TypeError("layout must be an unsigned integer ExternalLayout");
        super(I || l.property || "variant"), this.layout = l;
      }
      decode(l, I) {
        return this.layout.decode(l, I);
      }
      encode(l, I, _) {
        return this.layout.encode(l, I, _);
      }
    }
    W.UnionLayoutDiscriminator = D;
    class j extends n {
      constructor(l, I, _) {
        let q;
        if (l instanceof A || l instanceof w) q = new D(new x(l));else if (l instanceof f && l.isCount()) q = new D(l);else if (l instanceof U) q = l;else throw new TypeError("discr must be a UnionDiscriminator or an unsigned integer layout");
        if (I === void 0 && (I = null), !(I === null || I instanceof n)) throw new TypeError("defaultLayout must be null or a Layout");
        if (I !== null) {
          if (0 > I.span) throw new Error("defaultLayout must have constant span");
          I.property === void 0 && (I = I.replicate("content"));
        }
        let Q = -1;
        I && (Q = I.span, 0 <= Q && (l instanceof A || l instanceof w) && (Q += q.layout.span)), super(Q, _), this.discriminator = q, this.usesPrefixDiscriminator = l instanceof A || l instanceof w, this.defaultLayout = I, this.registry = {};
        let it = this.defaultGetSourceVariant.bind(this);
        this.getSourceVariant = function (ft) {
          return it(ft);
        }, this.configGetSourceVariant = function (ft) {
          it = ft.bind(this);
        };
      }
      getSpan(l, I = 0) {
        if (0 <= this.span) return this.span;
        const _ = this.getVariant(l, I);
        if (!_) throw new Error("unable to determine span for unrecognized variant");
        return _.getSpan(l, I);
      }
      defaultGetSourceVariant(l) {
        if (Object.prototype.hasOwnProperty.call(l, this.discriminator.property)) {
          if (this.defaultLayout && this.defaultLayout.property && Object.prototype.hasOwnProperty.call(l, this.defaultLayout.property)) return;
          const I = this.registry[l[this.discriminator.property]];
          if (I && (!I.layout || I.property && Object.prototype.hasOwnProperty.call(l, I.property))) return I;
        } else for (const I in this.registry) {
          const _ = this.registry[I];
          if (_.property && Object.prototype.hasOwnProperty.call(l, _.property)) return _;
        }
        throw new Error("unable to infer src variant");
      }
      decode(l, I = 0) {
        let _;
        const q = this.discriminator,
          Q = q.decode(l, I),
          it = this.registry[Q];
        if (it === void 0) {
          const ft = this.defaultLayout;
          let Ot = 0;
          this.usesPrefixDiscriminator && (Ot = q.layout.span), _ = this.makeDestinationObject(), _[q.property] = Q, _[ft.property] = ft.decode(l, I + Ot);
        } else _ = it.decode(l, I);
        return _;
      }
      encode(l, I, _ = 0) {
        const q = this.getSourceVariant(l);
        if (q === void 0) {
          const Q = this.discriminator,
            it = this.defaultLayout;
          let ft = 0;
          return this.usesPrefixDiscriminator && (ft = Q.layout.span), Q.encode(l[Q.property], I, _), ft + it.encode(l[it.property], I, _ + ft);
        }
        return q.encode(l, I, _);
      }
      addVariant(l, I, _) {
        const q = new v(this, l, I, _);
        return this.registry[l] = q, q;
      }
      getVariant(l, I = 0) {
        let _;
        return l instanceof Uint8Array ? _ = this.discriminator.decode(l, I) : _ = l, this.registry[_];
      }
    }
    W.Union = j;
    class v extends n {
      constructor(l, I, _, q) {
        if (!(l instanceof j)) throw new TypeError("union must be a Union");
        if (!Number.isInteger(I) || 0 > I) throw new TypeError("variant must be a (non-negative) integer");
        if (typeof _ == "string" && q === void 0 && (q = _, _ = null), _) {
          if (!(_ instanceof n)) throw new TypeError("layout must be a Layout");
          if (l.defaultLayout !== null && 0 <= _.span && _.span > l.defaultLayout.span) throw new Error("variant span exceeds span of containing union");
          if (typeof q != "string") throw new TypeError("variant must have a String property");
        }
        let Q = l.span;
        0 > l.span && (Q = _ ? _.span : 0, 0 <= Q && l.usesPrefixDiscriminator && (Q += l.discriminator.layout.span)), super(Q, q), this.union = l, this.variant = I, this.layout = _ || null;
      }
      getSpan(l, I = 0) {
        if (0 <= this.span) return this.span;
        let _ = 0;
        this.union.usesPrefixDiscriminator && (_ = this.union.discriminator.layout.span);
        let q = 0;
        return this.layout && (q = this.layout.getSpan(l, I + _)), _ + q;
      }
      decode(l, I = 0) {
        const _ = this.makeDestinationObject();
        if (this !== this.union.getVariant(l, I)) throw new Error("variant mismatch");
        let q = 0;
        return this.union.usesPrefixDiscriminator && (q = this.union.discriminator.layout.span), this.layout ? _[this.property] = this.layout.decode(l, I + q) : this.property ? _[this.property] = !0 : this.union.usesPrefixDiscriminator && (_[this.union.discriminator.property] = this.variant), _;
      }
      encode(l, I, _ = 0) {
        let q = 0;
        if (this.union.usesPrefixDiscriminator && (q = this.union.discriminator.layout.span), this.layout && !Object.prototype.hasOwnProperty.call(l, this.property)) throw new TypeError("variant lacks property " + this.property);
        this.union.discriminator.encode(this.variant, I, _);
        let Q = q;
        if (this.layout && (this.layout.encode(l[this.property], I, _ + q), Q += this.layout.getSpan(I, _ + q), 0 <= this.union.span && Q > this.union.span)) throw new Error("encoded variant overruns containing union");
        return Q;
      }
      fromArray(l) {
        if (this.layout) return this.layout.fromArray(l);
      }
    }
    W.VariantLayout = v;
    function s(c) {
      return 0 > c && (c += 4294967296), c;
    }
    class y extends n {
      constructor(l, I, _) {
        if (!(l instanceof A || l instanceof w)) throw new TypeError("word must be a UInt or UIntBE layout");
        if (typeof I == "string" && _ === void 0 && (_ = I, I = !1), 4 < l.span) throw new RangeError("word cannot exceed 32 bits");
        super(l.span, _), this.word = l, this.msb = !!I, this.fields = [];
        let q = 0;
        this._packedSetValue = function (Q) {
          return q = s(Q), this;
        }, this._packedGetValue = function () {
          return q;
        };
      }
      decode(l, I = 0) {
        const _ = this.makeDestinationObject(),
          q = this.word.decode(l, I);
        this._packedSetValue(q);
        for (const Q of this.fields) Q.property !== void 0 && (_[Q.property] = Q.decode(l));
        return _;
      }
      encode(l, I, _ = 0) {
        const q = this.word.decode(I, _);
        this._packedSetValue(q);
        for (const Q of this.fields) if (Q.property !== void 0) {
          const it = l[Q.property];
          it !== void 0 && Q.encode(it);
        }
        return this.word.encode(this._packedGetValue(), I, _);
      }
      addField(l, I) {
        const _ = new b(this, l, I);
        return this.fields.push(_), _;
      }
      addBoolean(l) {
        const I = new B(this, l);
        return this.fields.push(I), I;
      }
      fieldFor(l) {
        if (typeof l != "string") throw new TypeError("property must be string");
        for (const I of this.fields) if (I.property === l) return I;
      }
    }
    W.BitStructure = y;
    class b {
      constructor(l, I, _) {
        if (!(l instanceof y)) throw new TypeError("container must be a BitStructure");
        if (!Number.isInteger(I) || 0 >= I) throw new TypeError("bits must be positive integer");
        const q = 8 * l.span,
          Q = l.fields.reduce((it, ft) => it + ft.bits, 0);
        if (I + Q > q) throw new Error("bits too long for span remainder (" + (q - Q) + " of " + q + " remain)");
        this.container = l, this.bits = I, this.valueMask = (1 << I) - 1, I === 32 && (this.valueMask = 4294967295), this.start = Q, this.container.msb && (this.start = q - Q - I), this.wordMask = s(this.valueMask << this.start), this.property = _;
      }
      decode(l, I) {
        const _ = this.container._packedGetValue();
        return s(_ & this.wordMask) >>> this.start;
      }
      encode(l) {
        if (typeof l != "number" || !Number.isInteger(l) || l !== s(l & this.valueMask)) throw new TypeError(a("BitField.encode", this) + " value must be integer not exceeding " + this.valueMask);
        const I = this.container._packedGetValue(),
          _ = s(l << this.start);
        this.container._packedSetValue(s(I & ~this.wordMask) | _);
      }
    }
    W.BitField = b;
    class B extends b {
      constructor(l, I) {
        super(l, 1, I);
      }
      decode(l, I) {
        return !!super.decode(l, I);
      }
      encode(l) {
        typeof l == "boolean" && (l = +l), super.encode(l);
      }
    }
    W.Boolean = B;
    class S extends n {
      constructor(l, I) {
        if (!(l instanceof f && l.isCount() || Number.isInteger(l) && 0 <= l)) throw new TypeError("length must be positive integer or an unsigned integer ExternalLayout");
        let _ = -1;
        l instanceof f || (_ = l), super(_, I), this.length = l;
      }
      getSpan(l, I) {
        let _ = this.span;
        return 0 > _ && (_ = this.length.decode(l, I)), _;
      }
      decode(l, I = 0) {
        let _ = this.span;
        return 0 > _ && (_ = this.length.decode(l, I)), r(l).slice(I, I + _);
      }
      encode(l, I, _) {
        let q = this.length;
        if (this.length instanceof f && (q = l.length), !(l instanceof Uint8Array && q === l.length)) throw new TypeError(a("Blob.encode", this) + " requires (length " + q + ") Uint8Array as src");
        if (_ + q > I.length) throw new RangeError("encoding overruns Uint8Array");
        const Q = r(l);
        return r(I).write(Q.toString("hex"), _, q, "hex"), this.length instanceof f && this.length.encode(q, I, _), q;
      }
    }
    W.Blob = S;
    class O extends n {
      constructor(l) {
        super(-1, l);
      }
      getSpan(l, I = 0) {
        e(l);
        let _ = I;
        for (; _ < l.length && l[_] !== 0;) _ += 1;
        return 1 + _ - I;
      }
      decode(l, I = 0) {
        const _ = this.getSpan(l, I);
        return r(l).slice(I, I + _ - 1).toString("utf-8");
      }
      encode(l, I, _ = 0) {
        typeof l != "string" && (l = String(l));
        const q = t.Buffer.from(l, "utf8"),
          Q = q.length;
        if (_ + Q > I.length) throw new RangeError("encoding overruns Buffer");
        const it = r(I);
        return q.copy(it, _), it[_ + Q] = 0, Q + 1;
      }
    }
    W.CString = O;
    class C extends n {
      constructor(l, I) {
        if (typeof l == "string" && I === void 0 && (I = l, l = void 0), l === void 0) l = -1;else if (!Number.isInteger(l)) throw new TypeError("maxSpan must be an integer");
        super(-1, I), this.maxSpan = l;
      }
      getSpan(l, I = 0) {
        return e(l), l.length - I;
      }
      decode(l, I = 0) {
        const _ = this.getSpan(l, I);
        if (0 <= this.maxSpan && this.maxSpan < _) throw new RangeError("text length exceeds maxSpan");
        return r(l).slice(I, I + _).toString("utf-8");
      }
      encode(l, I, _ = 0) {
        typeof l != "string" && (l = String(l));
        const q = t.Buffer.from(l, "utf8"),
          Q = q.length;
        if (0 <= this.maxSpan && this.maxSpan < Q) throw new RangeError("text length exceeds maxSpan");
        if (_ + Q > I.length) throw new RangeError("encoding overruns Buffer");
        return q.copy(r(I), _), Q;
      }
    }
    W.UTF8 = C;
    class M extends n {
      constructor(l, I) {
        super(0, I), this.value = l;
      }
      decode(l, I) {
        return this.value;
      }
      encode(l, I, _) {
        return 0;
      }
    }
    return W.Constant = M, W.greedy = (c, l) => new g(c, l), W.offset = (c, l, I) => new x(c, l, I), W.u8 = c => new A(1, c), W.u16 = c => new A(2, c), W.u24 = c => new A(3, c), W.u32 = c => new A(4, c), W.u40 = c => new A(5, c), W.u48 = c => new A(6, c), W.nu64 = c => new k(c), W.u16be = c => new w(2, c), W.u24be = c => new w(3, c), W.u32be = c => new w(4, c), W.u40be = c => new w(5, c), W.u48be = c => new w(6, c), W.nu64be = c => new V(c), W.s8 = c => new N(1, c), W.s16 = c => new N(2, c), W.s24 = c => new N(3, c), W.s32 = c => new N(4, c), W.s40 = c => new N(5, c), W.s48 = c => new N(6, c), W.ns64 = c => new G(c), W.s16be = c => new K(2, c), W.s24be = c => new K(3, c), W.s32be = c => new K(4, c), W.s40be = c => new K(5, c), W.s48be = c => new K(6, c), W.ns64be = c => new X(c), W.f32 = c => new nt(c), W.f32be = c => new Y(c), W.f64 = c => new tt(c), W.f64be = c => new st(c), W.struct = (c, l, I) => new F(c, l, I), W.bits = (c, l, I) => new y(c, l, I), W.seq = (c, l, I) => new et(c, l, I), W.union = (c, l, I) => new j(c, l, I), W.unionLayoutDiscriminator = (c, l) => new D(c, l), W.blob = (c, l) => new S(c, l), W.cstr = c => new O(c), W.utf8 = (c, l) => new C(c, l), W.constant = (c, l) => new M(c, l), W;
  }
  var R = Pu(),
    qu = 8078e3,
    Ku = 8078001,
    $u = 8078004,
    Zu = 8078005,
    Hu = 8078006,
    Wu = 8078011;
  function Zo(t) {
    return Array.isArray(t) ? "%5B" + t.map(Zo).join("%2C%20") + "%5D" : typeof t == "bigint" ? `${t}n` : encodeURIComponent(String(t != null && Object.getPrototypeOf(t) === null ? {
      ...t
    } : t));
  }
  function Vu([t, e]) {
    return `${t}=${Zo(e)}`;
  }
  function Yu(t) {
    const e = Object.entries(t).map(Vu).join("&");
    return btoa(e);
  }
  function Gu(t, e = {}) {
    {
      let r = `Solana error #${t}; Decode this error by running \`npx @solana/errors decode -- ${t}`;
      return Object.keys(e).length && (r += ` '${Yu(e)}'`), `${r}\``;
    }
  }
  var ir = class extends Error {
    cause = this.cause;
    context;
    constructor(...[e, r]) {
      let n, a;
      if (r) {
        const {
          cause: f,
          ...g
        } = r;
        f && (a = {
          cause: f
        }), Object.keys(g).length > 0 && (n = g);
      }
      const i = Gu(e, n);
      super(i, a), this.context = {
        __code: e,
        ...n
      }, this.name = "SolanaError";
    }
  };
  function Xu(t, e) {
    return "fixedSize" in e ? e.fixedSize : e.getSizeFromValue(t);
  }
  function Qu(t) {
    return Object.freeze({
      ...t,
      encode: e => {
        const r = new Uint8Array(Xu(e, t));
        return t.write(e, r, 0), r;
      }
    });
  }
  function Ju(t) {
    return Object.freeze({
      ...t,
      decode: (e, r = 0) => t.read(e, r)[0]
    });
  }
  function or(t) {
    return "fixedSize" in t && typeof t.fixedSize == "number";
  }
  function tc(t, e) {
    if (or(t) !== or(e)) throw new ir($u);
    if (or(t) && or(e) && t.fixedSize !== e.fixedSize) throw new ir(Zu, {
      decoderFixedSize: e.fixedSize,
      encoderFixedSize: t.fixedSize
    });
    if (!or(t) && !or(e) && t.maxSize !== e.maxSize) throw new ir(Hu, {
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
  function ec(t, e, r = 0) {
    if (e.length - r <= 0) throw new ir(qu, {
      codecDescription: t
    });
  }
  function rc(t, e, r, n = 0) {
    const a = r.length - n;
    if (a < e) throw new ir(Ku, {
      bytesLength: a,
      codecDescription: t,
      expected: e
    });
  }
  function nc(t, e, r, n) {
    if (n < e || n > r) throw new ir(Wu, {
      codecDescription: t,
      max: r,
      min: e,
      value: n
    });
  }
  function Ho(t) {
    return t?.endian !== 1;
  }
  function ic(t) {
    return Qu({
      fixedSize: t.size,
      write(e, r, n) {
        t.range && nc(t.name, t.range[0], t.range[1], e);
        const a = new ArrayBuffer(t.size);
        return t.set(new DataView(a), e, Ho(t.config)), r.set(new Uint8Array(a), n), n + t.size;
      }
    });
  }
  function oc(t) {
    return Ju({
      fixedSize: t.size,
      read(e, r = 0) {
        ec(t.name, e, r), rc(t.name, t.size, e, r);
        const n = new DataView(sc(e, r, t.size));
        return [t.get(n, Ho(t.config)), r + t.size];
      }
    });
  }
  function sc(t, e, r) {
    const n = t.byteOffset + (e ?? 0),
      a = r ?? t.byteLength;
    return t.buffer.slice(n, n + a);
  }
  var ac = (t = {}) => ic({
      config: t,
      name: "u64",
      range: [0n, BigInt("0xffffffffffffffff")],
      set: (e, r, n) => e.setBigUint64(0, BigInt(r), n),
      size: 8
    }),
    uc = (t = {}) => oc({
      config: t,
      get: (e, r) => e.getBigUint64(0, r),
      name: "u64",
      size: 8
    }),
    cc = (t = {}) => tc(ac(t), uc(t));
  class fc extends TypeError {
    constructor(e, r) {
      let n;
      const {
          message: a,
          explanation: i,
          ...f
        } = e,
        {
          path: g
        } = e,
        x = g.length === 0 ? a : `At path: ${g.join(".")} -- ${a}`;
      super(i ?? x), i != null && (this.cause = x), Object.assign(this, f), this.name = this.constructor.name, this.failures = () => n ?? (n = [e, ...r()]);
    }
  }
  function hc(t) {
    return mr(t) && typeof t[Symbol.iterator] == "function";
  }
  function mr(t) {
    return typeof t == "object" && t != null;
  }
  function Vr(t) {
    return mr(t) && !Array.isArray(t);
  }
  function xe(t) {
    return typeof t == "symbol" ? t.toString() : typeof t == "string" ? JSON.stringify(t) : `${t}`;
  }
  function lc(t) {
    const {
      done: e,
      value: r
    } = t.next();
    return e ? void 0 : r;
  }
  function dc(t, e, r, n) {
    if (t === !0) return;
    t === !1 ? t = {} : typeof t == "string" && (t = {
      message: t
    });
    const {
        path: a,
        branch: i
      } = e,
      {
        type: f
      } = r,
      {
        refinement: g,
        message: x = `Expected a value of type \`${f}\`${g ? ` with refinement \`${g}\`` : ""}, but received: \`${xe(n)}\``
      } = t;
    return {
      value: n,
      type: f,
      refinement: g,
      key: a[a.length - 1],
      path: a,
      branch: i,
      ...t,
      message: x
    };
  }
  function* Wo(t, e, r, n) {
    hc(t) || (t = [t]);
    for (const a of t) {
      const i = dc(a, e, r, n);
      i && (yield i);
    }
  }
  function* Cn(t, e, r = {}) {
    const {
        path: n = [],
        branch: a = [t],
        coerce: i = !1,
        mask: f = !1
      } = r,
      g = {
        path: n,
        branch: a,
        mask: f
      };
    i && (t = e.coercer(t, g));
    let x = "valid";
    for (const A of e.validator(t, g)) A.explanation = r.message, x = "not_valid", yield [A, void 0];
    for (let [A, w, N] of e.entries(t, g)) {
      const K = Cn(w, N, {
        path: A === void 0 ? n : [...n, A],
        branch: A === void 0 ? a : [...a, w],
        coerce: i,
        mask: f,
        message: r.message
      });
      for (const T of K) T[0] ? (x = T[0].refinement != null ? "not_refined" : "not_valid", yield [T[0], void 0]) : i && (w = T[1], A === void 0 ? t = w : t instanceof Map ? t.set(A, w) : t instanceof Set ? t.add(w) : mr(t) && (w !== void 0 || A in t) && (t[A] = w));
    }
    if (x !== "not_valid") for (const A of e.refiner(t, g)) A.explanation = r.message, x = "not_refined", yield [A, void 0];
    x === "valid" && (yield [void 0, t]);
  }
  let Se = class {
    constructor(e) {
      const {
        type: r,
        schema: n,
        validator: a,
        refiner: i,
        coercer: f = x => x,
        entries: g = function* () {}
      } = e;
      this.type = r, this.schema = n, this.entries = g, this.coercer = f, a ? this.validator = (x, A) => {
        const w = a(x, A);
        return Wo(w, A, this, x);
      } : this.validator = () => [], i ? this.refiner = (x, A) => {
        const w = i(x, A);
        return Wo(w, A, this, x);
      } : this.refiner = () => [];
    }
    assert(e, r) {
      return pc(e, this, r);
    }
    create(e, r) {
      return xr(e, this, r);
    }
    is(e) {
      return Vo(e, this);
    }
    mask(e, r) {
      return gc(e, this, r);
    }
    validate(e, r = {}) {
      return br(e, this, r);
    }
  };
  function pc(t, e, r) {
    const n = br(t, e, {
      message: r
    });
    if (n[0]) throw n[0];
  }
  function xr(t, e, r) {
    const n = br(t, e, {
      coerce: !0,
      message: r
    });
    if (n[0]) throw n[0];
    return n[1];
  }
  function gc(t, e, r) {
    const n = br(t, e, {
      coerce: !0,
      mask: !0,
      message: r
    });
    if (n[0]) throw n[0];
    return n[1];
  }
  function Vo(t, e) {
    return !br(t, e)[0];
  }
  function br(t, e, r = {}) {
    const n = Cn(t, e, r),
      a = lc(n);
    return a[0] ? [new fc(a[0], function* () {
      for (const f of n) f[0] && (yield f[0]);
    }), void 0] : [void 0, a[1]];
  }
  function Ze(t, e) {
    return new Se({
      type: t,
      schema: null,
      validator: e
    });
  }
  function yc() {
    return Ze("any", () => !0);
  }
  function at(t) {
    return new Se({
      type: "array",
      schema: t,
      *entries(e) {
        if (t && Array.isArray(e)) for (const [r, n] of e.entries()) yield [r, n, t];
      },
      coercer(e) {
        return Array.isArray(e) ? e.slice() : e;
      },
      validator(e) {
        return Array.isArray(e) || `Expected an array value, but received: ${xe(e)}`;
      }
    });
  }
  function _e() {
    return Ze("boolean", t => typeof t == "boolean");
  }
  function jn(t) {
    return Ze("instance", e => e instanceof t || `Expected a \`${t.name}\` instance, but received: ${xe(e)}`);
  }
  function kt(t) {
    const e = xe(t),
      r = typeof t;
    return new Se({
      type: "literal",
      schema: r === "string" || r === "number" || r === "boolean" ? t : null,
      validator(n) {
        return n === t || `Expected the literal \`${e}\`, but received: ${xe(n)}`;
      }
    });
  }
  function wc() {
    return Ze("never", () => !1);
  }
  function ut(t) {
    return new Se({
      ...t,
      validator: (e, r) => e === null || t.validator(e, r),
      refiner: (e, r) => e === null || t.refiner(e, r)
    });
  }
  function H() {
    return Ze("number", t => typeof t == "number" && !isNaN(t) || `Expected a number, but received: ${xe(t)}`);
  }
  function ht(t) {
    return new Se({
      ...t,
      validator: (e, r) => e === void 0 || t.validator(e, r),
      refiner: (e, r) => e === void 0 || t.refiner(e, r)
    });
  }
  function Yo(t, e) {
    return new Se({
      type: "record",
      schema: null,
      *entries(r) {
        if (mr(r)) for (const n in r) {
          const a = r[n];
          yield [n, n, t], yield [n, a, e];
        }
      },
      validator(r) {
        return Vr(r) || `Expected an object, but received: ${xe(r)}`;
      },
      coercer(r) {
        return Vr(r) ? {
          ...r
        } : r;
      }
    });
  }
  function rt() {
    return Ze("string", t => typeof t == "string" || `Expected a string, but received: ${xe(t)}`);
  }
  function Pn(t) {
    const e = wc();
    return new Se({
      type: "tuple",
      schema: null,
      *entries(r) {
        if (Array.isArray(r)) {
          const n = Math.max(t.length, r.length);
          for (let a = 0; a < n; a++) yield [a, r[a], t[a] || e];
        }
      },
      validator(r) {
        return Array.isArray(r) || `Expected an array, but received: ${xe(r)}`;
      },
      coercer(r) {
        return Array.isArray(r) ? r.slice() : r;
      }
    });
  }
  function J(t) {
    const e = Object.keys(t);
    return new Se({
      type: "type",
      schema: t,
      *entries(r) {
        if (mr(r)) for (const n of e) yield [n, r[n], t[n]];
      },
      validator(r) {
        return Vr(r) || `Expected an object, but received: ${xe(r)}`;
      },
      coercer(r) {
        return Vr(r) ? {
          ...r
        } : r;
      }
    });
  }
  function fe(t) {
    const e = t.map(r => r.type).join(" | ");
    return new Se({
      type: "union",
      schema: null,
      coercer(r, n) {
        for (const a of t) {
          const [i, f] = a.validate(r, {
            coerce: !0,
            mask: n.mask
          });
          if (!i) return f;
        }
        return r;
      },
      validator(r, n) {
        const a = [];
        for (const i of t) {
          const [...f] = Cn(r, i, n),
            [g] = f;
          if (g[0]) for (const [x] of f) x && a.push(x);else return [];
        }
        return [`Expected the value to satisfy a union of \`${e}\`, but received: ${xe(r)}`, ...a];
      }
    });
  }
  function sr() {
    return Ze("unknown", () => !0);
  }
  function Er(t, e, r) {
    return new Se({
      ...t,
      coercer: (n, a) => Vo(n, e) ? t.coercer(r(n, a), a) : t.coercer(n, a)
    });
  }
  var Yr,
    mc = new Uint8Array(16);
  function Go() {
    if (!Yr && (Yr = typeof crypto < "u" && crypto.getRandomValues && crypto.getRandomValues.bind(crypto) || typeof msCrypto < "u" && typeof msCrypto.getRandomValues == "function" && msCrypto.getRandomValues.bind(msCrypto), !Yr)) throw new Error("crypto.getRandomValues() not supported. See https://github.com/uuidjs/uuid#getrandomvalues-not-supported");
    return Yr(mc);
  }
  const xc = /^(?:[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}|00000000-0000-0000-0000-000000000000)$/i;
  function Gr(t) {
    return typeof t == "string" && xc.test(t);
  }
  for (var ee = [], qn = 0; qn < 256; ++qn) ee.push((qn + 256).toString(16).substr(1));
  function Xr(t) {
    var e = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : 0,
      r = (ee[t[e + 0]] + ee[t[e + 1]] + ee[t[e + 2]] + ee[t[e + 3]] + "-" + ee[t[e + 4]] + ee[t[e + 5]] + "-" + ee[t[e + 6]] + ee[t[e + 7]] + "-" + ee[t[e + 8]] + ee[t[e + 9]] + "-" + ee[t[e + 10]] + ee[t[e + 11]] + ee[t[e + 12]] + ee[t[e + 13]] + ee[t[e + 14]] + ee[t[e + 15]]).toLowerCase();
    if (!Gr(r)) throw TypeError("Stringified UUID is invalid");
    return r;
  }
  var Xo,
    Kn,
    $n = 0,
    Zn = 0;
  function bc(t, e, r) {
    var n = e && r || 0,
      a = e || new Array(16);
    t = t || {};
    var i = t.node || Xo,
      f = t.clockseq !== void 0 ? t.clockseq : Kn;
    if (i == null || f == null) {
      var g = t.random || (t.rng || Go)();
      i == null && (i = Xo = [g[0] | 1, g[1], g[2], g[3], g[4], g[5]]), f == null && (f = Kn = (g[6] << 8 | g[7]) & 16383);
    }
    var x = t.msecs !== void 0 ? t.msecs : Date.now(),
      A = t.nsecs !== void 0 ? t.nsecs : Zn + 1,
      w = x - $n + (A - Zn) / 1e4;
    if (w < 0 && t.clockseq === void 0 && (f = f + 1 & 16383), (w < 0 || x > $n) && t.nsecs === void 0 && (A = 0), A >= 1e4) throw new Error("uuid.v1(): Can't create more than 10M uuids/sec");
    $n = x, Zn = A, Kn = f, x += 122192928e5;
    var N = ((x & 268435455) * 1e4 + A) % 4294967296;
    a[n++] = N >>> 24 & 255, a[n++] = N >>> 16 & 255, a[n++] = N >>> 8 & 255, a[n++] = N & 255;
    var K = x / 4294967296 * 1e4 & 268435455;
    a[n++] = K >>> 8 & 255, a[n++] = K & 255, a[n++] = K >>> 24 & 15 | 16, a[n++] = K >>> 16 & 255, a[n++] = f >>> 8 | 128, a[n++] = f & 255;
    for (var T = 0; T < 6; ++T) a[n + T] = i[T];
    return e || Xr(a);
  }
  function Qo(t) {
    if (!Gr(t)) throw TypeError("Invalid UUID");
    var e,
      r = new Uint8Array(16);
    return r[0] = (e = parseInt(t.slice(0, 8), 16)) >>> 24, r[1] = e >>> 16 & 255, r[2] = e >>> 8 & 255, r[3] = e & 255, r[4] = (e = parseInt(t.slice(9, 13), 16)) >>> 8, r[5] = e & 255, r[6] = (e = parseInt(t.slice(14, 18), 16)) >>> 8, r[7] = e & 255, r[8] = (e = parseInt(t.slice(19, 23), 16)) >>> 8, r[9] = e & 255, r[10] = (e = parseInt(t.slice(24, 36), 16)) / 1099511627776 & 255, r[11] = e / 4294967296 & 255, r[12] = e >>> 24 & 255, r[13] = e >>> 16 & 255, r[14] = e >>> 8 & 255, r[15] = e & 255, r;
  }
  function Ec(t) {
    t = unescape(encodeURIComponent(t));
    for (var e = [], r = 0; r < t.length; ++r) e.push(t.charCodeAt(r));
    return e;
  }
  var vc = "6ba7b810-9dad-11d1-80b4-00c04fd430c8",
    Ic = "6ba7b811-9dad-11d1-80b4-00c04fd430c8";
  function Jo(t, e, r) {
    function n(a, i, f, g) {
      if (typeof a == "string" && (a = Ec(a)), typeof i == "string" && (i = Qo(i)), i.length !== 16) throw TypeError("Namespace must be array-like (16 iterable integer values, 0-255)");
      var x = new Uint8Array(16 + a.length);
      if (x.set(i), x.set(a, i.length), x = r(x), x[6] = x[6] & 15 | e, x[8] = x[8] & 63 | 128, f) {
        g = g || 0;
        for (var A = 0; A < 16; ++A) f[g + A] = x[A];
        return f;
      }
      return Xr(x);
    }
    try {
      n.name = t;
    } catch {}
    return n.DNS = vc, n.URL = Ic, n;
  }
  function Mc(t) {
    if (typeof t == "string") {
      var e = unescape(encodeURIComponent(t));
      t = new Uint8Array(e.length);
      for (var r = 0; r < e.length; ++r) t[r] = e.charCodeAt(r);
    }
    return Bc(Ac(Sc(t), t.length * 8));
  }
  function Bc(t) {
    for (var e = [], r = t.length * 32, n = "0123456789abcdef", a = 0; a < r; a += 8) {
      var i = t[a >> 5] >>> a % 32 & 255,
        f = parseInt(n.charAt(i >>> 4 & 15) + n.charAt(i & 15), 16);
      e.push(f);
    }
    return e;
  }
  function ts(t) {
    return (t + 64 >>> 9 << 4) + 14 + 1;
  }
  function Ac(t, e) {
    t[e >> 5] |= 128 << e % 32, t[ts(e) - 1] = e;
    for (var r = 1732584193, n = -271733879, a = -1732584194, i = 271733878, f = 0; f < t.length; f += 16) {
      var g = r,
        x = n,
        A = a,
        w = i;
      r = ne(r, n, a, i, t[f], 7, -680876936), i = ne(i, r, n, a, t[f + 1], 12, -389564586), a = ne(a, i, r, n, t[f + 2], 17, 606105819), n = ne(n, a, i, r, t[f + 3], 22, -1044525330), r = ne(r, n, a, i, t[f + 4], 7, -176418897), i = ne(i, r, n, a, t[f + 5], 12, 1200080426), a = ne(a, i, r, n, t[f + 6], 17, -1473231341), n = ne(n, a, i, r, t[f + 7], 22, -45705983), r = ne(r, n, a, i, t[f + 8], 7, 1770035416), i = ne(i, r, n, a, t[f + 9], 12, -1958414417), a = ne(a, i, r, n, t[f + 10], 17, -42063), n = ne(n, a, i, r, t[f + 11], 22, -1990404162), r = ne(r, n, a, i, t[f + 12], 7, 1804603682), i = ne(i, r, n, a, t[f + 13], 12, -40341101), a = ne(a, i, r, n, t[f + 14], 17, -1502002290), n = ne(n, a, i, r, t[f + 15], 22, 1236535329), r = ie(r, n, a, i, t[f + 1], 5, -165796510), i = ie(i, r, n, a, t[f + 6], 9, -1069501632), a = ie(a, i, r, n, t[f + 11], 14, 643717713), n = ie(n, a, i, r, t[f], 20, -373897302), r = ie(r, n, a, i, t[f + 5], 5, -701558691), i = ie(i, r, n, a, t[f + 10], 9, 38016083), a = ie(a, i, r, n, t[f + 15], 14, -660478335), n = ie(n, a, i, r, t[f + 4], 20, -405537848), r = ie(r, n, a, i, t[f + 9], 5, 568446438), i = ie(i, r, n, a, t[f + 14], 9, -1019803690), a = ie(a, i, r, n, t[f + 3], 14, -187363961), n = ie(n, a, i, r, t[f + 8], 20, 1163531501), r = ie(r, n, a, i, t[f + 13], 5, -1444681467), i = ie(i, r, n, a, t[f + 2], 9, -51403784), a = ie(a, i, r, n, t[f + 7], 14, 1735328473), n = ie(n, a, i, r, t[f + 12], 20, -1926607734), r = oe(r, n, a, i, t[f + 5], 4, -378558), i = oe(i, r, n, a, t[f + 8], 11, -2022574463), a = oe(a, i, r, n, t[f + 11], 16, 1839030562), n = oe(n, a, i, r, t[f + 14], 23, -35309556), r = oe(r, n, a, i, t[f + 1], 4, -1530992060), i = oe(i, r, n, a, t[f + 4], 11, 1272893353), a = oe(a, i, r, n, t[f + 7], 16, -155497632), n = oe(n, a, i, r, t[f + 10], 23, -1094730640), r = oe(r, n, a, i, t[f + 13], 4, 681279174), i = oe(i, r, n, a, t[f], 11, -358537222), a = oe(a, i, r, n, t[f + 3], 16, -722521979), n = oe(n, a, i, r, t[f + 6], 23, 76029189), r = oe(r, n, a, i, t[f + 9], 4, -640364487), i = oe(i, r, n, a, t[f + 12], 11, -421815835), a = oe(a, i, r, n, t[f + 15], 16, 530742520), n = oe(n, a, i, r, t[f + 2], 23, -995338651), r = se(r, n, a, i, t[f], 6, -198630844), i = se(i, r, n, a, t[f + 7], 10, 1126891415), a = se(a, i, r, n, t[f + 14], 15, -1416354905), n = se(n, a, i, r, t[f + 5], 21, -57434055), r = se(r, n, a, i, t[f + 12], 6, 1700485571), i = se(i, r, n, a, t[f + 3], 10, -1894986606), a = se(a, i, r, n, t[f + 10], 15, -1051523), n = se(n, a, i, r, t[f + 1], 21, -2054922799), r = se(r, n, a, i, t[f + 8], 6, 1873313359), i = se(i, r, n, a, t[f + 15], 10, -30611744), a = se(a, i, r, n, t[f + 6], 15, -1560198380), n = se(n, a, i, r, t[f + 13], 21, 1309151649), r = se(r, n, a, i, t[f + 4], 6, -145523070), i = se(i, r, n, a, t[f + 11], 10, -1120210379), a = se(a, i, r, n, t[f + 2], 15, 718787259), n = se(n, a, i, r, t[f + 9], 21, -343485551), r = Ce(r, g), n = Ce(n, x), a = Ce(a, A), i = Ce(i, w);
    }
    return [r, n, a, i];
  }
  function Sc(t) {
    if (t.length === 0) return [];
    for (var e = t.length * 8, r = new Uint32Array(ts(e)), n = 0; n < e; n += 8) r[n >> 5] |= (t[n / 8] & 255) << n % 32;
    return r;
  }
  function Ce(t, e) {
    var r = (t & 65535) + (e & 65535),
      n = (t >> 16) + (e >> 16) + (r >> 16);
    return n << 16 | r & 65535;
  }
  function _c(t, e) {
    return t << e | t >>> 32 - e;
  }
  function Qr(t, e, r, n, a, i) {
    return Ce(_c(Ce(Ce(e, t), Ce(n, i)), a), r);
  }
  function ne(t, e, r, n, a, i, f) {
    return Qr(e & r | ~e & n, t, e, a, i, f);
  }
  function ie(t, e, r, n, a, i, f) {
    return Qr(e & n | r & ~n, t, e, a, i, f);
  }
  function oe(t, e, r, n, a, i, f) {
    return Qr(e ^ r ^ n, t, e, a, i, f);
  }
  function se(t, e, r, n, a, i, f) {
    return Qr(r ^ (e | ~n), t, e, a, i, f);
  }
  var Nc = Jo("v3", 48, Mc);
  function Tc(t, e, r) {
    t = t || {};
    var n = t.random || (t.rng || Go)();
    if (n[6] = n[6] & 15 | 64, n[8] = n[8] & 63 | 128, e) {
      r = r || 0;
      for (var a = 0; a < 16; ++a) e[r + a] = n[a];
      return e;
    }
    return Xr(n);
  }
  function kc(t, e, r, n) {
    switch (t) {
      case 0:
        return e & r ^ ~e & n;
      case 1:
        return e ^ r ^ n;
      case 2:
        return e & r ^ e & n ^ r & n;
      case 3:
        return e ^ r ^ n;
    }
  }
  function Hn(t, e) {
    return t << e | t >>> 32 - e;
  }
  function Lc(t) {
    var e = [1518500249, 1859775393, 2400959708, 3395469782],
      r = [1732584193, 4023233417, 2562383102, 271733878, 3285377520];
    if (typeof t == "string") {
      var n = unescape(encodeURIComponent(t));
      t = [];
      for (var a = 0; a < n.length; ++a) t.push(n.charCodeAt(a));
    } else Array.isArray(t) || (t = Array.prototype.slice.call(t));
    t.push(128);
    for (var i = t.length / 4 + 2, f = Math.ceil(i / 16), g = new Array(f), x = 0; x < f; ++x) {
      for (var A = new Uint32Array(16), w = 0; w < 16; ++w) A[w] = t[x * 64 + w * 4] << 24 | t[x * 64 + w * 4 + 1] << 16 | t[x * 64 + w * 4 + 2] << 8 | t[x * 64 + w * 4 + 3];
      g[x] = A;
    }
    g[f - 1][14] = (t.length - 1) * 8 / Math.pow(2, 32), g[f - 1][14] = Math.floor(g[f - 1][14]), g[f - 1][15] = (t.length - 1) * 8 & 4294967295;
    for (var N = 0; N < f; ++N) {
      for (var K = new Uint32Array(80), T = 0; T < 16; ++T) K[T] = g[N][T];
      for (var $ = 16; $ < 80; ++$) K[$] = Hn(K[$ - 3] ^ K[$ - 8] ^ K[$ - 14] ^ K[$ - 16], 1);
      for (var z = r[0], k = r[1], V = r[2], G = r[3], X = r[4], nt = 0; nt < 80; ++nt) {
        var Y = Math.floor(nt / 20),
          tt = Hn(z, 5) + kc(Y, k, V, G) + X + e[Y] + K[nt] >>> 0;
        X = G, G = V, V = Hn(k, 30) >>> 0, k = z, z = tt;
      }
      r[0] = r[0] + z >>> 0, r[1] = r[1] + k >>> 0, r[2] = r[2] + V >>> 0, r[3] = r[3] + G >>> 0, r[4] = r[4] + X >>> 0;
    }
    return [r[0] >> 24 & 255, r[0] >> 16 & 255, r[0] >> 8 & 255, r[0] & 255, r[1] >> 24 & 255, r[1] >> 16 & 255, r[1] >> 8 & 255, r[1] & 255, r[2] >> 24 & 255, r[2] >> 16 & 255, r[2] >> 8 & 255, r[2] & 255, r[3] >> 24 & 255, r[3] >> 16 & 255, r[3] >> 8 & 255, r[3] & 255, r[4] >> 24 & 255, r[4] >> 16 & 255, r[4] >> 8 & 255, r[4] & 255];
  }
  var Rc = Jo("v5", 80, Lc);
  const Uc = "00000000-0000-0000-0000-000000000000";
  function Fc(t) {
    if (!Gr(t)) throw TypeError("Invalid UUID");
    return parseInt(t.substr(14, 1), 16);
  }
  const es = _n(Object.freeze(Object.defineProperty({
    __proto__: null,
    NIL: Uc,
    parse: Qo,
    stringify: Xr,
    v1: bc,
    v3: Nc,
    v4: Tc,
    v5: Rc,
    validate: Gr,
    version: Fc
  }, Symbol.toStringTag, {
    value: "Module"
  })));
  var Wn, rs;
  function Dc() {
    if (rs) return Wn;
    rs = 1;
    const t = es.v4;
    return Wn = function (r, n, a, i) {
      if (typeof r != "string") throw new TypeError(r + " must be a string");
      i = i || {};
      const f = typeof i.version == "number" ? i.version : 2;
      if (f !== 1 && f !== 2) throw new TypeError(f + " must be 1 or 2");
      const g = {
        method: r
      };
      if (f === 2 && (g.jsonrpc = "2.0"), n) {
        if (typeof n != "object" && !Array.isArray(n)) throw new TypeError(n + " must be an object, array or omitted");
        g.params = n;
      }
      if (typeof a > "u") {
        const x = typeof i.generator == "function" ? i.generator : function () {
          return t();
        };
        g.id = x(g, i);
      } else f === 2 && a === null ? i.notificationIdNull && (g.id = null) : g.id = a;
      return g;
    }, Wn;
  }
  var Vn, ns;
  function Oc() {
    if (ns) return Vn;
    ns = 1;
    const t = es.v4,
      e = Dc(),
      r = function (n, a) {
        if (!(this instanceof r)) return new r(n, a);
        a || (a = {}), this.options = {
          reviver: typeof a.reviver < "u" ? a.reviver : null,
          replacer: typeof a.replacer < "u" ? a.replacer : null,
          generator: typeof a.generator < "u" ? a.generator : function () {
            return t();
          },
          version: typeof a.version < "u" ? a.version : 2,
          notificationIdNull: typeof a.notificationIdNull == "boolean" ? a.notificationIdNull : !1
        }, this.callServer = n;
      };
    return Vn = r, r.prototype.request = function (n, a, i, f) {
      const g = this;
      let x = null;
      const A = Array.isArray(n) && typeof a == "function";
      if (this.options.version === 1 && A) throw new TypeError("JSON-RPC 1.0 does not support batching");
      if (A || !A && n && typeof n == "object" && typeof a == "function") f = a, x = n;else {
        typeof i == "function" && (f = i, i = void 0);
        const K = typeof f == "function";
        try {
          x = e(n, a, i, {
            generator: this.options.generator,
            version: this.options.version,
            notificationIdNull: this.options.notificationIdNull
          });
        } catch (T) {
          if (K) return f(T);
          throw T;
        }
        if (!K) return x;
      }
      let N;
      try {
        N = JSON.stringify(x, this.options.replacer);
      } catch (K) {
        return f(K);
      }
      return this.callServer(N, function (K, T) {
        g._parseResponse(K, T, f);
      }), x;
    }, r.prototype._parseResponse = function (n, a, i) {
      if (n) {
        i(n);
        return;
      }
      if (!a) return i();
      let f;
      try {
        f = JSON.parse(a, this.options.reviver);
      } catch (g) {
        return i(g);
      }
      if (i.length === 3) if (Array.isArray(f)) {
        const g = function (A) {
            return typeof A.error < "u";
          },
          x = function (A) {
            return !g(A);
          };
        return i(null, f.filter(g), f.filter(x));
      } else return i(null, f.error, f.result);
      i(null, f);
    }, Vn;
  }
  Oc();
  class is extends Gi {
    constructor(e, r) {
      super(), this.finished = !1, this.destroyed = !1, wa(e);
      const n = xn(r);
      if (this.iHash = e.create(), typeof this.iHash.update != "function") throw new Error("Expected instance of class which extends utils.Hash");
      this.blockLen = this.iHash.blockLen, this.outputLen = this.iHash.outputLen;
      const a = this.blockLen,
        i = new Uint8Array(a);
      i.set(n.length > a ? e.create().update(n).digest() : n);
      for (let f = 0; f < i.length; f++) i[f] ^= 54;
      this.iHash.update(i), this.oHash = e.create();
      for (let f = 0; f < i.length; f++) i[f] ^= 106;
      this.oHash.update(i), Ye(i);
    }
    update(e) {
      return Nr(this), this.iHash.update(e), this;
    }
    digestInto(e) {
      Nr(this), Ie(e, this.outputLen), this.finished = !0, this.iHash.digestInto(e), this.oHash.update(e), this.oHash.digestInto(e), this.destroy();
    }
    digest() {
      const e = new Uint8Array(this.oHash.outputLen);
      return this.digestInto(e), e;
    }
    _cloneInto(e) {
      e || (e = Object.create(Object.getPrototypeOf(this), {}));
      const {
        oHash: r,
        iHash: n,
        finished: a,
        destroyed: i,
        blockLen: f,
        outputLen: g
      } = this;
      return e = e, e.finished = a, e.destroyed = i, e.blockLen = f, e.outputLen = g, e.oHash = r._cloneInto(e.oHash), e.iHash = n._cloneInto(e.iHash), e;
    }
    clone() {
      return this._cloneInto();
    }
    destroy() {
      this.destroyed = !0, this.oHash.destroy(), this.iHash.destroy();
    }
  }
  const os = (t, e, r) => new is(t, e).update(r).digest();
  os.create = (t, e) => new is(t, e); /*! noble-curves - MIT License (c) 2022 Paul Miller (paulmillr.com) */
  function ss(t) {
    t.lowS !== void 0 && qe("lowS", t.lowS), t.prehash !== void 0 && qe("prehash", t.prehash);
  }
  class zc extends Error {
    constructor(e = "") {
      super(e);
    }
  }
  const Re = {
      Err: zc,
      _tlv: {
        encode: (t, e) => {
          const {
            Err: r
          } = Re;
          if (t < 0 || t > 256) throw new r("tlv.encode: wrong tag");
          if (e.length & 1) throw new r("tlv.encode: unpadded data");
          const n = e.length / 2,
            a = Rr(n);
          if (a.length / 2 & 128) throw new r("tlv.encode: long form length too big");
          const i = n > 127 ? Rr(a.length / 2 | 128) : "";
          return Rr(t) + i + a + e;
        },
        decode(t, e) {
          const {
            Err: r
          } = Re;
          let n = 0;
          if (t < 0 || t > 256) throw new r("tlv.encode: wrong tag");
          if (e.length < 2 || e[n++] !== t) throw new r("tlv.decode: wrong tlv");
          const a = e[n++],
            i = !!(a & 128);
          let f = 0;
          if (!i) f = a;else {
            const x = a & 127;
            if (!x) throw new r("tlv.decode(long): indefinite length not supported");
            if (x > 4) throw new r("tlv.decode(long): byte length is too big");
            const A = e.subarray(n, n + x);
            if (A.length !== x) throw new r("tlv.decode: length bytes not complete");
            if (A[0] === 0) throw new r("tlv.decode(long): zero leftmost byte");
            for (const w of A) f = f << 8 | w;
            if (n += x, f < 128) throw new r("tlv.decode(long): not minimal encoding");
          }
          const g = e.subarray(n, n + f);
          if (g.length !== f) throw new r("tlv.decode: wrong value length");
          return {
            v: g,
            l: e.subarray(n + f)
          };
        }
      },
      _int: {
        encode(t) {
          const {
            Err: e
          } = Re;
          if (t < vr) throw new e("integer: negative integers are not allowed");
          let r = Rr(t);
          if (Number.parseInt(r[0], 16) & 8 && (r = "00" + r), r.length & 1) throw new e("unexpected DER parsing assertion: unpadded hex");
          return r;
        },
        decode(t) {
          const {
            Err: e
          } = Re;
          if (t[0] & 128) throw new e("invalid signature integer: negative");
          if (t[0] === 0 && !(t[1] & 128)) throw new e("invalid signature integer: unnecessary leading zero");
          return Ur(t);
        }
      },
      toSig(t) {
        const {
            Err: e,
            _int: r,
            _tlv: n
          } = Re,
          a = Ft("signature", t),
          {
            v: i,
            l: f
          } = n.decode(48, a);
        if (f.length) throw new e("invalid signature: left bytes after parsing");
        const {
            v: g,
            l: x
          } = n.decode(2, i),
          {
            v: A,
            l: w
          } = n.decode(2, x);
        if (w.length) throw new e("invalid signature: left bytes after parsing");
        return {
          r: r.decode(g),
          s: r.decode(A)
        };
      },
      hexFromSig(t) {
        const {
            _tlv: e,
            _int: r
          } = Re,
          n = e.encode(2, r.encode(t.r)),
          a = e.encode(2, r.encode(t.s)),
          i = n + a;
        return e.encode(48, i);
      }
    },
    vr = BigInt(0),
    Ir = BigInt(1),
    Cc = BigInt(2),
    Jr = BigInt(3),
    jc = BigInt(4);
  function Pc(t, e, r) {
    function n(a) {
      const i = t.sqr(a),
        f = t.mul(i, a);
      return t.add(t.add(f, t.mul(a, e)), r);
    }
    return n;
  }
  function as(t, e, r) {
    const {
      BYTES: n
    } = t;
    function a(i) {
      let f;
      if (typeof i == "bigint") f = i;else {
        let g = Ft("private key", i);
        if (e) {
          if (!e.includes(g.length * 2)) throw new Error("invalid private key");
          const x = new Uint8Array(n);
          x.set(g, x.length - g.length), g = x;
        }
        try {
          f = t.fromBytes(g);
        } catch {
          throw new Error(`invalid private key: expected ui8a of size ${n}, got ${typeof i}`);
        }
      }
      if (r && (f = t.create(f)), !t.isValidNot0(f)) throw new Error("invalid private key: out of range [1..N-1]");
      return f;
    }
    return a;
  }
  function qc(t, e = {}) {
    const {
        Fp: r,
        Fn: n
      } = Mo("weierstrass", t, e),
      {
        h: a,
        n: i
      } = t;
    pr(e, {}, {
      allowInfinityPoint: "boolean",
      clearCofactor: "function",
      isTorsionFree: "function",
      fromBytes: "function",
      toBytes: "function",
      endo: "object",
      wrapPrivateKey: "boolean"
    });
    const {
      endo: f
    } = e;
    if (f && (!r.is0(t.a) || typeof f.beta != "bigint" || typeof f.splitScalar != "function")) throw new Error('invalid endo: expected "beta": bigint and "splitScalar": function');
    function g() {
      if (!r.isOdd) throw new Error("compression is not supported: Field does not have .isOdd()");
    }
    function x(et, F, U) {
      const {
          x: D,
          y: j
        } = F.toAffine(),
        v = r.toBytes(D);
      if (qe("isCompressed", U), U) {
        g();
        const s = !r.isOdd(j);
        return Te(us(s), v);
      } else return Te(Uint8Array.of(4), v, r.toBytes(j));
    }
    function A(et) {
      Ie(et);
      const F = r.BYTES,
        U = F + 1,
        D = 2 * F + 1,
        j = et.length,
        v = et[0],
        s = et.subarray(1);
      if (j === U && (v === 2 || v === 3)) {
        const y = r.fromBytes(s);
        if (!r.isValid(y)) throw new Error("bad point: is not on curve, wrong x");
        const b = K(y);
        let B;
        try {
          B = r.sqrt(b);
        } catch (C) {
          const M = C instanceof Error ? ": " + C.message : "";
          throw new Error("bad point: is not on curve, sqrt error" + M);
        }
        g();
        const S = r.isOdd(B);
        return (v & 1) === 1 !== S && (B = r.neg(B)), {
          x: y,
          y: B
        };
      } else if (j === D && v === 4) {
        const y = r.fromBytes(s.subarray(F * 0, F * 1)),
          b = r.fromBytes(s.subarray(F * 1, F * 2));
        if (!T(y, b)) throw new Error("bad point: is not on curve");
        return {
          x: y,
          y: b
        };
      } else throw new Error(`bad point: got length ${j}, expected compressed=${U} or uncompressed=${D}`);
    }
    const w = e.toBytes || x,
      N = e.fromBytes || A,
      K = Pc(r, t.a, t.b);
    function T(et, F) {
      const U = r.sqr(F),
        D = K(et);
      return r.eql(U, D);
    }
    if (!T(t.Gx, t.Gy)) throw new Error("bad curve params: generator point");
    const $ = r.mul(r.pow(t.a, Jr), jc),
      z = r.mul(r.sqr(t.b), BigInt(27));
    if (r.is0(r.add($, z))) throw new Error("bad curve params: a or b");
    function k(et, F, U = !1) {
      if (!r.isValid(F) || U && r.is0(F)) throw new Error(`bad point coordinate ${et}`);
      return F;
    }
    function V(et) {
      if (!(et instanceof Y)) throw new Error("ProjectivePoint expected");
    }
    const G = Or((et, F) => {
        const {
          px: U,
          py: D,
          pz: j
        } = et;
        if (r.eql(j, r.ONE)) return {
          x: U,
          y: D
        };
        const v = et.is0();
        F == null && (F = v ? r.ONE : r.inv(j));
        const s = r.mul(U, F),
          y = r.mul(D, F),
          b = r.mul(j, F);
        if (v) return {
          x: r.ZERO,
          y: r.ZERO
        };
        if (!r.eql(b, r.ONE)) throw new Error("invZ was invalid");
        return {
          x: s,
          y
        };
      }),
      X = Or(et => {
        if (et.is0()) {
          if (e.allowInfinityPoint && !r.is0(et.py)) return;
          throw new Error("bad point: ZERO");
        }
        const {
          x: F,
          y: U
        } = et.toAffine();
        if (!r.isValid(F) || !r.isValid(U)) throw new Error("bad point: x or y not field elements");
        if (!T(F, U)) throw new Error("bad point: equation left != right");
        if (!et.isTorsionFree()) throw new Error("bad point: not in prime-order subgroup");
        return !0;
      });
    function nt(et, F, U, D, j) {
      return U = new Y(r.mul(U.px, et), U.py, U.pz), F = gr(D, F), U = gr(j, U), F.add(U);
    }
    class Y {
      constructor(F, U, D) {
        this.px = k("x", F), this.py = k("y", U, !0), this.pz = k("z", D), Object.freeze(this);
      }
      static fromAffine(F) {
        const {
          x: U,
          y: D
        } = F || {};
        if (!F || !r.isValid(U) || !r.isValid(D)) throw new Error("invalid affine point");
        if (F instanceof Y) throw new Error("projective point not allowed");
        return r.is0(U) && r.is0(D) ? Y.ZERO : new Y(U, D, r.ONE);
      }
      get x() {
        return this.toAffine().x;
      }
      get y() {
        return this.toAffine().y;
      }
      static normalizeZ(F) {
        return yo(Y, "pz", F);
      }
      static fromBytes(F) {
        return Ie(F), Y.fromHex(F);
      }
      static fromHex(F) {
        const U = Y.fromAffine(N(Ft("pointHex", F)));
        return U.assertValidity(), U;
      }
      static fromPrivateKey(F) {
        const U = as(n, e.allowedPrivateKeyLengths, e.wrapPrivateKey);
        return Y.BASE.multiply(U(F));
      }
      static msm(F, U) {
        return vo(Y, n, F, U);
      }
      precompute(F = 8, U = !0) {
        return st.setWindowSize(this, F), U || this.multiply(Jr), this;
      }
      _setWindowSize(F) {
        this.precompute(F);
      }
      assertValidity() {
        X(this);
      }
      hasEvenY() {
        const {
          y: F
        } = this.toAffine();
        if (!r.isOdd) throw new Error("Field doesn't support isOdd");
        return !r.isOdd(F);
      }
      equals(F) {
        V(F);
        const {
            px: U,
            py: D,
            pz: j
          } = this,
          {
            px: v,
            py: s,
            pz: y
          } = F,
          b = r.eql(r.mul(U, y), r.mul(v, j)),
          B = r.eql(r.mul(D, y), r.mul(s, j));
        return b && B;
      }
      negate() {
        return new Y(this.px, r.neg(this.py), this.pz);
      }
      double() {
        const {
            a: F,
            b: U
          } = t,
          D = r.mul(U, Jr),
          {
            px: j,
            py: v,
            pz: s
          } = this;
        let y = r.ZERO,
          b = r.ZERO,
          B = r.ZERO,
          S = r.mul(j, j),
          O = r.mul(v, v),
          C = r.mul(s, s),
          M = r.mul(j, v);
        return M = r.add(M, M), B = r.mul(j, s), B = r.add(B, B), y = r.mul(F, B), b = r.mul(D, C), b = r.add(y, b), y = r.sub(O, b), b = r.add(O, b), b = r.mul(y, b), y = r.mul(M, y), B = r.mul(D, B), C = r.mul(F, C), M = r.sub(S, C), M = r.mul(F, M), M = r.add(M, B), B = r.add(S, S), S = r.add(B, S), S = r.add(S, C), S = r.mul(S, M), b = r.add(b, S), C = r.mul(v, s), C = r.add(C, C), S = r.mul(C, M), y = r.sub(y, S), B = r.mul(C, O), B = r.add(B, B), B = r.add(B, B), new Y(y, b, B);
      }
      add(F) {
        V(F);
        const {
            px: U,
            py: D,
            pz: j
          } = this,
          {
            px: v,
            py: s,
            pz: y
          } = F;
        let b = r.ZERO,
          B = r.ZERO,
          S = r.ZERO;
        const O = t.a,
          C = r.mul(t.b, Jr);
        let M = r.mul(U, v),
          c = r.mul(D, s),
          l = r.mul(j, y),
          I = r.add(U, D),
          _ = r.add(v, s);
        I = r.mul(I, _), _ = r.add(M, c), I = r.sub(I, _), _ = r.add(U, j);
        let q = r.add(v, y);
        return _ = r.mul(_, q), q = r.add(M, l), _ = r.sub(_, q), q = r.add(D, j), b = r.add(s, y), q = r.mul(q, b), b = r.add(c, l), q = r.sub(q, b), S = r.mul(O, _), b = r.mul(C, l), S = r.add(b, S), b = r.sub(c, S), S = r.add(c, S), B = r.mul(b, S), c = r.add(M, M), c = r.add(c, M), l = r.mul(O, l), _ = r.mul(C, _), c = r.add(c, l), l = r.sub(M, l), l = r.mul(O, l), _ = r.add(_, l), M = r.mul(c, _), B = r.add(B, M), M = r.mul(q, _), b = r.mul(I, b), b = r.sub(b, M), M = r.mul(I, c), S = r.mul(q, S), S = r.add(S, M), new Y(b, B, S);
      }
      subtract(F) {
        return this.add(F.negate());
      }
      is0() {
        return this.equals(Y.ZERO);
      }
      multiply(F) {
        const {
          endo: U
        } = e;
        if (!n.isValidNot0(F)) throw new Error("invalid scalar: out of range");
        let D, j;
        const v = s => st.wNAFCached(this, s, Y.normalizeZ);
        if (U) {
          const {
              k1neg: s,
              k1: y,
              k2neg: b,
              k2: B
            } = U.splitScalar(F),
            {
              p: S,
              f: O
            } = v(y),
            {
              p: C,
              f: M
            } = v(B);
          j = O.add(M), D = nt(U.beta, S, C, s, b);
        } else {
          const {
            p: s,
            f: y
          } = v(F);
          D = s, j = y;
        }
        return Y.normalizeZ([D, j])[0];
      }
      multiplyUnsafe(F) {
        const {
            endo: U
          } = e,
          D = this;
        if (!n.isValid(F)) throw new Error("invalid scalar: out of range");
        if (F === vr || D.is0()) return Y.ZERO;
        if (F === Ir) return D;
        if (st.hasPrecomputes(this)) return this.multiply(F);
        if (U) {
          const {
              k1neg: j,
              k1: v,
              k2neg: s,
              k2: y
            } = U.splitScalar(F),
            {
              p1: b,
              p2: B
            } = Ja(Y, D, v, y);
          return nt(U.beta, b, B, j, s);
        } else return st.wNAFCachedUnsafe(D, F);
      }
      multiplyAndAddUnsafe(F, U, D) {
        const j = this.multiplyUnsafe(U).add(F.multiplyUnsafe(D));
        return j.is0() ? void 0 : j;
      }
      toAffine(F) {
        return G(this, F);
      }
      isTorsionFree() {
        const {
          isTorsionFree: F
        } = e;
        return a === Ir ? !0 : F ? F(Y, this) : st.wNAFCachedUnsafe(this, i).is0();
      }
      clearCofactor() {
        const {
          clearCofactor: F
        } = e;
        return a === Ir ? this : F ? F(Y, this) : this.multiplyUnsafe(a);
      }
      toBytes(F = !0) {
        return qe("isCompressed", F), this.assertValidity(), w(Y, this, F);
      }
      toRawBytes(F = !0) {
        return this.toBytes(F);
      }
      toHex(F = !0) {
        return Ge(this.toBytes(F));
      }
      toString() {
        return `<Point ${this.is0() ? "ZERO" : this.toHex()}>`;
      }
    }
    Y.BASE = new Y(t.Gx, t.Gy, r.ONE), Y.ZERO = new Y(r.ZERO, r.ONE, r.ZERO), Y.Fp = r, Y.Fn = n;
    const tt = n.BITS,
      st = Eo(Y, e.endo ? Math.ceil(tt / 2) : tt);
    return Y;
  }
  function us(t) {
    return Uint8Array.of(t ? 2 : 3);
  }
  function Kc(t, e, r = {}) {
    pr(e, {
      hash: "function"
    }, {
      hmac: "function",
      lowS: "boolean",
      randomBytes: "function",
      bits2int: "function",
      bits2int_modN: "function"
    });
    const n = e.randomBytes || Qi,
      a = e.hmac || ((D, ...j) => os(e.hash, D, Te(...j))),
      {
        Fp: i,
        Fn: f
      } = t,
      {
        ORDER: g,
        BITS: x
      } = f;
    function A(D) {
      const j = g >> Ir;
      return D > j;
    }
    function w(D) {
      return A(D) ? f.neg(D) : D;
    }
    function N(D, j) {
      if (!f.isValidNot0(j)) throw new Error(`invalid signature ${D}: out of range 1..CURVE.n`);
    }
    class K {
      constructor(j, v, s) {
        N("r", j), N("s", v), this.r = j, this.s = v, s != null && (this.recovery = s), Object.freeze(this);
      }
      static fromCompact(j) {
        const v = f.BYTES,
          s = Ft("compactSignature", j, v * 2);
        return new K(f.fromBytes(s.subarray(0, v)), f.fromBytes(s.subarray(v, v * 2)));
      }
      static fromDER(j) {
        const {
          r: v,
          s
        } = Re.toSig(Ft("DER", j));
        return new K(v, s);
      }
      assertValidity() {}
      addRecoveryBit(j) {
        return new K(this.r, this.s, j);
      }
      recoverPublicKey(j) {
        const v = i.ORDER,
          {
            r: s,
            s: y,
            recovery: b
          } = this;
        if (b == null || ![0, 1, 2, 3].includes(b)) throw new Error("recovery id invalid");
        if (g * Cc < v && b > 1) throw new Error("recovery id is ambiguous for h>1 curve");
        const S = b === 2 || b === 3 ? s + g : s;
        if (!i.isValid(S)) throw new Error("recovery id 2 or 3 invalid");
        const O = i.toBytes(S),
          C = t.fromHex(Te(us((b & 1) === 0), O)),
          M = f.inv(S),
          c = X(Ft("msgHash", j)),
          l = f.create(-c * M),
          I = f.create(y * M),
          _ = t.BASE.multiplyUnsafe(l).add(C.multiplyUnsafe(I));
        if (_.is0()) throw new Error("point at infinify");
        return _.assertValidity(), _;
      }
      hasHighS() {
        return A(this.s);
      }
      normalizeS() {
        return this.hasHighS() ? new K(this.r, f.neg(this.s), this.recovery) : this;
      }
      toBytes(j) {
        if (j === "compact") return Te(f.toBytes(this.r), f.toBytes(this.s));
        if (j === "der") return mn(Re.hexFromSig(this));
        throw new Error("invalid format");
      }
      toDERRawBytes() {
        return this.toBytes("der");
      }
      toDERHex() {
        return Ge(this.toBytes("der"));
      }
      toCompactRawBytes() {
        return this.toBytes("compact");
      }
      toCompactHex() {
        return Ge(this.toBytes("compact"));
      }
    }
    const T = as(f, r.allowedPrivateKeyLengths, r.wrapPrivateKey),
      $ = {
        isValidPrivateKey(D) {
          try {
            return T(D), !0;
          } catch {
            return !1;
          }
        },
        normPrivateKeyToScalar: T,
        randomPrivateKey: () => {
          const D = g;
          return Ga(n(go(D)), D);
        },
        precompute(D = 8, j = t.BASE) {
          return j.precompute(D, !1);
        }
      };
    function z(D, j = !0) {
      return t.fromPrivateKey(D).toBytes(j);
    }
    function k(D) {
      if (typeof D == "bigint") return !1;
      if (D instanceof t) return !0;
      const v = Ft("key", D).length,
        s = i.BYTES,
        y = s + 1,
        b = 2 * s + 1;
      if (!(r.allowedPrivateKeyLengths || f.BYTES === y)) return v === y || v === b;
    }
    function V(D, j, v = !0) {
      if (k(D) === !0) throw new Error("first arg must be private key");
      if (k(j) === !1) throw new Error("second arg must be public key");
      return t.fromHex(j).multiply(T(D)).toBytes(v);
    }
    const G = e.bits2int || function (D) {
        if (D.length > 8192) throw new Error("input is too large");
        const j = Ur(D),
          v = D.length * 8 - x;
        return v > 0 ? j >> BigInt(v) : j;
      },
      X = e.bits2int_modN || function (D) {
        return f.create(G(D));
      },
      nt = Dr(x);
    function Y(D) {
      return Je("num < 2^" + x, D, vr, nt), f.toBytes(D);
    }
    function tt(D, j, v = st) {
      if (["recovered", "canonical"].some(I => I in v)) throw new Error("sign() legacy options not supported");
      const {
        hash: s
      } = e;
      let {
        lowS: y,
        prehash: b,
        extraEntropy: B
      } = v;
      y == null && (y = !0), D = Ft("msgHash", D), ss(v), b && (D = Ft("prehashed msgHash", s(D)));
      const S = X(D),
        O = T(j),
        C = [Y(O), Y(S)];
      if (B != null && B !== !1) {
        const I = B === !0 ? n(i.BYTES) : B;
        C.push(Ft("extraEntropy", I));
      }
      const M = Te(...C),
        c = S;
      function l(I) {
        const _ = G(I);
        if (!f.isValidNot0(_)) return;
        const q = f.inv(_),
          Q = t.BASE.multiply(_).toAffine(),
          it = f.create(Q.x);
        if (it === vr) return;
        const ft = f.create(q * f.create(c + it * O));
        if (ft === vr) return;
        let Ot = (Q.x === it ? 0 : 2) | Number(Q.y & Ir),
          gt = ft;
        return y && A(ft) && (gt = w(ft), Ot ^= 1), new K(it, gt, Ot);
      }
      return {
        seed: M,
        k2sig: l
      };
    }
    const st = {
        lowS: e.lowS,
        prehash: !1
      },
      et = {
        lowS: e.lowS,
        prehash: !1
      };
    function F(D, j, v = st) {
      const {
        seed: s,
        k2sig: y
      } = tt(D, j, v);
      return ja(e.hash.outputLen, f.BYTES, a)(s, y);
    }
    t.BASE.precompute(8);
    function U(D, j, v, s = et) {
      const y = D;
      j = Ft("msgHash", j), v = Ft("publicKey", v), ss(s);
      const {
        lowS: b,
        prehash: B,
        format: S
      } = s;
      if ("strict" in s) throw new Error("options.strict was renamed to lowS");
      if (S !== void 0 && !["compact", "der", "js"].includes(S)) throw new Error('format must be "compact", "der" or "js"');
      const O = typeof y == "string" || gn(y),
        C = !O && !S && typeof y == "object" && y !== null && typeof y.r == "bigint" && typeof y.s == "bigint";
      if (!O && !C) throw new Error("invalid signature, expected Uint8Array, hex string or Signature instance");
      let M, c;
      try {
        if (C) if (S === void 0 || S === "js") M = new K(y.r, y.s);else throw new Error("invalid format");
        if (O) {
          try {
            S !== "compact" && (M = K.fromDER(y));
          } catch (gt) {
            if (!(gt instanceof Re.Err)) throw gt;
          }
          !M && S !== "der" && (M = K.fromCompact(y));
        }
        c = t.fromHex(v);
      } catch {
        return !1;
      }
      if (!M || b && M.hasHighS()) return !1;
      B && (j = e.hash(j));
      const {
          r: l,
          s: I
        } = M,
        _ = X(j),
        q = f.inv(I),
        Q = f.create(_ * q),
        it = f.create(l * q),
        ft = t.BASE.multiplyUnsafe(Q).add(c.multiplyUnsafe(it));
      return ft.is0() ? !1 : f.create(ft.x) === l;
    }
    return Object.freeze({
      getPublicKey: z,
      getSharedSecret: V,
      sign: F,
      verify: U,
      utils: $,
      Point: t,
      Signature: K
    });
  }
  function $c(t) {
    const e = {
        a: t.a,
        b: t.b,
        p: t.Fp.ORDER,
        n: t.n,
        h: t.h,
        Gx: t.Gx,
        Gy: t.Gy
      },
      r = t.Fp,
      n = tr(e.n, t.nBitLength),
      a = {
        Fp: r,
        Fn: n,
        allowedPrivateKeyLengths: t.allowedPrivateKeyLengths,
        allowInfinityPoint: t.allowInfinityPoint,
        endo: t.endo,
        wrapPrivateKey: t.wrapPrivateKey,
        isTorsionFree: t.isTorsionFree,
        clearCofactor: t.clearCofactor,
        fromBytes: t.fromBytes,
        toBytes: t.toBytes
      };
    return {
      CURVE: e,
      curveOpts: a
    };
  }
  function Zc(t) {
    const {
        CURVE: e,
        curveOpts: r
      } = $c(t),
      n = {
        hash: t.hash,
        hmac: t.hmac,
        randomBytes: t.randomBytes,
        lowS: t.lowS,
        bits2int: t.bits2int,
        bits2int_modN: t.bits2int_modN
      };
    return {
      CURVE: e,
      curveOpts: r,
      ecdsaOpts: n
    };
  }
  function Hc(t, e) {
    return Object.assign({}, e, {
      ProjectivePoint: e.Point,
      CURVE: t
    });
  }
  function Wc(t) {
    const {
        CURVE: e,
        curveOpts: r,
        ecdsaOpts: n
      } = Zc(t),
      a = qc(e, r),
      i = Kc(a, n, r);
    return Hc(t, i);
  } /*! noble-curves - MIT License (c) 2022 Paul Miller (paulmillr.com) */
  function Vc(t, e) {
    const r = n => Wc({
      ...t,
      hash: n
    });
    return {
      ...r(e),
      create: r
    };
  } /*! noble-curves - MIT License (c) 2022 Paul Miller (paulmillr.com) */
  const tn = {
    p: BigInt("0xfffffffffffffffffffffffffffffffffffffffffffffffffffffffefffffc2f"),
    n: BigInt("0xfffffffffffffffffffffffffffffffebaaedce6af48a03bbfd25e8cd0364141"),
    h: BigInt(1),
    a: BigInt(0),
    b: BigInt(7),
    Gx: BigInt("0x79be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798"),
    Gy: BigInt("0x483ada7726a3c4655da4fbfc0e1108a8fd17b448a68554199c47d08ffb10d4b8")
  };
  BigInt(0);
  const Yc = BigInt(1),
    Yn = BigInt(2),
    cs = (t, e) => (t + e / Yn) / e;
  function Gc(t) {
    const e = tn.p,
      r = BigInt(3),
      n = BigInt(6),
      a = BigInt(11),
      i = BigInt(22),
      f = BigInt(23),
      g = BigInt(44),
      x = BigInt(88),
      A = t * t * t % e,
      w = A * A * t % e,
      N = Lt(w, r, e) * w % e,
      K = Lt(N, r, e) * w % e,
      T = Lt(K, Yn, e) * A % e,
      $ = Lt(T, a, e) * T % e,
      z = Lt($, i, e) * $ % e,
      k = Lt(z, g, e) * z % e,
      V = Lt(k, x, e) * k % e,
      G = Lt(V, g, e) * z % e,
      X = Lt(G, r, e) * w % e,
      nt = Lt(X, f, e) * $ % e,
      Y = Lt(nt, n, e) * A % e,
      tt = Lt(Y, Yn, e);
    if (!Gn.eql(Gn.sqr(tt), t)) throw new Error("Cannot find square root");
    return tt;
  }
  const Gn = tr(tn.p, void 0, void 0, {
      sqrt: Gc
    }),
    Xc = Vc({
      ...tn,
      Fp: Gn,
      lowS: !0,
      endo: {
        beta: BigInt("0x7ae96a2b657c07106e64479eac3434e99cf0497512f58995c1396c28719501ee"),
        splitScalar: t => {
          const e = tn.n,
            r = BigInt("0x3086d221a7d46bcde86c90e49284eb15"),
            n = -Yc * BigInt("0xe4437ed6010e88286f547fa90abfe4c3"),
            a = BigInt("0x114ca50f7a8e2f3f657c1108d9d44cfd8"),
            i = r,
            f = BigInt("0x100000000000000000000000000000000"),
            g = cs(i * t, e),
            x = cs(-n * t, e);
          let A = Dt(t - g * r - x * a, e),
            w = Dt(-g * n - x * i, e);
          const N = A > f,
            K = w > f;
          if (N && (A = e - A), K && (w = e - w), A > f || w > f) throw new Error("splitScalar: Endomorphism failed, k=" + t);
          return {
            k1neg: N,
            k1: A,
            k2neg: K,
            k2: w
          };
        }
      }
    }, io);
  yr.utils.randomPrivateKey, yr.getPublicKey;
  function fs(t) {
    try {
      return yr.ExtendedPoint.fromHex(t), !0;
    } catch {
      return !1;
    }
  }
  const hs = (t, e) => yr.sign(t, e.slice(0, 32)),
    Qc = yr.verify,
    Xn = t => yt.Buffer.isBuffer(t) ? t : t instanceof Uint8Array ? yt.Buffer.from(t.buffer, t.byteOffset, t.byteLength) : yt.Buffer.from(t);
  class Jc {
    constructor(e) {
      Object.assign(this, e);
    }
    encode() {
      return yt.Buffer.from(zn.serialize(en, this));
    }
    static decode(e) {
      return zn.deserialize(en, this, e);
    }
    static decodeUnchecked(e) {
      return zn.deserializeUnchecked(en, this, e);
    }
  }
  const en = new Map();
  var ls;
  const tf = 32,
    je = 32;
  function ef(t) {
    return t._bn !== void 0;
  }
  let ds = 1;
  class dt extends Jc {
    constructor(e) {
      if (super({}), this._bn = void 0, ef(e)) this._bn = e._bn;else {
        if (typeof e == "string") {
          const r = ue.decode(e);
          if (r.length != je) throw new Error("Invalid public key input");
          this._bn = new Fo(r);
        } else this._bn = new Fo(e);
        if (this._bn.byteLength() > je) throw new Error("Invalid public key input");
      }
    }
    static unique() {
      const e = new dt(ds);
      return ds += 1, new dt(e.toBuffer());
    }
    equals(e) {
      return this._bn.eq(e._bn);
    }
    toBase58() {
      return ue.encode(this.toBytes());
    }
    toJSON() {
      return this.toBase58();
    }
    toBytes() {
      const e = this.toBuffer();
      return new Uint8Array(e.buffer, e.byteOffset, e.byteLength);
    }
    toBuffer() {
      const e = this._bn.toArrayLike(yt.Buffer);
      if (e.length === je) return e;
      const r = yt.Buffer.alloc(32);
      return e.copy(r, 32 - e.length), r;
    }
    get [Symbol.toStringTag]() {
      return `PublicKey(${this.toString()})`;
    }
    toString() {
      return this.toBase58();
    }
    static async createWithSeed(e, r, n) {
      const a = yt.Buffer.concat([e.toBuffer(), yt.Buffer.from(r), n.toBuffer()]),
        i = jo(a);
      return new dt(i);
    }
    static createProgramAddressSync(e, r) {
      let n = yt.Buffer.alloc(0);
      e.forEach(function (i) {
        if (i.length > tf) throw new TypeError("Max seed length exceeded");
        n = yt.Buffer.concat([n, Xn(i)]);
      }), n = yt.Buffer.concat([n, r.toBuffer(), yt.Buffer.from("ProgramDerivedAddress")]);
      const a = jo(n);
      if (fs(a)) throw new Error("Invalid seeds, address must fall off the curve");
      return new dt(a);
    }
    static async createProgramAddress(e, r) {
      return this.createProgramAddressSync(e, r);
    }
    static findProgramAddressSync(e, r) {
      let n = 255,
        a;
      for (; n != 0;) {
        try {
          const i = e.concat(yt.Buffer.from([n]));
          a = this.createProgramAddressSync(i, r);
        } catch (i) {
          if (i instanceof TypeError) throw i;
          n--;
          continue;
        }
        return [a, n];
      }
      throw new Error("Unable to find a viable program address nonce");
    }
    static async findProgramAddress(e, r) {
      return this.findProgramAddressSync(e, r);
    }
    static isOnCurve(e) {
      const r = new dt(e);
      return fs(r.toBytes());
    }
  }
  ls = dt, dt.default = new ls("11111111111111111111111111111111"), en.set(dt, {
    kind: "struct",
    fields: [["_bn", "u256"]]
  }), new dt("BPFLoader1111111111111111111111111111111111");
  const ar = 1232,
    Qn = 127,
    rn = 64;
  class nn {
    constructor(e, r) {
      this.staticAccountKeys = void 0, this.accountKeysFromLookups = void 0, this.staticAccountKeys = e, this.accountKeysFromLookups = r;
    }
    keySegments() {
      const e = [this.staticAccountKeys];
      return this.accountKeysFromLookups && (e.push(this.accountKeysFromLookups.writable), e.push(this.accountKeysFromLookups.readonly)), e;
    }
    get(e) {
      for (const r of this.keySegments()) {
        if (e < r.length) return r[e];
        e -= r.length;
      }
    }
    get length() {
      return this.keySegments().flat().length;
    }
    compileInstructions(e) {
      if (this.length > 256) throw new Error("Account index overflow encountered during compilation");
      const n = new Map();
      this.keySegments().flat().forEach((i, f) => {
        n.set(i.toBase58(), f);
      });
      const a = i => {
        const f = n.get(i.toBase58());
        if (f === void 0) throw new Error("Encountered an unknown instruction account key during compilation");
        return f;
      };
      return e.map(i => ({
        programIdIndex: a(i.programId),
        accountKeyIndexes: i.keys.map(f => a(f.pubkey)),
        data: i.data
      }));
    }
  }
  const wt = (t = "publicKey") => R.blob(32, t),
    rf = (t = "signature") => R.blob(64, t),
    ur = (t = "string") => {
      const e = R.struct([R.u32("length"), R.u32("lengthPadding"), R.blob(R.offset(R.u32(), -8), "chars")], t),
        r = e.decode.bind(e),
        n = e.encode.bind(e),
        a = e;
      return a.decode = (i, f) => r(i, f).chars.toString(), a.encode = (i, f, g) => {
        const x = {
          chars: yt.Buffer.from(i, "utf8")
        };
        return n(x, f, g);
      }, a.alloc = i => R.u32().span + R.u32().span + yt.Buffer.from(i, "utf8").length, a;
    },
    nf = (t = "authorized") => R.struct([wt("staker"), wt("withdrawer")], t),
    of = (t = "lockup") => R.struct([R.ns64("unixTimestamp"), R.ns64("epoch"), wt("custodian")], t),
    sf = (t = "voteInit") => R.struct([wt("nodePubkey"), wt("authorizedVoter"), wt("authorizedWithdrawer"), R.u8("commission")], t),
    af = (t = "voteAuthorizeWithSeedArgs") => R.struct([R.u32("voteAuthorizationType"), wt("currentAuthorityDerivedKeyOwnerPubkey"), ur("currentAuthorityDerivedKeySeed"), wt("newAuthorized")], t);
  function pe(t) {
    let e = 0,
      r = 0;
    for (;;) {
      let n = t.shift();
      if (e |= (n & 127) << r * 7, r += 1, (n & 128) === 0) break;
    }
    return e;
  }
  function ge(t, e) {
    let r = e;
    for (;;) {
      let n = r & 127;
      if (r >>= 7, r == 0) {
        t.push(n);
        break;
      } else n |= 128, t.push(n);
    }
  }
  function Jt(t, e) {
    if (!t) throw new Error(e || "Assertion failed");
  }
  class on {
    constructor(e, r) {
      this.payer = void 0, this.keyMetaMap = void 0, this.payer = e, this.keyMetaMap = r;
    }
    static compile(e, r) {
      const n = new Map(),
        a = f => {
          const g = f.toBase58();
          let x = n.get(g);
          return x === void 0 && (x = {
            isSigner: !1,
            isWritable: !1,
            isInvoked: !1
          }, n.set(g, x)), x;
        },
        i = a(r);
      i.isSigner = !0, i.isWritable = !0;
      for (const f of e) {
        a(f.programId).isInvoked = !0;
        for (const g of f.keys) {
          const x = a(g.pubkey);
          x.isSigner ||= g.isSigner, x.isWritable ||= g.isWritable;
        }
      }
      return new on(r, n);
    }
    getMessageComponents() {
      const e = [...this.keyMetaMap.entries()];
      Jt(e.length <= 256, "Max static account keys length exceeded");
      const r = e.filter(([, x]) => x.isSigner && x.isWritable),
        n = e.filter(([, x]) => x.isSigner && !x.isWritable),
        a = e.filter(([, x]) => !x.isSigner && x.isWritable),
        i = e.filter(([, x]) => !x.isSigner && !x.isWritable),
        f = {
          numRequiredSignatures: r.length + n.length,
          numReadonlySignedAccounts: n.length,
          numReadonlyUnsignedAccounts: i.length
        };
      {
        Jt(r.length > 0, "Expected at least one writable signer key");
        const [x] = r[0];
        Jt(x === this.payer.toBase58(), "Expected first writable signer key to be the fee payer");
      }
      const g = [...r.map(([x]) => new dt(x)), ...n.map(([x]) => new dt(x)), ...a.map(([x]) => new dt(x)), ...i.map(([x]) => new dt(x))];
      return [f, g];
    }
    extractTableLookup(e) {
      const [r, n] = this.drainKeysFoundInLookupTable(e.state.addresses, f => !f.isSigner && !f.isInvoked && f.isWritable),
        [a, i] = this.drainKeysFoundInLookupTable(e.state.addresses, f => !f.isSigner && !f.isInvoked && !f.isWritable);
      if (!(r.length === 0 && a.length === 0)) return [{
        accountKey: e.key,
        writableIndexes: r,
        readonlyIndexes: a
      }, {
        writable: n,
        readonly: i
      }];
    }
    drainKeysFoundInLookupTable(e, r) {
      const n = new Array(),
        a = new Array();
      for (const [i, f] of this.keyMetaMap.entries()) if (r(f)) {
        const g = new dt(i),
          x = e.findIndex(A => A.equals(g));
        x >= 0 && (Jt(x < 256, "Max lookup table index exceeded"), n.push(x), a.push(g), this.keyMetaMap.delete(i));
      }
      return [n, a];
    }
  }
  const ps = "Reached end of buffer unexpectedly";
  function Ue(t) {
    if (t.length === 0) throw new Error(ps);
    return t.shift();
  }
  function ye(t, ...e) {
    const [r] = e;
    if (e.length === 2 ? r + (e[1] ?? 0) > t.length : r >= t.length) throw new Error(ps);
    return t.splice(...e);
  }
  class cr {
    constructor(e) {
      this.header = void 0, this.accountKeys = void 0, this.recentBlockhash = void 0, this.instructions = void 0, this.indexToProgramIds = new Map(), this.header = e.header, this.accountKeys = e.accountKeys.map(r => new dt(r)), this.recentBlockhash = e.recentBlockhash, this.instructions = e.instructions, this.instructions.forEach(r => this.indexToProgramIds.set(r.programIdIndex, this.accountKeys[r.programIdIndex]));
    }
    get version() {
      return "legacy";
    }
    get staticAccountKeys() {
      return this.accountKeys;
    }
    get compiledInstructions() {
      return this.instructions.map(e => ({
        programIdIndex: e.programIdIndex,
        accountKeyIndexes: e.accounts,
        data: ue.decode(e.data)
      }));
    }
    get addressTableLookups() {
      return [];
    }
    getAccountKeys() {
      return new nn(this.staticAccountKeys);
    }
    static compile(e) {
      const r = on.compile(e.instructions, e.payerKey),
        [n, a] = r.getMessageComponents(),
        f = new nn(a).compileInstructions(e.instructions).map(g => ({
          programIdIndex: g.programIdIndex,
          accounts: g.accountKeyIndexes,
          data: ue.encode(g.data)
        }));
      return new cr({
        header: n,
        accountKeys: a,
        recentBlockhash: e.recentBlockhash,
        instructions: f
      });
    }
    isAccountSigner(e) {
      return e < this.header.numRequiredSignatures;
    }
    isAccountWritable(e) {
      const r = this.header.numRequiredSignatures;
      if (e >= this.header.numRequiredSignatures) {
        const n = e - r,
          i = this.accountKeys.length - r - this.header.numReadonlyUnsignedAccounts;
        return n < i;
      } else {
        const n = r - this.header.numReadonlySignedAccounts;
        return e < n;
      }
    }
    isProgramId(e) {
      return this.indexToProgramIds.has(e);
    }
    programIds() {
      return [...this.indexToProgramIds.values()];
    }
    nonProgramIds() {
      return this.accountKeys.filter((e, r) => !this.isProgramId(r));
    }
    serialize() {
      const e = this.accountKeys.length;
      let r = [];
      ge(r, e);
      const n = this.instructions.map(N => {
        const {
            accounts: K,
            programIdIndex: T
          } = N,
          $ = Array.from(ue.decode(N.data));
        let z = [];
        ge(z, K.length);
        let k = [];
        return ge(k, $.length), {
          programIdIndex: T,
          keyIndicesCount: yt.Buffer.from(z),
          keyIndices: K,
          dataLength: yt.Buffer.from(k),
          data: $
        };
      });
      let a = [];
      ge(a, n.length);
      let i = yt.Buffer.alloc(ar);
      yt.Buffer.from(a).copy(i);
      let f = a.length;
      n.forEach(N => {
        const T = R.struct([R.u8("programIdIndex"), R.blob(N.keyIndicesCount.length, "keyIndicesCount"), R.seq(R.u8("keyIndex"), N.keyIndices.length, "keyIndices"), R.blob(N.dataLength.length, "dataLength"), R.seq(R.u8("userdatum"), N.data.length, "data")]).encode(N, i, f);
        f += T;
      }), i = i.slice(0, f);
      const g = R.struct([R.blob(1, "numRequiredSignatures"), R.blob(1, "numReadonlySignedAccounts"), R.blob(1, "numReadonlyUnsignedAccounts"), R.blob(r.length, "keyCount"), R.seq(wt("key"), e, "keys"), wt("recentBlockhash")]),
        x = {
          numRequiredSignatures: yt.Buffer.from([this.header.numRequiredSignatures]),
          numReadonlySignedAccounts: yt.Buffer.from([this.header.numReadonlySignedAccounts]),
          numReadonlyUnsignedAccounts: yt.Buffer.from([this.header.numReadonlyUnsignedAccounts]),
          keyCount: yt.Buffer.from(r),
          keys: this.accountKeys.map(N => Xn(N.toBytes())),
          recentBlockhash: ue.decode(this.recentBlockhash)
        };
      let A = yt.Buffer.alloc(2048);
      const w = g.encode(x, A);
      return i.copy(A, w), A.slice(0, w + i.length);
    }
    static from(e) {
      let r = [...e];
      const n = Ue(r);
      if (n !== (n & Qn)) throw new Error("Versioned messages must be deserialized with VersionedMessage.deserialize()");
      const a = Ue(r),
        i = Ue(r),
        f = pe(r);
      let g = [];
      for (let K = 0; K < f; K++) {
        const T = ye(r, 0, je);
        g.push(new dt(yt.Buffer.from(T)));
      }
      const x = ye(r, 0, je),
        A = pe(r);
      let w = [];
      for (let K = 0; K < A; K++) {
        const T = Ue(r),
          $ = pe(r),
          z = ye(r, 0, $),
          k = pe(r),
          V = ye(r, 0, k),
          G = ue.encode(yt.Buffer.from(V));
        w.push({
          programIdIndex: T,
          accounts: z,
          data: G
        });
      }
      const N = {
        header: {
          numRequiredSignatures: n,
          numReadonlySignedAccounts: a,
          numReadonlyUnsignedAccounts: i
        },
        recentBlockhash: ue.encode(yt.Buffer.from(x)),
        accountKeys: g,
        instructions: w
      };
      return new cr(N);
    }
  }
  class sn {
    constructor(e) {
      this.header = void 0, this.staticAccountKeys = void 0, this.recentBlockhash = void 0, this.compiledInstructions = void 0, this.addressTableLookups = void 0, this.header = e.header, this.staticAccountKeys = e.staticAccountKeys, this.recentBlockhash = e.recentBlockhash, this.compiledInstructions = e.compiledInstructions, this.addressTableLookups = e.addressTableLookups;
    }
    get version() {
      return 0;
    }
    get numAccountKeysFromLookups() {
      let e = 0;
      for (const r of this.addressTableLookups) e += r.readonlyIndexes.length + r.writableIndexes.length;
      return e;
    }
    getAccountKeys(e) {
      let r;
      if (e && "accountKeysFromLookups" in e && e.accountKeysFromLookups) {
        if (this.numAccountKeysFromLookups != e.accountKeysFromLookups.writable.length + e.accountKeysFromLookups.readonly.length) throw new Error("Failed to get account keys because of a mismatch in the number of account keys from lookups");
        r = e.accountKeysFromLookups;
      } else if (e && "addressLookupTableAccounts" in e && e.addressLookupTableAccounts) r = this.resolveAddressTableLookups(e.addressLookupTableAccounts);else if (this.addressTableLookups.length > 0) throw new Error("Failed to get account keys because address table lookups were not resolved");
      return new nn(this.staticAccountKeys, r);
    }
    isAccountSigner(e) {
      return e < this.header.numRequiredSignatures;
    }
    isAccountWritable(e) {
      const r = this.header.numRequiredSignatures,
        n = this.staticAccountKeys.length;
      if (e >= n) {
        const a = e - n,
          i = this.addressTableLookups.reduce((f, g) => f + g.writableIndexes.length, 0);
        return a < i;
      } else if (e >= this.header.numRequiredSignatures) {
        const a = e - r,
          f = n - r - this.header.numReadonlyUnsignedAccounts;
        return a < f;
      } else {
        const a = r - this.header.numReadonlySignedAccounts;
        return e < a;
      }
    }
    resolveAddressTableLookups(e) {
      const r = {
        writable: [],
        readonly: []
      };
      for (const n of this.addressTableLookups) {
        const a = e.find(i => i.key.equals(n.accountKey));
        if (!a) throw new Error(`Failed to find address lookup table account for table key ${n.accountKey.toBase58()}`);
        for (const i of n.writableIndexes) if (i < a.state.addresses.length) r.writable.push(a.state.addresses[i]);else throw new Error(`Failed to find address for index ${i} in address lookup table ${n.accountKey.toBase58()}`);
        for (const i of n.readonlyIndexes) if (i < a.state.addresses.length) r.readonly.push(a.state.addresses[i]);else throw new Error(`Failed to find address for index ${i} in address lookup table ${n.accountKey.toBase58()}`);
      }
      return r;
    }
    static compile(e) {
      const r = on.compile(e.instructions, e.payerKey),
        n = new Array(),
        a = {
          writable: new Array(),
          readonly: new Array()
        },
        i = e.addressLookupTableAccounts || [];
      for (const w of i) {
        const N = r.extractTableLookup(w);
        if (N !== void 0) {
          const [K, {
            writable: T,
            readonly: $
          }] = N;
          n.push(K), a.writable.push(...T), a.readonly.push(...$);
        }
      }
      const [f, g] = r.getMessageComponents(),
        A = new nn(g, a).compileInstructions(e.instructions);
      return new sn({
        header: f,
        staticAccountKeys: g,
        recentBlockhash: e.recentBlockhash,
        compiledInstructions: A,
        addressTableLookups: n
      });
    }
    serialize() {
      const e = Array();
      ge(e, this.staticAccountKeys.length);
      const r = this.serializeInstructions(),
        n = Array();
      ge(n, this.compiledInstructions.length);
      const a = this.serializeAddressTableLookups(),
        i = Array();
      ge(i, this.addressTableLookups.length);
      const f = R.struct([R.u8("prefix"), R.struct([R.u8("numRequiredSignatures"), R.u8("numReadonlySignedAccounts"), R.u8("numReadonlyUnsignedAccounts")], "header"), R.blob(e.length, "staticAccountKeysLength"), R.seq(wt(), this.staticAccountKeys.length, "staticAccountKeys"), wt("recentBlockhash"), R.blob(n.length, "instructionsLength"), R.blob(r.length, "serializedInstructions"), R.blob(i.length, "addressTableLookupsLength"), R.blob(a.length, "serializedAddressTableLookups")]),
        g = new Uint8Array(ar),
        A = f.encode({
          prefix: 128,
          header: this.header,
          staticAccountKeysLength: new Uint8Array(e),
          staticAccountKeys: this.staticAccountKeys.map(w => w.toBytes()),
          recentBlockhash: ue.decode(this.recentBlockhash),
          instructionsLength: new Uint8Array(n),
          serializedInstructions: r,
          addressTableLookupsLength: new Uint8Array(i),
          serializedAddressTableLookups: a
        }, g);
      return g.slice(0, A);
    }
    serializeInstructions() {
      let e = 0;
      const r = new Uint8Array(ar);
      for (const n of this.compiledInstructions) {
        const a = Array();
        ge(a, n.accountKeyIndexes.length);
        const i = Array();
        ge(i, n.data.length);
        const f = R.struct([R.u8("programIdIndex"), R.blob(a.length, "encodedAccountKeyIndexesLength"), R.seq(R.u8(), n.accountKeyIndexes.length, "accountKeyIndexes"), R.blob(i.length, "encodedDataLength"), R.blob(n.data.length, "data")]);
        e += f.encode({
          programIdIndex: n.programIdIndex,
          encodedAccountKeyIndexesLength: new Uint8Array(a),
          accountKeyIndexes: n.accountKeyIndexes,
          encodedDataLength: new Uint8Array(i),
          data: n.data
        }, r, e);
      }
      return r.slice(0, e);
    }
    serializeAddressTableLookups() {
      let e = 0;
      const r = new Uint8Array(ar);
      for (const n of this.addressTableLookups) {
        const a = Array();
        ge(a, n.writableIndexes.length);
        const i = Array();
        ge(i, n.readonlyIndexes.length);
        const f = R.struct([wt("accountKey"), R.blob(a.length, "encodedWritableIndexesLength"), R.seq(R.u8(), n.writableIndexes.length, "writableIndexes"), R.blob(i.length, "encodedReadonlyIndexesLength"), R.seq(R.u8(), n.readonlyIndexes.length, "readonlyIndexes")]);
        e += f.encode({
          accountKey: n.accountKey.toBytes(),
          encodedWritableIndexesLength: new Uint8Array(a),
          writableIndexes: n.writableIndexes,
          encodedReadonlyIndexesLength: new Uint8Array(i),
          readonlyIndexes: n.readonlyIndexes
        }, r, e);
      }
      return r.slice(0, e);
    }
    static deserialize(e) {
      let r = [...e];
      const n = Ue(r),
        a = n & Qn;
      Jt(n !== a, "Expected versioned message but received legacy message");
      const i = a;
      Jt(i === 0, `Expected versioned message with version 0 but found version ${i}`);
      const f = {
          numRequiredSignatures: Ue(r),
          numReadonlySignedAccounts: Ue(r),
          numReadonlyUnsignedAccounts: Ue(r)
        },
        g = [],
        x = pe(r);
      for (let $ = 0; $ < x; $++) g.push(new dt(ye(r, 0, je)));
      const A = ue.encode(ye(r, 0, je)),
        w = pe(r),
        N = [];
      for (let $ = 0; $ < w; $++) {
        const z = Ue(r),
          k = pe(r),
          V = ye(r, 0, k),
          G = pe(r),
          X = new Uint8Array(ye(r, 0, G));
        N.push({
          programIdIndex: z,
          accountKeyIndexes: V,
          data: X
        });
      }
      const K = pe(r),
        T = [];
      for (let $ = 0; $ < K; $++) {
        const z = new dt(ye(r, 0, je)),
          k = pe(r),
          V = ye(r, 0, k),
          G = pe(r),
          X = ye(r, 0, G);
        T.push({
          accountKey: z,
          writableIndexes: V,
          readonlyIndexes: X
        });
      }
      return new sn({
        header: f,
        staticAccountKeys: g,
        recentBlockhash: A,
        compiledInstructions: N,
        addressTableLookups: T
      });
    }
  }
  const gs = {
      deserializeMessageVersion(t) {
        const e = t[0],
          r = e & Qn;
        return r === e ? "legacy" : r;
      },
      deserialize: t => {
        const e = gs.deserializeMessageVersion(t);
        if (e === "legacy") return cr.from(t);
        if (e === 0) return sn.deserialize(t);
        throw new Error(`Transaction message version ${e} deserialization is not supported`);
      }
    },
    uf = yt.Buffer.alloc(rn).fill(0);
  class ys {
    constructor(e) {
      this.keys = void 0, this.programId = void 0, this.data = yt.Buffer.alloc(0), this.programId = e.programId, this.keys = e.keys, e.data && (this.data = e.data);
    }
    toJSON() {
      return {
        keys: this.keys.map(({
          pubkey: e,
          isSigner: r,
          isWritable: n
        }) => ({
          pubkey: e.toJSON(),
          isSigner: r,
          isWritable: n
        })),
        programId: this.programId.toJSON(),
        data: [...this.data]
      };
    }
  }
  class an {
    get signature() {
      return this.signatures.length > 0 ? this.signatures[0].signature : null;
    }
    constructor(e) {
      if (this.signatures = [], this.feePayer = void 0, this.instructions = [], this.recentBlockhash = void 0, this.lastValidBlockHeight = void 0, this.nonceInfo = void 0, this.minNonceContextSlot = void 0, this._message = void 0, this._json = void 0, !!e) if (e.feePayer && (this.feePayer = e.feePayer), e.signatures && (this.signatures = e.signatures), Object.prototype.hasOwnProperty.call(e, "nonceInfo")) {
        const {
          minContextSlot: r,
          nonceInfo: n
        } = e;
        this.minNonceContextSlot = r, this.nonceInfo = n;
      } else if (Object.prototype.hasOwnProperty.call(e, "lastValidBlockHeight")) {
        const {
          blockhash: r,
          lastValidBlockHeight: n
        } = e;
        this.recentBlockhash = r, this.lastValidBlockHeight = n;
      } else {
        const {
          recentBlockhash: r,
          nonceInfo: n
        } = e;
        n && (this.nonceInfo = n), this.recentBlockhash = r;
      }
    }
    toJSON() {
      return {
        recentBlockhash: this.recentBlockhash || null,
        feePayer: this.feePayer ? this.feePayer.toJSON() : null,
        nonceInfo: this.nonceInfo ? {
          nonce: this.nonceInfo.nonce,
          nonceInstruction: this.nonceInfo.nonceInstruction.toJSON()
        } : null,
        instructions: this.instructions.map(e => e.toJSON()),
        signers: this.signatures.map(({
          publicKey: e
        }) => e.toJSON())
      };
    }
    add(...e) {
      if (e.length === 0) throw new Error("No instructions");
      return e.forEach(r => {
        "instructions" in r ? this.instructions = this.instructions.concat(r.instructions) : "data" in r && "programId" in r && "keys" in r ? this.instructions.push(r) : this.instructions.push(new ys(r));
      }), this;
    }
    compileMessage() {
      if (this._message && JSON.stringify(this.toJSON()) === JSON.stringify(this._json)) return this._message;
      let e, r;
      if (this.nonceInfo ? (e = this.nonceInfo.nonce, this.instructions[0] != this.nonceInfo.nonceInstruction ? r = [this.nonceInfo.nonceInstruction, ...this.instructions] : r = this.instructions) : (e = this.recentBlockhash, r = this.instructions), !e) throw new Error("Transaction recentBlockhash required");
      r.length < 1 && console.warn("No instructions provided");
      let n;
      if (this.feePayer) n = this.feePayer;else if (this.signatures.length > 0 && this.signatures[0].publicKey) n = this.signatures[0].publicKey;else throw new Error("Transaction fee payer required");
      for (let z = 0; z < r.length; z++) if (r[z].programId === void 0) throw new Error(`Transaction instruction index ${z} has undefined program id`);
      const a = [],
        i = [];
      r.forEach(z => {
        z.keys.forEach(V => {
          i.push({
            ...V
          });
        });
        const k = z.programId.toString();
        a.includes(k) || a.push(k);
      }), a.forEach(z => {
        i.push({
          pubkey: new dt(z),
          isSigner: !1,
          isWritable: !1
        });
      });
      const f = [];
      i.forEach(z => {
        const k = z.pubkey.toString(),
          V = f.findIndex(G => G.pubkey.toString() === k);
        V > -1 ? (f[V].isWritable = f[V].isWritable || z.isWritable, f[V].isSigner = f[V].isSigner || z.isSigner) : f.push(z);
      }), f.sort(function (z, k) {
        if (z.isSigner !== k.isSigner) return z.isSigner ? -1 : 1;
        if (z.isWritable !== k.isWritable) return z.isWritable ? -1 : 1;
        const V = {
          localeMatcher: "best fit",
          usage: "sort",
          sensitivity: "variant",
          ignorePunctuation: !1,
          numeric: !1,
          caseFirst: "lower"
        };
        return z.pubkey.toBase58().localeCompare(k.pubkey.toBase58(), "en", V);
      });
      const g = f.findIndex(z => z.pubkey.equals(n));
      if (g > -1) {
        const [z] = f.splice(g, 1);
        z.isSigner = !0, z.isWritable = !0, f.unshift(z);
      } else f.unshift({
        pubkey: n,
        isSigner: !0,
        isWritable: !0
      });
      for (const z of this.signatures) {
        const k = f.findIndex(V => V.pubkey.equals(z.publicKey));
        if (k > -1) f[k].isSigner || (f[k].isSigner = !0, console.warn("Transaction references a signature that is unnecessary, only the fee payer and instruction signer accounts should sign a transaction. This behavior is deprecated and will throw an error in the next major version release."));else throw new Error(`unknown signer: ${z.publicKey.toString()}`);
      }
      let x = 0,
        A = 0,
        w = 0;
      const N = [],
        K = [];
      f.forEach(({
        pubkey: z,
        isSigner: k,
        isWritable: V
      }) => {
        k ? (N.push(z.toString()), x += 1, V || (A += 1)) : (K.push(z.toString()), V || (w += 1));
      });
      const T = N.concat(K),
        $ = r.map(z => {
          const {
            data: k,
            programId: V
          } = z;
          return {
            programIdIndex: T.indexOf(V.toString()),
            accounts: z.keys.map(G => T.indexOf(G.pubkey.toString())),
            data: ue.encode(k)
          };
        });
      return $.forEach(z => {
        Jt(z.programIdIndex >= 0), z.accounts.forEach(k => Jt(k >= 0));
      }), new cr({
        header: {
          numRequiredSignatures: x,
          numReadonlySignedAccounts: A,
          numReadonlyUnsignedAccounts: w
        },
        accountKeys: T,
        recentBlockhash: e,
        instructions: $
      });
    }
    _compile() {
      const e = this.compileMessage(),
        r = e.accountKeys.slice(0, e.header.numRequiredSignatures);
      return this.signatures.length === r.length && this.signatures.every((a, i) => r[i].equals(a.publicKey)) || (this.signatures = r.map(n => ({
        signature: null,
        publicKey: n
      }))), e;
    }
    serializeMessage() {
      return this._compile().serialize();
    }
    async getEstimatedFee(e) {
      return (await e.getFeeForMessage(this.compileMessage())).value;
    }
    setSigners(...e) {
      if (e.length === 0) throw new Error("No signers");
      const r = new Set();
      this.signatures = e.filter(n => {
        const a = n.toString();
        return r.has(a) ? !1 : (r.add(a), !0);
      }).map(n => ({
        signature: null,
        publicKey: n
      }));
    }
    sign(...e) {
      if (e.length === 0) throw new Error("No signers");
      const r = new Set(),
        n = [];
      for (const i of e) {
        const f = i.publicKey.toString();
        r.has(f) || (r.add(f), n.push(i));
      }
      this.signatures = n.map(i => ({
        signature: null,
        publicKey: i.publicKey
      }));
      const a = this._compile();
      this._partialSign(a, ...n);
    }
    partialSign(...e) {
      if (e.length === 0) throw new Error("No signers");
      const r = new Set(),
        n = [];
      for (const i of e) {
        const f = i.publicKey.toString();
        r.has(f) || (r.add(f), n.push(i));
      }
      const a = this._compile();
      this._partialSign(a, ...n);
    }
    _partialSign(e, ...r) {
      const n = e.serialize();
      r.forEach(a => {
        const i = hs(n, a.secretKey);
        this._addSignature(a.publicKey, Xn(i));
      });
    }
    addSignature(e, r) {
      this._compile(), this._addSignature(e, r);
    }
    _addSignature(e, r) {
      Jt(r.length === 64);
      const n = this.signatures.findIndex(a => e.equals(a.publicKey));
      if (n < 0) throw new Error(`unknown signer: ${e.toString()}`);
      this.signatures[n].signature = yt.Buffer.from(r);
    }
    verifySignatures(e = !0) {
      return !this._getMessageSignednessErrors(this.serializeMessage(), e);
    }
    _getMessageSignednessErrors(e, r) {
      const n = {};
      for (const {
        signature: a,
        publicKey: i
      } of this.signatures) a === null ? r && (n.missing ||= []).push(i) : Qc(a, e, i.toBytes()) || (n.invalid ||= []).push(i);
      return n.invalid || n.missing ? n : void 0;
    }
    serialize(e) {
      const {
          requireAllSignatures: r,
          verifySignatures: n
        } = Object.assign({
          requireAllSignatures: !0,
          verifySignatures: !0
        }, e),
        a = this.serializeMessage();
      if (n) {
        const i = this._getMessageSignednessErrors(a, r);
        if (i) {
          let f = "Signature verification failed.";
          throw i.invalid && (f += `
Invalid signature for public key${i.invalid.length === 1 ? "" : "(s)"} [\`${i.invalid.map(g => g.toBase58()).join("`, `")}\`].`), i.missing && (f += `
Missing signature for public key${i.missing.length === 1 ? "" : "(s)"} [\`${i.missing.map(g => g.toBase58()).join("`, `")}\`].`), new Error(f);
        }
      }
      return this._serialize(a);
    }
    _serialize(e) {
      const {
          signatures: r
        } = this,
        n = [];
      ge(n, r.length);
      const a = n.length + r.length * 64 + e.length,
        i = yt.Buffer.alloc(a);
      return Jt(r.length < 256), yt.Buffer.from(n).copy(i, 0), r.forEach(({
        signature: f
      }, g) => {
        f !== null && (Jt(f.length === 64, "signature has invalid length"), yt.Buffer.from(f).copy(i, n.length + g * 64));
      }), e.copy(i, n.length + r.length * 64), Jt(i.length <= ar, `Transaction too large: ${i.length} > ${ar}`), i;
    }
    get keys() {
      return Jt(this.instructions.length === 1), this.instructions[0].keys.map(e => e.pubkey);
    }
    get programId() {
      return Jt(this.instructions.length === 1), this.instructions[0].programId;
    }
    get data() {
      return Jt(this.instructions.length === 1), this.instructions[0].data;
    }
    static from(e) {
      let r = [...e];
      const n = pe(r);
      let a = [];
      for (let i = 0; i < n; i++) {
        const f = ye(r, 0, rn);
        a.push(ue.encode(yt.Buffer.from(f)));
      }
      return an.populate(cr.from(r), a);
    }
    static populate(e, r = []) {
      const n = new an();
      return n.recentBlockhash = e.recentBlockhash, e.header.numRequiredSignatures > 0 && (n.feePayer = e.accountKeys[0]), r.forEach((a, i) => {
        const f = {
          signature: a == ue.encode(uf) ? null : ue.decode(a),
          publicKey: e.accountKeys[i]
        };
        n.signatures.push(f);
      }), e.instructions.forEach(a => {
        const i = a.accounts.map(f => {
          const g = e.accountKeys[f];
          return {
            pubkey: g,
            isSigner: n.signatures.some(x => x.publicKey.toString() === g.toString()) || e.isAccountSigner(f),
            isWritable: e.isAccountWritable(f)
          };
        });
        n.instructions.push(new ys({
          keys: i,
          programId: e.accountKeys[a.programIdIndex],
          data: ue.decode(a.data)
        }));
      }), n._message = e, n._json = n.toJSON(), n;
    }
  }
  class Jn {
    get version() {
      return this.message.version;
    }
    constructor(e, r) {
      if (this.signatures = void 0, this.message = void 0, r !== void 0) Jt(r.length === e.header.numRequiredSignatures, "Expected signatures length to be equal to the number of required signatures"), this.signatures = r;else {
        const n = [];
        for (let a = 0; a < e.header.numRequiredSignatures; a++) n.push(new Uint8Array(rn));
        this.signatures = n;
      }
      this.message = e;
    }
    serialize() {
      const e = this.message.serialize(),
        r = Array();
      ge(r, this.signatures.length);
      const n = R.struct([R.blob(r.length, "encodedSignaturesLength"), R.seq(rf(), this.signatures.length, "signatures"), R.blob(e.length, "serializedMessage")]),
        a = new Uint8Array(2048),
        i = n.encode({
          encodedSignaturesLength: new Uint8Array(r),
          signatures: this.signatures,
          serializedMessage: e
        }, a);
      return a.slice(0, i);
    }
    static deserialize(e) {
      let r = [...e];
      const n = [],
        a = pe(r);
      for (let f = 0; f < a; f++) n.push(new Uint8Array(ye(r, 0, rn)));
      const i = gs.deserialize(new Uint8Array(r));
      return new Jn(i, n);
    }
    sign(e) {
      const r = this.message.serialize(),
        n = this.message.staticAccountKeys.slice(0, this.message.header.numRequiredSignatures);
      for (const a of e) {
        const i = n.findIndex(f => f.equals(a.publicKey));
        Jt(i >= 0, `Cannot sign with non signer key ${a.publicKey.toBase58()}`), this.signatures[i] = hs(r, a.secretKey);
      }
    }
    addSignature(e, r) {
      Jt(r.byteLength === 64, "Signature must be 64 bytes long");
      const a = this.message.staticAccountKeys.slice(0, this.message.header.numRequiredSignatures).findIndex(i => i.equals(e));
      Jt(a >= 0, `Can not add signature; \`${e.toBase58()}\` is not required to sign this transaction`), this.signatures[a] = r;
    }
  }
  new dt("SysvarC1ock11111111111111111111111111111111"), new dt("SysvarEpochSchedu1e111111111111111111111111"), new dt("Sysvar1nstructions1111111111111111111111111"), new dt("SysvarRecentB1ockHashes11111111111111111111"), new dt("SysvarRent111111111111111111111111111111111"), new dt("SysvarRewards111111111111111111111111111111"), new dt("SysvarS1otHashes111111111111111111111111111"), new dt("SysvarS1otHistory11111111111111111111111111"), new dt("SysvarStakeHistory1111111111111111111111111");
  const cf = R.nu64("lamportsPerSignature");
  R.struct([R.u32("version"), R.u32("state"), wt("authorizedPubkey"), wt("nonce"), R.struct([cf], "feeCalculator")]).span;
  function fr(t) {
    const e = R.blob(8, t),
      r = e.decode.bind(e),
      n = e.encode.bind(e),
      a = e,
      i = cc();
    return a.decode = (f, g) => {
      const x = r(f, g);
      return i.decode(x);
    }, a.encode = (f, g, x) => {
      const A = i.encode(f);
      return n(A, g, x);
    }, a;
  }
  Object.freeze({
    Create: {
      index: 0,
      layout: R.struct([R.u32("instruction"), R.ns64("lamports"), R.ns64("space"), wt("programId")])
    },
    Assign: {
      index: 1,
      layout: R.struct([R.u32("instruction"), wt("programId")])
    },
    Transfer: {
      index: 2,
      layout: R.struct([R.u32("instruction"), fr("lamports")])
    },
    CreateWithSeed: {
      index: 3,
      layout: R.struct([R.u32("instruction"), wt("base"), ur("seed"), R.ns64("lamports"), R.ns64("space"), wt("programId")])
    },
    AdvanceNonceAccount: {
      index: 4,
      layout: R.struct([R.u32("instruction")])
    },
    WithdrawNonceAccount: {
      index: 5,
      layout: R.struct([R.u32("instruction"), R.ns64("lamports")])
    },
    InitializeNonceAccount: {
      index: 6,
      layout: R.struct([R.u32("instruction"), wt("authorized")])
    },
    AuthorizeNonceAccount: {
      index: 7,
      layout: R.struct([R.u32("instruction"), wt("authorized")])
    },
    Allocate: {
      index: 8,
      layout: R.struct([R.u32("instruction"), R.ns64("space")])
    },
    AllocateWithSeed: {
      index: 9,
      layout: R.struct([R.u32("instruction"), wt("base"), ur("seed"), R.ns64("space"), wt("programId")])
    },
    AssignWithSeed: {
      index: 10,
      layout: R.struct([R.u32("instruction"), wt("base"), ur("seed"), wt("programId")])
    },
    TransferWithSeed: {
      index: 11,
      layout: R.struct([R.u32("instruction"), fr("lamports"), ur("seed"), wt("programId")])
    },
    UpgradeNonceAccount: {
      index: 12,
      layout: R.struct([R.u32("instruction")])
    }
  }), new dt("11111111111111111111111111111111"), new dt("BPFLoader2111111111111111111111111111111111"), R.struct([R.u32("typeIndex"), fr("deactivationSlot"), R.nu64("lastExtendedSlot"), R.u8("lastExtendedStartIndex"), R.u8(), R.seq(wt(), R.offset(R.u8(), -1), "authority")]);
  const Rt = Er(jn(dt), rt(), t => new dt(t)),
    ws = Pn([rt(), kt("base64")]),
    ti = Er(jn(yt.Buffer), ws, t => yt.Buffer.from(t[0], "base64"));
  function ms(t) {
    return fe([J({
      jsonrpc: kt("2.0"),
      id: rt(),
      result: t
    }), J({
      jsonrpc: kt("2.0"),
      id: rt(),
      error: J({
        code: sr(),
        message: rt(),
        data: ht(yc())
      })
    })]);
  }
  const ff = ms(sr());
  function At(t) {
    return Er(ms(t), ff, e => "error" in e ? e : {
      ...e,
      result: xr(e.result, t)
    });
  }
  function be(t) {
    return At(J({
      context: J({
        slot: H()
      }),
      value: t
    }));
  }
  function un(t) {
    return J({
      context: J({
        slot: H()
      }),
      value: t
    });
  }
  const hf = J({
    foundation: H(),
    foundationTerm: H(),
    initial: H(),
    taper: H(),
    terminal: H()
  });
  At(at(ut(J({
    epoch: H(),
    effectiveSlot: H(),
    amount: H(),
    postBalance: H(),
    commission: ht(ut(H()))
  }))));
  const lf = at(J({
      slot: H(),
      prioritizationFee: H()
    })),
    df = J({
      total: H(),
      validator: H(),
      foundation: H(),
      epoch: H()
    }),
    pf = J({
      epoch: H(),
      slotIndex: H(),
      slotsInEpoch: H(),
      absoluteSlot: H(),
      blockHeight: ht(H()),
      transactionCount: ht(H())
    }),
    gf = J({
      slotsPerEpoch: H(),
      leaderScheduleSlotOffset: H(),
      warmup: _e(),
      firstNormalEpoch: H(),
      firstNormalSlot: H()
    }),
    yf = Yo(rt(), at(H())),
    He = ut(fe([J({}), rt()])),
    wf = J({
      err: He
    }),
    mf = kt("receivedSignature");
  J({
    "solana-core": rt(),
    "feature-set": ht(H())
  });
  const xf = J({
      program: rt(),
      programId: Rt,
      parsed: sr()
    }),
    bf = J({
      programId: Rt,
      accounts: at(Rt),
      data: rt()
    });
  be(J({
    err: ut(fe([J({}), rt()])),
    logs: ut(at(rt())),
    accounts: ht(ut(at(ut(J({
      executable: _e(),
      owner: rt(),
      lamports: H(),
      data: at(rt()),
      rentEpoch: ht(H())
    }))))),
    unitsConsumed: ht(H()),
    returnData: ht(ut(J({
      programId: rt(),
      data: Pn([rt(), kt("base64")])
    }))),
    innerInstructions: ht(ut(at(J({
      index: H(),
      instructions: at(fe([xf, bf]))
    }))))
  })), be(J({
    byIdentity: Yo(rt(), at(H())),
    range: J({
      firstSlot: H(),
      lastSlot: H()
    })
  })), At(hf), At(df), At(lf), At(pf), At(gf), At(yf), At(H()), be(J({
    total: H(),
    circulating: H(),
    nonCirculating: H(),
    nonCirculatingAccounts: at(Rt)
  }));
  const Ef = J({
    amount: rt(),
    uiAmount: ut(H()),
    decimals: H(),
    uiAmountString: ht(rt())
  });
  be(at(J({
    address: Rt,
    amount: rt(),
    uiAmount: ut(H()),
    decimals: H(),
    uiAmountString: ht(rt())
  }))), be(at(J({
    pubkey: Rt,
    account: J({
      executable: _e(),
      owner: Rt,
      lamports: H(),
      data: ti,
      rentEpoch: H()
    })
  })));
  const ei = J({
    program: rt(),
    parsed: sr(),
    space: H()
  });
  be(at(J({
    pubkey: Rt,
    account: J({
      executable: _e(),
      owner: Rt,
      lamports: H(),
      data: ei,
      rentEpoch: H()
    })
  }))), be(at(J({
    lamports: H(),
    address: Rt
  })));
  const ri = J({
    executable: _e(),
    owner: Rt,
    lamports: H(),
    data: ti,
    rentEpoch: H()
  });
  J({
    pubkey: Rt,
    account: ri
  });
  const vf = Er(fe([jn(yt.Buffer), ei]), fe([ws, ei]), t => Array.isArray(t) ? xr(t, ti) : t),
    If = J({
      executable: _e(),
      owner: Rt,
      lamports: H(),
      data: vf,
      rentEpoch: H()
    });
  J({
    pubkey: Rt,
    account: If
  }), J({
    state: fe([kt("active"), kt("inactive"), kt("activating"), kt("deactivating")]),
    active: H(),
    inactive: H()
  }), At(at(J({
    signature: rt(),
    slot: H(),
    err: He,
    memo: ut(rt()),
    blockTime: ht(ut(H()))
  }))), At(at(J({
    signature: rt(),
    slot: H(),
    err: He,
    memo: ut(rt()),
    blockTime: ht(ut(H()))
  }))), J({
    subscription: H(),
    result: un(ri)
  });
  const Mf = J({
    pubkey: Rt,
    account: ri
  });
  J({
    subscription: H(),
    result: un(Mf)
  });
  const Bf = J({
    parent: H(),
    slot: H(),
    root: H()
  });
  J({
    subscription: H(),
    result: Bf
  });
  const Af = fe([J({
    type: fe([kt("firstShredReceived"), kt("completed"), kt("optimisticConfirmation"), kt("root")]),
    slot: H(),
    timestamp: H()
  }), J({
    type: kt("createdBank"),
    parent: H(),
    slot: H(),
    timestamp: H()
  }), J({
    type: kt("frozen"),
    slot: H(),
    timestamp: H(),
    stats: J({
      numTransactionEntries: H(),
      numSuccessfulTransactions: H(),
      numFailedTransactions: H(),
      maxTransactionsPerEntry: H()
    })
  }), J({
    type: kt("dead"),
    slot: H(),
    timestamp: H(),
    err: rt()
  })]);
  J({
    subscription: H(),
    result: Af
  }), J({
    subscription: H(),
    result: un(fe([wf, mf]))
  }), J({
    subscription: H(),
    result: H()
  }), J({
    pubkey: rt(),
    gossip: ut(rt()),
    tpu: ut(rt()),
    rpc: ut(rt()),
    version: ut(rt())
  });
  const xs = J({
    votePubkey: rt(),
    nodePubkey: rt(),
    activatedStake: H(),
    epochVoteAccount: _e(),
    epochCredits: at(Pn([H(), H(), H()])),
    commission: H(),
    lastVote: H(),
    rootSlot: ut(H())
  });
  At(J({
    current: at(xs),
    delinquent: at(xs)
  }));
  const Sf = fe([kt("processed"), kt("confirmed"), kt("finalized")]),
    _f = J({
      slot: H(),
      confirmations: ut(H()),
      err: He,
      confirmationStatus: ht(Sf)
    });
  be(at(ut(_f))), At(H());
  const bs = J({
      accountKey: Rt,
      writableIndexes: at(H()),
      readonlyIndexes: at(H())
    }),
    ni = J({
      signatures: at(rt()),
      message: J({
        accountKeys: at(rt()),
        header: J({
          numRequiredSignatures: H(),
          numReadonlySignedAccounts: H(),
          numReadonlyUnsignedAccounts: H()
        }),
        instructions: at(J({
          accounts: at(H()),
          data: rt(),
          programIdIndex: H()
        })),
        recentBlockhash: rt(),
        addressTableLookups: ht(at(bs))
      })
    }),
    Es = J({
      pubkey: Rt,
      signer: _e(),
      writable: _e(),
      source: ht(fe([kt("transaction"), kt("lookupTable")]))
    }),
    vs = J({
      accountKeys: at(Es),
      signatures: at(rt())
    }),
    Is = J({
      parsed: sr(),
      program: rt(),
      programId: Rt
    }),
    Ms = J({
      accounts: at(Rt),
      data: rt(),
      programId: Rt
    }),
    Nf = fe([Ms, Is]),
    Tf = fe([J({
      parsed: sr(),
      program: rt(),
      programId: rt()
    }), J({
      accounts: at(rt()),
      data: rt(),
      programId: rt()
    })]),
    Bs = Er(Nf, Tf, t => "accounts" in t ? xr(t, Ms) : xr(t, Is)),
    As = J({
      signatures: at(rt()),
      message: J({
        accountKeys: at(Es),
        instructions: at(Bs),
        recentBlockhash: rt(),
        addressTableLookups: ht(ut(at(bs)))
      })
    }),
    cn = J({
      accountIndex: H(),
      mint: rt(),
      owner: ht(rt()),
      programId: ht(rt()),
      uiTokenAmount: Ef
    }),
    Ss = J({
      writable: at(Rt),
      readonly: at(Rt)
    }),
    fn = J({
      err: He,
      fee: H(),
      innerInstructions: ht(ut(at(J({
        index: H(),
        instructions: at(J({
          accounts: at(H()),
          data: rt(),
          programIdIndex: H()
        }))
      })))),
      preBalances: at(H()),
      postBalances: at(H()),
      logMessages: ht(ut(at(rt()))),
      preTokenBalances: ht(ut(at(cn))),
      postTokenBalances: ht(ut(at(cn))),
      loadedAddresses: ht(Ss),
      computeUnitsConsumed: ht(H()),
      costUnits: ht(H())
    }),
    ii = J({
      err: He,
      fee: H(),
      innerInstructions: ht(ut(at(J({
        index: H(),
        instructions: at(Bs)
      })))),
      preBalances: at(H()),
      postBalances: at(H()),
      logMessages: ht(ut(at(rt()))),
      preTokenBalances: ht(ut(at(cn))),
      postTokenBalances: ht(ut(at(cn))),
      loadedAddresses: ht(Ss),
      computeUnitsConsumed: ht(H()),
      costUnits: ht(H())
    }),
    hr = fe([kt(0), kt("legacy")]),
    We = J({
      pubkey: rt(),
      lamports: H(),
      postBalance: ut(H()),
      rewardType: ut(rt()),
      commission: ht(ut(H()))
    });
  At(ut(J({
    blockhash: rt(),
    previousBlockhash: rt(),
    parentSlot: H(),
    transactions: at(J({
      transaction: ni,
      meta: ut(fn),
      version: ht(hr)
    })),
    rewards: ht(at(We)),
    blockTime: ut(H()),
    blockHeight: ut(H())
  }))), At(ut(J({
    blockhash: rt(),
    previousBlockhash: rt(),
    parentSlot: H(),
    rewards: ht(at(We)),
    blockTime: ut(H()),
    blockHeight: ut(H())
  }))), At(ut(J({
    blockhash: rt(),
    previousBlockhash: rt(),
    parentSlot: H(),
    transactions: at(J({
      transaction: vs,
      meta: ut(fn),
      version: ht(hr)
    })),
    rewards: ht(at(We)),
    blockTime: ut(H()),
    blockHeight: ut(H())
  }))), At(ut(J({
    blockhash: rt(),
    previousBlockhash: rt(),
    parentSlot: H(),
    transactions: at(J({
      transaction: As,
      meta: ut(ii),
      version: ht(hr)
    })),
    rewards: ht(at(We)),
    blockTime: ut(H()),
    blockHeight: ut(H())
  }))), At(ut(J({
    blockhash: rt(),
    previousBlockhash: rt(),
    parentSlot: H(),
    transactions: at(J({
      transaction: vs,
      meta: ut(ii),
      version: ht(hr)
    })),
    rewards: ht(at(We)),
    blockTime: ut(H()),
    blockHeight: ut(H())
  }))), At(ut(J({
    blockhash: rt(),
    previousBlockhash: rt(),
    parentSlot: H(),
    rewards: ht(at(We)),
    blockTime: ut(H()),
    blockHeight: ut(H())
  }))), At(ut(J({
    blockhash: rt(),
    previousBlockhash: rt(),
    parentSlot: H(),
    transactions: at(J({
      transaction: ni,
      meta: ut(fn)
    })),
    rewards: ht(at(We)),
    blockTime: ut(H())
  }))), At(ut(J({
    blockhash: rt(),
    previousBlockhash: rt(),
    parentSlot: H(),
    signatures: at(rt()),
    blockTime: ut(H())
  }))), At(ut(J({
    slot: H(),
    meta: ut(fn),
    blockTime: ht(ut(H())),
    transaction: ni,
    version: ht(hr)
  }))), At(ut(J({
    slot: H(),
    transaction: As,
    meta: ut(ii),
    blockTime: ht(ut(H())),
    version: ht(hr)
  }))), be(J({
    blockhash: rt(),
    lastValidBlockHeight: H()
  })), be(_e());
  const kf = J({
    slot: H(),
    numTransactions: H(),
    numSlots: H(),
    samplePeriodSecs: H()
  });
  At(at(kf)), be(ut(J({
    feeCalculator: J({
      lamportsPerSignature: H()
    })
  }))), At(rt()), At(rt());
  const Lf = J({
    err: He,
    logs: at(rt()),
    signature: rt()
  });
  J({
    result: un(Lf),
    subscription: H()
  }), Object.freeze({
    CreateLookupTable: {
      index: 0,
      layout: R.struct([R.u32("instruction"), fr("recentSlot"), R.u8("bumpSeed")])
    },
    FreezeLookupTable: {
      index: 1,
      layout: R.struct([R.u32("instruction")])
    },
    ExtendLookupTable: {
      index: 2,
      layout: R.struct([R.u32("instruction"), fr(), R.seq(wt(), R.offset(R.u32(), -8), "addresses")])
    },
    DeactivateLookupTable: {
      index: 3,
      layout: R.struct([R.u32("instruction")])
    },
    CloseLookupTable: {
      index: 4,
      layout: R.struct([R.u32("instruction")])
    }
  }), new dt("AddressLookupTab1e1111111111111111111111111"), Object.freeze({
    RequestUnits: {
      index: 0,
      layout: R.struct([R.u8("instruction"), R.u32("units"), R.u32("additionalFee")])
    },
    RequestHeapFrame: {
      index: 1,
      layout: R.struct([R.u8("instruction"), R.u32("bytes")])
    },
    SetComputeUnitLimit: {
      index: 2,
      layout: R.struct([R.u8("instruction"), R.u32("units")])
    },
    SetComputeUnitPrice: {
      index: 3,
      layout: R.struct([R.u8("instruction"), fr("microLamports")])
    }
  }), new dt("ComputeBudget111111111111111111111111111111"), R.struct([R.u8("numSignatures"), R.u8("padding"), R.u16("signatureOffset"), R.u16("signatureInstructionIndex"), R.u16("publicKeyOffset"), R.u16("publicKeyInstructionIndex"), R.u16("messageDataOffset"), R.u16("messageDataSize"), R.u16("messageInstructionIndex")]), new dt("Ed25519SigVerify111111111111111111111111111"), Xc.utils.isValidPrivateKey, R.struct([R.u8("numSignatures"), R.u16("signatureOffset"), R.u8("signatureInstructionIndex"), R.u16("ethAddressOffset"), R.u8("ethAddressInstructionIndex"), R.u16("messageDataOffset"), R.u16("messageDataSize"), R.u8("messageInstructionIndex"), R.blob(20, "ethAddress"), R.blob(64, "signature"), R.u8("recoveryId")]), new dt("KeccakSecp256k11111111111111111111111111111");
  var _s;
  new dt("StakeConfig11111111111111111111111111111111");
  class Ns {
    constructor(e, r, n) {
      this.unixTimestamp = void 0, this.epoch = void 0, this.custodian = void 0, this.unixTimestamp = e, this.epoch = r, this.custodian = n;
    }
  }
  _s = Ns, Ns.default = new _s(0, 0, dt.default), Object.freeze({
    Initialize: {
      index: 0,
      layout: R.struct([R.u32("instruction"), nf(), of()])
    },
    Authorize: {
      index: 1,
      layout: R.struct([R.u32("instruction"), wt("newAuthorized"), R.u32("stakeAuthorizationType")])
    },
    Delegate: {
      index: 2,
      layout: R.struct([R.u32("instruction")])
    },
    Split: {
      index: 3,
      layout: R.struct([R.u32("instruction"), R.ns64("lamports")])
    },
    Withdraw: {
      index: 4,
      layout: R.struct([R.u32("instruction"), R.ns64("lamports")])
    },
    Deactivate: {
      index: 5,
      layout: R.struct([R.u32("instruction")])
    },
    Merge: {
      index: 7,
      layout: R.struct([R.u32("instruction")])
    },
    AuthorizeWithSeed: {
      index: 8,
      layout: R.struct([R.u32("instruction"), wt("newAuthorized"), R.u32("stakeAuthorizationType"), ur("authoritySeed"), wt("authorityOwner")])
    }
  }), new dt("Stake11111111111111111111111111111111111111"), Object.freeze({
    InitializeAccount: {
      index: 0,
      layout: R.struct([R.u32("instruction"), sf()])
    },
    Authorize: {
      index: 1,
      layout: R.struct([R.u32("instruction"), wt("newAuthorized"), R.u32("voteAuthorizationType")])
    },
    Withdraw: {
      index: 3,
      layout: R.struct([R.u32("instruction"), R.ns64("lamports")])
    },
    UpdateValidatorIdentity: {
      index: 4,
      layout: R.struct([R.u32("instruction")])
    },
    AuthorizeWithSeed: {
      index: 10,
      layout: R.struct([R.u32("instruction"), af()])
    }
  }), new dt("Vote111111111111111111111111111111111111111"), new dt("Va1idator1nfo111111111111111111111111111111"), J({
    name: rt(),
    website: ht(rt()),
    details: ht(rt()),
    iconUrl: ht(rt()),
    keybaseUsername: ht(rt())
  }), new dt("Vote111111111111111111111111111111111111111"), R.struct([wt("nodePubkey"), wt("authorizedWithdrawer"), R.u8("commission"), R.nu64(), R.seq(R.struct([R.nu64("slot"), R.u32("confirmationCount")]), R.offset(R.u32(), -8), "votes"), R.u8("rootSlotValid"), R.nu64("rootSlot"), R.nu64(), R.seq(R.struct([R.nu64("epoch"), wt("authorizedVoter")]), R.offset(R.u32(), -8), "authorizedVoters"), R.struct([R.seq(R.struct([wt("authorizedPubkey"), R.nu64("epochOfLastAuthorizedSwitch"), R.nu64("targetEpoch")]), 32, "buf"), R.nu64("idx"), R.u8("isEmpty")], "priorVoters"), R.nu64(), R.seq(R.struct([R.nu64("epoch"), R.nu64("credits"), R.nu64("prevCredits")]), R.offset(R.u32(), -8), "epochCredits"), R.struct([R.nu64("slot"), R.nu64("timestamp")], "lastTimestamp")]);
  var Mr = 8078012;
  function Ts(t) {
    return Array.isArray(t) ? "%5B" + t.map(Ts).join("%2C%20") + "%5D" : typeof t == "bigint" ? `${t}n` : encodeURIComponent(String(t != null && Object.getPrototypeOf(t) === null ? {
      ...t
    } : t));
  }
  function Rf([t, e]) {
    return `${t}=${Ts(e)}`;
  }
  function Uf(t) {
    const e = Object.entries(t).map(Rf).join("&");
    return btoa(e);
  }
  function Ff(t, e = {}) {
    {
      let r = `Solana error #${t}; Decode this error by running \`npx @solana/errors decode -- ${t}`;
      return Object.keys(e).length && (r += ` '${Uf(e)}'`), `${r}\``;
    }
  }
  var Br = class extends Error {
    cause = this.cause;
    context;
    constructor(...[t, e]) {
      let r, n;
      e && Object.entries(Object.getOwnPropertyDescriptors(e)).forEach(([i, f]) => {
        i === "cause" ? n = {
          cause: f.value
        } : (r === void 0 && (r = {
          __code: t
        }), Object.defineProperty(r, i, f));
      });
      const a = Ff(t, r);
      super(a, n), this.context = Object.freeze(r === void 0 ? {
        __code: t
      } : r), this.name = "SolanaError";
    }
  };
  function Df(t, e) {
    return "fixedSize" in e ? e.fixedSize : e.getSizeFromValue(t);
  }
  function oi(t) {
    return Object.freeze({
      ...t,
      encode: e => {
        const r = new Uint8Array(Df(e, t));
        return t.write(e, r, 0), r;
      }
    });
  }
  function si(t) {
    return Object.freeze({
      ...t,
      decode: (e, r = 0) => t.read(e, r)[0]
    });
  }
  function Of(t, e, r = e) {
    if (!e.match(new RegExp(`^[${t}]*$`))) throw new Br(Mr, {
      alphabet: t,
      base: t.length,
      value: r
    });
  }
  var zf = t => oi({
      getSizeFromValue: e => {
        const [r, n] = ks(e, t[0]);
        if (!n) return e.length;
        const a = Ls(n, t);
        return r.length + Math.ceil(a.toString(16).length / 2);
      },
      write(e, r, n) {
        if (Of(t, e), e === "") return n;
        const [a, i] = ks(e, t[0]);
        if (!i) return r.set(new Uint8Array(a.length).fill(0), n), n + a.length;
        let f = Ls(i, t);
        const g = [];
        for (; f > 0n;) g.unshift(Number(f % 256n)), f /= 256n;
        const x = [...Array(a.length).fill(0), ...g];
        return r.set(x, n), n + x.length;
      }
    }),
    Cf = t => si({
      read(e, r) {
        const n = r === 0 || r <= -e.byteLength ? e : e.slice(r);
        if (n.length === 0) return ["", e.length];
        let a = n.findIndex(x => x !== 0);
        a = a === -1 ? n.length : a;
        const i = t[0].repeat(a);
        if (a === n.length) return [i, e.length];
        const f = n.slice(a).reduce((x, A) => x * 256n + BigInt(A), 0n),
          g = jf(f, t);
        return [i + g, e.length];
      }
    });
  function ks(t, e) {
    const [r, n] = t.split(new RegExp(`((?!${e}).*)`));
    return [r, n];
  }
  function Ls(t, e) {
    const r = BigInt(e.length);
    let n = 0n;
    for (const a of t) n *= r, n += BigInt(e.indexOf(a));
    return n;
  }
  function jf(t, e) {
    const r = BigInt(e.length),
      n = [];
    for (; t > 0n;) n.unshift(e[Number(t % r)]), t /= r;
    return n.join("");
  }
  var Rs = {
    alphabet: "0123456789abcdef",
    base: 16
  };
  function ai(t) {
    if (t >= 48 && t <= 57) return t - 48;
    if (t >= 65 && t <= 70) return t - 55;
    if (t >= 97 && t <= 102) return t - 87;
  }
  var Pf = () => oi({
      getSizeFromValue: t => Math.ceil(t.length / 2),
      write(t, e, r) {
        const n = t.length,
          a = n / 2;
        if (n === 1) {
          const f = t.charCodeAt(0),
            g = ai(f);
          if (g === void 0) throw new Br(Mr, {
            ...Rs,
            value: t
          });
          return e.set([g], r), 1 + r;
        }
        const i = new Uint8Array(a);
        for (let f = 0, g = 0; f < a; f++) {
          const x = t.charCodeAt(g++),
            A = t.charCodeAt(g++),
            w = ai(x),
            N = ai(A);
          if (w === void 0 || N === void 0 && !Number.isNaN(A)) throw new Br(Mr, {
            ...Rs,
            value: t
          });
          i[f] = Number.isNaN(A) ? w : w << 4 | (N ?? 0);
        }
        return e.set(i, r), i.length + r;
      }
    }),
    qf = () => si({
      read(t, e) {
        return [t.slice(e).reduce((n, a) => n + a.toString(16).padStart(2, "0"), ""), t.length];
      }
    }),
    Us = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz",
    Kf = () => zf(Us),
    $f = () => Cf(Us),
    Fs = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/",
    Ds = 32768;
  function Zf(t) {
    let e = "";
    for (let r = 0; r < t.length; r += Ds) e += String.fromCharCode(...t.subarray(r, r + Ds));
    return e;
  }
  var Hf = () => oi({
      getSizeFromValue: t => {
        try {
          return atob(t).length;
        } catch {
          throw new Br(Mr, {
            alphabet: Fs,
            base: 64,
            value: t
          });
        }
      },
      write(t, e, r) {
        try {
          const n = atob(t).split("").map(a => a.charCodeAt(0));
          return e.set(n, r), n.length + r;
        } catch {
          throw new Br(Mr, {
            alphabet: Fs,
            base: 64,
            value: t
          });
        }
      }
    }),
    Wf = () => si({
      read(t, e = 0) {
        return [btoa(Zf(t.subarray(e))), t.length];
      }
    });
  class de {
    static unmarshalBase64(e) {
      return Hf().encode(e);
    }
    static marshalBase64(e) {
      if (!ArrayBuffer.isView(e) || Object.prototype.toString.call(e) !== "[object Uint8Array]") throw new TypeError(`marshalBase64 value must be a Uint8Array, received ${typeof e}`);
      return Wf().decode(e);
    }
    static unmarshalBase58(e) {
      return Kf().encode(e);
    }
    static marshalBase58(e) {
      return $f().decode(e);
    }
    static unmarshalHex(e) {
      return Pf().encode(e);
    }
    static marshalHex(e) {
      return qf().decode(e);
    }
  }
  class ui {
    #e;
    #t;
    #r;
    #n;
    #i;
    get address() {
      return this.#e;
    }
    get publicKey() {
      return this.#t.slice();
    }
    get label() {
      return this.#r;
    }
    get chains() {
      return Ki.slice();
    }
    get features() {
      const e = [$i, Hi];
      return this.#n && e.push(Zi), this.#i && e.push(Wi), e;
    }
    constructor(e, r, n = !0, a = !1) {
      new.target === ui && Object.freeze(this), this.#e = e, this.#t = de.unmarshalBase58(e), this.#r = r, this.#n = n, this.#i = a;
    }
  }
  const Os = Object.freeze(["legacy", 0, 1]);
  // Generated from icon/meridia.svg. See npm run generate:icons.
  const MERIDIA_WALLET_ICON = "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2064%2064%22%3E%3Cpolygon%20fill%3D%22%237ae7d2%22%20points%3D%2232%2C2%2055.4549%2C13.2953%2061.2478%2C38.6756%2045.0165%2C59.0291%2018.9835%2C59.0291%202.7522%2C38.6756%208.5451%2C13.2953%22%2F%3E%3Cpath%20d%3D%22M18%2043V22L32%2032.5%2046%2022V43%22%20fill%3D%22none%22%20stroke%3D%22%2310233b%22%20stroke-width%3D%225.5%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%2F%3E%3C%2Fsvg%3E";
  class SolanaWallet {
    #e = [];
    #t = new Set();
    get version() {
      return "1.0.0";
    }
    get name() {
      return "Meridia";
    }
    get icon() {
      return MERIDIA_WALLET_ICON;
    }
    get chains() {
      return Ki.slice();
    }
    get accounts() {
      return this.#e.slice();
    }
    #r(e) {
      this.#e = e.map(({
        address: r,
        label: n,
        supportsSignMessage: a,
        supportsSignOffchainMessage: i
      }) => new ui(r, n, a, i)), this.#t.forEach(r => r({
        accounts: this.accounts
      }));
    }
    get features() {
      return {
        [No]: {
          version: "1.0.0",
          connect: async e => {
            const {
              accounts: r
            } = await ProviderMessenger.connect({
              origin: window.location.origin,
              silent: e?.silent
            });
            return this.#r(r), ProviderMessenger.registerAccountChangedListener(({
              accounts: n
            }) => this.#r(n)), {
              accounts: this.accounts
            };
          }
        },
        [wu]: {
          version: "1.0.0",
          disconnect: async () => {
            await ProviderMessenger.disconnect({
              origin: window.location.origin
            }), this.#e = [], this.#t.forEach(e => e({
              accounts: this.accounts
            }));
          }
        },
        [mu]: {
          version: "1.0.0",
          on: (e, r) => e !== "change" ? (console.warn("[Jupiter Wallet] on called with unsupported event:", e), () => {}) : (this.#t.add(r), () => this.#t.delete(r))
        },
        [$i]: {
          version: "1.0.0",
          supportedTransactionVersions: Os,
          signAndSendTransaction: async (...e) => {
            if (new Set(e.map(({
              account: a
            }) => a.address)).size !== 1) throw new Error("Signers must be the same for all transactions");
            const {
              signatures: n
            } = await ProviderMessenger.signAndSendTransactions({
              origin: window.location.origin,
              signerAddress: e[0].account.address,
              transactions: e.map(({
                transaction: a,
                chain: i
              }) => {
                if (i !== "solana:mainnet" && i !== "solana:devnet") throw new Error(`Unsupported chain: ${i}`);
                return {
                  transaction: de.marshalBase64(a),
                  chain: i
                };
              })
            });
            return n.map(a => ({
              signature: de.unmarshalBase58(a)
            }));
          }
        },
        [Hi]: {
          version: "1.0.0",
          supportedTransactionVersions: Os,
          signTransaction: async (...e) => {
            if (new Set(e.map(({
              account: a
            }) => a.address)).size !== 1) throw new Error("Signers must be the same for all transactions");
            const {
              signedTransactions: n
            } = await ProviderMessenger.signTransactions({
              origin: window.location.origin,
              signerAddress: e[0].account.address,
              transactions: e.map(({
                transaction: a
              }) => de.marshalBase64(a))
            });
            return n.map(a => ({
              signedTransaction: de.unmarshalBase64(a)
            }));
          }
        },
        [Zi]: {
          version: "1.0.0",
          signMessage: async (...e) => {
            if (new Set(e.map(({
              account: a
            }) => a.address)).size !== 1) throw new Error("Signers must be the same for all messages");
            const {
              signatures: n
            } = await ProviderMessenger.signMessages({
              origin: window.location.origin,
              signerAddress: e[0].account.address,
              messages: e.map(({
                message: a
              }) => de.marshalBase64(a))
            });
            return n.map((a, i) => ({
              signature: de.unmarshalBase64(a),
              signedMessage: e[i].message
            }));
          }
        },
        [Wi]: {
          version: "1.0.0",
          supportedMessageVersions: [1],
          signOffchainMessage: async (...e) => {
            const r = [];
            for (const n of e) {
              const {
                signature: a,
                signedOffchainMessage: i
              } = await ProviderMessenger.signOffchainMessage({
                origin: window.location.origin,
                signerAddress: n.account.address,
                messageVersion: n.messageVersion,
                message: de.marshalBase64(new TextEncoder().encode(n.message)),
                requiredSigners: n.requiredSigners.map(f => de.marshalBase64(new Uint8Array(f)))
              });
              r.push({
                signature: de.unmarshalBase64(a),
                signedOffchainMessage: de.unmarshalBase64(i)
              });
            }
            return r;
          }
        },
        [ya]: {
          version: "1.0.0",
          signIn: async (...e) => {
            const r = [];
            for (const n of e) {
              const {
                  signature: a,
                  signedMessage: i
                } = await ProviderMessenger.signIn({
                  origin: window.location.origin,
                  ...n
                }),
                {
                  accounts: f
                } = await this.features[No].connect();
              r.push({
                signature: de.unmarshalBase64(a),
                signedMessage: de.unmarshalBase64(i),
                account: f[0]
              });
            }
            return r;
          }
        }
      };
    }
  }
  const Yf = 500,
    Gf = 5,
    Xf = new Set(["legacy", 0]),
    ci = new Map([["accountChanged", new Set()], ["disconnect", new Set()]]);
  function zs(t, ...e) {
    ci.get(t)?.forEach(r => {
      try {
        r(...e);
      } catch (n) {
        console.error(`[Jupiter Wallet] Phantom ${t} listener failed`, n);
      }
    });
  }
  function Cs(t) {
    const e = t.find(r => "version" in r && !Xf.has(r.version));
    if (e && "version" in e) throw new Error(`Solana transaction version ${String(e.version)} is not supported by the Phantom-compatible API`);
  }
  async function installPhantomAdapter(t) {
    const {
      enabled: e
    } = await ProviderMessenger.getPhantomCompatSetting();
    if (!e) return;
    const r = new PhantomAdapter(t);
    try {
      Object.defineProperty(window, "phantom", {
        value: {
          solana: r
        },
        writable: !1,
        configurable: !0,
        enumerable: !0
      });
    } catch {}
    for (let n = 0; n < Gf; n++) "phantom" in window && (window.phantom.solana.jupiterWallet !== r.jupiterWallet && (window.phantom.solana.jupiterWallet = r.jupiterWallet, window.phantom.solana.connect = r.connect, window.phantom.solana.disconnect = r.disconnect, window.phantom.solana.signTransaction = r.signTransaction, window.phantom.solana.signAllTransactions = r.signAllTransactions, window.phantom.solana.signAndSendTransaction = r.signAndSendTransaction, window.phantom.solana.signMessage = r.signMessage, window.phantom.solana.on = r.on, window.phantom.solana.off = r.off, Object.defineProperty(window.phantom.solana, "publicKey", {
      get() {
        return r.publicKey;
      },
      configurable: !0,
      enumerable: !0
    }), Object.defineProperty(window.phantom.solana, "isConnected", {
      get() {
        return r.isConnected;
      },
      configurable: !0,
      enumerable: !0
    })), window.isPhantomInstalled ??= !0), await new Promise(a => setTimeout(a, Yf));
  }
  class PhantomAdapter {
    jupiterWallet;
    constructor(e) {
      this.jupiterWallet = e;
      let r = this.publicKey;
      e.features["standard:events"].on("change", ({
        accounts: n
      }) => {
        if (!n) return;
        const a = n[0] ? new dt(n[0].publicKey) : null;
        r && !a ? zs("disconnect") : r && a && !r.equals(a) && zs("accountChanged", a), r = a;
      });
    }
    get isPhantom() {
      return !0;
    }
    get publicKey() {
      const e = this.jupiterWallet.accounts.at(0)?.publicKey;
      return e ? new dt(e) : null;
    }
    get isConnected() {
      return this.jupiterWallet.accounts.length > 0;
    }
    async connect() {
      return await this.jupiterWallet.features["standard:connect"].connect(), {
        publicKey: this.publicKey
      };
    }
    async disconnect() {
      await this.jupiterWallet.features["standard:disconnect"].disconnect();
    }
    async signMessage(e) {
      this.isConnected || (await this.connect());
      const [{
        signature: r
      }] = await this.jupiterWallet.features["solana:signMessage"].signMessage({
        account: this.jupiterWallet.accounts[0],
        message: e
      });
      return {
        signature: r,
        publicKey: this.publicKey
      };
    }
    async signTransaction(e) {
      const [r] = await this.signAllTransactions([e]);
      return r;
    }
    async signAllTransactions(e) {
      return Cs(e), this.isConnected || (await this.connect()), (await this.jupiterWallet.features["solana:signTransaction"].signTransaction(...e.map(n => ({
        account: this.jupiterWallet.accounts[0],
        transaction: n.serialize({
          requireAllSignatures: !1,
          verifySignatures: !1
        })
      })))).map(({
        signedTransaction: n
      }, a) => "version" in e[a] ? Jn.deserialize(n) : an.from(n));
    }
    async signAndSendTransaction(e) {
      Cs([e]), this.isConnected || (await this.connect());
      const [{
        signature: r
      }] = await this.jupiterWallet.features["solana:signAndSendTransaction"].signAndSendTransaction({
        account: this.jupiterWallet.accounts[0],
        transaction: e.serialize({
          requireAllSignatures: !1,
          verifySignatures: !1
        }),
        chain: "solana:mainnet"
      });
      return {
        signature: de.marshalBase58(r)
      };
    }
    on(e, r) {
      ci.get(e)?.add(r);
    }
    off(e, r) {
      ci.get(e)?.delete(r);
    }
  }
  const th = Ws(() => {
    ProviderMessenger.init();
    const t = new SolanaWallet();
    registerWalletStandard(t), installPhantomAdapter(t);
  });
  function lh() {}
  function hn(t, ...e) {}
  const eh = {
    debug: (...t) => hn(console.debug, ...t),
    log: (...t) => hn(console.log, ...t),
    warn: (...t) => hn(console.warn, ...t),
    error: (...t) => hn(console.error, ...t)
  };
  return (async () => {
    try {
      return await th.main();
    } catch (t) {
      throw eh.error('The unlisted script "injected" crashed on startup!', t), t;
    }
  })();
}();
injected;
