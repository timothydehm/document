// The points of a shape: add, remove, round and bend
const isRect = o =>
  closed(o) &&
  o.pts.length === 4 &&
  o.pts.every(
    (p, i) =>
      !p[2] && Math.abs(V.dot(V.unit(V.sub(o.pts[(i + 1) % 4], p)), V.unit(V.sub(o.pts[(i + 3) % 4], p)))) < 0.002
  );
// dimensions stay tied when points come and go
const eachRef = (id, f) =>
  D.items.forEach(o =>
    ['ra', 'rb'].forEach(k => {
      const q = o[k];
      if (q && q.id === id && ['v', 'e', 's'].includes(q.k) && f(q) === false) delete o[k];
    })
  );
function addPt(o, i, t) {
  if (hasCv(o) && spanAt(o, i).cv) return cutCurve(o, i, t);
  const s = segs(o.pts, closed(o))[i],
    w = at(s, t),
    k1 = part(s, 0, t).k,
    k2 = part(s, t, 1).k,
    p = clone(o.pts);
  p[i] = k1 ? [...s.a, k1] : s.a;
  p.splice(i + 1, 0, k2 ? [...w, k2] : w);
  o.pts = p;
  eachRef(o.id, q => {
    if (q.k === 'v') {
      if (q.i > i) q.i++;
    } else if (q.i > i) q.i++;
    else if (q.i === i) {
      if (q.t > t) {
        q.i++;
        q.t = (q.t - t) / (1 - t);
      } else q.t = q.t / t;
    }
  });
  return i + 1;
}
function dropPt(o, i) {
  if (hasCv(o)) return dropCurvePt(o, i);
  const c = closed(o),
    n = o.pts.length;
  if (n <= (c ? 3 : 2)) return false;
  const p = clone(o.pts),
    b = (i + n - 1) % n;
  if (c || i) p[b] = xy(p[b]);
  p.splice(i, 1);
  if (!c) p[p.length - 1] = xy(p[p.length - 1]);
  o.pts = p;
  eachRef(o.id, q => {
    if (q.i === i || (q.k !== 'v' && q.i === b)) return false;
    if (q.i > i) q.i--;
  });
  return true;
}
const outSide = (o, s) =>
  closed(o) && inside(V.add(at({ ...s, k: 0 }, 0.5), V.n(V.unit(V.sub(s.b, s.a))), 0.5), flat(o.pts, true)) ? -1 : 1;
// where an arc reads as deliberate: straight, half a circle, or running smoothly into its neighbor
function bendTo(a, b, k, pts, cl, i) {
  const c = dist(a, b),
    ks = [
      [0, 'straight'],
      [1, 'half circle'],
      [-1, 'half circle']
    ],
    S_ = pts && segs(pts, cl),
    n = S_ && S_.length,
    u = V.sub(b, a);
  if (S_) {
    const P_ = S_[(i + n - 1) % n],
      N_ = S_[(i + 1) % n];
    if ((cl || i) && n > 1) ks.push([Math.tan(ang(tan(P_, 1), u) / 2), 'smooth']);
    if ((cl || i < n - 1) && n > 1) ks.push([Math.tan(ang(u, tan(N_, 0)) / 2), 'smooth']);
  }
  const h = ks
    .filter(x => isFinite(x[0]) && Math.abs(x[0]) < 4)
    .map(x => [((Math.abs(x[0] - k) * c) / 2) * Z, ...x])
    .sort((x, y) => x[0] - y[0])[0];
  return !free_ && !noSnap && h && h[0] < 7 ? [h[1], h[2]] : [Math.max(-4, Math.min(4, k)), ''];
}
// the corner two edges would make without the arc between them
const cornerOf = (p, cl, i) => {
  const S_ = segs(p, cl),
    n = S_.length;
  if (!S_[i] || !S_[i].k || (!cl && (i < 1 || i > n - 2)) || n < 3) return null;
  const a = S_[(i + n - 1) % n],
    b = S_[(i + 1) % n];
  if (a.k || b.k) return null;
  const w = crossAll(a, b)[0];
  return w && param(a, w) >= 1 - 1e-6 && param(b, w) <= 1e-6 ? w : null;
};
let WIRE = false,
  HAIR = 0,
  BOW = null,
  PULL = null, // a handle being pulled out of a new point
  VP = [];
/* picking one point of a shape */
let PT = null;
const ptOn = () => {
  const o = one();
  return PT && o && o.pts && PT.id === o.id && PT.i < o.pts.length && T.k === 'select' ? o : (PT = null);
};
function cutPt() {
  const o = ptOn();
  if (!o) return false;
  const c = closed(o),
    min = c ? 3 : 2;
  if (ptCount(o) <= min) {
    say(c ? 'Minimum 3 points.' : 'Minimum 2 points.');
    PT = null;
    opts();
    over();
    return true;
  }
  const i = PT.i;
  PT = null;
  commit(() => dropPt(o, i));
  opts();
  say('Point deleted.');
  return true;
}

const cornerAt = p => {
  let b = null;
  base()
    .filter(o => o.pts && !held_(o) && (!sel.size || sel.has(o.id)))
    .forEach(o =>
      o.pts.forEach((q, i) => {
        const d = dist(q, p);
        if (!b || d < b.d) b = { o, i, d };
      })
    );
  return b && b.d <= 24 / Z ? b : null;
};

/* a point anywhere along an edge, in the middle of it, or a typed distance from its nearer end */
const ptAim = () => {
  const l = [...here(), ...sites()]
      .filter(o => o.pts && !unseen(o) && !locked(o) && (!sel.size || sel.has(o.id)))
      .map(o => ({ o, n: near(o.pts, RAW, closed(o)) }))
      .sort((a, b) => a.n.d - b.n.d),
    x = l[0];
  if (!x || x.n.d > 18 / Z) return null;
  const L = slen(x.n.s),
    d = x.n.t * L;
  if (!free_ && !noSnap) {
    if (Math.abs(d - L / 2) * Z < 8) return { ...x, mid: 1, n: { ...x.n, t: 0.5, p: at(x.n.s, 0.5) } };
    const g = fine(),
      r = x.n.t < 0.5 ? Math.round(d / g) * g : L - Math.round((L - d) / g) * g;
    if (r > 0 && r < L) x.n = { ...x.n, t: r / L, p: at(x.n.s, r / L) };
  }
  return x;
};
const ptClick = (p, d) => {
  RAW = p;
  const x = ptAim();
  if (!x) return say('Point at an edge.');
  const L = slen(x.n.s);
  let t = x.n.t;
  if (d) {
    if (d >= L) return say('That edge is ' + fmt(L) + ' long.');
    t = t < 0.5 ? d / L : 1 - d / L;
  }
  if (t < 0.001 || t > 0.999) return say('There is a point here already.');
  commit(() => addPt(x.o, x.n.s.i, t));
  say('Point added.');
  over();
};
