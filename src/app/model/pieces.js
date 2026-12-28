// Ground: each piece keeps what nothing above it has taken
const CL = ClipperLib,
  K = 100,
  toC = p => {
    const q = p.map(a => ({ X: Math.round(a[0] * K), Y: Math.round(a[1] * K) }));
    if (CL.Clipper.Area(q) < 0) q.reverse();
    return q;
  },
  frC = p => p.map(a => [a.X / K, a.Y / K]),
  // a shape with its holes still holes, whichever way they were drawn
  solidC = R =>
    CL.Clipper.SimplifyPolygons(
      R.map(r => r.map(a => ({ X: Math.round(a[0] * K), Y: Math.round(a[1] * K) }))),
      0
    );
function op(kind, a, b) {
  const c = new CL.Clipper(),
    out = [];
  c.AddPaths(a, 0, true);
  if (b.length) c.AddPaths(b, 1, true);
  c.Execute(CL.ClipType[kind], out, 1, 1);
  return out;
}
const sf = ps => Math.abs(ps.reduce((s, p) => s + CL.Clipper.Area(p), 0)) / K / K / 144,
  grown = (ps, d) => {
    const c = new CL.ClipperOffset(2, 25),
      out = [];
    c.AddPaths(ps, CL.JoinType.jtMiter, CL.EndType.etClosedPolygon);
    c.Execute(out, d * K);
    return out;
  };
const rank = o => o.key ?? ty(o.type).order,
  ringOf = o => o.ring ?? (!o.in && isPlant(o) ? 0 : ty(o.type).mulch_ring_ft);
const isFoot = o => o.k === 'area' && ty(o.type).look === 'footprint';
// a line given a width, half to each side
const thicken = (o, half) => {
    const c = new CL.ClipperOffset(4, 25),
      out = [];
    c.AddPath(
      flat(o.pts, o.closed).map(a => ({ X: Math.round(a[0] * K), Y: Math.round(a[1] * K) })),
      CL.JoinType.jtMiter,
      o.closed ? CL.EndType.etClosedLine : CL.EndType.etOpenButt
    );
    c.Execute(out, half * K);
    return out;
  },
  bandC = o => cached('bd' + o.id, () => thicken(o, wide(o) * 6)),
  isBand = o => o.k === 'line' && o.type !== undefined && !isG(o) && wide(o) > 0;
// posts at every corner, then evenly between, never farther apart than the type says
const posts = o =>
  cached('ps' + o.id, () => {
    const g = (ty(o.type).spacing_ft || 8) * 12,
      out = [];
    segs(o.pts, o.closed).forEach((s, i, l) => {
      const n = Math.max(1, Math.ceil(slen(s) / g - 0.01));
      for (let k = 0; k < n; k++) out.push([at(s, k / n), tan(s, k / n)]);
      if (!o.closed && i === l.length - 1) out.push([s.b, tan(s, 1)]);
    });
    return out;
  });
const pieces = p =>
  [
    ...real(p)
      .filter(o => o.k === 'area' && !isFoot(o) && !isG(o))
      .map(o => ({ o, type: o.type, pts: o.pts, r: rank(o) })),
    ...real(p)
      .filter(o => o.k === 'point' && ringOf(o) > 0)
      .map(o => ({ o, type: 'mulch', pts: circlePts([o.x, o.y], ringOf(o) * 6), r: 5, ring: 1 })),
    ...real(p)
      .filter(isBand)
      .map(o => ({ o, type: o.type, pts: o.pts, r: 5.5, band: 1 }))
  ]
    .map((x, i) => [x, i])
    .sort((a, b) => a[0].r - b[0].r || a[1] - b[1])
    .map(x => x[0]);
const pbbs = new WeakMap(),
  pbb = p => {
    let b = pbbs.get(p);
    if (!b) {
      b = [1 / 0, 1 / 0, -1 / 0, -1 / 0];
      p.forEach(q => {
        if (q.X < b[0]) b[0] = q.X;
        if (q.Y < b[1]) b[1] = q.Y;
        if (q.X > b[2]) b[2] = q.X;
        if (q.Y > b[3]) b[3] = q.Y;
      });
      pbbs.set(p, b);
    }
    return b;
  },
  boxP = ps =>
    ps
      .map(pbb)
      .reduce((a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])]),
  meet = (a, b, m) => a[0] <= b[2] + m && a[2] >= b[0] - m && a[1] <= b[3] + m && a[3] >= b[1] - m;
// seen: leaves out what is hidden on the screen, so what is under it shows
const resolve = (p = ph, seen = false) =>
  cached('g' + p + (seen && D.eye ? (PAPER_ ? '' : 'e') : ''), () => {
    const site = siteP(),
      up = [],
      out = [];
    for (const x of pieces(p).reverse()) {
      if (seen && eyeOff(x.o)) continue;
      const me = op('ctIntersection', x.band ? bandC(x.o) : [toC(flat(x.pts, true))], site);
      if (!me.length) {
        out.push({ ...x, ps: [] });
        continue;
      }
      const b = boxP(me),
        over_ = up.filter(u => meet(u.b, b, 2)).flatMap(u => u.me);
      out.push({ ...x, ps: over_.length ? op('ctDifference', me, over_) : me, whole: !over_.length });
      up.push({ me, b });
    }
    out.push({
      o: null,
      type: D.base,
      ps: op(
        'ctDifference',
        site,
        up.flatMap(u => u.me)
      )
    });
    return out.reverse();
  });
// what is drawn past the property line. It is not built and not counted, but it is there
const beyond = p =>
  cached('by' + p, () => {
    const lots = inPar(null, siteP);
    return real(p)
      .filter(o => o.k === 'area' && o.type !== undefined && !isG(o) && !isFoot(o))
      .map(o => ({ o, type: o.type, pts: o.pts, ps: op('ctDifference', [toC(flat(o.pts, true))], lots) }))
      .filter(r => sf(r.ps) > 0.5);
  });
const changes = p =>
  cached('c' + p, () => {
    if (p < 1) return [];
    const m = {};
    for (const x of resolve(p))
      for (const y of resolve(p - 1)) {
        if (x.type === y.type || !x.ps.length || !y.ps.length || !meet(boxP(x.ps), boxP(y.ps), 0)) continue;
        const ps = op('ctIntersection', x.ps, y.ps),
          q = sf(ps);
        if (q < 0.05) continue;
        // placed: something moved here from elsewhere on site. lifted: something that was here and goes elsewhere
        const placed = !x.ring && !!x.o && !!x.o.from,
          lifted = !y.ring && moved(y.o),
          k = y.type + '>' + x.type + placed + lifted;
        (m[k] = m[k] || { from: y.type, to: x.type, placed, lifted, q: 0, ps: [] }).q += q;
        m[k].ps.push(...ps);
      }
    return Object.values(m).sort((a, b) => b.q - a.q);
  });
const inRings = (q, ps) => {
  let c = false;
  ps.forEach(p => {
    if (p.length > 12) {
      const b = pbb(p);
      if (q[0] * K < b[0] || q[0] * K > b[2] || q[1] * K < b[1] || q[1] * K > b[3]) return;
    }
    for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
      const a = p[i],
        b = p[j],
        X = q[0] * K,
        Y = q[1] * K;
      if (a.Y > Y !== b.Y > Y && X < ((b.X - a.X) * (Y - a.Y)) / (b.Y - a.Y) + a.X) c = !c;
    }
  });
  return c;
};
// An edge belongs to the piece that drew it. Lawn and beds run together where two of the same meet; anything built keeps its edge
// joined: leave out the edge between two of the same, whatever they are
function edges(r, all, joined) {
  if (!r.ps.length) return [];
  const bx = boxP(r.ps),
    keeps = !joined && hardT(ty(r.type)),
    alike = all.filter(x => x !== r && x.type === r.type && x.ps.length && meet(boxP(x.ps), bx, 40));
  if (r.whole && !alike.length && clearOfSite(r, bx)) {
    const p = frC(r.ps[0]);
    return [[...p, p[0]]];
  }
  const on = (m, q) => q.some((c, j) => segD(m, c, q[(j + 1) % q.length]) < 0.07),
    mine = flat(r.pts, true),
    site = sites().map(s => flat(s.pts, true)),
    // where two that keep their edges follow one line, the one on top draws it
    above = keeps ? alike.filter(x => all.indexOf(x) > all.indexOf(r)).map(x => flat(x.pts, true)) : [],
    into = keeps ? [] : alike.map(x => x.ps),
    turns = alike.flatMap(x => x.ps.flatMap(frC)),
    drawn = (m, n) =>
      on(m, mine) &&
      ![...site, ...above].some(q => on(m, q)) &&
      !into.some(ps => inRings(V.add(m, n, 0.3), ps) || inRings(V.add(m, n, -0.3), ps)),
    out = [];
  r.ps.map(frC).forEach(p => {
    let run = null;
    p.forEach((a, i) => {
      const b = p[(i + 1) % p.length],
        u = V.unit(V.sub(b, a)),
        L = dist(a, b),
        // a neighbor may follow only part of this side
        stops = turns
          .filter(c => segD(c, a, b) < 0.07)
          .map(c => V.dot(V.sub(c, a), u))
          .filter(d => d > 0.1 && d < L - 0.1)
          .sort((x, y) => x - y)
          .map(d => V.add(a, u, d));
      let from = a;
      [...stops, b].forEach(to => {
        if (!drawn(V.add(from, V.sub(to, from), 0.5), V.n(u))) run = null;
        else if (run) run.push(to);
        else out.push((run = [from, to]));
        from = to;
      });
    });
  });
  return out;
}
// one piece, well inside its site: nothing to compare its edge with
const clearOfSite = (r, bx) =>
  bx[0] > boxP(siteP())[0] + 2 &&
  r.ps.length === 1 &&
  sites().some(s => {
    const l = flat(s.pts, true),
      p = frC(r.ps[0]);
    return p.every(q => inside(q, l)) && near(s.pts, p[0], true).d > (bx[2] - bx[0] + bx[3] - bx[1]) / K;
  });
const segD = (p, a, b) => {
  const dx = b[0] - a[0],
    dy = b[1] - a[1],
    t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dy * t);
};
