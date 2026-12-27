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
// set down on top of the ground that is there
function layOnTop(laid) {
  laid = laid.filter(o => o.k === 'area');
  if (!laid.length) return;
  memo = new Map();
  const under = pieces(1)
      .filter(r => !r.ring && !r.band && !laid.includes(r.o))
      .filter(r => laid.some(o => op('ctIntersection', [toC(flat(o.pts, true))], [toC(flat(r.pts, true))]).length)),
    top = Math.max(...under.map(r => r.r));
  laid.forEach(o => {
    if (rank(o) <= top) o.key = top + 0.01;
  });
}
// Moving something that is there already, on a proposed plan, is moving it on site: it stays where it was found and a copy goes. Buildings and lot lines are only being corrected
const carries = o =>
  ph === 1 &&
  !ds &&
  o.type !== undefined &&
  !o.in &&
  !o.only &&
  !o.out &&
  !isG(o) &&
  ty(o.type).plan !== 'base' &&
  ty(o.type).look !== 'building';
function carry(l) {
  if (!l.some(carries)) return l;
  const gone = [],
    out = l.map(o => {
      if (!carries(o)) return o;
      const n = { ...clone(o), id: D.next++, in: 1, from: o.id };
      o.out = 1;
      D.items.push(n);
      gone.push(n);
      if (sel.delete(o.id)) sel.add(n.id);
      return n;
    });
  layOnTop(gone);
  memo = new Map();
  if (plans().some(p => p.when === 'remove')) say('Moved on site. The demolition plan shows where it was.');
  return out;
}
// put back where it was found, it was never moved
function unmove(l) {
  l.forEach(o => {
    const q = o.from && byId(o.from),
      at = x => (x.pts || [[x.x, x.y]]).map(xy);
    if (!q || (o.rot || 0) !== (q.rot || 0) || at(o).length !== at(q).length) return;
    if (at(o).some((p, i) => dist(p, at(q)[i]) > 0.4)) return;
    delete q.out;
    D.items = D.items.filter(x => x !== o);
    if (sel.delete(o.id)) sel.add(q.id);
  });
  memo = new Map();
}
// clicking a thing on the demolition plan marks it to come out. Clicking it again keeps it
const canGo = o => o && o.type !== undefined && !o.in && !o.only && !isG(o) && ty(o.type).plan !== 'base',
  onDemo = () => !ds && !onDetail() && !REFV && page().when === 'remove';
function markGone(l) {
  l = l.filter(canGo);
  const mv = l.filter(moveOf),
    q = l.filter(o => !moveOf(o));
  if (!q.length) {
    if (mv.length) say('That one is moved on a proposed plan. Move it back there, or delete it there.');
    return;
  }
  const keep = q.every(o => o.out === 1);
  commit(() =>
    q.forEach(o => {
      if (keep) delete o.out;
      else o.out = 1;
    })
  );
  const n = q.length > 1 ? q.length + ' things' : ty(q[0].type).name;
  say(n + (keep ? (q.length > 1 ? ' stay.' : ' stays.') : q.length > 1 ? ' come out.' : ' comes out.'));
}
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
    layOnTop(out);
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
