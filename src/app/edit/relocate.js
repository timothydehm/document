// Moving existing things on site: each one stays where it was found, and a copy tied to it shows where it goes
const moved = o => !!o && !!o.out && lifted().has(o.id),
  lifted = () => cached('lifted', () => new Set(D.items.filter(o => o.from).map(o => o.from))),
  midOf = l => {
    const b = bbox(l.flatMap(o => (o.pts ? flat(o.pts, closed(o)) : [[o.x, o.y]])));
    return [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2];
  },
  // what is on the pointer: the things as they lie now, or as last arranged
  movingNow = () =>
    T.ids
      .map(byId)
      .filter(Boolean)
      .map(o => moveOf(o) || o);
// it is found on an existing sheet and placed on a proposed one, so the tool goes there by itself
function startRelocate(l) {
  l = l.filter(o => !isG(o) && !o.only);
  const ids = [...new Set(l.map(o => (o.from && byId(o.from) ? o.from : o.id)))];
  if (!ids.length) return say('Nothing here can be moved on site.');
  const plan_ = ty(l[0].type).plan,
    fits = s => s.when === 'after' && (plan_ === 'base' || s.focus.includes(plan_)),
    to = fits(page()) ? null : plans().find(s => fits(s) && s.lay === page().lay) || plans().find(fits);
  if (to) flip(to);
  hov = 0;
  T = { k: 'relocate', ids };
  dr = [];
  sel = new Set();
  opts();
  over();
  panel();
  say('Click where ' + (ids.length > 1 ? 'they go.' : 'it goes.') + ' Esc to cancel.');
}
function relocate(p) {
  const l = movingNow(),
    d = V.sub(p, midOf(l)),
    out = [];
  if (!l.length) return setTool('select');
  commit(() => {
    l.sort((a, b) => rank(a) - rank(b)).forEach(o => {
      if (o.from) return out.push(shiftItem(o, d));
      const n = shiftItem({ ...clone(o), id: D.next++, in: 1, from: o.id }, d);
      delete n.out;
      o.in = 0;
      o.out = 1;
      D.items.push(n);
      out.push(n);
    });
    memo = new Map();
    // set down on top of the ground that is there
    const laid = out.filter(o => o.k === 'area'),
      under = pieces(1)
        .filter(r => !r.ring && !r.band && !laid.includes(r.o))
        .filter(r => laid.some(o => op('ctIntersection', [toC(flat(o.pts, true))], [toC(flat(r.pts, true))]).length)),
      top = Math.max(...under.map(r => r.r));
    laid.forEach(o => {
      if (rank(o) <= top) o.key = top + 0.01;
    });
  });
  setTool('select');
  const seen = page().when === 'after';
  sel = new Set(out.map(o => (seen ? o.id : o.from)));
  over();
  panel();
  say(out.length > 1 ? 'Moved. Now drag or rotate each one.' : 'Moved.');
}
// Pieces that lay together and go together share one arrow: [[from, to], ...]
const moveArrows = l =>
  cached('arrows' + l.map(o => o.id), () => {
    const box = o => bbox(corners(bounds(o))),
      m = l.map(o => ({ a: box(o), b: box(moveOf(o)), o, g: null })),
      near_ = (p, q) => p[0] < q[2] + 72 && q[0] < p[2] + 72 && p[1] < q[3] + 72 && q[1] < p[3] + 72,
      out = [];
    m.forEach(x => {
      if (x.g) return;
      const g = (x.g = [x]);
      out.push(g);
      for (let i = 0; i < g.length; i++)
        m.forEach(y => {
          if (!y.g && near_(g[i].a, y.a) && near_(g[i].b, y.b)) g.push(((y.g = g), y));
        });
    });
    return out.map(g => [midOf(g.map(x => x.o)), midOf(g.map(x => moveOf(x.o)))]);
  });
