// Move, rotate and offset: whatever is selected, or the drawing on the sheet when nothing is
// Issuing keeps a short record of every row and every object. There are no versions to manage: the next issue is compared with the last.

// what is different, said the way you would tell the contractor

// the sheet that goes out carries its own changes: a list by the table and a cloud on the drawing

const whatFor = () => {
    const l = picked().filter(o => !isF(o));
    return !l.length
      ? 'sheet'
      : l.length === 1 && l[0].k === 'site'
        ? D.sites.length > 1
          ? 'site'
          : 'sheet'
        : 'items';
  },
  spinC = l => {
    if (l.length === 1 && l[0].k === 'point') return [l[0].x, l[0].y];
    if (l.length === 1 && l[0].k === 'site') {
      const b = bbox(flat(l[0].pts, true));
      return [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2];
    }
    const b = bbox(l.flatMap(o => corners(bounds(o))));
    return [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2];
  };
const spinP = (c, a) => p => V.add(c, V.rot(V.sub(xy(p), c), rad(a))),
  spinA = (c, a, b) => {
    const g = q => Math.atan2(q[1] - c[1], q[0] - c[0]);
    let d = ((g(b) - g(a)) * 180) / Math.PI;
    d = ((d + 540) % 360) - 180;
    const n = Math.round(d / 15) * 15;
    return Math.abs(d - n) < 3 ? n : Math.round(d * 10) / 10;
  };
// degrees, clockwise on the sheet

function startMove() {
  if (spinFor() === 'photo' && !sel.size) {
    setTool('move', { w: 'photo' });
    return say('Pick base point, then destination.');
  }
  const w = whatFor();
  if (w === 'sheet') return onDetail() ? say('Select a drawing.') : setTool('slide');
  if (w === 'site') return setTool('movepar', { id: one().id });
  setTool('move');
}
function startSpin() {
  const w = spinFor();
  if (w === 'sheet' && onDetail()) return say('Nothing selected.');
  setTool('rotate', { w: spinFor() });
  say('Pick rotation point, or type degrees.');
}
function levelTo(p) {
  const c = base()
    .filter(o => o.pts)
    .map(o => near(o.pts, p, closed(o)))
    .sort((a, b) => a.d - b.d)[0];
  if (!c || c.d > 24 / Z) return say('Pick an edge.');
  const u = tan(c.s, c.t);
  let a = (-Math.atan2(u[1], u[0]) * 180) / Math.PI;
  while (a > 90) a -= 180;
  while (a <= -90) a += 180;
  setLay(l => (l.turn = r2(a)));
  setTool('select');
}
/* rotate: the point it turns around, a point to turn from, then where that should go */
const spinFor = () => whatFor(),
  spinEx = () => snapAt && !['grid'].includes(snapAt),
  turnBy = (c, a, b) => {
    const g = q => Math.atan2(q[1] - c[1], q[0] - c[0]);
    let d = ((g(b) - g(a)) * 180) / Math.PI;
    d = ((d + 540) % 360) - 180;
    return spinEx() ? Math.round(d * 1000) / 1000 : spinA(c, a, b);
  };
function spinAll(a, c) {
  if (!isFinite(a) || !a) return setTool('select');
  const w = T.w || spinFor();
  if (w === 'photo') {
    const o = photoOf(),
      q = c || [o.x + o.w / 2, o.y + o.h / 2],
      p = V.add(q, [1200, 0]);
    setTool('select');
    return alignPhoto([q, p], [q, spinP(q, a)(p)]).catch(e => say('Rotate failed. ' + e.message));
  }
  if (w === 'sheet') {
    setLay(l => {
      const t0 = +l.turn || 0,
        t1 = ((((t0 + a) % 360) + 540) % 360) - 180;
      if (c) {
        l.auto = false;
        l.c = V.sub(c, V.rot(V.sub(c, l.c), -rad(a)));
      }
      l.turn = Math.round(t1 * 1000) / 1000;
    });
    return setTool('select');
  }
  const l = picked(),
    q = c || spinC(l);
  if (w === 'site') parMap(l[0], spinP(q, a), a);
  else
    commit(() => {
      const m = carry(l.filter(o => o.k !== 'site'));
      m.forEach(o => mapItem(o, spinP(q, a), false, a));
      unmove(m);
    });
  setTool('select');
}
function extendAt(o, p) {
  const n = o.pts.length,
    end = dist(p, o.pts[n - 1]) < dist(p, o.pts[0]),
    pts = end ? o.pts : revPath(o.pts),
    S_ = segs(pts),
    s = S_[S_.length - 1];
  if (s.k) return null;
  let best = null;
  base()
    .filter(x => x !== o && x.pts)
    .forEach(x =>
      segs(x.pts, closed(x)).forEach(q =>
        crossAll(s, q).forEach(w => {
          const t = param(s, w),
            v = param(q, w);
          if (t > 1 + 1e-5 && v > -1e-6 && v < 1 + 1e-6 && (!best || t < best.t)) best = { t, w };
        })
      )
    );
  if (!best) return null;
  const r = [...pts.slice(0, -1), best.w];
  return end ? r : revPath(r);
}
const revPath = p =>
  p.map((_, i) => {
    const j = p.length - 1 - i,
      k = j > 0 ? p[j - 1][2] : 0;
    return k ? [p[j][0], p[j][1], -k] : xy(p[j]);
  });
const nearestPath = (p, f = () => true) =>
  [...here().filter(o => o.pts && !held_(o) && f(o))]
    .map(o => ({ o, n: near(o.pts, p, closed(o)) }))
    .sort((a, b) => a.n.d - b.n.d)[0];
function doOffset(p) {
  opt.od = T.d;
  const s = one(),
    c = s && s.pts ? { o: s, n: near(s.pts, p, closed(s)) } : nearestPath(p);
  if (!c) return say('Nothing to offset.');
  const o = c.o,
    side = Math.sign(V.dot(V.sub(p, c.n.p), V.n(tan(c.n.s, c.n.t)))) || 1,
    q = offsetPath(o.pts, closed(o), side * T.d);
  if (!q) return say('Offset too large.');
  const out = closed(o) && !inside(p, flat(o.pts, true));
  commit(() => {
    const t = T.type || (o.type ?? 'paving'),
      kd = ty(t).kind,
      x = put({
        ...clone(o),
        id: D.next++,
        k: kd === 'line' ? 'line' : kd === 'point' ? 'fill' : 'area',
        type: t,
        pts: q,
        in: ph
      });
    delete x.out;
    delete x.from;
    if (kd === 'line') x.closed = closed(o);
    if (x.k === 'area' && o.k === 'area' && t !== o.type) x.key = rank(o) + (out ? -0.01 : 0.01);
    sel = new Set([x.id]);
  });
  say('Offset ' + fmt(T.d) + '.');
}
