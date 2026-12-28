// Curves with handles. A handled edge is a Bezier curve, kept as arcs that run smoothly into each other, so every part of it has a radius and
// everything that works on arcs works on it. Its first point carries how long its two handles are, against the straight distance between
// its ends: [x, y, bulge, first, second]. The points in between belong to the curve and are marked -1: [x, y, bulge, -1]
const isMid = p => p.length === 4 && p[3] === -1,
  handled = p => p[3] > 0,
  // the points that were put there by hand
  nodesOf = pts => {
    const out = [];
    let in_ = false;
    pts.forEach((p, i) => {
      if (isMid(p) && in_) return;
      out.push(i);
      in_ = handled(p);
    });
    return out;
  },
  bez = (s, t) => {
    const u = 1 - t,
      f = i => u * u * u * s.a[i] + 3 * u * u * t * s.c1[i] + 3 * u * t * t * s.c2[i] + t * t * t * s.b[i];
    return [f(0), f(1)];
  },
  // the same curve as two, met at t
  bezCut = (s, t) => {
    const m = (p, q) => V.add(p, V.sub(q, p), t),
      a = m(s.a, s.c1),
      b = m(s.c1, s.c2),
      c = m(s.c2, s.b),
      d = m(a, b),
      e = m(b, c),
      f = m(d, e);
    return [
      { a: s.a, c1: a, c2: d, b: f },
      { a: f, c1: e, c2: c, b: s.b }
    ];
  };
// a Bezier curve as arcs that stay within tol of it
function bezArcs(s, tol, deep = 0) {
  const dir = (p, q, r) => V.unit(dist(p, q) > 1e-6 ? V.sub(q, p) : V.sub(r, p)),
    ta = dir(s.a, s.c1, s.c2),
    tb = dir(s.b, s.c2, s.c1).map(n => -n),
    l = biarc(s.a, ta, s.b, tb),
    P = [...l, s.b],
    ok =
      l.every(p => p.every(isFinite) && Math.abs(p[2]) < 1.2) &&
      [0.12, 0.25, 0.37, 0.5, 0.63, 0.75, 0.88].every(t => near(P, bez(s, t), false).d < tol);
  if (ok || deep > 5) {
    if (!l.every(p => p.every(isFinite))) return [s.a];
    // two arcs of one circle are one arc
    const [x, y] = l.map(p => Math.atan(p[2])),
      r = (p, q, k) => (Math.abs(k) < 1e-6 ? 1e9 : Math.sign(k) * arc({ a: p, b: q, k }).r),
      r0 = r(l[0], l[1], l[0][2]),
      r1_ = r(l[1], s.b, l[1][2]);
    if (Math.abs(1 / r0 - 1 / r1_) * dist(s.a, s.b) < 1e-3 && Math.abs(x + y) < 1.1)
      return [[...s.a, Math.tan(x + y)]];
    return l;
  }
  const [a, b] = bezCut(s, 0.5);
  return [...bezArcs(a, tol, deep + 1), ...bezArcs(b, tol, deep + 1)];
}
/* pieces of paths become one path again, and each run of pieces from one curve becomes a curve with two handles */
function joinCv(l, cl) {
  // a closed path must not start in the middle of a curve
  if (cl && l[0].cv && l[0].cv === l[l.length - 1].cv) {
    const i = l.findIndex(s => s.cv !== l[0].cv);
    if (i > 0) l = [...l.slice(i), ...l.slice(0, i)];
  }
  const out = [];
  for (let i = 0; i < l.length;) {
    const g = l[i].cv;
    let j = i + 1;
    if (!g) {
      out.push(l[i].k ? [...l[i].a, l[i].k] : l[i].a);
      i = j;
      continue;
    }
    while (j < l.length && l[j].cv === g && Math.abs(ang(tan(l[j - 1], 1), tan(l[j], 0))) < 0.02) j++;
    const r = l.slice(i, j),
      is = (a, b) => dist(r[0].a, a) < 0.05 && dist(r[r.length - 1].b, b) < 0.05,
      h = g.l && r.length === g.n && (is(g.a, g.b) ? g.l : is(g.b, g.a) ? [g.l[1], g.l[0]] : null);
    // what two handles can't hold, such as a wide offset of a tight bend, gets a point in its middle
    const put_ = (r, h) => {
      if (!h) {
        h = fitCv(r);
        const a = r[0].a,
          b = r[r.length - 1].b,
          c = dist(a, b),
          s = { a, b, c1: V.add(a, tan(r[0], 0), h[0] * c), c2: V.add(b, tan(r[r.length - 1], 1), -h[1] * c) },
          Q = [a, ...Array.from({ length: 23 }, (_, i) => bez(s, (i + 1) / 24)), b],
          far = Math.max(...r.map(q => near(Q, at(q, 0.5), false).d));
        if (r.length > 3 && far > cvTol(c) * 3) {
          const m = r.length >> 1;
          put_(r.slice(0, m));
          return put_(r.slice(m));
        }
      }
      r.forEach((s, m) => out.push([...s.a, s.k, ...(m ? [-1] : h)]));
    };
    put_(r, h);
    i = j;
  }
  return out;
}
// how long the two handles must be for a curve to follow these pieces
function fitCv(r) {
  const a = r[0].a,
    b = r[r.length - 1].b,
    c = Math.max(dist(a, b), 1e-6),
    u = tan(r[0], 0),
    v = tan(r[r.length - 1], 1).map(n => -n),
    P = r.flatMap((s, i) => [...(i ? [s.a] : []), at(s, 0.33), at(s, 0.67)]);
  let L = 0;
  const far = P.map((p, i) => (L += dist(p, i ? P[i - 1] : a)));
  L += dist(P[P.length - 1], b);
  let t = far.map(x => x / L),
    h = [c / 3, c / 3];
  for (let n = 0; n < 6; n++) {
    let A = 0,
      B = 0,
      C = 0,
      X = 0,
      Y = 0;
    P.forEach((p, i) => {
      const x = t[i],
        y = 1 - x,
        p1 = 3 * y * y * x,
        p2 = 3 * y * x * x,
        w = V.sub(p, V.add(V.add([0, 0], a, y * y * y + p1), b, x * x * x + p2));
      A += p1 * p1;
      C += p2 * p2;
      B += p1 * p2 * V.dot(u, v);
      X += p1 * V.dot(w, u);
      Y += p2 * V.dot(w, v);
    });
    const d = A * C - B * B,
      q = [(X * C - Y * B) / d, (Y * A - X * B) / d];
    if (!(Math.abs(d) > 1e-12) || !q.every(n => n > c * 0.01 && n < c * 5)) break;
    h = q;
    const s = { a, b, c1: V.add(a, u, h[0]), c2: V.add(b, v, h[1]) };
    // each point moves to its nearest place on the curve found so far
    t = t.map((x, i) => {
      const w = bez(s, x),
        e = V.sub(bez(s, Math.min(1, x + 1e-3)), bez(s, Math.max(0, x - 1e-3))).map(n => n / 2e-3);
      return Math.max(0, Math.min(1, x + V.dot(V.sub(P[i], w), e) / (V.dot(e, e) || 1)));
    });
  }
  return h.map(n => +(n / c).toFixed(5));
}
// a long curve is allowed a little more, so that it is made of a few long arcs and not many short ones
const cvTol = c => Math.max(ds ? 0.02 : 0.2, c * 0.0004);
/* a path as its points and the edges between them, each with the two handles it has or would have */
function cvOf(pts, cl) {
  const I = nodesOf(pts),
    n = I.length;
  return {
    I,
    cl,
    S: Array.from({ length: cl ? n : n - 1 }, (_, j) => {
      const raw = pts.slice(I[j], j + 1 < n ? I[j + 1] : pts.length),
        a = xy(raw[0]),
        b = xy(pts[I[(j + 1) % n]]),
        z = raw[raw.length - 1],
        c = dist(a, b),
        k = raw[0][2] || 0,
        h = handled(raw[0]),
        q = k && Math.atan(Math.abs(k)),
        L = h ? [raw[0][3] * c, raw[0][4] * c] : k ? Array(2).fill(c / (3 * Math.cos(q) ** 2)) : [c / 3, c / 3];
      return {
        raw,
        a,
        b,
        on: h || !!k,
        cv: h,
        c1: V.add(a, tan({ a, b: xy(raw[1] || b), k }, 0), L[0]),
        c2: V.add(b, tan({ a: xy(z), b, k: z[2] || 0 }, 1), -L[1])
      };
    }),
    end: cl ? null : xy(pts[pts.length - 1])
  };
}
const spanPts = s => {
    if (!s.new) return [[...s.a, ...s.raw[0].slice(2)], ...s.raw.slice(1)];
    if (!s.on) return [s.a];
    const c = Math.max(dist(s.a, s.b), 1e-6),
      l = bezArcs(s, cvTol(c)),
      f = n => Math.max(1e-3, +(n / c).toFixed(5));
    return l.map((p, i) => [
      ...p.slice(0, 2),
      Math.abs(p[2] || 0) < 1e-7 ? 0 : p[2],
      ...(i ? [-1] : [f(dist(s.a, s.c1)), f(dist(s.b, s.c2))])
    ]);
  },
  ptsOf = C => [...C.S.flatMap(spanPts), ...(C.cl ? [] : [C.end])];
// points of a path go somewhere, and the handles beside them go along. to: [[index, place], ...]
function movePts(pts, cl, to) {
  if (!pts.some(handled)) {
    const p = clone(pts);
    to.forEach(([i, w]) => (p[i] = [...xy(w), ...pts[i].slice(2)]));
    return p;
  }
  const C = cvOf(pts, cl),
    n = C.S.length;
  to.forEach(([i, w]) => {
    const j = C.I.indexOf(i),
      d = V.sub(w, xy(pts[i])),
      A = C.S[j],
      B_ = C.S[cl ? (j + n - 1) % n : j - 1];
    if (j < 0) return;
    if (A) Object.assign(A, { a: xy(w), c1: V.add(A.c1, d), new: A.cv });
    if (B_) Object.assign(B_, { b: xy(w), c2: V.add(B_.c2, d), new: B_.cv });
    if (!A) C.end = xy(w);
  });
  return ptsOf(C);
}
// a smooth curve through points. One that was pulled as it was placed has a handle, h, of its own
function curveVia(p, cl) {
  if (p.length < 2) return p.map(xy);
  const q = p.map(xy),
    n = q.length,
    T_ = throughT(q, cl).map((t, i) => (p[i].h ? V.unit(p[i].h) : t)),
    len = (i, c, u) => (p[i].h ? V.len(p[i].h) : c / (3 * Math.cos(Math.min(1.2, Math.abs(ang(T_[i], u)) / 2)) ** 2));
  return ptsOf({
    cl,
    end: q[n - 1],
    S: Array.from({ length: cl ? n : n - 1 }, (_, i) => {
      const j = (i + 1) % n,
        c = dist(q[i], q[j]),
        u = V.sub(q[j], q[i]);
      return {
        a: q[i],
        b: q[j],
        on: 1,
        new: 1,
        c1: V.add(q[i], T_[i], len(i, c, u)),
        c2: V.add(q[j], T_[j], -len(j, c, u))
      };
    })
  });
}
