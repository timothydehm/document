// Geometry. A path is points, each with an optional bulge for the edge that follows it
const V = {
    sub: (a, b) => [a[0] - b[0], a[1] - b[1]],
    add: (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k],
    dot: (a, b) => a[0] * b[0] + a[1] * b[1],
    x: (a, b) => a[0] * b[1] - a[1] * b[0],
    len: a => Math.hypot(a[0], a[1]),
    unit: a => {
      const l = Math.hypot(a[0], a[1]) || 1;
      return [a[0] / l, a[1] / l];
    },
    rot: (a, t) => [a[0] * Math.cos(t) - a[1] * Math.sin(t), a[0] * Math.sin(t) + a[1] * Math.cos(t)],
    n: a => [-a[1], a[0]]
  },
  xy = p => [p[0], p[1]];
const ang = (a, b) => Math.atan2(V.x(a, b), V.dot(a, b));
function arc(s) {
  const c = dist(s.a, s.b),
    th = 4 * Math.atan(s.k),
    r = c / (2 * Math.sin(th / 2)),
    t = V.rot(V.unit(V.sub(s.b, s.a)), -th / 2);
  return { c: V.add(s.a, V.n(t), r), r: Math.abs(r), th };
}
const segs = (p, closed) => {
  let g = null;
  return p.slice(0, closed ? p.length : -1).map((a, i) => {
    const s = { a: xy(a), b: xy(p[(i + 1) % p.length]), k: a[2] || 0, i };
    // the pieces of one curve with handles all carry the same card, so they can be put back together after a cut
    if (a.length < 4) g = null;
    else {
      if (a[3] > 0 || !g) g = { l: a[3] > 0 ? a.slice(3) : null, a: s.a, n: 0 };
      g.n++;
      g.b = s.b;
      s.cv = g;
    }
    return s;
  });
};
const at = (s, t) => {
  if (!s.k) return [s.a[0] + (s.b[0] - s.a[0]) * t, s.a[1] + (s.b[1] - s.a[1]) * t];
  const q = arc(s);
  return V.add(q.c, V.rot(V.sub(s.a, q.c), q.th * t));
};
const tan = (s, t) => {
  const u = V.unit(V.sub(s.b, s.a));
  if (!s.k) return u;
  const th = 4 * Math.atan(s.k);
  return V.rot(u, th * (t - 0.5));
};
const slen = s => (s.k ? Math.abs(arc(s).r * arc(s).th) : dist(s.a, s.b));
const flats = new WeakMap();
function flat(p, closed) {
  const m = flats.get(p);
  if (m && m[+!!closed]) return m[+!!closed];
  const out = [];
  segs(p, closed).forEach(s => {
    out.push(s.a);
    if (s.k) {
      const q = arc(s),
        n = Math.max(2, Math.ceil(Math.abs(q.th) / (2 * Math.acos(Math.max(0, 1 - 0.02 / q.r)))));
      for (let i = 1; i < n; i++) out.push(at(s, i / n));
    }
  });
  if (!closed) out.push(xy(p[p.length - 1]));
  flats.set(p, { ...m, [+!!closed]: out });
  return out;
}
const plen = (p, c) => segs(p, c).reduce((t, s) => t + slen(s), 0);
const part = (s, t0, t1) => ({
  a: at(s, t0),
  b: at(s, t1),
  k: s.k ? Math.tan(Math.atan(s.k) * (t1 - t0)) : 0,
  ...(s.cv ? { cv: s.cv } : {})
});
const rejoin = (l, closed) => {
  const p = l.some(s => s.cv) ? joinCv(l, closed) : l.map(s => (s.k ? [...s.a, s.k] : s.a));
  if (!closed) p.push(l[l.length - 1].b);
  return p;
};
// the part of a path from one spot to another, counted in edges. On a closed one it may run past the end
function stretch(S_, a, b) {
  const l = [];
  for (let i = Math.floor(a); i < b - 1e-6; i++) {
    const t0 = Math.max(0, a - i),
      t1 = Math.min(1, b - i);
    if (t1 - t0 > 1e-5) l.push(part(S_[i % S_.length], t0, t1));
  }
  return l.length ? rejoin(l, false) : null;
}
// where a level line crosses rings of points, left to right: every second gap is inside
function levelCuts(R, y) {
  const xs = [];
  R.forEach(p =>
    p.forEach((a, i) => {
      const d = p[(i + 1) % p.length];
      if (a[1] > y !== d[1] > y) xs.push(a[0] + ((y - a[1]) * (d[0] - a[0])) / (d[1] - a[1]));
    })
  );
  return xs.sort((a, b) => a - b);
}
// position of a point along an edge, 0 to 1 when it is on the edge
function param(s, p) {
  if (!s.k) {
    const d = V.sub(s.b, s.a);
    return V.dot(V.sub(p, s.a), d) / (V.dot(d, d) || 1);
  }
  const q = arc(s);
  let t = ang(V.sub(s.a, q.c), V.sub(p, q.c));
  if (q.th > 0 && t < -1e-9) t += 2 * Math.PI;
  if (q.th < 0 && t > 1e-9) t -= 2 * Math.PI;
  return t / q.th;
}
// where two edges cross, treating lines and arcs as endless
function crossAll(s, o) {
  const L = !s.k,
    M = !o.k;
  if (L && M) {
    const d = V.sub(s.b, s.a),
      e = V.sub(o.b, o.a),
      x = V.x(d, e);
    if (Math.abs(x) < 1e-9) return [];
    return [V.add(s.a, d, V.x(V.sub(o.a, s.a), e) / x)];
  }
  if (L !== M) {
    const l = L ? s : o,
      q = arc(L ? o : s),
      d = V.unit(V.sub(l.b, l.a)),
      f = V.sub(q.c, l.a),
      m = V.dot(f, d),
      h = q.r * q.r - (V.dot(f, f) - m * m);
    if (h < -1e-6) return [];
    const w = Math.sqrt(Math.max(0, h));
    return [V.add(l.a, d, m - w), V.add(l.a, d, m + w)];
  }
  const p = arc(s),
    q = arc(o),
    D_ = V.sub(q.c, p.c),
    d = V.len(D_);
  if (d < 1e-9 || d > p.r + q.r + 1e-6 || d < Math.abs(p.r - q.r) - 1e-6) return [];
  const a = (p.r * p.r - q.r * q.r + d * d) / (2 * d),
    h = Math.sqrt(Math.max(0, p.r * p.r - a * a)),
    u = V.unit(D_),
    m = V.add(p.c, u, a);
  return [V.add(m, V.n(u), h), V.add(m, V.n(u), -h)];
}
const cross = (s, o) =>
  crossAll(s, o).filter(p => {
    const a = param(s, p),
      b = param(o, p);
    return a > -1e-6 && a < 1 + 1e-6 && b > -1e-6 && b < 1 + 1e-6;
  });
function near(p, q, closed) {
  let best = null;
  segs(p, closed).forEach(s => {
    let t = Math.max(0, Math.min(1, param(s, q)));
    if (s.k && (param(s, q) > 1 || param(s, q) < 0)) t = dist(q, s.a) < dist(q, s.b) ? 0 : 1;
    const w = at(s, t),
      d = dist(w, q);
    if (!best || d < best.d) best = { d, t, s, p: w };
  });
  return best;
}
function offsetPath(p, closed, d) {
  const S = segs(p, closed).filter(s => dist(s.a, s.b) > 1e-6),
    O = [];
  for (const s of S) {
    const ta = V.n(tan(s, 0)),
      tb = V.n(tan(s, 1));
    if (s.k) {
      const q = arc(s),
        r = q.th > 0 ? q.r - d : q.r + d;
      if (r <= 0.01) return null;
    }
    O.push({ a: V.add(s.a, ta, d), b: V.add(s.b, tb, d), k: s.k, cv: s.cv });
  }
  const n = O.length,
    J = [];
  for (let i = 0; i < n; i++) {
    if (!closed && i === n - 1) break;
    const a = O[i],
      b = O[(i + 1) % n];
    if (dist(a.b, b.a) < 0.01) {
      J[i] = a.b;
      continue;
    }
    const c = crossAll(a, b).sort((x, y) => dist(x, a.b) + dist(x, b.a) - dist(y, a.b) - dist(y, b.a))[0];
    if (!c) return null;
    J[i] = c;
  }
  const R = O.map((s, i) => {
    const a = i || closed ? J[(i + n - 1) % n] : s.a,
      b = i < n - 1 || closed ? J[i] : s.b;
    if (!s.k) {
      if (V.dot(V.sub(b, a), V.sub(s.b, s.a)) <= 0) return null;
      return { a, b, k: 0, cv: s.cv };
    }
    const q = arc(s);
    let th = ang(V.sub(a, q.c), V.sub(b, q.c));
    if (q.th > 0 && th <= 0) th += 2 * Math.PI;
    if (q.th < 0 && th >= 0) th -= 2 * Math.PI;
    if (Math.abs(th) > Math.abs(q.th) + Math.PI) return null;
    return { a, b, k: Math.tan(th / 4), cv: s.cv };
  });
  return R.includes(null) ? null : rejoin(R, closed);
}
function filletAt(p, closed, i, r) {
  const n = p.length;
  if (!closed && (i === 0 || i === n - 1)) return null;
  const A = p[(i + n - 1) % n],
    B = p[i],
    C = p[(i + 1) % n];
  if (A[2] || B[2] || A.length > 3 || B.length > 3) return null;
  const u = V.unit(V.sub(A, B)),
    w = V.unit(V.sub(C, B)),
    t = Math.acos(Math.max(-1, Math.min(1, V.dot(u, w))));
  if (t < 0.02 || t > Math.PI - 0.02) return null;
  const d = r / Math.tan(t / 2);
  if (d > dist(A, B) + 0.01 || d > dist(B, C) + 0.01) return null;
  const k = Math.tan((Math.PI - t) / 4) * Math.sign(V.x(V.sub(B, A), V.sub(C, B)));
  return [...p.slice(0, i), [...V.add(B, u, d), k], V.add(B, w, d), ...p.slice(i + 1)];
}
// two arcs that leave a along s and reach b along e
function biarc(a, s, b, e) {
  const v = V.sub(b, a),
    t = V.add(s, e),
    D2 = 2 * (1 - V.dot(s, e)),
    vt = V.dot(v, t),
    d = D2 < 1e-6 ? V.dot(v, v) / (2 * vt || 1) : (-vt + Math.sqrt(vt * vt + D2 * V.dot(v, v))) / D2,
    m = V.add(V.add(a, b), V.sub(s, e), d).map(x => x / 2);
  return [
    [...a, Math.tan(ang(s, V.sub(m, a)) / 2)],
    [...m, Math.tan(ang(V.sub(b, m), e) / 2)]
  ];
}
// which way a smooth curve runs at each of its points
const throughT = (q, closed) =>
  q.map((_, i) => {
    const n = q.length;
    return V.unit(
      closed || (i && i < n - 1)
        ? V.sub(q[(i + 1) % n], q[(i + n - 1) % n])
        : i
          ? V.sub(q[i], q[i - 1])
          : V.sub(q[1], q[0])
    );
  });
// a smooth curve through the points, made of tangent arcs
function smoothPath(p, closed) {
  const n = p.length,
    q = p.map(xy),
    T_ = throughT(q, closed),
    out = [];
  for (let i = 0; i < (closed ? n : n - 1); i++) out.push(...biarc(q[i], T_[i], q[(i + 1) % n], T_[(i + 1) % n]));
  if (!closed) out.push(q[n - 1]);
  return out;
}
const circlePts = (c, r) => [
  [c[0] - r, c[1], 1],
  [c[0] + r, c[1], 1]
];
