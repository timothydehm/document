// Paper sizes, and moving a sheet's drawings from one to another
const PNAME = {
    '11x8.5': 'Letter',
    '8.5x11': 'Letter, upright',
    '17x11': 'Tabloid',
    '11x17': 'Tabloid, upright',
    '24x36': '24 x 36',
    '36x24': '36 x 24'
  },
  paperList = () => Object.keys(PNAME).map(k => [k, PNAME[k]]);
const layWhole = l => layFits(l) || l.par != null;
function fitLay(l, z) {
  const t = rad(l.turn);
  l.scale = z;
  memo = new Map();
  const b = layBox(l);
  l.c = V.rot([(b[0] + b[2]) / 2, (b[1] + b[3]) / 2], -t).map(r2);
  memo = new Map();
}
function onPaperOf(list, fn) {
  const L = [...new Set(list.filter(s => s.kind === 'plan').map(layOf))]
      .filter(l => !l.auto)
      .map(l => {
        const w = winOf(l);
        return { l, whole: layWhole(l), w };
      }),
    old = new Map(list.map(s => [s, on_(s, () => GR().R - GR().x0)]));
  fn();
  memo = new Map();
  L.forEach(({ l, whole, w }) => {
    const Z_ = upTo()
        .filter(x => x[1] >= 48)
        .reverse(),
      n = winOf(l);
    if (whole) {
      const ps = list.filter(p => p.lay === l.id && insOn(p).some(f => !f.hand)),
        go = () =>
          (Z_.find(([, k]) => {
            l.scale = k;
            memo = new Map();
            return layFits(l) && !ps.some(p => insRow(p).over);
          }) || Z_[Z_.length - 1])[1];
      ps.forEach(p => delete p.insAt);
      let z = go();
      if (ps.length) {
        ps.forEach(p => (p.insAt = 'side'));
        const q = go();
        if (q < z) z = q;
        else ps.forEach(p => delete p.insAt);
      }
      fitLay(l, z);
    } else {
      const k = l.scale * Math.max((w[2] - w[0]) / (n[2] - n[0]), (w[3] - w[1]) / (n[3] - n[1]));
      l.scale = (Z_.find(x => x[1] >= k * 0.97) || Z_[Z_.length - 1])[1];
    }
  });
  if (!D.hl)
    list
      .filter(s => s.kind === 'plan')
      .forEach(s =>
        Object.keys(D.labs).forEach(k => {
          if (k.startsWith(s.id + ':') && D.labs[k].dx !== undefined) delete D.labs[k];
        })
      );
  arrange_();
  memo = new Map();
  list.filter(s => s.kind === 'detail').forEach(s => reflow(s, old.get(s)));
}
// drawings, pictures and words set out again to suit the new size
function reflow(s, W0) {
  on_(s, () => {
    const g = GR(),
      W = g.R - g.x0,
      l = onPg(s)
        .map(f => ({ f, b: seeBox(f) }))
        .sort((a, b) => (Math.abs(a.b[1] - b.b[1]) > 0.5 ? a.b[1] - b.b[1] : a.b[0] - b.b[0]))
        .map(x => x.f);
    l.forEach(f => {
      if (f.t === 'pic') {
        const w = r2(
          nearW(Math.min(W, W < W0 && f.w > 2.6 ? Math.max(2.4, f.w > W0 * 0.45 ? W : (f.w * W) / W0) : f.w))
        );
        f.h = r2((f.h * w) / f.w);
        f.w = w;
      } else if (f.t === 'words') f.w = r2(f.w >= W0 * 0.98 ? W : nearW(Math.min(W, f.w)));
      else {
        delete f.hand;
        f.sp = 1;
        for (const [, z] of upTo()
          .reverse()
          .filter(x => x[1] >= f.scale)) {
          f.scale = z;
          memo = new Map();
          if (seeBox(f)[2] <= W + 0.02) break;
        }
      }
    });
    memo = new Map();
    l.forEach(f => {
      delete f.px;
      delete f.py;
    });
    let p = s,
      n = 2;
    l.forEach(f => {
      f.px = 0;
      f.py = 0;
      memo = new Map();
      const b = seeBox(f),
        done = l.slice(0, l.indexOf(f)).filter(x => x.on === p.id);
      f.on = p.id;
      const at_ = openIn(b[2], b[3], p, done);
      if (at_) return putBox(f, ...at_);
      const c = { ...clone(s), id: D.next++, title: s.title.replace(/ \d+$/, '') + ' ' + n++ };
      delete c.cover;
      D.frames.splice(D.frames.indexOf(p) + 1, 0, c);
      p = c;
      f.on = c.id;
      putBox(f, g.x0, g.y0);
    });
    memo = new Map();
  });
}
const openIn = (w, h, s, done) => {
  const g = GR(),
    o = done.map(seeBox);
  for (let y = g.y0; y + h <= g.B + 0.17; y += g.r)
    for (let i = 0; i < 2 * g.n; i++) {
      const x = g.x0 + i * g.h;
      if (x + w > g.R + 0.02) break;
      if (!o.some(q => x < q[0] + q[2] + 0.28 && x + w > q[0] - 0.28 && y < q[1] + q[3] + 0.2 && y + h > q[1] - 0.2))
        return [x, y];
    }
  return null;
};
// a sheet that changes size gets its own layout, so its scale is free to follow
function setPaper(s, v) {
  commit(() => {
    if (s.kind === 'plan' && mates(s).length) {
      const c = { ...clone(layOf(s)), id: D.next++ };
      D.lays.push(c);
      s.lay = c.id;
      memo = new Map();
    }
    onPaperOf([s], () => {
      if (v && v !== D.tb.paper) s.paper = v;
      else delete s.paper;
    });
  });
  jump(ap);
  const l = s.kind === 'plan' && layOf(s);
  say(PNAME[v || D.tb.paper] + (l ? ', at ' + scaleName(l.scale) : '') + '.');
}
// every measurement of a sheet is taken on its own paper
{
  const own =
      (f, k) =>
      (...a) =>
        on_(k(...a), () => f(...a)),
    s0 = s => s,
    fr = f => byId(f.on);
  sameWidth = own(sameWidth, s0);
  lineUpSheet = own(lineUpSheet, s0);
  openSpot = own(openSpot, (w, h, s) => s);
  place = own(place, fr);
  pack = own(pack, s0);
  onSheet = own(onSheet, s0);
  labels = own(labels, set => pg(set));
  colPrims = own(colPrims, s0);
}
