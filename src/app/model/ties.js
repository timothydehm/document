// Dimensions and notes that hold on to the shape they were placed on
// where a dimension is tied: a corner, a spot along an edge, or a center
function refPt(q, old) {
  const o = q && byId(q.id);
  if (!o) return old;
  if (q.k === 'c') return o.x !== undefined ? [o.x, o.y] : old;
  if (q.k === 'b') return blockPts(o)[q.i] || old;
  if (!o.pts) return old;
  if (q.k === 'f') {
    const b = bandsOf(o).find(z => z.i === q.i);
    return b && b.ln.length > 1 ? lineAt(b.ln, q.t) : old;
  }
  if (q.k === 'v') return o.pts[q.i] ? xy(o.pts[q.i]) : old;
  const s = (q.k === 's' ? faces(o, q.side) : segs(o.pts, closed(o))).find(s => s.i === q.i);
  return s ? at(s, q.t) : old;
}
const faces = (o, side) => {
  const p = isBand(o) && offsetPath(o.pts, o.closed, side * wide(o) * 6);
  return p ? segs(p, o.closed) : [];
};
const dimEnds = o => (o.rad ? [refPt(o.ra, o.a), refPt(o.ra, o.a)] : [refPt(o.ra, o.a), refPt(o.rb, o.b)]),
  dimAxis = (ax, a, b) => {
    const u =
      ax === 'h'
        ? [1, 0]
        : ax === 'v'
          ? [0, 1]
          : typeof ax === 'number'
            ? [Math.cos(rad(ax)), Math.sin(rad(ax))]
            : V.unit(V.sub(b, a));
    return [u, ax === 'v' ? [1, 0] : V.n(u)];
  },
  dimGeo = o => {
    const [a, b] = dimEnds(o),
      [u, n] = dimAxis(o.ax, a, b),
      d = V.dot(V.sub(b, a), u),
      p = V.add(a, n, o.off);
    return { a, b, u, n, d, L: Math.abs(d), p, q: V.add(p, u, d) };
  },
  radOf = o => {
    const x = o.ra && byId(o.ra.id),
      s = x && x.pts && segs(x.pts, closed(x)).find(s => s.i === o.ra.i);
    return s && s.k ? { s, r: arc(s).r } : null;
  },
  untie = (id, i) =>
    D.items.forEach(o =>
      ['ra', 'rb'].forEach(k => {
        const q = o[k];
        if (q && q.id === id) {
          if (i === undefined) delete o[k];
          else if (q.k !== 'f' && q.i > i) q.i++;
        }
      })
    );
function tidy() {
  D.items.forEach(o => {
    if (!o.only || !isFig(o)) return;
    const f = D.frames.find(f => f.id === o.only);
    if (f && f.t === 'section') {
      const s = section(f);
      o.y = r2(-s.Pz(Math.max(0, Math.min(s.L, o.x))));
    }
  });
  D.lays.forEach(l => {
    if (l.par != null && !D.sites.some(s => s.id === l.par)) {
      delete l.par;
      l.auto = true;
      l.turn = 0;
    }
  });
  D.items.forEach(o => {
    if (o.k !== 'dim') return;
    [o.a, o.b] = dimEnds(o).map(xy);
    ['ra', 'rb'].forEach(k => {
      if (o[k] && !byId(o[k].id)) delete o[k];
    });
  });
  D.items.forEach(o => {
    if (o.from && !byId(o.from)) delete o.from;
  });
}
const moveOf = o => D.items.find(x => x.from === o.id);
