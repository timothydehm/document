// What a tool is about to do, shown before the click
const SZ = () => (opt.w ? { w: opt.w } : {});
let GH = {};
const ghost_ = l =>
  l
    .map(o =>
      svg(
        itemPrims({ ...o, quiet: 1, tr: AS.t }, siteA(), RED).filter(p => p.k !== 'poly' && p.k !== 'hatch'),
        S,
        Z,
        false,
        RED,
        0.2
      )
    )
    .join('');
function ghosts() {
  const k = T.k,
    c = xy(cur),
    l = picked().filter(o => !isF(o) && o.k !== 'site');
  if (k === 'draw' && !T.par && kindNow() === 'point')
    return onDetail() && !ds
      ? []
      : [{ id: -9, k: 'point', type: opt.type, x: c[0], y: c[1], in: 1, ...SZ(), ...(ds ? { only: ds } : {}) }];
  if (k === 'offset') {
    const s = one(),
      n = s && s.pts ? { o: s, n: near(s.pts, c, closed(s)) } : nearestPath(c);
    if (!n || !(T.d > 0)) return [];
    const d = Math.sign(V.dot(V.sub(c, n.n.p), V.n(tan(n.n.s, n.n.t)))) || 1,
      q = offsetPath(n.o.pts, closed(n.o), d * T.d);
    return q ? [{ ...n.o, pts: q }] : [];
  }
  if (!l.length || l.length > 300) return [];
  if (k === 'array' && T.n * l.length <= 300) {
    const u = arrayDir(l, c),
      out = [];
    for (let j = 1; j < T.n; j++)
      l.forEach(o =>
        out.push(
          shiftItem(
            clone(o),
            u.map(x => x * T.d * j)
          )
        )
      );
    return out;
  }
  if (k === 'mirror' && dr.length) {
    const a = xy(dr[0]);
    if (dist(a, c) < 1e-3) return [];
    const f = flipOver(a, c);
    return l.map(o => mapItem(clone(o), f, true));
  }
  return [];
}
const flipOver = (a, c) => {
  const u = V.unit(V.sub(c, a));
  return q => {
    const v = V.sub(q, a),
      t = V.dot(v, u);
    return V.add(
      a,
      V.sub(
        u.map(z => z * 2 * t),
        v
      )
    );
  };
};
const arrayDir = (l, p) => {
  const b = bbox(l.flatMap(o => corners(bounds(o)))),
    v = AS.R(V.unit(V.sub(p, [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]))),
    i = Math.abs(v[0]) > Math.abs(v[1]) ? 0 : 1;
  return Math.abs(v[1 - i]) < 0.27 ? AS.I(i ? [0, Math.sign(v[1])] : [Math.sign(v[0]), 0]) : AS.I(v);
};
// moving and copying slide one finished outline, so it keeps up however much is selected
function ghostTool() {
  if (T.k === 'label') return labClick(null);
  if (T.k === 'fall') {
    if (!dr.length) return '';
    const a = S(xy(dr[0])),
      b = S(cur);
    return `<path d="M${a}L${b}" fill="none" stroke="${RED}" stroke-width="2"/><circle cx="${b[0]}" cy="${b[1]}" r="4" fill="${RED}"/>`;
  }
  if (T.k === 'rotate') {
    if (!dr.length) return '';
    if (dr.length < 2) {
      const q = S(xy(dr[0])),
        e = S(cur);
      return `<circle cx="${q[0]}" cy="${q[1]}" r="4" fill="${RED}"/><path d="M${q}L${e}" fill="none" stroke="${RED}" stroke-dasharray="4 3"/>`;
    }
    const w_ = T.w || whatFor(),
      ph_ = w_ === 'photo' && photoOf(),
      ol = (p, i) => ({ id: -9e6 - i, k: 'line', type: 'sketch', pts: p, closed: true, in: 1 }),
      l = picked().filter(o => !isF(o)),
      c = xy(dr[0]),
      a = turnBy(c, xy(dr[1]), xy(cur)),
      x = ph_
        ? [ol(corners([ph_.x, ph_.y, ph_.x + ph_.w, ph_.y + ph_.h]), 0)]
        : w_ === 'sheet'
          ? D.sites.map((s, i) => ol(s.pts, i))
          : l[0].k === 'site'
            ? [
                { k: 'line', type: 'sketch', pts: l[0].pts, closed: true },
                ...D.items.filter(o => !o.only && parOf(o) === l[0].id)
              ]
            : l,
      q = S(c),
      e = S(cur),
      g = S(xy(dr[1]));
    return `<g opacity=".7">${ghost_(
      x
        .slice(0, 300)
        .map(o => mapItem(clone(o), spinP(c, a), false, a) || o)
        .map((o, i) => o)
    )}</g><path d="M${g}L${q}L${e}" fill="none" stroke="${RED}" stroke-dasharray="4 3"/><text x="${e[0] + 12}" y="${e[1] - 10}" font-size="13" fill="${RED}" stroke="#fff" stroke-width="3" paint-order="stroke">${Math.round(Math.abs(a) * 10) / 10}°${a ? (a < 0 ? ' left' : ' right') : ''}</text>`;
  }
  if (['move', 'copy', 'movepar'].includes(T.k)) {
    if (!dr.length) return '';
    const x = T.k === 'movepar' && byId(T.id),
      l = x
        ? [
            { k: 'line', type: 'sketch', pts: x.pts, closed: true },
            ...D.items.filter(o => !o.only && parOf(o) === x.id)
          ]
        : picked().filter(o => !isF(o) && o.k !== 'site'),
      key = [...sel, T.id, Z, off, ap, ds, edits].join();
    if (GH.key !== key) GH = { key, s: ghost_(l) };
    const a = S(xy(dr[0])),
      b = S(cur);
    return `<g opacity=".75" transform="translate(${r1(b[0] - a[0])} ${r1(b[1] - a[1])})">${GH.s}</g>`;
  }
  if (T.k === 'relocate') {
    const key = ['rl', ...T.ids, Z, off, ap, edits].join();
    if (GH.key !== key) GH = { key, s: ghost_(movingNow()) };
    const a = S(midOf(movingNow())),
      b = S(cur);
    return `<g opacity=".75" transform="translate(${r1(b[0] - a[0])} ${r1(b[1] - a[1])})">${GH.s}</g>`;
  }
  const l = ghosts();
  return l.length ? `<g opacity=".6">${ghost_(l)}</g>` : '';
}
