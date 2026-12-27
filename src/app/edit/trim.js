// Trim, extend and fillet
function trimAt(o, p, oth) {
  const S_ = segs(o.pts, o.closed),
    n = near(o.pts, p, o.closed),
    u = n.s.i + n.t,
    cuts = [];
  S_.forEach(s => {
    oth.forEach(x =>
      segs(x.pts, closed(x)).forEach(q =>
        cross(s, q).forEach(w => cuts.push(s.i + Math.max(0, Math.min(1, param(s, w)))))
      )
    );
    S_.forEach(q => {
      if (Math.abs(q.i - s.i) > 1 && !(o.closed && Math.abs(q.i - s.i) === S_.length - 1))
        cross(s, q).forEach(w => cuts.push(s.i + Math.max(0, Math.min(1, param(s, w)))));
    });
  });
  cuts.sort((a, b) => a - b);
  const N = S_.length,
    lo = cuts.filter(c => c < u - 1e-4).pop(),
    hi = cuts.find(c => c > u + 1e-4),
    take = (a, b) => {
      const l = [];
      for (let i = Math.floor(a); i < b - 1e-6; i++) {
        const t0 = Math.max(0, a - i),
          t1 = Math.min(1, b - i);
        if (t1 - t0 > 1e-5) l.push(part(S_[i % N], t0, t1));
      }
      return l.length ? rejoin(l, false) : null;
    };
  if (lo === undefined && hi === undefined) return null;
  if (o.closed) {
    if (cuts.length < 2) return null;
    const g0 = lo ?? cuts[cuts.length - 1] - N,
      g1 = hi ?? cuts[0] + N,
      gn = take(g0 < 0 ? g0 + N : g0, g0 < 0 ? g1 + N : g1);
    const a = hi ?? cuts[0] + N,
      b = lo ?? cuts[cuts.length - 1] - N;
    return {
      keep: [
        take(a >= N ? a - N : a, (b < 0 ? b + N : b) + ((a >= N ? a - N : a) >= (b < 0 ? b + N : b) ? N : 0))
      ].filter(Boolean),
      gone: gn
    };
  }
  return {
    keep: [lo !== undefined ? take(0, lo) : null, hi !== undefined ? take(hi, N) : null].filter(Boolean),
    gone: take(lo ?? 0, hi ?? N)
  };
}
const stripe = o => {
    const c = new CL.ClipperOffset(2, 25),
      out = [];
    c.AddPath(
      flat(o.pts, closed(o)).map(a => ({ X: Math.round(a[0] * K), Y: Math.round(a[1] * K) })),
      CL.JoinType.jtMiter,
      closed(o) ? CL.EndType.etClosedLine : CL.EndType.etOpenButt
    );
    c.Execute(out, 0.015 * K);
    return out;
  },
  neat = r => {
    let p = r;
    for (let go = true; go && p.length > 3;) {
      go = false;
      p = p.filter((b, i) => {
        if (go) return true;
        const a = p[(i + p.length - 1) % p.length],
          c = p[(i + 1) % p.length],
          L = dist(a, c) || 1,
          d = Math.abs(V.x(V.sub(c, a), V.sub(b, a))) / L;
        if ((d < 0.03 && V.dot(V.sub(b, a), V.sub(c, b)) >= 0) || dist(a, b) < 0.03) {
          go = true;
          return false;
        }
        return true;
      });
    }
    return p.map(q => q.map(n => Math.round(n * 50) / 50));
  };
const cutters = o => {
  const c = T.cut;
  return base().filter(x => x !== o && x.pts && (c === 'all' || c.has(x.id)));
};
function trimAim(p) {
  if (!T.cut) return null;
  const near_ = here()
    .filter(
      o => o.pts && o.k === 'line' && !isG(o) && !unseen(o) && !locked(o) && !(T.cut !== 'all' && T.cut.has(o.id))
    )
    .map(o => ({ o, n: near(o.pts, p, closed(o)) }))
    .filter(x => x.n.d < Math.max(14 / Z, isBand(x.o) ? wide(x.o) * 6 : 0))
    .sort((a, b) => a.n.d - b.n.d);
  for (const { o } of near_) {
    const r = trimAt(o, p, cutters(o));
    if (r) return { o, keep: r.keep, gone: r.gone };
  }
  const ar = here()
    .filter(
      o =>
        o.k === 'area' &&
        !isG(o) &&
        !unseen(o) &&
        !locked(o) &&
        !(T.cut !== 'all' && T.cut.has(o.id)) &&
        inside(p, flat(o.pts, true))
    )
    .sort((a, b) => rank(b) - rank(a));
  for (const o of ar) {
    let ps = [toC(flat(o.pts, true))];
    const n0 = ps;
    cutters(o).forEach(x => {
      const s = stripe(x);
      if (op('ctIntersection', ps, s).length) ps = op('ctDifference', ps, s);
    });
    if (ps === n0 || ps.filter(q => CL.Clipper.Orientation(q)).length < 2) continue;
    const outer = ps.filter(q => CL.Clipper.Orientation(q)),
      hit = outer
        .filter(q => inR(p, [frC(q)]))
        .sort((a, b) => Math.abs(CL.Clipper.Area(a)) - Math.abs(CL.Clipper.Area(b)))[0];
    if (!hit) continue;
    const rest = op('ctDifference', n0, grown([hit], 0.02)).filter(q => Math.abs(CL.Clipper.Area(q)) / K / K > 4),
      hole = rest.some(q => !CL.Clipper.Orientation(q));
    return {
      o,
      area: 1,
      hole,
      keep: rest.filter(q => CL.Clipper.Orientation(q)).map(q => neat(frC(q))),
      gone: frC(hit)
    };
  }
  return null;
}
function trimClick(p) {
  if (!T.cut) {
    const c = [...here(), ...sites()]
        .filter(o => o.pts && !isG(o) && !unseen(o))
        .map(o => ({ o, n: near(o.pts, p, closed(o)) }))
        .sort((a, b) => a.n.d - b.n.d)[0],
      w = c && c.n.d < 14 / Z ? c.o : pick(p);
    if (!w || !w.pts) return say('Pick cutting edge, or Enter for all.');
    T.cut = new Set([w.id]);
    opts();
    over();
    return say('Pick parts to trim. Enter to finish.');
  }
  const c = nearestPath(p),
    x = trimAim(p);
  if (!x) {
    if (T.cut !== 'all' && c && c.n.d < 10 / Z && T.cut.size && !T.cut.has(c.o.id)) return say('No intersection.');
    return say('No intersection.');
  }
  if (x.hole) return say('Cannot trim a hole.');
  commit(() => {
    const i = D.items.indexOf(x.o),
      k = clone(x.o);
    untie(x.o.id);
    if (!x.keep.length) {
      D.items.splice(i, 1);
      return;
    }
    x.keep.forEach((q, n) => {
      const o = n ? { ...clone(k), id: D.next++ } : x.o;
      o.pts = q;
      if (k.k === 'line' && !x.shut) delete o.closed;
      if (n) {
        delete o.ks;
        delete o.say;
        D.items.splice(i + n, 0, o);
      }
    });
  });
  cur = p;
  over();
}
