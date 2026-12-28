// The handles of a curve: two round dots, one each side of a point. Pull one and the edge bends toward it
const hasCv = o => o.pts.some(handled),
  // the whole edge that a piece of a curve belongs to
  spanAt = (o, i) => {
    const C = cvOf(o.pts, closed(o)),
      j = C.I.filter(x => x <= i).length - 1;
    return C.S[j] ? { ...C.S[j], j, i: C.I[j], n: C.S[j].raw.length } : null;
  },
  spanPath = (o, i) => {
    const s = spanAt(o, i);
    return s ? [...s.raw, s.b] : [];
  },
  ptCount = o => nodesOf(o.pts).length;
/* new points for a shape, with the same points put there by hand. What was tied to one stays tied to it */
function setPath(o, pts) {
  const A = nodesOf(o.pts),
    B_ = nodesOf(pts),
    n = pts.length,
    to = i => {
      const j = A.filter(x => x <= i).length - 1,
        e = j + 1 < B_.length ? B_[j + 1] : n;
      return Math.min(B_[j] + i - A[j], e - 1);
    };
  if (A.length === B_.length && A.join() !== B_.join()) {
    eachRef(o.id, q => void (q.i = to(q.i)));
    if (PT && PT.id === o.id) PT.i = to(PT.i);
    if (EDG && EDG.id === o.id) EDG.i = to(EDG.i);
  }
  o.pts = pts;
}
// the ones to show: both sides of the point picked, or both ends of the edge picked
function cvHandles(o) {
  const p = PT && PT.id === o.id && T.k === 'select',
    e = !p && EDG && EDG.id === o.id && T.k === 'select';
  if ((!p && !e) || !o.pts || (isG(o) && ty(o.type).look === 'contour')) return [];
  const C = cvOf(o.pts, closed(o)),
    n = C.S.length,
    out = [],
    add = (j, w) => {
      const s = C.S[j];
      if (s && s.on) out.push({ k: 'c', i: C.I[j], j, w, p: w ? s.c2 : s.c1, at: w ? s.b : s.a });
    };
  if (e) {
    const j = C.I.filter(x => x <= EDG.i).length - 1;
    add(j, 0);
    add(j, 1);
  } else {
    const j = C.I.indexOf(PT.i);
    if (j < 0) return [];
    add(j, 0);
    add(closed(o) ? (j + n - 1) % n : j - 1, 1);
  }
  return out;
}
/* pulling one. It settles in line with the edge on the other side, level or upright. A curve on the other side turns with it, unless Alt is down */
function pullHandle(t, o, h, p, alt) {
  const C = cvOf(o.pts, closed(o)),
    n = C.S.length,
    s = C.S[h.j],
    P = h.w ? s.b : s.a,
    k = h.w ? h.j + 1 : h.j - 1,
    x = C.cl ? C.S[(k + n) % n] : C.S[k],
    // where the other side heads from this point
    y = x && (h.w ? (x.on ? x.c1 : x.b) : x.on ? x.c2 : x.a),
    u0 = y && V.unit(V.sub(y, P)),
    was = V.unit(V.sub(h.w ? s.c2 : s.c1, P)),
    runs = !!u0 && x !== s && V.dot(u0, was) < -0.9997;
  let v = V.sub(p, P),
    told = '';
  if (V.len(v) < 3 / Z) v = V.add([0, 0], was, 3 / Z);
  if (!free_ && !noSnap) {
    const l = [
        ...(u0 && !(runs && x.on && !alt) ? [[u0.map(m => -m), 'smooth']] : []),
        ...[
          [1, 0, 'level'],
          [0, 1, 'upright']
        ].map(([a, b, m]) => [AS.I([a, b]), m])
      ],
      hit = l
        .map(([u, m]) => ({ u, m, d: Math.abs(V.x(u, v)), f: V.dot(u, v) }))
        .filter(q => q.d * Z < 6 && (q.m !== 'smooth' || q.f > 0))[0];
    if (hit) {
      v = V.add([0, 0], hit.u, hit.f);
      told = hit.m;
    }
  }
  s[h.w ? 'c2' : 'c1'] = V.add(P, v);
  s.new = s.on = true;
  if (runs && x.on && !alt) {
    x[h.w ? 'c1' : 'c2'] = V.add(P, V.unit(v), -dist(y, P));
    x.new = true;
  }
  setPath(t, ptsOf(C));
  return told;
}
// a point the curve runs smoothly through, or a corner again
function curvePt() {
  const o = ptOn();
  if (!o) return;
  const cl = closed(o),
    C = cvOf(o.pts, cl),
    n = C.S.length,
    j = C.I.indexOf(PT.i),
    A = C.S[j],
    B_ = C.S[cl ? (j + n - 1) % n : j - 1],
    on = [A, B_].some(s => s && s.on);
  if (j < 0) return;
  const P = A ? A.a : B_.b,
    t = A && B_ ? V.unit(V.sub(A.b, B_.a)) : null;
  [A, B_].forEach((s, i) => {
    if (!s) return;
    s.new = true;
    s.on = !on;
    if (on) return;
    const L = dist(s.a, s.b) * 0.38,
      // at the end of a line there is only one side, so it starts a little bowed
      u = t || V.rot(V.unit(V.sub(s.b, s.a)), i ? 0.5 : -0.5);
    if (i) {
      s.c2 = V.add(P, u, -L);
      s.c1 = V.add(s.a, V.sub(s.c2, s.a), 0.5);
    } else {
      s.c1 = V.add(P, u, L);
      s.c2 = V.add(s.b, V.sub(s.c1, s.b), 0.5);
    }
  });
  commit(() => setPath(o, ptsOf(C)));
  fresh_();
  say(on ? 'Corner.' : 'Pull a handle to shape it. Alt moves one side only.');
}
// a point on a curve splits it in two without changing it
function cutCurve(o, i, t) {
  const cl = closed(o),
    s = spanAt(o, i),
    S_ = segs(o.pts, cl)[i],
    w = at(S_, t);
  let b = { d: 1e9, t: 0.5 };
  for (let k = 1; k < 200; k++) {
    const d = dist(bez(s, k / 200), w);
    if (d < b.d) b = { d, t: k / 200 };
  }
  const C = cvOf(o.pts, cl),
    [x, y] = bezCut(s, b.t).map(q => ({ ...q, on: true, new: true })),
    A = C.I;
  C.S.splice(s.j, 1, x, y);
  const pts = ptsOf(C),
    B_ = nodesOf(pts);
  eachRef(o.id, q => {
    const j = A.filter(v => v <= q.i).length - 1;
    if (j === s.j && (q.k !== 'v' || q.i !== A[j])) return false;
    q.i = B_[j > s.j ? j + 1 : j] + q.i - A[j];
  });
  o.pts = pts;
  return B_[s.j + 1];
}
// taking a point off a curve joins its two sides, each keeping the handle at its far end
function dropCurvePt(o, i) {
  const cl = closed(o),
    C = cvOf(o.pts, cl),
    n = C.S.length,
    A = C.I,
    j = A.indexOf(i);
  if (j < 0 || A.length <= (cl ? 3 : 2)) return false;
  const y = C.S[j],
    b = cl ? (j + n - 1) % n : j - 1,
    x = C.S[b];
  if (!y) {
    C.end = x.a;
    C.S.pop();
  } else if (!x) C.S.shift();
  else {
    const s = { a: x.a, b: y.b, c1: x.c1, c2: y.c2, on: x.on || y.on, new: true };
    C.S[b] = s;
    C.S.splice(j, 1);
    if (!b && j === n - 1) C.S[0] = s;
  }
  const pts = ptsOf(C),
    B_ = nodesOf(pts);
  eachRef(o.id, q => {
    const k = A.filter(v => v <= q.i).length - 1;
    if (k === j || (k === b && (q.k !== 'v' || q.i !== A[k]))) return false;
    const m = B_[k > j ? k - 1 : k];
    if (m === undefined) return false;
    q.i = m + q.i - A[k];
  });
  o.pts = pts;
  return true;
}
// an edge made straight, or one plain arc
function plainEdge(o, i, k) {
  const C = cvOf(o.pts, closed(o)),
    s = C.S[C.I.filter(x => x <= i).length - 1];
  s.raw = [Math.abs(k) > 1e-4 ? [...s.a, k] : s.a];
  setPath(o, ptsOf(C));
}
// the tightest part of a curve is what decides whether it can be built
const tightest = l =>
  Math.min(
    1e9,
    ...segs(l, false)
      .filter(s => s.k)
      .map(s => arc(s).r)
  );
