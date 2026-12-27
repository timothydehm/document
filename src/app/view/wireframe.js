// Wireframe: every line a hair wide, in the color of what it is
const WCOL = [
    '#0b7a75',
    '#7a3fc0',
    '#b8660a',
    '#1f5fd0',
    '#4c8c12',
    '#b01e8a',
    '#8a5a2b',
    '#0a88b8',
    '#6b7a00',
    '#5548d8',
    '#2f8f55',
    '#9a4a6a'
  ],
  wireObs = s => inPar(scope(s), () => real()).filter(o => !unseen(o) && onPage(o) && o.type !== undefined);
const wireCol = id => {
  const m = cached('wcol', () => {
      const m = new Map();
      D.items.forEach(o => {
        if (o.type !== undefined && !m.has(o.type)) m.set(o.type, m.size);
      });
      return m;
    }),
    n = m.get(id) || 0;
  return n < WCOL.length ? WCOL[n] : `hsl(${Math.round(40 + ((n * 137.5) % 290))} 70% 34%)`;
};
// ends that come close to something and stop short of it
const wireGaps = (l, key) =>
  cached('wg' + key, () => {
    const lim = ds ? 0.3 : 4,
      out = [],
      P = l.filter(o => o.pts);
    P.forEach(o => {
      if (o.k !== 'line' || o.closed) return;
      [o.pts[0], o.pts[o.pts.length - 1]].forEach((e, i) => {
        let m = 1 / 0;
        const see = s => {
          const t = Math.max(0, Math.min(1, param(s, e)));
          m = Math.min(m, dist(at(s, t), e));
        };
        P.forEach(x => {
          if (x !== o) edgesOf(x).forEach(see);
        });
        if (o.pts.length > 2) m = Math.min(m, dist(e, xy(o.pts[i ? 0 : o.pts.length - 1])));
        if (m > 0.03 && m < lim) out.push(xy(e));
      });
    });
    return out;
  });
const wireObj = (l, Tf, z) => {
  let h = '';
  l.forEach(o => {
    const c = wireCol(o.type);
    if (o.pts) {
      const d = o.out != null ? ' stroke-dasharray="5 3"' : '',
        ln = (p, cl, w, x = '') =>
          `<path d="${dOf(p, cl, Tf, z, r2)}" fill="none" stroke="${c}" stroke-width="${w}"${d}${x}/>`;
      h += ln(o.pts, closed(o), 1);
      if (isBand(o))
        [1, -1].forEach(k => faces(o, k).forEach(s => (h += ln(rejoin([s], false), false, 0.75, ' opacity=".6"'))));
      if (o.pts.length < 150)
        h += o.pts
          .map(p => {
            const q = Tf(xy(p));
            return `<rect x="${r1(q[0] - 1.5)}" y="${r1(q[1] - 1.5)}" width="3" height="3" fill="${c}"/>`;
          })
          .join('');
    } else
      h += svg(
        itemPrims({ ...o, quiet: 1, tr: AS.t }, siteA(), c).filter(
          p => p.k !== 'poly' && p.k !== 'hatch' && p.k !== 'img'
        ),
        Tf,
        z,
        false,
        c
      );
  });
  return h;
};
const wirePaint = (k, l, Tf, z, f) => {
  HAIR = 1;
  try {
    if (k === 'air' || k === 'names') return svg(l, Tf, z);
    if (k === 'labels' || k === 'marks') return '<g opacity=".4">' + svg(l, Tf, z) + '</g>';
    const own =
      k === 'plan' || (f && f.t === 'view')
        ? wireObs(page())
        : f
          ? D.items.filter(o => o.only === f.id && o.type !== undefined)
          : [];
    if (k === 'plan' || (f && f.t === 'view')) {
      let h =
        inPar(scope(page()), () => sites())
          .map(s => `<path d="${dOf(s.pts, true, Tf, z, r2)}" fill="none" stroke="${INK}" stroke-width="1"/>`)
          .join('') + wireObj(own, Tf, z);
      if (k === 'plan')
        wireGaps(own, cs + 'p').forEach(p => {
          const q = Tf(p);
          h += `<circle cx="${r1(q[0])}" cy="${r1(q[1])}" r="8" fill="none" stroke="${RED}" stroke-width="1.5"/>`;
        });
      return h;
    }
    if (f && f.t === 'draw' && own.length) return wireObj(own, Tf, z);
    return svg(
      l.flatMap(p =>
        p.clear
          ? []
          : p.k === 'poly'
            ? p.R.map(q => ({ k: 'path', pts: q, closed: true, col: INK, pen: 'fine', A: f ? f.scale : D.scale }))
            : p.k === 'hatch' || p.k === 'img'
              ? []
              : [{ ...p, white: 0 }]
      ),
      Tf,
      z
    );
  } finally {
    HAIR = 0;
  }
};

// the list beside the drawing says which color is which
const wireKey = () =>
  onDetail() || REFV
    ? ''
    : [...new Set(wireObs(page()).map(o => o.type))]
        .map(id => {
          const b = rowBox(page(), id);
          if (!b) return '';
          const p = Sw([b[0], b[1]]),
            q = Sw([b[2], b[3]]);
          return `<rect x="${r1(p[0] - 1)}" y="${r1(p[1])}" width="4" height="${r1(q[1] - p[1])}" fill="${wireCol(id)}"/>`;
        })
        .join('');

const wireGo = () => {
  WIRE = !WIRE;
  render();
  const n = WIRE && !onDetail() ? wireGaps(wireObs(page()), cs + 'p').length : 0;
  say(
    WIRE
      ? 'Wireframe on.' + (n ? ' ' + n + (n > 1 ? ' ends stop' : ' end stops') + ' just short, circled.' : '')
      : 'Wireframe off.'
  );
};
