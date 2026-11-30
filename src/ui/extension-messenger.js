// Recovered from the supplied extension build. See README.md.
(function () {
  const t = document.createElement("link").relList;
  if (t && t.supports && t.supports("modulepreload")) return;
  for (const s of document.querySelectorAll('link[rel="modulepreload"]')) r(s);
  new MutationObserver(s => {
    for (const i of s) if (i.type === "childList") for (const a of i.addedNodes) a.tagName === "LINK" && a.rel === "modulepreload" && r(a);
  }).observe(document, {
    childList: !0,
    subtree: !0
  });
  function n(s) {
    const i = {};
    return s.integrity && (i.integrity = s.integrity), s.referrerPolicy && (i.referrerPolicy = s.referrerPolicy), s.crossOrigin === "use-credentials" ? i.credentials = "include" : s.crossOrigin === "anonymous" ? i.credentials = "omit" : i.credentials = "same-origin", i;
  }
  function r(s) {
    if (s.ep) return;
    s.ep = !0;
    const i = n(s);
    fetch(s.href, i);
  }
})();
try {} catch (e) {
  console.error("[wxt] Failed to initialize plugins", e);
}
const At = !1,
  Ze = (e, t) => e === t,
  fe = Symbol("solid-proxy"),
  Je = typeof Proxy == "function",
  Qe = Symbol("solid-track"),
  ge = {
    equals: Ze
  };
let te = null,
  et = at;
const F = 1,
  de = 2,
  tt = {
    owned: null,
    cleanups: null,
    context: null,
    owner: null
  },
  Ee = {};
var _ = null;
let Se = null,
  ht = null,
  p = null,
  D = null,
  U = null,
  ye = 0;
function Y(e, t) {
  const n = p,
    r = _,
    s = e.length === 0,
    i = t === void 0 ? r : t,
    a = s ? tt : {
      owned: null,
      cleanups: null,
      context: i ? i.context : null,
      owner: i
    },
    o = s ? e : () => e(() => L(() => re(a)));
  _ = a, p = null;
  try {
    return $(o, !0);
  } finally {
    p = n, _ = r;
  }
}
function G(e, t) {
  t = t ? Object.assign({}, ge, t) : ge;
  const n = {
      value: e,
      observers: null,
      observerSlots: null,
      comparator: t.equals || void 0
    },
    r = s => (typeof s == "function" && (s = s(n.value)), ot(n, s));
  return [it.bind(n), r];
}
function yt(e, t, n) {
  const r = Q(e, t, !0, F);
  K(r);
}
function q(e, t, n) {
  const r = Q(e, t, !1, F);
  K(r);
}
function nt(e, t, n) {
  et = xt;
  const r = Q(e, t, !1, F);
  (!n || !n.render) && (r.user = !0), U ? U.push(r) : K(r);
}
function I(e, t, n) {
  n = n ? Object.assign({}, ge, n) : ge;
  const r = Q(e, t, !0, 0);
  return r.observers = null, r.observerSlots = null, r.comparator = n.equals || void 0, K(r), it.bind(r);
}
function _t(e) {
  return e && typeof e == "object" && "then" in e;
}
function er(e, t, n) {
  let r, s, i;
  typeof t == "function" ? (r = e, s = t, i = {}) : (r = !0, s = e, i = t || {});
  let a = null,
    o = Ee,
    l = !1,
    c = "initialValue" in i,
    f = typeof r == "function" && I(r);
  const u = new Set(),
    [A, S] = (i.storage || G)(i.initialValue),
    [w, T] = G(void 0),
    [O, N] = G(void 0, {
      equals: !1
    }),
    [C, M] = G(c ? "ready" : "unresolved");
  function R(m, y, x, b) {
    return a === m && (a = null, b !== void 0 && (c = !0), (m === o || y === o) && i.onHydrated && queueMicrotask(() => i.onHydrated(b, {
      value: y
    })), o = Ee, k(y, x)), y;
  }
  function k(m, y) {
    $(() => {
      y === void 0 && S(() => m), M(y !== void 0 ? "errored" : c ? "ready" : "unresolved"), T(y);
      for (const x of u.keys()) x.decrement();
      u.clear();
    }, !1);
  }
  function g() {
    const m = pt,
      y = A(),
      x = w();
    if (x !== void 0 && !a) throw x;
    return p && p.user, y;
  }
  function d(m = !0) {
    if (m !== !1 && l) return;
    l = !1;
    const y = f ? f() : r;
    if (y == null || y === !1) {
      R(a, L(A));
      return;
    }
    let x;
    const b = o !== Ee ? o : L(() => {
      try {
        return s(y, {
          value: A(),
          refetching: m
        });
      } catch (h) {
        x = h;
      }
    });
    if (x !== void 0) {
      R(a, void 0, ce(x), y);
      return;
    } else if (!_t(b)) return R(a, b, void 0, y), b;
    return a = b, "v" in b ? (b.s === 1 ? R(a, b.v, void 0, y) : R(a, void 0, ce(b.v), y), b) : (l = !0, queueMicrotask(() => l = !1), $(() => {
      M(c ? "refreshing" : "pending"), N();
    }, !1), b.then(h => R(b, h, void 0, y), h => R(b, void 0, ce(h), y)));
  }
  Object.defineProperties(g, {
    state: {
      get: () => C()
    },
    error: {
      get: () => w()
    },
    loading: {
      get() {
        const m = C();
        return m === "pending" || m === "refreshing";
      }
    },
    latest: {
      get() {
        if (!c) return g();
        const m = w();
        if (m && !a) throw m;
        return A();
      }
    }
  });
  let E = _;
  return f ? yt(() => (E = _, d(!1))) : d(!1), [g, {
    refetch: m => rt(E, () => d(m)),
    mutate: S
  }];
}
function tr(e, t = Ze, n) {
  const r = new Map(),
    s = Q(i => {
      const a = e();
      for (const [o, l] of r.entries()) if (t(o, a) !== t(o, i)) for (const c of l.values()) c.state = F, c.pure ? D.push(c) : U.push(c);
      return a;
    }, void 0, !0, F);
  return K(s), i => {
    const a = p;
    if (a) {
      let o;
      (o = r.get(i)) ? o.add(a) : r.set(i, o = new Set([a])), J(() => {
        o.delete(a), !o.size && r.delete(i);
      });
    }
    return t(i, s.value);
  };
}
function nr(e) {
  return $(e, !1);
}
function L(e) {
  if (p === null) return e();
  const t = p;
  p = null;
  try {
    return e();
  } finally {
    p = t;
  }
}
function rr(e, t, n) {
  const r = Array.isArray(e);
  let s,
    i = n && n.defer;
  return a => {
    let o;
    if (r) {
      o = Array(e.length);
      for (let c = 0; c < e.length; c++) o[c] = e[c]();
    } else o = e();
    if (i) return i = !1, a;
    const l = L(() => t(o, s, a));
    return s = o, l;
  };
}
function sr(e) {
  nt(() => L(e));
}
function J(e) {
  return _ === null || (_.cleanups === null ? _.cleanups = [e] : _.cleanups.push(e)), e;
}
function Et(e, t) {
  te || (te = Symbol("error")), _ = Q(void 0, void 0, !0), _.context = {
    ..._.context,
    [te]: [t]
  };
  try {
    return e();
  } catch (n) {
    oe(n);
  } finally {
    _ = _.owner;
  }
}
function ir() {
  return p;
}
function St() {
  return _;
}
function rt(e, t) {
  const n = _,
    r = p;
  _ = e, p = null;
  try {
    return $(t, !0);
  } catch (s) {
    oe(s);
  } finally {
    _ = n, p = r;
  }
}
function or(e) {
  const t = p,
    n = _;
  return Promise.resolve().then(() => {
    p = t, _ = n;
    let r;
    return $(e, !1), p = _ = null, r ? r.done : void 0;
  });
}
const [ar, lr] = G(!1);
function cr(e, t) {
  const n = Symbol("context");
  return {
    id: n,
    Provider: Ot(n),
    defaultValue: e
  };
}
function ur(e) {
  let t;
  return _ && _.context && (t = _.context[e.id]) !== void 0 ? t : e.defaultValue;
}
function st(e) {
  const t = I(e),
    n = I(() => be(t()));
  return n.toArray = () => {
    const r = n();
    return Array.isArray(r) ? r : r != null ? [r] : [];
  }, n;
}
let pt;
function it() {
  if (this.sources && this.state) if (this.state === F) K(this);else {
    const e = D;
    D = null, $(() => Ae(this), !1), D = e;
  }
  if (p) {
    const e = this.observers ? this.observers.length : 0;
    p.sources ? (p.sources.push(this), p.sourceSlots.push(e)) : (p.sources = [this], p.sourceSlots = [e]), this.observers ? (this.observers.push(p), this.observerSlots.push(p.sources.length - 1)) : (this.observers = [p], this.observerSlots = [p.sources.length - 1]);
  }
  return this.value;
}
function ot(e, t, n) {
  let r = e.value;
  return (!e.comparator || !e.comparator(r, t)) && (e.value = t, e.observers && e.observers.length && $(() => {
    for (let s = 0; s < e.observers.length; s += 1) {
      const i = e.observers[s],
        a = Se && Se.running;
      a && Se.disposed.has(i), (a ? !i.tState : !i.state) && (i.pure ? D.push(i) : U.push(i), i.observers && lt(i)), a || (i.state = F);
    }
    if (D.length > 1e6) throw D = [], new Error();
  }, !1)), t;
}
function K(e) {
  if (!e.fn) return;
  re(e);
  const t = ye;
  wt(e, e.value, t);
}
function wt(e, t, n) {
  let r;
  const s = _,
    i = p;
  p = _ = e;
  try {
    r = e.fn(t);
  } catch (a) {
    return e.pure && (e.state = F, e.owned && e.owned.forEach(re), e.owned = null), e.updatedAt = n + 1, oe(a);
  } finally {
    p = i, _ = s;
  }
  (!e.updatedAt || e.updatedAt <= n) && (e.updatedAt != null && "observers" in e ? ot(e, r) : e.value = r, e.updatedAt = n);
}
function Q(e, t, n, r = F, s) {
  const i = {
    fn: e,
    state: r,
    updatedAt: null,
    owned: null,
    sources: null,
    sourceSlots: null,
    cleanups: null,
    value: t,
    owner: _,
    context: _ ? _.context : null,
    pure: n
  };
  return _ === null || _ !== tt && (_.owned ? _.owned.push(i) : _.owned = [i]), i;
}
function me(e) {
  if (e.state === 0) return;
  if (e.state === de) return Ae(e);
  if (e.suspense && L(e.suspense.inFallback)) return e.suspense.effects.push(e);
  const t = [e];
  for (; (e = e.owner) && (!e.updatedAt || e.updatedAt < ye);) e.state && t.push(e);
  for (let n = t.length - 1; n >= 0; n--) if (e = t[n], e.state === F) K(e);else if (e.state === de) {
    const r = D;
    D = null, $(() => Ae(e, t[0]), !1), D = r;
  }
}
function $(e, t) {
  if (D) return e();
  let n = !1;
  t || (D = []), U ? n = !0 : U = [], ye++;
  try {
    const r = e();
    return bt(n), r;
  } catch (r) {
    n || (U = null), D = null, oe(r);
  }
}
function bt(e) {
  if (D && (at(D), D = null), e) return;
  const t = U;
  U = null, t.length && $(() => et(t), !1);
}
function at(e) {
  for (let t = 0; t < e.length; t++) me(e[t]);
}
function xt(e) {
  let t,
    n = 0;
  for (t = 0; t < e.length; t++) {
    const r = e[t];
    r.user ? e[n++] = r : me(r);
  }
  for (t = 0; t < n; t++) me(e[t]);
}
function Ae(e, t) {
  e.state = 0;
  for (let n = 0; n < e.sources.length; n += 1) {
    const r = e.sources[n];
    if (r.sources) {
      const s = r.state;
      s === F ? r !== t && (!r.updatedAt || r.updatedAt < ye) && me(r) : s === de && Ae(r, t);
    }
  }
}
function lt(e) {
  for (let t = 0; t < e.observers.length; t += 1) {
    const n = e.observers[t];
    n.state || (n.state = de, n.pure ? D.push(n) : U.push(n), n.observers && lt(n));
  }
}
function re(e) {
  let t;
  if (e.sources) for (; e.sources.length;) {
    const n = e.sources.pop(),
      r = e.sourceSlots.pop(),
      s = n.observers;
    if (s && s.length) {
      const i = s.pop(),
        a = n.observerSlots.pop();
      r < s.length && (i.sourceSlots[a] = r, s[r] = i, n.observerSlots[r] = a);
    }
  }
  if (e.tOwned) {
    for (t = e.tOwned.length - 1; t >= 0; t--) re(e.tOwned[t]);
    delete e.tOwned;
  }
  if (e.owned) {
    for (t = e.owned.length - 1; t >= 0; t--) re(e.owned[t]);
    e.owned = null;
  }
  if (e.cleanups) {
    for (t = e.cleanups.length - 1; t >= 0; t--) e.cleanups[t]();
    e.cleanups = null;
  }
  e.state = 0;
}
function ce(e) {
  return e instanceof Error ? e : new Error(typeof e == "string" ? e : "Unknown error", {
    cause: e
  });
}
function Le(e, t, n) {
  try {
    for (const r of t) r(e);
  } catch (r) {
    oe(r, n && n.owner || null);
  }
}
function oe(e, t = _) {
  const n = te && t && t.context && t.context[te],
    r = ce(e);
  if (!n) throw r;
  U ? U.push({
    fn() {
      Le(r, n, t);
    },
    state: F
  }) : Le(r, n, t);
}
function be(e) {
  if (typeof e == "function" && !e.length) return be(e());
  if (Array.isArray(e)) {
    const t = [];
    for (let n = 0; n < e.length; n++) {
      const r = be(e[n]);
      Array.isArray(r) ? t.push.apply(t, r) : t.push(r);
    }
    return t;
  }
  return e;
}
function Ot(e, t) {
  return function (r) {
    let s;
    return q(() => s = L(() => (_.context = {
      ..._.context,
      [e]: r.value
    }, st(() => r.children))), void 0), s;
  };
}
const xe = Symbol("fallback");
function he(e) {
  for (let t = 0; t < e.length; t++) e[t]();
}
function Nt(e, t, n = {}) {
  let r = [],
    s = [],
    i = [],
    a = 0,
    o = t.length > 1 ? [] : null;
  return J(() => he(i)), () => {
    let l = e() || [],
      c = l.length,
      f,
      u;
    return l[Qe], L(() => {
      let S, w, T, O, N, C, M, R, k;
      if (c === 0) a !== 0 && (he(i), i = [], r = [], s = [], a = 0, o && (o = [])), n.fallback && (r = [xe], s[0] = Y(g => (i[0] = g, n.fallback())), a = 1);else if (a === 0) {
        for (s = new Array(c), u = 0; u < c; u++) r[u] = l[u], s[u] = Y(A);
        a = c;
      } else {
        for (T = new Array(c), O = new Array(c), o && (N = new Array(c)), C = 0, M = Math.min(a, c); C < M && r[C] === l[C]; C++);
        for (M = a - 1, R = c - 1; M >= C && R >= C && r[M] === l[R]; M--, R--) T[R] = s[M], O[R] = i[M], o && (N[R] = o[M]);
        for (S = new Map(), w = new Array(R + 1), u = R; u >= C; u--) k = l[u], f = S.get(k), w[u] = f === void 0 ? -1 : f, S.set(k, u);
        for (f = C; f <= M; f++) k = r[f], u = S.get(k), u !== void 0 && u !== -1 ? (T[u] = s[f], O[u] = i[f], o && (N[u] = o[f]), u = w[u], S.set(k, u)) : i[f]();
        for (u = C; u < c; u++) u in T ? (s[u] = T[u], i[u] = O[u], o && (o[u] = N[u], o[u](u))) : s[u] = Y(A);
        s = s.slice(0, a = c), r = l.slice(0);
      }
      return s;
    });
    function A(S) {
      if (i[u] = S, o) {
        const [w, T] = G(u);
        return o[u] = T, t(l[u], w);
      }
      return t(l[u]);
    }
  };
}
function Rt(e, t, n = {}) {
  let r = [],
    s = [],
    i = [],
    a = [],
    o = 0,
    l;
  return J(() => he(i)), () => {
    const c = e() || [],
      f = c.length;
    return c[Qe], L(() => {
      if (f === 0) return o !== 0 && (he(i), i = [], r = [], s = [], o = 0, a = []), n.fallback && (r = [xe], s[0] = Y(A => (i[0] = A, n.fallback())), o = 1), s;
      for (r[0] === xe && (i[0](), i = [], r = [], s = [], o = 0), l = 0; l < f; l++) l < r.length && r[l] !== c[l] ? a[l](() => c[l]) : l >= r.length && (s[l] = Y(u));
      for (; l < r.length; l++) i[l]();
      return o = a.length = i.length = f, r = c.slice(0), s = s.slice(0, o);
    });
    function u(A) {
      i[l] = A;
      const [S, w] = G(c[l]);
      return a[l] = w, t(S, l);
    }
  };
}
function fr(e, t) {
  return L(() => e(t || {}));
}
function ae() {
  return !0;
}
const Oe = {
  get(e, t, n) {
    return t === fe ? n : e.get(t);
  },
  has(e, t) {
    return t === fe ? !0 : e.has(t);
  },
  set: ae,
  deleteProperty: ae,
  getOwnPropertyDescriptor(e, t) {
    return {
      configurable: !0,
      enumerable: !0,
      get() {
        return e.get(t);
      },
      set: ae,
      deleteProperty: ae
    };
  },
  ownKeys(e) {
    return e.keys();
  }
};
function pe(e) {
  return (e = typeof e == "function" ? e() : e) ? e : {};
}
function Tt() {
  for (let e = 0, t = this.length; e < t; ++e) {
    const n = this[e]();
    if (n !== void 0) return n;
  }
}
function gr(...e) {
  let t = !1;
  for (let a = 0; a < e.length; a++) {
    const o = e[a];
    t = t || !!o && fe in o, e[a] = typeof o == "function" ? (t = !0, I(o)) : o;
  }
  if (Je && t) return new Proxy({
    get(a) {
      for (let o = e.length - 1; o >= 0; o--) {
        const l = pe(e[o])[a];
        if (l !== void 0) return l;
      }
    },
    has(a) {
      for (let o = e.length - 1; o >= 0; o--) if (a in pe(e[o])) return !0;
      return !1;
    },
    keys() {
      const a = [];
      for (let o = 0; o < e.length; o++) a.push(...Object.keys(pe(e[o])));
      return [...new Set(a)];
    }
  }, Oe);
  const n = {},
    r = Object.create(null);
  for (let a = e.length - 1; a >= 0; a--) {
    const o = e[a];
    if (!o) continue;
    const l = Object.getOwnPropertyNames(o);
    for (let c = l.length - 1; c >= 0; c--) {
      const f = l[c];
      if (f === "__proto__" || f === "constructor") continue;
      const u = Object.getOwnPropertyDescriptor(o, f);
      if (!r[f]) r[f] = u.get ? {
        enumerable: !0,
        configurable: !0,
        get: Tt.bind(n[f] = [u.get.bind(o)])
      } : u.value !== void 0 ? u : void 0;else {
        const A = n[f];
        A && (u.get ? A.push(u.get.bind(o)) : u.value !== void 0 && A.push(() => u.value));
      }
    }
  }
  const s = {},
    i = Object.keys(r);
  for (let a = i.length - 1; a >= 0; a--) {
    const o = i[a],
      l = r[o];
    l && l.get ? Object.defineProperty(s, o, l) : s[o] = l ? l.value : void 0;
  }
  return s;
}
function Ct(e, ...t) {
  if (Je && fe in e) {
    const s = new Set(t.length > 1 ? t.flat() : t[0]),
      i = t.map(a => new Proxy({
        get(o) {
          return a.includes(o) ? e[o] : void 0;
        },
        has(o) {
          return a.includes(o) && o in e;
        },
        keys() {
          return a.filter(o => o in e);
        }
      }, Oe));
    return i.push(new Proxy({
      get(a) {
        return s.has(a) ? void 0 : e[a];
      },
      has(a) {
        return s.has(a) ? !1 : a in e;
      },
      keys() {
        return Object.keys(e).filter(a => !s.has(a));
      }
    }, Oe)), i;
  }
  const n = {},
    r = t.map(() => ({}));
  for (const s of Object.getOwnPropertyNames(e)) {
    const i = Object.getOwnPropertyDescriptor(e, s),
      a = !i.get && !i.set && i.enumerable && i.writable && i.configurable;
    let o = !1,
      l = 0;
    for (const c of t) c.includes(s) && (o = !0, a ? r[l][s] = i.value : Object.defineProperty(r[l], s, i)), ++l;
    o || (a ? n[s] = i.value : Object.defineProperty(n, s, i));
  }
  return [...r, n];
}
let vt = 0;
function dr() {
  return `cl-${vt++}`;
}
const ct = e => `Stale read from <${e}>.`;
function mr(e) {
  const t = "fallback" in e && {
    fallback: () => e.fallback
  };
  return I(Nt(() => e.each, e.children, t || void 0));
}
function Ar(e) {
  const t = "fallback" in e && {
    fallback: () => e.fallback
  };
  return I(Rt(() => e.each, e.children, t || void 0));
}
function hr(e) {
  const t = e.keyed,
    n = I(() => e.when, void 0, void 0),
    r = t ? n : I(n, void 0, {
      equals: (s, i) => !s == !i
    });
  return I(() => {
    const s = r();
    if (s) {
      const i = e.children;
      return typeof i == "function" && i.length > 0 ? L(() => i(t ? s : () => {
        if (!L(r)) throw ct("Show");
        return n();
      })) : i;
    }
    return e.fallback;
  }, void 0, void 0);
}
function yr(e) {
  const t = st(() => e.children),
    n = I(() => {
      const r = t(),
        s = Array.isArray(r) ? r : [r];
      let i = () => {};
      for (let a = 0; a < s.length; a++) {
        const o = a,
          l = s[a],
          c = i,
          f = I(() => c() ? void 0 : l.when, void 0, void 0),
          u = l.keyed ? f : I(f, void 0, {
            equals: (A, S) => !A == !S
          });
        i = () => c() || (u() ? [o, f, l] : void 0);
      }
      return i;
    });
  return I(() => {
    const r = n()();
    if (!r) return e.fallback;
    const [s, i, a] = r,
      o = a.children;
    return typeof o == "function" && o.length > 0 ? L(() => o(a.keyed ? i() : () => {
      if (L(n)()?.[0] !== s) throw ct("Match");
      return i();
    })) : o;
  }, void 0, void 0);
}
function _r(e) {
  return e;
}
let Z;
function Er() {
  Z && [...Z].forEach(e => e());
}
function Sr(e) {
  let t;
  const [n, r] = G(t, void 0);
  return Z || (Z = new Set()), Z.add(r), J(() => Z.delete(r)), I(() => {
    let s;
    if (s = n()) {
      const i = e.fallback;
      return typeof i == "function" && i.length ? L(() => i(s, () => r())) : i;
    }
    return Et(() => e.children, r);
  }, void 0, void 0);
}
const Pt = ["allowfullscreen", "async", "autofocus", "autoplay", "checked", "controls", "default", "disabled", "formnovalidate", "hidden", "indeterminate", "inert", "ismap", "loop", "multiple", "muted", "nomodule", "novalidate", "open", "playsinline", "readonly", "required", "reversed", "seamless", "selected"],
  It = new Set(["className", "value", "readOnly", "noValidate", "formNoValidate", "isMap", "noModule", "playsInline", ...Pt]),
  Lt = new Set(["innerHTML", "textContent", "innerText", "children"]),
  Dt = Object.assign(Object.create(null), {
    className: "class",
    htmlFor: "for"
  }),
  Mt = Object.assign(Object.create(null), {
    class: "className",
    novalidate: {
      $: "noValidate",
      FORM: 1
    },
    formnovalidate: {
      $: "formNoValidate",
      BUTTON: 1,
      INPUT: 1
    },
    ismap: {
      $: "isMap",
      IMG: 1
    },
    nomodule: {
      $: "noModule",
      SCRIPT: 1
    },
    playsinline: {
      $: "playsInline",
      VIDEO: 1
    },
    readonly: {
      $: "readOnly",
      INPUT: 1,
      TEXTAREA: 1
    }
  });
function Bt(e, t) {
  const n = Mt[e];
  return typeof n == "object" ? n[t] ? n.$ : void 0 : n;
}
const kt = new Set(["beforeinput", "click", "dblclick", "contextmenu", "focusin", "focusout", "input", "keydown", "keyup", "mousedown", "mousemove", "mouseout", "mouseover", "mouseup", "pointerdown", "pointermove", "pointerout", "pointerover", "pointerup", "touchend", "touchmove", "touchstart"]),
  jt = new Set(["altGlyph", "altGlyphDef", "altGlyphItem", "animate", "animateColor", "animateMotion", "animateTransform", "circle", "clipPath", "color-profile", "cursor", "defs", "desc", "ellipse", "feBlend", "feColorMatrix", "feComponentTransfer", "feComposite", "feConvolveMatrix", "feDiffuseLighting", "feDisplacementMap", "feDistantLight", "feDropShadow", "feFlood", "feFuncA", "feFuncB", "feFuncG", "feFuncR", "feGaussianBlur", "feImage", "feMerge", "feMergeNode", "feMorphology", "feOffset", "fePointLight", "feSpecularLighting", "feSpotLight", "feTile", "feTurbulence", "filter", "font", "font-face", "font-face-format", "font-face-name", "font-face-src", "font-face-uri", "foreignObject", "g", "glyph", "glyphRef", "hkern", "image", "line", "linearGradient", "marker", "mask", "metadata", "missing-glyph", "mpath", "path", "pattern", "polygon", "polyline", "radialGradient", "rect", "set", "stop", "svg", "switch", "symbol", "text", "textPath", "tref", "tspan", "use", "view", "vkern"]),
  Ut = {
    xlink: "http://www.w3.org/1999/xlink",
    xml: "http://www.w3.org/XML/1998/namespace"
  },
  pr = e => I(() => e());
function Ft(e, t, n) {
  let r = n.length,
    s = t.length,
    i = r,
    a = 0,
    o = 0,
    l = t[s - 1].nextSibling,
    c = null;
  for (; a < s || o < i;) {
    if (t[a] === n[o]) {
      a++, o++;
      continue;
    }
    for (; t[s - 1] === n[i - 1];) s--, i--;
    if (s === a) {
      const f = i < r ? o ? n[o - 1].nextSibling : n[i - o] : l;
      for (; o < i;) e.insertBefore(n[o++], f);
    } else if (i === o) for (; a < s;) (!c || !c.has(t[a])) && t[a].remove(), a++;else if (t[a] === n[i - 1] && n[o] === t[s - 1]) {
      const f = t[--s].nextSibling;
      e.insertBefore(n[o++], t[a++].nextSibling), e.insertBefore(n[--i], f), t[s] = n[i];
    } else {
      if (!c) {
        c = new Map();
        let u = o;
        for (; u < i;) c.set(n[u], u++);
      }
      const f = c.get(t[a]);
      if (f != null) {
        if (o < f && f < i) {
          let u = a,
            A = 1,
            S;
          for (; ++u < s && u < i && !((S = c.get(t[u])) == null || S !== f + A);) A++;
          if (A > f - o) {
            const w = t[a];
            for (; o < f;) e.insertBefore(n[o++], w);
          } else e.replaceChild(n[o++], t[a++]);
        } else a++;
      } else t[a++].remove();
    }
  }
}
const De = "_$DX_DELEGATE";
function wr(e, t, n, r = {}) {
  let s;
  return Y(i => {
    s = i, t === document ? e() : Re(t, e(), t.firstChild ? null : void 0, n);
  }, r.owner), () => {
    s(), t.textContent = "";
  };
}
function br(e, t, n, r) {
  let s;
  const i = () => {
      const o = r ? document.createElementNS("http://www.w3.org/1998/Math/MathML", "template") : document.createElement("template");
      return o.innerHTML = e, n ? o.content.firstChild.firstChild : r ? o.firstChild : o.content.firstChild;
    },
    a = t ? () => L(() => document.importNode(s || (s = i()), !0)) : () => (s || (s = i())).cloneNode(!0);
  return a.cloneNode = a, a;
}
function zt(e, t = window.document) {
  const n = t[De] || (t[De] = new Set());
  for (let r = 0, s = e.length; r < s; r++) {
    const i = e[r];
    n.has(i) || (n.add(i), t.addEventListener(i, Jt));
  }
}
function Ne(e, t, n) {
  n == null ? e.removeAttribute(t) : e.setAttribute(t, n);
}
function $t(e, t, n, r) {
  r == null ? e.removeAttributeNS(t, n) : e.setAttributeNS(t, n, r);
}
function Vt(e, t, n) {
  n ? e.setAttribute(t, "") : e.removeAttribute(t);
}
function Gt(e, t) {
  t == null ? e.removeAttribute("class") : e.className = t;
}
function Ht(e, t, n, r) {
  if (r) Array.isArray(n) ? (e[`$$${t}`] = n[0], e[`$$${t}Data`] = n[1]) : e[`$$${t}`] = n;else if (Array.isArray(n)) {
    const s = n[0];
    e.addEventListener(t, n[0] = i => s.call(e, n[1], i));
  } else e.addEventListener(t, n, typeof n != "function" && n);
}
function Yt(e, t, n = {}) {
  const r = Object.keys(t || {}),
    s = Object.keys(n);
  let i, a;
  for (i = 0, a = s.length; i < a; i++) {
    const o = s[i];
    !o || o === "undefined" || t[o] || (Me(e, o, !1), delete n[o]);
  }
  for (i = 0, a = r.length; i < a; i++) {
    const o = r[i],
      l = !!t[o];
    !o || o === "undefined" || n[o] === l || !l || (Me(e, o, !0), n[o] = l);
  }
  return n;
}
function qt(e, t, n) {
  if (!t) return n ? Ne(e, "style") : t;
  const r = e.style;
  if (typeof t == "string") return r.cssText = t;
  typeof n == "string" && (r.cssText = n = void 0), n || (n = {}), t || (t = {});
  let s, i;
  for (i in n) t[i] == null && r.removeProperty(i), delete n[i];
  for (i in t) s = t[i], s !== n[i] && (r.setProperty(i, s), n[i] = s);
  return n;
}
function Kt(e, t = {}, n, r) {
  const s = {};
  return r || q(() => s.children = se(e, t.children, s.children)), q(() => typeof t.ref == "function" && Wt(t.ref, e)), q(() => Xt(e, t, n, !0, s, !0)), s;
}
function Wt(e, t, n) {
  return L(() => e(t, n));
}
function Re(e, t, n, r) {
  if (n !== void 0 && !r && (r = []), typeof t != "function") return se(e, t, r, n);
  q(s => se(e, t(), s, n), r);
}
function Xt(e, t, n, r, s = {}, i = !1) {
  t || (t = {});
  for (const a in s) if (!(a in t)) {
    if (a === "children") continue;
    s[a] = Be(e, a, null, s[a], n, i, t);
  }
  for (const a in t) {
    if (a === "children") continue;
    const o = t[a];
    s[a] = Be(e, a, o, s[a], n, i, t);
  }
}
function Zt(e) {
  return e.toLowerCase().replace(/-([a-z])/g, (t, n) => n.toUpperCase());
}
function Me(e, t, n) {
  const r = t.trim().split(/\s+/);
  for (let s = 0, i = r.length; s < i; s++) e.classList.toggle(r[s], n);
}
function Be(e, t, n, r, s, i, a) {
  let o, l, c, f, u;
  if (t === "style") return qt(e, n, r);
  if (t === "classList") return Yt(e, n, r);
  if (n === r) return r;
  if (t === "ref") i || n(e);else if (t.slice(0, 3) === "on:") {
    const A = t.slice(3);
    r && e.removeEventListener(A, r, typeof r != "function" && r), n && e.addEventListener(A, n, typeof n != "function" && n);
  } else if (t.slice(0, 10) === "oncapture:") {
    const A = t.slice(10);
    r && e.removeEventListener(A, r, !0), n && e.addEventListener(A, n, !0);
  } else if (t.slice(0, 2) === "on") {
    const A = t.slice(2).toLowerCase(),
      S = kt.has(A);
    if (!S && r) {
      const w = Array.isArray(r) ? r[0] : r;
      e.removeEventListener(A, w);
    }
    (S || n) && (Ht(e, A, n, S), S && zt([A]));
  } else if (t.slice(0, 5) === "attr:") Ne(e, t.slice(5), n);else if (t.slice(0, 5) === "bool:") Vt(e, t.slice(5), n);else if ((u = t.slice(0, 5) === "prop:") || (c = Lt.has(t)) || !s && ((f = Bt(t, e.tagName)) || (l = It.has(t))) || (o = e.nodeName.includes("-") || "is" in a)) u && (t = t.slice(5), l = !0), t === "class" || t === "className" ? Gt(e, n) : o && !l && !c ? e[Zt(t)] = n : e[f || t] = n;else {
    const A = s && t.indexOf(":") > -1 && Ut[t.split(":")[0]];
    A ? $t(e, A, t, n) : Ne(e, Dt[t] || t, n);
  }
  return n;
}
function Jt(e) {
  let t = e.target;
  const n = `$$${e.type}`,
    r = e.target,
    s = e.currentTarget,
    i = l => Object.defineProperty(e, "target", {
      configurable: !0,
      value: l
    }),
    a = () => {
      const l = t[n];
      if (l && !t.disabled) {
        const c = t[`${n}Data`];
        if (c !== void 0 ? l.call(t, c, e) : l.call(t, e), e.cancelBubble) return;
      }
      return t.host && typeof t.host != "string" && !t.host._$host && t.contains(e.target) && i(t.host), !0;
    },
    o = () => {
      for (; a() && (t = t._$host || t.parentNode || t.host););
    };
  if (Object.defineProperty(e, "currentTarget", {
    configurable: !0,
    get() {
      return t || document;
    }
  }), e.composedPath) {
    const l = e.composedPath();
    i(l[0]);
    for (let c = 0; c < l.length - 2 && (t = l[c], !!a()); c++) {
      if (t._$host) {
        t = t._$host, o();
        break;
      }
      if (t.parentNode === s) break;
    }
  } else o();
  i(r);
}
function se(e, t, n, r, s) {
  for (; typeof n == "function";) n = n();
  if (t === n) return n;
  const i = typeof t,
    a = r !== void 0;
  if (e = a && n[0] && n[0].parentNode || e, i === "string" || i === "number") {
    if (i === "number" && (t = t.toString(), t === n)) return n;
    if (a) {
      let o = n[0];
      o && o.nodeType === 3 ? o.data !== t && (o.data = t) : o = document.createTextNode(t), n = X(e, n, r, o);
    } else n !== "" && typeof n == "string" ? n = e.firstChild.data = t : n = e.textContent = t;
  } else if (t == null || i === "boolean") n = X(e, n, r);else {
    if (i === "function") return q(() => {
      let o = t();
      for (; typeof o == "function";) o = o();
      n = se(e, o, n, r);
    }), () => n;
    if (Array.isArray(t)) {
      const o = [],
        l = n && Array.isArray(n);
      if (Te(o, t, n, s)) return q(() => n = se(e, o, n, r, !0)), () => n;
      if (o.length === 0) {
        if (n = X(e, n, r), a) return n;
      } else l ? n.length === 0 ? ke(e, o, r) : Ft(e, n, o) : (n && X(e), ke(e, o));
      n = o;
    } else if (t.nodeType) {
      if (Array.isArray(n)) {
        if (a) return n = X(e, n, r, t);
        X(e, n, null, t);
      } else n == null || n === "" || !e.firstChild ? e.appendChild(t) : e.replaceChild(t, e.firstChild);
      n = t;
    }
  }
  return n;
}
function Te(e, t, n, r) {
  let s = !1;
  for (let i = 0, a = t.length; i < a; i++) {
    let o = t[i],
      l = n && n[e.length],
      c;
    if (!(o == null || o === !0 || o === !1)) if ((c = typeof o) == "object" && o.nodeType) e.push(o);else if (Array.isArray(o)) s = Te(e, o, l) || s;else if (c === "function") {
      if (r) {
        for (; typeof o == "function";) o = o();
        s = Te(e, Array.isArray(o) ? o : [o], Array.isArray(l) ? l : [l]) || s;
      } else e.push(o), s = !0;
    } else {
      const f = String(o);
      l && l.nodeType === 3 && l.data === f ? e.push(l) : e.push(document.createTextNode(f));
    }
  }
  return s;
}
function ke(e, t, n = null) {
  for (let r = 0, s = t.length; r < s; r++) e.insertBefore(t[r], n);
}
function X(e, t, n, r) {
  if (n === void 0) return e.textContent = "";
  const s = r || document.createTextNode("");
  if (t.length) {
    let i = !1;
    for (let a = t.length - 1; a >= 0; a--) {
      const o = t[a];
      if (s !== o) {
        const l = o.parentNode === e;
        !i && !a ? l ? e.replaceChild(s, o) : e.insertBefore(s, n) : l && o.remove();
      } else i = !0;
    }
  } else e.insertBefore(s, n);
  return [s];
}
const xr = () => {},
  Or = !1,
  Qt = "http://www.w3.org/2000/svg";
function ut(e, t = !1) {
  return t ? document.createElementNS(Qt, e) : document.createElement(e);
}
function Nr(e) {
  const {
      useShadow: t
    } = e,
    n = document.createTextNode(""),
    r = () => e.mount || document.body,
    s = St();
  let i;
  return nt(() => {
    i || (i = rt(s, () => I(() => e.children)));
    const a = r();
    if (a instanceof HTMLHeadElement) {
      const [o, l] = G(!1),
        c = () => l(!0);
      Y(f => Re(a, () => o() ? f() : i(), null)), J(c);
    } else {
      const o = ut(e.isSVG ? "g" : "div", e.isSVG),
        l = t && o.attachShadow ? o.attachShadow({
          mode: "open"
        }) : o;
      Object.defineProperty(o, "_$host", {
        get() {
          return n.parentNode;
        },
        configurable: !0
      }), Re(l, i), a.appendChild(o), e.ref && e.ref(o), J(() => a.removeChild(o));
    }
  }, void 0, {
    render: !0
  }), n;
}
function en(e, t) {
  const n = I(e);
  return I(() => {
    const r = n();
    switch (typeof r) {
      case "function":
        return L(() => r(t));
      case "string":
        const s = jt.has(r),
          i = ut(r, s);
        return Kt(i, t, s), i;
    }
  });
}
function Rr(e) {
  const [, t] = Ct(e, ["component"]);
  return en(() => e.component, t);
}
var Tr = 28e5,
  Cr = 2800001,
  vr = 2800003,
  Pr = 361e4,
  Ir = 3610003,
  Lr = 3610005,
  Dr = 3610007,
  Mr = 3704001,
  Br = 5663004,
  kr = 5663015,
  jr = 5663016,
  Ur = 5663017,
  Fr = 5663021,
  zr = 5663023,
  $r = 5663024,
  Vr = 5663025,
  Gr = 5663026,
  Hr = 5663027,
  Yr = 5663028,
  qr = 7050018,
  tn = 8078e3,
  nn = 8078001,
  rn = 8078002,
  sn = 8078004,
  on = 8078005,
  an = 8078006,
  Kr = 8078007,
  Wr = 8078011,
  ie = 8078012,
  ln = 8078013,
  cn = 8078014,
  Xr = 8078017,
  Zr = 8078024,
  Jr = 8078025;
function ft(e) {
  return Array.isArray(e) ? "%5B" + e.map(ft).join("%2C%20") + "%5D" : typeof e == "bigint" ? `${e}n` : encodeURIComponent(String(e != null && Object.getPrototypeOf(e) === null ? {
    ...e
  } : e));
}
function un([e, t]) {
  return `${e}=${ft(t)}`;
}
function fn(e) {
  const t = Object.entries(e).map(un).join("&");
  return btoa(t);
}
function gn(e, t = {}) {
  {
    let n = `Solana error #${e}; Decode this error by running \`npx @solana/errors decode -- ${e}`;
    return Object.keys(t).length && (n += ` '${fn(t)}'`), `${n}\``;
  }
}
var B = class extends Error {
  cause = this.cause;
  context;
  constructor(...[e, t]) {
    let n, r;
    t && Object.entries(Object.getOwnPropertyDescriptors(t)).forEach(([i, a]) => {
      i === "cause" ? r = {
        cause: a.value
      } : (n === void 0 && (n = {
        __code: e
      }), Object.defineProperty(n, i, a));
    });
    const s = gn(e, n);
    super(s, r), this.context = Object.freeze(n === void 0 ? {
      __code: e
    } : n), this.name = "SolanaError";
  }
};
function dn(e, t) {
  if (e.length >= t) return e;
  const n = new Uint8Array(t).fill(0);
  return n.set(e), n;
}
var mn = (e, t) => dn(e.length <= t ? e : e.slice(0, t), t);
function Qr(e, t) {
  return e.length === t.length && e.every((n, r) => n === t[r]);
}
function Ce(e, t) {
  return "fixedSize" in t ? t.fixedSize : t.getSizeFromValue(e);
}
function H(e) {
  return Object.freeze({
    ...e,
    encode: t => {
      const n = new Uint8Array(Ce(t, e));
      return e.write(t, n, 0), n;
    }
  });
}
function V(e) {
  return Object.freeze({
    ...e,
    decode: (t, n = 0) => e.read(t, n)[0]
  });
}
function P(e) {
  return "fixedSize" in e && typeof e.fixedSize == "number";
}
function es(e) {
  if (!P(e)) throw new B(rn);
}
function An(e) {
  return !P(e);
}
function ts(e, t) {
  if (P(e) !== P(t)) throw new B(sn);
  if (P(e) && P(t) && e.fixedSize !== t.fixedSize) throw new B(on, {
    decoderFixedSize: t.fixedSize,
    encoderFixedSize: e.fixedSize
  });
  if (!P(e) && !P(t) && e.maxSize !== t.maxSize) throw new B(an, {
    decoderMaxSize: t.maxSize,
    encoderMaxSize: e.maxSize
  });
  return {
    ...t,
    ...e,
    decode: t.decode,
    encode: e.encode,
    read: t.read,
    write: e.write
  };
}
function ns(e, t, n = 0) {
  if (t.length - n <= 0) throw new B(tn, {
    codecDescription: e
  });
}
function gt(e, t, n, r = 0) {
  const s = n.length - r;
  if (s < t) throw new B(nn, {
    bytesLength: s,
    codecDescription: e,
    expected: t
  });
}
function je(e, t, n) {
  if (t < 0 || t > n) throw new B(cn, {
    bytesLength: n,
    codecDescription: e,
    offset: t
  });
}
function rs(e, t) {
  const n = (a, o, l) => {
    const c = e.encode(a);
    return l = t.write(c.length, o, l), o.set(c, l), l + c.length;
  };
  if (P(t) && P(e)) return H({
    ...e,
    fixedSize: t.fixedSize + e.fixedSize,
    write: n
  });
  const r = P(t) ? t.fixedSize : t.maxSize ?? null,
    s = P(e) ? e.fixedSize : e.maxSize ?? null,
    i = r !== null && s !== null ? r + s : null;
  return H({
    ...e,
    ...(i !== null ? {
      maxSize: i
    } : {}),
    getSizeFromValue: a => {
      const o = Ce(a, e);
      return Ce(o, t) + o;
    },
    write: n
  });
}
function ss(e, t) {
  const n = (a, o) => {
    const [l, c] = t.read(a, o),
      f = Number(l);
    return o = c, (o > 0 || a.length > f) && (a = a.slice(o, o + f)), gt("addDecoderSizePrefix", f, a), [e.decode(a), o + f];
  };
  if (P(t) && P(e)) return V({
    ...e,
    fixedSize: t.fixedSize + e.fixedSize,
    read: n
  });
  const r = P(t) ? t.fixedSize : t.maxSize ?? null,
    s = P(e) ? e.fixedSize : e.maxSize ?? null,
    i = r !== null && s !== null ? r + s : null;
  return V({
    ...e,
    ...(i !== null ? {
      maxSize: i
    } : {}),
    read: n
  });
}
function is(e, t, n) {
  let r = e.byteOffset + (t ?? 0);
  const s = n ?? e.byteLength;
  let i;
  return typeof SharedArrayBuffer > "u" ? i = e.buffer : e.buffer instanceof SharedArrayBuffer ? (i = new ArrayBuffer(e.length), new Uint8Array(i).set(new Uint8Array(e)), r = t ?? 0) : i = e.buffer, (r === 0 || r === -i.byteLength) && s === i.byteLength ? i : i.slice(r, r + s);
}
function os(e, t) {
  return H({
    fixedSize: t,
    write: (n, r, s) => {
      const i = e.encode(n),
        a = i.length > t ? i.slice(0, t) : i;
      return r.set(a, s), s + t;
    }
  });
}
function as(e, t) {
  return V({
    fixedSize: t,
    read: (n, r) => {
      gt("fixCodecSize", t, n, r), (r > 0 || n.length > t) && (n = n.slice(r, r + t)), P(e) && (n = mn(n, e.fixedSize));
      const [s] = e.read(n, 0);
      return [s, r + t];
    }
  });
}
function hn(e, t) {
  return V({
    ...e,
    read: (n, r) => {
      const s = c => yn(c, n.length),
        i = t.preOffset ? t.preOffset({
          bytes: n,
          preOffset: r,
          wrapBytes: s
        }) : r;
      je("offsetDecoder", i, n.length);
      const [a, o] = e.read(n, i),
        l = t.postOffset ? t.postOffset({
          bytes: n,
          newPreOffset: i,
          postOffset: o,
          preOffset: r,
          wrapBytes: s
        }) : o;
      return je("offsetDecoder", l, n.length), [a, l];
    }
  });
}
function yn(e, t) {
  return t === 0 ? 0 : (e % t + t) % t;
}
function _n(e, t) {
  if (P(e)) {
    const n = t(e.fixedSize);
    if (n < 0) throw new B(ln, {
      bytesLength: n,
      codecDescription: "resizeDecoder"
    });
    return V({
      ...e,
      fixedSize: n
    });
  }
  return e;
}
function ls(e, t) {
  return hn(_n(e, n => n + t), {
    postOffset: ({
      postOffset: n
    }) => n + t
  });
}
function cs(e, t) {
  return H({
    ...(An(e) ? {
      ...e,
      getSizeFromValue: n => e.getSizeFromValue(t(n))
    } : e),
    write: (n, r, s) => e.write(t(n), r, s)
  });
}
function us(e, t) {
  return V({
    ...e,
    read: (n, r) => {
      const [s, i] = e.read(n, r);
      return [t(s, n, r), i];
    }
  });
}
function En(e, t, n = t) {
  if (!t.match(new RegExp(`^[${e}]*$`))) throw new B(ie, {
    alphabet: e,
    base: e.length,
    value: n
  });
}
var Sn = e => H({
    getSizeFromValue: t => {
      const [n, r] = Ue(t, e[0]);
      if (!r) return t.length;
      const s = Fe(r, e);
      return n.length + Math.ceil(s.toString(16).length / 2);
    },
    write(t, n, r) {
      if (En(e, t), t === "") return r;
      const [s, i] = Ue(t, e[0]);
      if (!i) return n.set(new Uint8Array(s.length).fill(0), r), r + s.length;
      let a = Fe(i, e);
      const o = [];
      for (; a > 0n;) o.unshift(Number(a % 256n)), a /= 256n;
      const l = [...Array(s.length).fill(0), ...o];
      return n.set(l, r), r + l.length;
    }
  }),
  pn = e => V({
    read(t, n) {
      const r = n === 0 || n <= -t.byteLength ? t : t.slice(n);
      if (r.length === 0) return ["", t.length];
      let s = r.findIndex(l => l !== 0);
      s = s === -1 ? r.length : s;
      const i = e[0].repeat(s);
      if (s === r.length) return [i, t.length];
      const a = r.slice(s).reduce((l, c) => l * 256n + BigInt(c), 0n),
        o = wn(a, e);
      return [i + o, t.length];
    }
  });
function Ue(e, t) {
  const [n, r] = e.split(new RegExp(`((?!${t}).*)`));
  return [n, r];
}
function Fe(e, t) {
  const n = BigInt(t.length);
  let r = 0n;
  for (const s of e) r *= n, r += BigInt(t.indexOf(s));
  return r;
}
function wn(e, t) {
  const n = BigInt(t.length),
    r = [];
  for (; e > 0n;) r.unshift(t[Number(e % n)]), e /= n;
  return r.join("");
}
var ze = {
  alphabet: "0123456789abcdef",
  base: 16
};
function we(e) {
  if (e >= 48 && e <= 57) return e - 48;
  if (e >= 65 && e <= 70) return e - 55;
  if (e >= 97 && e <= 102) return e - 87;
}
var bn = () => H({
    getSizeFromValue: e => Math.ceil(e.length / 2),
    write(e, t, n) {
      const r = e.length,
        s = r / 2;
      if (r === 1) {
        const a = e.charCodeAt(0),
          o = we(a);
        if (o === void 0) throw new B(ie, {
          ...ze,
          value: e
        });
        return t.set([o], n), 1 + n;
      }
      const i = new Uint8Array(s);
      for (let a = 0, o = 0; a < s; a++) {
        const l = e.charCodeAt(o++),
          c = e.charCodeAt(o++),
          f = we(l),
          u = we(c);
        if (f === void 0 || u === void 0 && !Number.isNaN(c)) throw new B(ie, {
          ...ze,
          value: e
        });
        i[a] = Number.isNaN(c) ? f : f << 4 | (u ?? 0);
      }
      return t.set(i, n), i.length + n;
    }
  }),
  xn = () => V({
    read(e, t) {
      return [e.slice(t).reduce((r, s) => r + s.toString(16).padStart(2, "0"), ""), e.length];
    }
  }),
  dt = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz",
  On = () => Sn(dt),
  Nn = () => pn(dt),
  $e = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/",
  Ve = 32768;
function Rn(e) {
  let t = "";
  for (let n = 0; n < e.length; n += Ve) t += String.fromCharCode(...e.subarray(n, n + Ve));
  return t;
}
var Tn = () => H({
    getSizeFromValue: e => {
      try {
        return atob(e).length;
      } catch {
        throw new B(ie, {
          alphabet: $e,
          base: 64,
          value: e
        });
      }
    },
    write(e, t, n) {
      try {
        const r = atob(e).split("").map(s => s.charCodeAt(0));
        return t.set(r, n), r.length + n;
      } catch {
        throw new B(ie, {
          alphabet: $e,
          base: 64,
          value: e
        });
      }
    }
  }),
  Cn = () => V({
    read(e, t = 0) {
      return [btoa(Rn(e.subarray(t))), e.length];
    }
  }),
  vn = e => e.replace(/\u0000/g, ""),
  Pn = globalThis.TextDecoder,
  Ge = globalThis.TextEncoder,
  fs = () => {
    let e;
    return H({
      getSizeFromValue: t => (e ||= new Ge()).encode(t).length,
      write: (t, n, r) => {
        const s = (e ||= new Ge()).encode(t);
        return n.set(s, r), r + s.length;
      }
    });
  },
  gs = () => {
    let e;
    return V({
      read(t, n) {
        const r = (e ||= new Pn()).decode(t.slice(n));
        return [vn(r), t.length];
      }
    });
  };
class In {
  static unmarshalBase64(t) {
    return Tn().encode(t);
  }
  static marshalBase64(t) {
    if (!ArrayBuffer.isView(t) || Object.prototype.toString.call(t) !== "[object Uint8Array]") throw new TypeError(`marshalBase64 value must be a Uint8Array, received ${typeof t}`);
    return Cn().decode(t);
  }
  static unmarshalBase58(t) {
    return On().encode(t);
  }
  static marshalBase58(t) {
    return Nn().decode(t);
  }
  static unmarshalHex(t) {
    return bn().encode(t);
  }
  static marshalHex(t) {
    return xn().decode(t);
  }
}
function ne() {
  return typeof navigator < "u" ? navigator.userAgent : "";
}
const ds = () => ne().includes("OPR/"),
  Ln = () => ne().includes("Firefox"),
  Dn = () => !Ln() && (ne().includes("Chrome/") || ne().includes("Chromium/") || ne().includes("Edg/"));
class ms {
  static #e = 12;
  static #t = 32;
  static #n = 32;
  static async isSupported() {
    try {
      return typeof window > "u" || !window.isSecureContext || typeof PublicKeyCredential > "u" || !Dn() ? !1 : await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
    } catch (t) {
      return console.error("Passkey support check failed", t), !1;
    }
  }
  static isCancellation(t) {
    const n = t instanceof Error ? t.name : "";
    return n === "NotAllowedError" || n === "AbortError" || n === "OperationError";
  }
  static async register(t) {
    t?.("registering");
    const n = crypto.getRandomValues(new Uint8Array(this.#n));
    try {
      const r = crypto.getRandomValues(new Uint8Array(this.#t)),
        s = await navigator.credentials.create({
          publicKey: {
            rp: {
              name: "Meridian Wallet"
            },
            user: {
              id: n,
              name: "jupiter-wallet-biometrics",
              displayName: "Meridian Wallet"
            },
            challenge: crypto.getRandomValues(new Uint8Array(32)),
            pubKeyCredParams: [{
              type: "public-key",
              alg: -7
            }, {
              type: "public-key",
              alg: -257
            }],
            authenticatorSelection: {
              authenticatorAttachment: "platform",
              residentKey: "required",
              requireResidentKey: !0,
              userVerification: "required"
            },
            attestation: "none"
          }
        });
      if (!s) throw new Error("Biometric registration was cancelled");
      t?.("verifying");
      const i = await this.evaluateRawId(s.rawId);
      try {
        if (!this.equalBytes(n, i)) throw new Error("Biometric setup failed");
      } finally {
        i.fill(0);
      }
      return {
        credentialId: s.id,
        kdfSalt: In.marshalBase64(r),
        secret: n
      };
    } catch (r) {
      throw n.fill(0), r;
    }
  }
  static async evaluate(t, n) {
    return this.evaluateRawId(this.fromBase64Url(t), n);
  }
  static async deriveWrappingKey(t, n) {
    const r = await crypto.subtle.importKey("raw", t, "HKDF", !1, ["deriveKey"]);
    return crypto.subtle.deriveKey({
      name: "HKDF",
      hash: "SHA-256",
      salt: n,
      info: new TextEncoder().encode("jupiter-passkey-wrap-v1")
    }, r, {
      name: "AES-GCM",
      length: 256
    }, !1, ["encrypt", "decrypt"]);
  }
  static async wrap(t, n) {
    const r = crypto.getRandomValues(new Uint8Array(this.#e)),
      s = await crypto.subtle.encrypt({
        name: "AES-GCM",
        iv: r
      }, n, t);
    return new Uint8Array([...r, ...new Uint8Array(s)]);
  }
  static async unwrap(t, n) {
    const r = t.slice(0, this.#e),
      s = t.slice(this.#e),
      i = await crypto.subtle.decrypt({
        name: "AES-GCM",
        iv: r
      }, n, s);
    return new Uint8Array(i);
  }
  static async evaluateRawId(t, n) {
    const r = await this.getAssertion({
      allowCredentials: [{
        type: "public-key",
        id: t
      }]
    }, n);
    if (r.userHandle && this.equalBytes(new Uint8Array(r.rawId), new Uint8Array(t))) return r.userHandle;
    const s = await this.getAssertion({}, n);
    if (!this.equalBytes(new Uint8Array(s.rawId), new Uint8Array(t))) throw new Error("Biometric unlock failed");
    if (!s.userHandle) throw new Error("Biometric unlock failed");
    return s.userHandle;
  }
  static async getAssertion(t, n) {
    const r = await navigator.credentials.get({
      publicKey: {
        challenge: crypto.getRandomValues(new Uint8Array(32)),
        userVerification: "required",
        ...t
      },
      signal: n
    });
    if (!r) throw new Error("Biometric authentication was cancelled");
    const s = r.response;
    if (!(s instanceof AuthenticatorAssertionResponse)) throw new Error("Biometric unlock failed");
    return {
      rawId: r.rawId,
      userHandle: s.userHandle ? new Uint8Array(s.userHandle) : null
    };
  }
  static fromBase64Url(t) {
    const n = t.replace(/-/g, "+").replace(/_/g, "/"),
      r = n + "=".repeat((4 - n.length % 4) % 4),
      s = atob(r),
      i = new Uint8Array(s.length);
    for (let a = 0; a < s.length; a += 1) i[a] = s.charCodeAt(a);
    return i.buffer;
  }
  static equalBytes(t, n) {
    if (t.byteLength !== n.byteLength) return !1;
    let r = 0;
    for (let s = 0; s < t.byteLength; s += 1) r |= t[s] ^ n[s];
    return r === 0;
  }
}
const Mn = [EvalError, RangeError, ReferenceError, SyntaxError, TypeError, URIError, globalThis.DOMException, globalThis.AssertionError, globalThis.SystemError].filter(Boolean).map(e => [e.name, e]),
  Bn = new Map(Mn);
class Pe extends Error {
  name = "NonError";
  constructor(t) {
    super(Pe._prepareSuperMessage(t));
  }
  static _prepareSuperMessage(t) {
    try {
      return JSON.stringify(t);
    } catch {
      return String(t);
    }
  }
}
const kn = [{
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
  ve = new WeakSet(),
  jn = e => {
    ve.add(e);
    const t = e.toJSON();
    return ve.delete(e), t;
  },
  mt = e => Bn.get(e) ?? Error,
  Ie = ({
    from: e,
    seen: t,
    to: n,
    forceEnumerable: r,
    maxDepth: s,
    depth: i,
    useToJSON: a,
    serialize: o
  }) => {
    if (!n) if (Array.isArray(e)) n = [];else if (!o && He(e)) {
      const c = mt(e.name);
      n = new c();
    } else n = {};
    if (t.push(e), i >= s) return n;
    if (a && typeof e.toJSON == "function" && !ve.has(e)) return jn(e);
    const l = c => Ie({
      from: c,
      seen: [...t],
      forceEnumerable: r,
      maxDepth: s,
      depth: i,
      useToJSON: a,
      serialize: o
    });
    for (const [c, f] of Object.entries(e)) {
      if (f && f instanceof Uint8Array && f.constructor.name === "Buffer") {
        n[c] = "[object Buffer]";
        continue;
      }
      if (f !== null && typeof f == "object" && typeof f.pipe == "function") {
        n[c] = "[object Stream]";
        continue;
      }
      if (typeof f != "function") {
        if (!f || typeof f != "object") {
          try {
            n[c] = f;
          } catch {}
          continue;
        }
        if (!t.includes(e[c])) {
          i++, n[c] = l(e[c]);
          continue;
        }
        n[c] = "[Circular]";
      }
    }
    for (const {
      property: c,
      enumerable: f
    } of kn) typeof e[c] < "u" && e[c] !== null && Object.defineProperty(n, c, {
      value: He(e[c]) ? l(e[c]) : e[c],
      enumerable: r ? !0 : f,
      configurable: !0,
      writable: !0
    });
    return n;
  };
function Un(e, t = {}) {
  const {
    maxDepth: n = Number.POSITIVE_INFINITY,
    useToJSON: r = !0
  } = t;
  return typeof e == "object" && e !== null ? Ie({
    from: e,
    seen: [],
    forceEnumerable: !0,
    maxDepth: n,
    depth: 0,
    useToJSON: r,
    serialize: !0
  }) : typeof e == "function" ? `[Function: ${e.name || "anonymous"}]` : e;
}
function Fn(e, t = {}) {
  const {
    maxDepth: n = Number.POSITIVE_INFINITY
  } = t;
  if (e instanceof Error) return e;
  if (zn(e)) {
    const r = mt(e.name);
    return Ie({
      from: e,
      seen: [],
      to: new r(),
      maxDepth: n,
      depth: 0,
      serialize: !1
    });
  }
  return new Pe(e);
}
function He(e) {
  return !!e && typeof e == "object" && "name" in e && "message" in e && "stack" in e;
}
function zn(e) {
  return !!e && typeof e == "object" && "message" in e && !Array.isArray(e);
}
var $n = Object.defineProperty,
  Vn = Object.defineProperties,
  Gn = Object.getOwnPropertyDescriptors,
  Ye = Object.getOwnPropertySymbols,
  Hn = Object.prototype.hasOwnProperty,
  Yn = Object.prototype.propertyIsEnumerable,
  qe = (e, t, n) => t in e ? $n(e, t, {
    enumerable: !0,
    configurable: !0,
    writable: !0,
    value: n
  }) : e[t] = n,
  Ke = (e, t) => {
    for (var n in t || (t = {})) Hn.call(t, n) && qe(e, n, t[n]);
    if (Ye) for (var n of Ye(t)) Yn.call(t, n) && qe(e, n, t[n]);
    return e;
  },
  We = (e, t) => Vn(e, Gn(t)),
  qn = (e, t, n) => new Promise((r, s) => {
    var i = l => {
        try {
          o(n.next(l));
        } catch (c) {
          s(c);
        }
      },
      a = l => {
        try {
          o(n.throw(l));
        } catch (c) {
          s(c);
        }
      },
      o = l => l.done ? r(l.value) : Promise.resolve(l.value).then(i, a);
    o((n = n.apply(e, t)).next());
  });
function Kn(e) {
  let t,
    n = {};
  function r() {
    Object.entries(n).length === 0 && (t?.(), t = void 0);
  }
  let s = Math.floor(Math.random() * 1e4);
  function i() {
    return s++;
  }
  return {
    sendMessage(a, o, ...l) {
      return qn(this, null, function* () {
        var c, f, u, A;
        const S = {
            id: i(),
            type: a,
            data: o,
            timestamp: Date.now()
          },
          w = (f = yield (c = e.verifyMessageData) == null ? void 0 : c.call(e, S)) != null ? f : S;
        (u = e.logger) == null || u.debug(`[messaging] sendMessage {id=${w.id}} ─ᐅ`, w, ...l);
        const T = yield e.sendMessage(w, ...l),
          {
            res: O,
            err: N
          } = T ?? {
            err: new Error("No response")
          };
        if ((A = e.logger) == null || A.debug(`[messaging] sendMessage {id=${w.id}} ᐊ─`, {
          res: O,
          err: N
        }), N != null) throw Fn(N);
        return O;
      });
    },
    onMessage(a, o) {
      var l, c, f;
      if (t == null && ((l = e.logger) == null || l.debug(`[messaging] "${a}" initialized the message listener for this context`), t = e.addRootListener(u => {
        var A, S;
        if (typeof u.type != "string" || typeof u.timestamp != "number") {
          if (e.breakError) return;
          const O = Error(`[messaging] Unknown message format, must include the 'type' & 'timestamp' fields, received: ${JSON.stringify(u)}`);
          throw (A = e.logger) == null || A.error(O), O;
        }
        (S = e?.logger) == null || S.debug("[messaging] Received message", u);
        const w = n[u.type];
        if (w == null) return;
        const T = w(u);
        return Promise.resolve(T).then(O => {
          var N, C;
          return (C = (N = e.verifyMessageData) == null ? void 0 : N.call(e, O)) != null ? C : O;
        }).then(O => {
          var N;
          return (N = e?.logger) == null || N.debug(`[messaging] onMessage {id=${u.id}} ─ᐅ`, {
            res: O
          }), {
            res: O
          };
        }).catch(O => {
          var N;
          return (N = e?.logger) == null || N.debug(`[messaging] onMessage {id=${u.id}} ─ᐅ`, {
            err: O
          }), {
            err: Un(O)
          };
        });
      })), n[a] != null) {
        const u = Error(`[messaging] In this JS context, only one listener can be setup for ${a}`);
        throw (c = e.logger) == null || c.error(u), u;
      }
      return n[a] = o, (f = e.logger) == null || f.log(`[messaging] Added listener for ${a}`), () => {
        delete n[a], r();
      };
    },
    removeAllListeners() {
      Object.keys(n).forEach(a => {
        delete n[a];
      }), r();
    }
  };
}
var As = typeof globalThis < "u" ? globalThis : typeof window < "u" ? window : typeof global < "u" ? global : typeof self < "u" ? self : {};
function Wn(e) {
  return e && e.__esModule && Object.prototype.hasOwnProperty.call(e, "default") ? e.default : e;
}
function hs(e) {
  if (Object.prototype.hasOwnProperty.call(e, "__esModule")) return e;
  var t = e.default;
  if (typeof t == "function") {
    var n = function r() {
      return this instanceof r ? Reflect.construct(t, arguments, this.constructor) : t.apply(this, arguments);
    };
    n.prototype = t.prototype;
  } else n = {};
  return Object.defineProperty(n, "__esModule", {
    value: !0
  }), Object.keys(e).forEach(function (r) {
    var s = Object.getOwnPropertyDescriptor(e, r);
    Object.defineProperty(n, r, s.get ? s : {
      enumerable: !0,
      get: function () {
        return e[r];
      }
    });
  }), n;
}
var ue = {
    exports: {}
  },
  Xn = ue.exports,
  Xe;
function Zn() {
  return Xe || (Xe = 1, function (e, t) {
    (function (n, r) {
      r(e);
    })(typeof globalThis < "u" ? globalThis : typeof self < "u" ? self : Xn, function (n) {
      if (!globalThis.chrome?.runtime?.id) throw new Error("This script should only be loaded in a browser extension.");
      if (typeof globalThis.browser > "u" || Object.getPrototypeOf(globalThis.browser) !== Object.prototype) {
        const r = "The message port closed before a response was received.",
          s = i => {
            const a = {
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
            if (Object.keys(a).length === 0) throw new Error("api-metadata.json has not been included in browser-polyfill");
            class o extends WeakMap {
              constructor(d, E = void 0) {
                super(E), this.createItem = d;
              }
              get(d) {
                return this.has(d) || this.set(d, this.createItem(d)), super.get(d);
              }
            }
            const l = g => g && typeof g == "object" && typeof g.then == "function",
              c = (g, d) => (...E) => {
                i.runtime.lastError ? g.reject(new Error(i.runtime.lastError.message)) : d.singleCallbackArg || E.length <= 1 && d.singleCallbackArg !== !1 ? g.resolve(E[0]) : g.resolve(E);
              },
              f = g => g == 1 ? "argument" : "arguments",
              u = (g, d) => function (m, ...y) {
                if (y.length < d.minArgs) throw new Error(`Expected at least ${d.minArgs} ${f(d.minArgs)} for ${g}(), got ${y.length}`);
                if (y.length > d.maxArgs) throw new Error(`Expected at most ${d.maxArgs} ${f(d.maxArgs)} for ${g}(), got ${y.length}`);
                return new Promise((x, b) => {
                  if (d.fallbackToNoCallback) try {
                    m[g](...y, c({
                      resolve: x,
                      reject: b
                    }, d));
                  } catch (h) {
                    console.warn(`${g} API method doesn't seem to support the callback parameter, falling back to call it without a callback: `, h), m[g](...y), d.fallbackToNoCallback = !1, d.noCallback = !0, x();
                  } else d.noCallback ? (m[g](...y), x()) : m[g](...y, c({
                    resolve: x,
                    reject: b
                  }, d));
                });
              },
              A = (g, d, E) => new Proxy(d, {
                apply(m, y, x) {
                  return E.call(y, g, ...x);
                }
              });
            let S = Function.call.bind(Object.prototype.hasOwnProperty);
            const w = (g, d = {}, E = {}) => {
                let m = Object.create(null),
                  y = {
                    has(b, h) {
                      return h in g || h in m;
                    },
                    get(b, h, j) {
                      if (h in m) return m[h];
                      if (!(h in g)) return;
                      let v = g[h];
                      if (typeof v == "function") {
                        if (typeof d[h] == "function") v = A(g, g[h], d[h]);else if (S(E, h)) {
                          let W = u(h, E[h]);
                          v = A(g, g[h], W);
                        } else v = v.bind(g);
                      } else if (typeof v == "object" && v !== null && (S(d, h) || S(E, h))) v = w(v, d[h], E[h]);else if (S(E, "*")) v = w(v, d[h], E["*"]);else return Object.defineProperty(m, h, {
                        configurable: !0,
                        enumerable: !0,
                        get() {
                          return g[h];
                        },
                        set(W) {
                          g[h] = W;
                        }
                      }), v;
                      return m[h] = v, v;
                    },
                    set(b, h, j, v) {
                      return h in m ? m[h] = j : g[h] = j, !0;
                    },
                    defineProperty(b, h, j) {
                      return Reflect.defineProperty(m, h, j);
                    },
                    deleteProperty(b, h) {
                      return Reflect.deleteProperty(m, h);
                    }
                  },
                  x = Object.create(g);
                return new Proxy(x, y);
              },
              T = g => ({
                addListener(d, E, ...m) {
                  d.addListener(g.get(E), ...m);
                },
                hasListener(d, E) {
                  return d.hasListener(g.get(E));
                },
                removeListener(d, E) {
                  d.removeListener(g.get(E));
                }
              }),
              O = new o(g => typeof g != "function" ? g : function (E) {
                const m = w(E, {}, {
                  getContent: {
                    minArgs: 0,
                    maxArgs: 0
                  }
                });
                g(m);
              }),
              N = new o(g => typeof g != "function" ? g : function (E, m, y) {
                let x = !1,
                  b,
                  h = new Promise(ee => {
                    b = function (z) {
                      x = !0, ee(z);
                    };
                  }),
                  j;
                try {
                  j = g(E, m, b);
                } catch (ee) {
                  j = Promise.reject(ee);
                }
                const v = j !== !0 && l(j);
                if (j !== !0 && !v && !x) return !1;
                const W = ee => {
                  ee.then(z => {
                    y(z);
                  }, z => {
                    let _e;
                    z && (z instanceof Error || typeof z.message == "string") ? _e = z.message : _e = "An unexpected error occurred", y({
                      __mozWebExtensionPolyfillReject__: !0,
                      message: _e
                    });
                  }).catch(z => {
                    console.error("Failed to send onMessage rejected reply", z);
                  });
                };
                return W(v ? j : h), !0;
              }),
              C = ({
                reject: g,
                resolve: d
              }, E) => {
                i.runtime.lastError ? i.runtime.lastError.message === r ? d() : g(new Error(i.runtime.lastError.message)) : E && E.__mozWebExtensionPolyfillReject__ ? g(new Error(E.message)) : d(E);
              },
              M = (g, d, E, ...m) => {
                if (m.length < d.minArgs) throw new Error(`Expected at least ${d.minArgs} ${f(d.minArgs)} for ${g}(), got ${m.length}`);
                if (m.length > d.maxArgs) throw new Error(`Expected at most ${d.maxArgs} ${f(d.maxArgs)} for ${g}(), got ${m.length}`);
                return new Promise((y, x) => {
                  const b = C.bind(null, {
                    resolve: y,
                    reject: x
                  });
                  m.push(b), E.sendMessage(...m);
                });
              },
              R = {
                devtools: {
                  network: {
                    onRequestFinished: T(O)
                  }
                },
                runtime: {
                  onMessage: T(N),
                  onMessageExternal: T(N),
                  sendMessage: M.bind(null, "sendMessage", {
                    minArgs: 1,
                    maxArgs: 3
                  })
                },
                tabs: {
                  sendMessage: M.bind(null, "sendMessage", {
                    minArgs: 2,
                    maxArgs: 3
                  })
                }
              },
              k = {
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
            return a.privacy = {
              network: {
                "*": k
              },
              services: {
                "*": k
              },
              websites: {
                "*": k
              }
            }, w(i, R, a);
          };
        n.exports = s(chrome);
      } else n.exports = globalThis.browser;
    });
  }(ue)), ue.exports;
}
var Jn = Zn();
const le = Wn(Jn);
function Qn(e) {
  return Kn(We(Ke({}, e), {
    sendMessage(t, n) {
      if (n == null) return le.runtime.sendMessage(t);
      const r = typeof n == "number" ? {
        tabId: n
      } : n;
      return le.tabs.sendMessage(r.tabId, t, r.frameId != null ? {
        frameId: r.frameId
      } : void 0);
    },
    addRootListener(t) {
      const n = (r, s) => t(typeof r == "object" ? We(Ke({}, r), {
        sender: s
      }) : r);
      return le.runtime.onMessage.addListener(n), () => le.runtime.onMessage.removeListener(n);
    }
  }));
}
const ys = Qn();
export { Qr as $, P as A, Xr as B, Kr as C, es as D, ys as E, Zr as F, Jr as G, Fr as H, us as I, In as J, ss as K, rs as L, Br as M, Yr as N, ie as O, ms as P, Mr as Q, Dr as R, hr as S, Vr as T, Gr as U, $r as V, Hr as W, zr as X, jr as Y, ls as Z, Ur as _, G as a, kr as a0, Cn as a1, ur as a2, cr as a3, rt as a4, I as a5, St as a6, L as a7, q as a8, rr as a9, Ne as aA, _r as aB, yr as aC, Wn as aD, qr as aE, ds as aF, qt as aG, hs as aH, As as aI, Ht as aJ, Ar as aK, Sr as aL, gs as aM, fs as aN, Ln as aO, tr as aP, or as aa, nr as ab, Or as ac, xr as ad, Er as ae, st as af, gr as ag, pr as ah, Y as ai, J as aj, zt as ak, Ct as al, Kt as am, fe as an, Qe as ao, ir as ap, er as aq, yt as ar, nt as as, Rr as at, dr as au, Nr as av, Gt as aw, Wt as ax, mr as ay, Yt as az, B as b, fr as c, Ir as d, Pr as e, Lr as f, as as g, cs as h, Re as i, os as j, Nn as k, On as l, Cr as m, Tr as n, sr as o, ts as p, vr as q, wr as r, V as s, br as t, H as u, ns as v, gt as w, is as x, Wr as y, Ce as z };
