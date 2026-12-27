// Working inside a section, enlargement or detail
const cutBox = (f, s, c) => {
    const d = layersOf(ty(c.type).layers).reduce((a, l) => a + l.d, 0) || 2,
      y = [-s.Pz(c.a + 1), -s.Pz(c.b - 1)];
    return [c.a, Math.min(...y), c.b, Math.max(...y) + d * s.X];
  },
  upBox = (s, u) => [u.s - u.w / 2, -u.g - u.h * (u.look === 'wall' ? s.X : 1), u.s + u.w / 2, -u.g];
function liveAt(p) {
  const f = ds && byId(ds);
  if (!f) return null;
  const tol = (touch ? 12 : 6) / Z;
  if (f.own) return null;
  if (f.t === 'section') {
    const s = section(f),
      low = p[0] >= 0 && p[0] <= s.L && p[1] > -s.Pz(p[0]) + 1 / Z,
      u =
        !low &&
        s.up
          .filter(u => u.o && u.look !== 'run')
          .map(u => ({ u, b: upBox(s, u) }))
          .filter(q => inBox(p, q.b, tol))
          .sort((a, b) => (a.u.d > a.u.w / 4) - (b.u.d > b.u.w / 4) || a.u.w * a.u.h - b.u.w * b.u.h)[0];
    if (u) return { id: u.u.o.id, type: u.u.id, box: u.b, dir: V.unit(V.sub(f.b, f.a)) };
    const c = s.cuts.find(c => p[0] >= c.a && p[0] <= c.b);
    if (!c) return null;
    const y = -s.Pz(p[0]),
      b = cutBox(f, s, c);
    if (p[1] < y - tol || p[1] > Math.max(b[3], y + tol * 2)) return null;
    const m = at({ a: f.a, b: f.b, k: 0 }, p[0] / s.L),
      r = inPar(null, () => resolve(phOf(f.set)).find(r => inRings(m, r.ps)));
    return { id: r && r.o && !r.ring && !r.band ? r.o.id : 0, type: c.type, cut: 1, box: b };
  }
  if (f.t === 'view') {
    const P = pg(f.set),
      o = inPar(null, () =>
        pickIn(
          real(phOf(f.set)).filter(o => !hidden(o, f.hide) && o.k !== 'area' && !isG(o) && shownOn(o, P)),
          p,
          tol
        )
      );
    return o ? { id: o.id, type: o.type, free: 1 } : null;
  }
  return null;
}
// the same thing again after something changed
function lvOn() {
  if (!LV) return null;
  if (!ds || sel.size || lk || LV.in !== ds || (LV.id && !byId(LV.id))) return (LV = null);
  const f = byId(ds);
  if (f.t !== 'section') return LV;
  const s = section(f),
    x = (LV.box[0] + LV.box[2]) / 2;
  if (LV.cut) {
    const c = s.cuts
      .filter(c => c.type === LV.type)
      .sort((a, b) => Math.abs((a.a + a.b) / 2 - x) - Math.abs((b.a + b.b) / 2 - x))[0];
    if (!c) return (LV = null);
    LV.box = cutBox(f, s, c);
  } else {
    const u = s.up
      .filter(u => u.o && u.o.id === LV.id && u.look !== 'run')
      .sort((a, b) => Math.abs(a.s - x) - Math.abs(b.s - x))[0];
    if (!u) return (LV = null);
    LV.box = upBox(s, u);
  }
  return LV;
}
const setLive = v => {
  LV = v && { ...v, in: ds };
  if (v) {
    sel.clear();
    lk = null;
  }
  over();
  panel();
};
const liveSvg = (v, w, op) => {
  if (!v) return '';
  const o = v.free && byId(v.id);
  return (
    `<g opacity="${op}">` +
    (o
      ? svg(
          itemPrims({ ...o, quiet: 1, tr: AS.t }, siteA(), RED).filter(p => p.k !== 'poly' && p.k !== 'hatch'),
          S,
          Z,
          false,
          RED,
          0.4
        )
      : v.box
        ? `<path d="M${corners(v.box).map(S).join('L')}Z" fill="${RED}" fill-opacity=".05" stroke="${RED}" stroke-width="${w}"/>`
        : '') +
    '</g>'
  );
};

/* working inside a drawing */
const drawingsOn = s => D.frames.filter(f => f.on === s.id && isD(f));
function goIn(f) {
  T = { k: 'select' };
  dr = [];
  if (f.on !== ap) flip(byId(f.on));
  goto(page(), f);
  LV = LH = null;
  hov = 0;
  opts();
  render();
  panel();
  if (phone()) jump(f.id);
  say(
    f.key
      ? 'From the list. Drag a piece to edit it by hand.'
      : f.t === 'draw'
        ? 'Editing drawing.'
        : 'Editing live drawing.'
  );
}
function goOut() {
  const f = byId(ds);
  LV = LH = null;
  T = { k: 'select' };
  dr = [];
  goto(page());
  if (f) sel = new Set([f.id]);
  opts();
  render();
  panel();
  $('#hint').classList.remove('on');
}
