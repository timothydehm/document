// The title block, scale bar and north arrow
const fit = (s, z, w) =>
  [S4, S3, S2, S1].find(q => q <= z && lw_(s, q) <= w) || Math.min(S1, w / (Math.max(1, String(s).length) * CH));
// the title block: shared facts come from the project, the rest from this sheet
const northOf = s => {
    if (s.kind === 'plan') return (+D.loc.north || 0) + (+layOf(s).turn || 0);
    const t = [...new Set(D.frames.filter(f => f.on === s.id && f.t === 'view').map(f => +f.turn || 0))];
    return t.length === 1 ? (+D.loc.north || 0) + t[0] : null;
  },
  scalesOf = s =>
    s.kind === 'plan'
      ? [layOf(s).scale]
      : [...new Set(D.frames.filter(f => f.on === s.id && isD(f) && !f.map).map(f => f.scale))],
  pgNo = s => (D.tb.num === 'n' ? sheetNo(s) + ' of ' + sheets().length : sheetNo(s));
function tbCells(s = SHC || page()) {
  const H = paperOf(s)[1],
    y = H - MG - TBH,
    b = H - MG,
    { n, c } = GR(),
    m = n - 6,
    R_ = [
      ['title', 2.5],
      ['scale', 1.25],
      ['north', 0.5],
      ['date', 1.15],
      ['num', 0.6]
    ],
    L_ =
      m < 2
        ? []
        : m < 4
          ? [['name', m]]
          : [
              ['name', m - 2.5],
              ['address', 2.5]
            ];
  const gone = [...(scalesOf(s).length === 1 ? [] : ['scale']), ...(northOf(s) === null ? ['north'] : [])];
  R_[0][1] += R_.filter(q => gone.includes(q[0])).reduce((a, q) => a + q[1], 0);
  let x = MG;
  return [...L_, ...R_.filter(q => !gone.includes(q[0]))].map(([k, w]) => [k, [x, y, (x += w * c), b]]);
}
function northPrims(c, r, deg, A) {
  const u = V.rot([0, -1], rad(deg));
  return [circ(c, r * A, 'light', A), path([c, V.add(c, u, r * A)], 'light', A)];
}
function sheetPrims(s) {
  const A = D.scale,
    out = [],
    C = tbCells(s),
    P = (x, y) => [s.x + x * A, s.y + y * A],
    up = t => String(t).toUpperCase();
  C.forEach(([k, b], i) => {
    const cx = (b[0] + b[2]) / 2,
      w = b[2] - b[0] - 0.3,
      my = (b[1] + b[3]) / 2,
      cap = t => out.push(text(P(cx, b[1] + 0.17), t, S1 * A)),
      mid_ = (t, z) => out.push(text(P(cx, b[1] + 0.47), t, fit(t, z, w + 0.12) * A)),
      lead = (t, z) => out.push(text(P(b[0] + 0.15, my + z * 0.45), t, fit(t, z, w) * A, 'start'));
    if (i) out.push(path([P(b[0], b[1]), P(b[0], b[3])], 'light', A));
    if (k === 'name' || k === 'title') {
      const wide_ = C.some(x => x[0] === 'address'),
        t = up(k === 'name' ? D.name : s.title),
        z =
          k === 'name'
            ? wide_
              ? ''
              : D.tb.address
            : C.some(x => x[0] === 'name')
              ? ''
              : D.name + (D.tb.address ? ', ' + D.tb.address : '');
      if (!z) lead(t, S3);
      else {
        out.push(
          text(P(b[0] + 0.15, my - 0.02), t, fit(t, S3, w) * A, 'start'),
          text(P(b[0] + 0.15, my + 0.17), z, fit(z, S1, w) * A, 'start')
        );
      }
    }
    if (k === 'address') {
      const a = D.tb.address,
        j = a.indexOf(','),
        q = j < 0 ? [a] : [a.slice(0, j), a.slice(j + 1).trim()];
      q.forEach((t, n) =>
        out.push(
          text(P(b[0] + 0.15, my + 0.035 + (n - (q.length - 1) / 2) * 0.15), t, fit(t, S1, w + 0.1) * A, 'start')
        )
      );
    }
    if (k === 'scale') {
      cap('SCALE');
      const z = scalesOf(s);
      if (z.length === 1) {
        const w_ = b[2] - b[0] - 0.3;
        out.push(...barPrims(z[0], cx, b[1] + 0.38, w_, A, P));
      }
    }
    if (k === 'north') {
      cap('NORTH');
      out.push(...northPrims(P(cx, b[1] + 0.44), 0.13, northOf(s), A));
    }
    if (k === 'date') {
      cap('DATE');
      mid_(up(niceDate(D.tb.date)), S3);
    }
    if (k === 'num') {
      cap('PAGE');
      mid_(up(pgNo(s)), S3);
    }
  });
  const a = C[0][1],
    z = C[C.length - 1][1];
  out.push(
    path([P(a[0], a[1]), P(a[0], a[3]), P(z[2], a[3]), P(z[2], a[1])], 'light', A),
    path([P(a[0], a[1]), P(z[2], a[1])], 'heavy', A)
  );
  return out;
}
/* a scale bar that stays true at any print size */
function barPrims(sc, cx, y, max, A, P) {
  const l = [0.25, 0.5, 1, 2, 4, 5, 8, 10, 16, 20, 30, 40, 50, 60, 80, 100, 200, 400]
    .filter(f => (f * 12) / sc <= max)
    .pop();
  if (!l) return [];
  const w = (l * 12) / sc,
    x = cx - w / 2,
    h = 0.045,
    box = (a, b, x_) => path([P(a, y), P(b, y), P(b, y + h), P(a, y + h)], 'light', A, { closed: true, ...x_ }),
    n = l < 1 ? l * 12 + '"' : l + "'";
  return [
    { k: 'poly', fill: INK, R: [[P(x, y), P(x + w / 2, y), P(x + w / 2, y + h), P(x, y + h)]] },
    box(x, x + w),
    text(P(x, y + 0.15), '0', S1 * A),
    ...(l >= 2 && l % 2 === 0 ? [text(P(x + w / 2, y + 0.15), l / 2 + "'", S1 * A)] : []),
    text(P(x + w, y + 0.15), n, S1 * A)
  ];
}
const tbSpots = s => tbCells(s).map(([k, b]) => [k, b.map((n, i) => (i % 2 ? s.y : s.x) + n * D.scale)]);
function tapBlock(s, p) {
  const h = tbSpots(s).find(x => inBox(p, x[1]));
  if (!h) return false;
  const [k, b] = h;
  if (k === 'scale' && s.kind === 'plan') {
    const l = layOf(s);
    return pop(
      b,
      pickList(
        [['auto', 'Fit to sheet'], ...scaleList()],
        l.auto ? 'auto' : l.scale,
        v => {
          setLay(l => {
            l.auto = v === 'auto';
            if (!l.auto) l.scale = +v;
          });
          if (v === 'auto') jump(ap);
        },
        'Scale'
      )
    );
  }
  if (k === 'num')
    return pop(
      b,
      pickList(
        [
          ['n', '1, 2, 3'],
          ['L', 'L1, L2, L3'],
          ['std', 'L-101, L-102, L-501']
        ],
        D.tb.num,
        v => commit(() => (D.tb.num = v)),
        'Sheet numbers'
      )
    );
  if (
    !tbSpots(s).some(x => x[0] === 'address') &&
    (k === 'name' || (k === 'title' && !tbSpots(s).some(x => x[0] === 'name'))) &&
    p[1] > (b[1] + b[3]) / 2
  ) {
    const c = [b[0], (b[1] + b[3]) / 2 - 0.02 * D.scale, b[2], b[3]],
      nm = !tbSpots(s).some(x => x[0] === 'name');
    if (!nm) return addr(c);
    const w = lw_(D.name + ', ', S1) * D.scale + 0.15 * D.scale;
    return p[0] < b[0] + w
      ? (editAt(c, D.name, v => commit(() => (D.name = v.trim() || 'Project')), { name: 'Project name', say: '' }),
        true)
      : addr([b[0] + w, c[1], c[2], c[3]]);
  }
  if (k === 'name') editAt(b, D.name, v => commit(() => (D.name = v.trim() || 'Project')), { name: 'Project name' });
  if (k === 'address') editAt(b, D.tb.address, v => commit(() => (D.tb.address = v.trim())), { name: 'Address' });
  if (k === 'date') editAt(b, D.tb.date, v => v && commit(() => (D.tb.date = v)), { type: 'date', name: 'Date' });
  if (k === 'title') editAt(b, s.title, v => commit(() => (s.title = v.trim() || s.title)), { name: 'Sheet name' });
  if (k === 'north')
    editAt(b, D.loc.north || 0, v => commit(() => (D.loc.north = +v || 0)), {
      name: 'North, degrees',
      say: 'Degrees clockwise from up.'
    });
  if (k === 'scale') say('Scale is set per drawing.');
  return true;
}
