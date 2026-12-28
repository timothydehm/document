// Details: drafted in their own space, kept with the set
const DM = {
    Asphalt: 'dasph',
    Sand: 'dsand',
    'Crushed limestone': 'dstone',
    'Crushed stone': 'dstone',
    Topsoil: 'dsoil',
    'Planting soil': 'dsoil',
    'Concrete pavers': 'dpave',
    Brick: 'dpave',
    'Wood chips': 'dmulch',
    'Hardwood mulch': 'dmulch',
    Concrete: 'dconc',
    Base: 'dstone',
    Gravel: 'dgravel',
    Mulch: 'dmulch',
    'Soil mix': 'dsoil'
  },
  LN = { Base: 'Compacted aggregate base', Sand: 'Sand setting bed' };
const matD = n => {
  const w = String(n || '').toLowerCase(),
    k = Object.keys(DM).find(k => w.includes(k.toLowerCase()));
  return k
    ? DM[k]
    : /stone|gravel|rock/.test(w)
      ? 'dstone'
      : /wood|cedar|timber/.test(w)
        ? 'dwood'
        : /soil|lawn|seed|sod/.test(w)
          ? 'dsoil'
          : /steel|metal/.test(w)
            ? 'dsteel'
            : 'dother';
};
// what a detail draws by itself, straight from the library, so the depth is typed once. Plain, common construction: a starting point
const edgeK = t => t.kind === 'line' && ['wall', 'fence', 'edging'].includes(t.look),
  scaleK = k => {
    if (k[0] === '*') return 24;
    const t = ty(k);
    return t.look === 'edging'
      ? 4
      : t.look === 'fence'
        ? 24
        : edgeK(t)
          ? t.height_ft > 1.5
            ? 24
            : 12
          : layersOf(t.layers).reduce((a, x) => a + x.d, 0) <= 11
            ? 12
            : 24;
  };
function gen(f) {
  if (!f.key) return [];
  let n = 0;
  const out = [],
    A = (type, pts, note, key) =>
      out.push({
        id: -f.id * 1000 - n++,
        k: 'area',
        type,
        pts,
        in: 1,
        only: f.id,
        ...(note ? { note } : {}),
        ...(key !== undefined ? { key } : {})
      }),
    L = (type, pts, note) =>
      out.push({ id: -f.id * 1000 - n++, k: 'line', type, pts, in: 1, only: f.id, ...(note ? { note } : {}) }),
    R = (a, b, c, d) => [
      [a, b],
      [c, b],
      [c, d],
      [a, d]
    ],
    H = (x, a, b, clear = 0) =>
      out.push({
        id: -f.id * 1000 - n++,
        k: 'dim',
        a: [x, a],
        b: [x, b],
        ax: 'v',
        off: -clear - 0.22 * f.scale,
        in: 1,
        only: f.id
      }),
    fl = l => l.map(p => [-p[0], p[1]]),
    SAY = (x, y, ...l) =>
      out.push({
        id: -f.id * 1000 - n++,
        k: 'text',
        x,
        y: y + 0.24 * f.scale,
        str: l.join(' '),
        size: 'Note',
        in: 1,
        only: f.id
      });
  if (f.key === '*tree') {
    const m = [
      [-24, 0],
      [-22, -3],
      [-10, -3],
      [-5, -2],
      [-5, -1],
      [-9, -1],
      [-9, 0]
    ];
    A('dsub', R(-34, 0, 34, 25), 'Undisturbed soil');
    A(
      'dfill',
      [
        [-26, 0],
        [26, 0],
        [19, 15],
        [-19, 15]
      ],
      'Backfill with excavated soil. Hole 2 to 3 times the width of the root ball'
    );
    A(
      'dball',
      [
        [-9, -1],
        [9, -1],
        [7, 15],
        [-7, 15]
      ],
      'Root ball on undisturbed soil, root flare at or just above grade. Remove rope, wire and burlap from the top'
    );
    A('dmulch', m, '-');
    A('dmulch', fl(m), '3" mulch, kept off the trunk');
    A(
      'dother',
      [
        [-2.2, -1],
        [-1.2, -4],
        [-1, -29],
        [1, -29],
        [1.2, -4],
        [2.2, -1]
      ],
      '-'
    );
    L('dgrade', [
      [-34, 0],
      [-24, 0]
    ]);
    L('dgrade', [
      [24, 0],
      [34, 0]
    ]);
    return out;
  }
  if (f.key === '*shrub') {
    const m = [
      [-15, 0],
      [-14, -3],
      [-6, -3],
      [-2.5, -2],
      [-2.5, -1],
      [-5, -1],
      [-5, 0]
    ];
    A('dsub', R(-22, 0, 22, 17), 'Undisturbed soil');
    A(
      'dfill',
      [
        [-11, 0],
        [11, 0],
        [9, 10],
        [-9, 10]
      ],
      'Backfill with excavated soil. Hole at least twice the width of the root ball'
    );
    A(
      'dball',
      [
        [-5, -1],
        [5, -1],
        [4.2, 10],
        [-4.2, 10]
      ],
      'Root ball on undisturbed soil, top at or just above grade. Remove container or burlap'
    );
    A('dmulch', m, '-');
    A('dmulch', fl(m), '3" mulch, kept off the stems');
    [
      [-9, -20],
      [-4, -24],
      [0, -26],
      [4, -24],
      [9, -20]
    ].forEach(p => L('dobj', [[p[0] / 9, -1], p], '-'));
    L('dgrade', [
      [-22, 0],
      [-15, 0]
    ]);
    L('dgrade', [
      [15, 0],
      [22, 0]
    ]);
    return out;
  }
  const t = ty(f.key),
    l = layersOf(t.layers),
    d = l.reduce((s, x) => s + x.d, 0),
    past = t.base_past_edge_in,
    soft = /soil|mulch|chip|compost/i,
    mk = buildText(t);
  if (!l.length && edgeK(t)) {
    const w = (t.width_ft || 0.5) * 12,
      h = (t.height_ft || 0.5) * 12;
    if (t.look === 'edging') {
      const e = thickOf(t) || 0.1875;
      A('dsub', R(-8, 0, 8, 10), 'Undisturbed soil');
      A('dsoil', R(-8, 0, 0, 4), 'Lawn on topsoil');
      A('dsoil', R(e, 3, 8, 8), 'Planting soil');
      A('dmulch', R(e, 0, 8, 3), 'Mulch');
      A(
        /steel|alum|metal|iron/i.test(mk + t.name) ? 'dsteel' : 'dother',
        R(0, -0.5, e, 3.5),
        t.name + ', ' + inch(e) + ' x 4". Top flush to 1/2" above grade'
      );
      L(
        'dhide',
        [
          [e + 0.15, 0.75],
          [e + 0.15, 9]
        ],
        'Stake'
      );
      L('dgrade', [
        [-8, 0],
        [0, 0]
      ]);
      return out;
    }
    if (t.look === 'fence') {
      const wd = !mk || /wood|cedar|timber|pine|lumber/i.test(mk),
        q = wd ? 1.75 : 1.25,
        g = Math.max(24, Math.ceil(h / 12) * 6);
      A('dsub', R(-20, 0, 20, g + 12), 'Undisturbed soil');
      A('dgravel', R(-6, g, 6, g + 6), '6" gravel');
      A(
        'dconc',
        [
          [-6, 0],
          [-q, -1],
          [q, -1],
          [6, 0],
          [6, g],
          [-6, g]
        ],
        'Concrete footing, 12" diameter, sloped to drain. Bottom below frost line' +
          (h > 72 ? ". Over 6' high, by engineer" : '')
      );
      A(
        wd ? 'dwood' : 'dsteel',
        R(-q, -h, q, g),
        (wd ? '4x4 post' : 'Post') + (t.spacing_ft ? ', ' + fmt(t.spacing_ft * 12) + ' on center' : ''),
        8
      );
      if (wd) {
        A('dwood', R(q, -h + 6, q + 1.5, -h + 9.5), '2x4 rail');
        A('dwood', R(q, -9.5, q + 1.5, -6), '-');
        A('dother', R(q + 1.5, -h, q + 2.25, -2), 'Boards');
      }
      L('dgrade', [
        [-20, 0],
        [-6, 0]
      ]);
      L('dgrade', [
        [6, 0],
        [20, 0]
      ]);
      H(-q, -h, 0);
      H(-6, 0, g);
      return out;
    }
    // a curb holds paving on one side and soil on the other
    const W_ = /wood|timber/i.test(mk) ? 'dwood' : /stone|brick|block|masonry/i.test(mk) ? 'dother' : 'dconc';
    if (h <= 12) {
      const P = layersOf(ty('paving').layers),
        pd = P.length
          ? P
          : [
              { name: 'Concrete', d: 4 },
              { name: 'Base', d: 4 }
            ],
        b = Math.max(
          12,
          pd.reduce((s, x) => s + x.d, 0)
        );
      A(
        'dsub',
        [
          [-24, 0],
          [w, 0],
          [w, -h],
          [w + 18, -h],
          [w + 18, b + 10],
          [-24, b + 10]
        ],
        'Compacted subgrade'
      );
      let y = 0;
      pd.forEach((x, i) => {
        A(DM[x.name] || 'dother', R(-24, y, 0, y + x.d), i ? LN[x.name] || x.name : 'Paving');
        y += x.d;
      });
      A('dstone', R(0, b, w, b + 4), '-');
      A('dsoil', R(w, -h, w + 18, -h + 6), 'Topsoil');
      A(W_, R(0, -h, w, b), t.name + ', ' + inch(w) + ' wide');
      L('dgrade', [
        [w, -h],
        [w + 18, -h]
      ]);
      H(0, -h, 0, 24);
      H(0, 0, b, 24);
      return out;
    }
    // a low wall holding level ground, sized from a published table for walls to 4'. Outside that table it gives no footing size
    const W = h <= 24 ? 39 : h <= 36 ? 48 : h <= 48 ? 60 : Math.ceil(h * 1.25),
      std = W_ === 'dconc' && w >= 8 && h <= 48,
      X1 = Math.max(W - 12, w + 16),
      X2 = X1 + 12;
    A(
      'dsub',
      [
        [-30, 0],
        [w, 0],
        [w, -h],
        [X2, -h],
        [X2, 32],
        [-30, 32]
      ],
      'Undisturbed soil'
    );
    A(
      'dfill',
      [
        [w, -h],
        [X2 - 3, -h],
        [X1 + 2, 24],
        [w, 24]
      ],
      'Compacted backfill, level'
    );
    A('dstone', R(w, Math.min(-h + 12, -4), w + 12, 12), 'Crushed stone in filter fabric, at least 12" wide');
    A(
      W_ === 'dconc' ? 'dconc' : 'dother',
      R(-12, 12, X1, 24),
      std
        ? 'Concrete footing on undisturbed soil. Bottom at least 24" deep and below frost line'
        : 'Footing by engineer'
    );
    A(
      W_,
      R(0, -h, w, 12),
      W_ === 'dconc'
        ? inch(w) + ' concrete wall. Reinforcing by ' + (std ? 'local standard or engineer' : 'engineer')
        : t.name + (mk ? ', ' + mk.toLowerCase() : '') + '. Construction by engineer'
    );
    A(
      'dother',
      [
        [w + 4, 2, 1],
        [w + 8, 2, 1]
      ],
      '4" perforated drain pipe, sloped to daylight'
    );
    L('dgrade', [
      [-30, 0],
      [0, 0]
    ]);
    L('dgrade', [
      [w, -h],
      [X2, -h]
    ]);
    H(0, -h, 0, 30);
    if (std) {
      H(-12, 0, 24, 18);
      out.push({
        id: -f.id * 1000 - n++,
        k: 'dim',
        a: [-12, 24],
        b: [X1, 24],
        ax: 'h',
        off: 0.45 * f.scale,
        in: 1,
        only: f.id
      });
    }
    SAY(
      -30,
      32 + (std ? 0.3 * f.scale : 0),
      std
        ? "For walls to 4' high with level ground and no load behind. Anything else needs an engineer."
        : 'Outside standard low wall sizes. Needs an engineer.'
    );
    return out;
  }
  // layers. Pavers are drawn one by one, held by an edge that stands on the base
  const dn = x => inch(x.d) + ' ',
    lo = v => (/^[A-Z][a-z]/.test(v) ? v[0].toLowerCase() + v.slice(1) : v),
    hard = l.some(x => !soft.test(x.name)),
    b_ = (l.find(x => x.name === 'Base') || { d: 0 }).d,
    foot =
      t.look === 'paving' &&
      l.length &&
      (/concrete$/i.test(l[0].name) ? l[0].d < 6 : b_ < (/asphalt/i.test(l[0].name) ? 8 : 6))
        ? ', for foot traffic'
        : '',
    nm = !l.length
      ? ''
      : (!plainT(t)
          ? t.name + (sameF(t.name, (l[0] || {}).name) ? '' : ', ' + dn(l[0]) + l[0].name.toLowerCase())
          : dn(l[0]) + lo(l[0].name) + (t.look === 'paving' && !/paver/i.test((l[0] || {}).name) ? ' paving' : '')) +
        foot;
  A('dsub', R(0, 0, 36, d + 7), hard ? 'Compacted subgrade' : 'Undisturbed soil');
  let y = 0;
  l.forEach((x, i) => {
    const ty_ = DM[x.name] || matD(x.name),
      unit = !i && ty_ === 'dpave' && past,
      e = past ? (!i || ty_ === 'dsand' ? 26 : Math.min(35, 26 + past)) : 36;
    if (unit) [2, 10, 18, 26].forEach((b, j) => A(ty_, R(j ? b - 8 : 0, y, b, y + x.d), j === 2 ? nm : '-'));
    else A(ty_, R(0, y, e, y + x.d), i ? dn(x) + lo(LN[x.name] || x.name) : nm);
    n++;
    y += x.d;
    if (unit) {
      const b = l[1] && /sand/i.test(l[1].name) ? y + l[1].d : y;
      A(
        'dother',
        [
          [26, b - 2.5],
          [26.3, b - 2.5],
          [26.3, b - 0.3],
          [29, b - 0.3],
          [29, b],
          [26, b]
        ],
        'Edge restraint, staked to the base'
      );
    }
  });
  if (past)
    L('dgrade', [
      [26, 0],
      [36, 0]
    ]);
  return out;
}
const parts = f => cached('parts' + f.id, () => [...gen(f), ...D.items.filter(o => o.only === f.id)]);
const matsOf = f =>
  parts(f)
    .filter(o => o.k === 'area')
    .map((o, i) => [o, i])
    .sort((a, b) => rank(a[0]) - rank(b[0]) || a[1] - b[1])
    .map(x => x[0]);
const seen = f =>
  cached('seen' + f.id, () => {
    let t = [];
    return matsOf(f)
      .reverse()
      .map(o => {
        const me = [toC(flat(o.pts, true))],
          ps = op('ctDifference', me, t);
        t = op('ctUnion', me, t);
        return { o, ps };
      });
  });
function mat(out, o, A) {
  const t = ty(o.type),
    R_ = [flat(o.pts, true)];
  out.push({ k: 'poly', R: R_, fill: '#ffffff' });
  paint(out, R_, t, A, o.pts);
  if (!['earth', 'dfill'].includes(t.look)) out.push(path(o.pts, o.pen || t.weight, A, { closed: true }));
}
function bodyPrims(f) {
  const A = f.scale,
    out = [];
  if (f.t === 'view') {
    out.push(...plan(A, f));
    insDims(f).forEach(o => itemPrims({ ...insDim(o, f), tr: rad(f.turn) }, A, INK, out));
  }
  if (f.map)
    D.frames
      .filter(v => v.on === f.on && v.t === 'view' && !v.map)
      .forEach(v =>
        out.push(
          path(
            corners(v.src).map(p => V.rot(p, -rad(v.turn))),
            'medium',
            A,
            { closed: true }
          )
        )
      );
  if (f.t === 'section') secPrims(f, out);
  matsOf(f).forEach(o => mat(out, o, A));
  parts(f)
    .filter(o => o.k !== 'area')
    .flatMap(o => gline(f, o))
    .forEach(o => itemPrims(o, A, INK, out));
  if (f.t === 'draw' && parts(f).every(o => o.gr)) {
    const b = core(f),
      n_ = parts(f).length;
    out.push(
      path(corners(b), 'fine', A, { closed: true, dash: [0.06 * A, 0.05 * A], col: GRAY }),
      text([(b[0] + b[2]) / 2, n_ ? b[1] + 9 : (b[1] + b[3]) / 2], 'Draw here', S3 * A, 'middle', {
        col: GRAY,
        ghost: 1
      })
    );
  }
  return out;
}
// materials name themselves, stacked beside the drawing
const dLabels = f =>
  cached('dl' + f.id + (RAWL ? 'r' : ''), () =>
    on_(byId(f.on), () => {
      if (f.labels === false) return [];
      const A = f.scale,
        c = core(f),
        L = [],
        seen_ = new Set(),
        HD = D.hl && !f.key,
        name = o =>
          o.note && !(HD && o.note === '-')
            ? o.note
            : o.k === 'area' || isBlock(o) || (HD && o.type !== undefined && o.k !== 'line')
              ? ty(o.type).name
              : '';
      seen(f).forEach(({ o, ps }) => {
        const s = name(o);
        if (!s || s === '-' || (!HD && seen_.has(s)) || !ps.length) return;
        const a = spotIn(ps, 0.72);
        if (!a) return;
        seen_.add(s);
        L.push({ key: 'd' + f.id + ':' + o.id, id: o.id, a, u: a, l: wrapT(s, 28) });
      });
      parts(f)
        .filter(
          o =>
            o.k !== 'area' &&
            o.type !== undefined &&
            name(o) &&
            name(o) !== '-' &&
            !(!HD && isBlock(o) && seen_.has(name(o)))
        )
        .forEach(
          o =>
            seen_.add(name(o)) &&
            L.push({
              key: 'd' + f.id + ':' + o.id,
              id: o.id,
              u: isBlock(o)
                ? (b => [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2])(bounds(o))
                : o.pts
                  ? at(segs(o.pts, o.closed)[0], 0.5)
                  : [o.x, o.y],
              l: wrapT(name(o), 28)
            })
        );
      if (HD) hlFixD(L);
      // an enlargement names what it shows, whatever that is after its view is adjusted
      if (f.t === 'view' && !f.map) L.push(...viewNames(f));
      const bin = l => Math.round(l.u[1] / (0.3 * A));
      L.sort((a, b) => bin(a) - bin(b) || b.u[0] - a.u[0]);
      const h = l => (l.l.length * 0.14 + 0.07) * A;
      let x = c[2] + 0.4 * A,
        y = c[1] + 0.06 * A;
      const tot = L.reduce((s, l) => s + h(l), 0),
        slack = Math.max(0, c[3] - c[1] - tot),
        hc = GR().h * A;
      x = c[0] + Math.ceil((c[2] + 0.28 * A - c[0]) / hc - 0.01) * hc;
      L.forEach(l => {
        const o = D.labs[l.key] || {};
        l.o = o;
        if (o.off) HID.set(l.key, l);
        l.y = Math.max(y, Math.min(l.u[1], c[1] + slack + (y - c[1])));
        y = l.y + h(l);
        l.x = x;
        if (o.dx !== undefined) {
          l.x = l.u[0] + o.dx * A;
          l.y = l.u[1] + o.dy * A;
          const nm = name(byId(l.id) || {}),
            c_ = [l.x, l.y],
            t = seen(f)
              .filter(q => nm && name(q.o) === nm)
              .flatMap(q => q.ps.map(frC))
              .flatMap(p =>
                p.flatMap((a, i) => {
                  const b = p[(i + 1) % p.length];
                  return [0.25, 0.5, 0.75].map(k => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]);
                })
              )
              .sort((a, b) => dist(a, c_) - dist(b, c_))[0];
          if (l.tipH || t) l.tip = l.tipH || t;
          if (HD) l.side = l.x >= (l.tip || l.u)[0] ? 1 : -1;
        }
      });
      return L.filter(l => !l.o.off).map(l => boxOf(l, A));
    })
  );
// how far a tag's nearer edge is from its line
const tagOff = (x, w) => {
  const a = onX(x - w / 2) - x + w / 2,
    b = onX(x + w / 2 + 0.3) - 0.3 - x - w / 2;
  return Math.abs(a) <= Math.abs(b) ? a : b;
};
// a label's edge settles on a column line as you drag it
const labX = (p, l, free) => {
  if (free) return p[0];
  const q = AS.u(p),
    k = (q[0] - page().x) / D.scale,
    e = p[0] < l.u[0] ? 0.3 : 0,
    d = l.tag ? tagOff(k, l.w / (D.scale / AS.k)) : onX(k + e) - e - k;
  return p[0] + (d * D.scale) / AS.k;
};
function headPrims(f) {
  const A = f.scale,
    b = full(f),
    y = b[1] + 0.27 * A;
  return [
    text([b[0], y - 0.07 * A], f.title.toUpperCase(), S3 * A, 'start'),
    ...(typ_(f) ? [text([b[2] - (lw_(scaleName(f.scale), S1) + 0.15) * A, y - 0.07 * A], TYP_, S1 * A, 'end')] : []),
    text([b[2], y - 0.07 * A], scaleName(f.scale), S1 * A, 'end'),
    path(
      [
        [b[0], y],
        [b[2], y]
      ],
      'light',
      A
    ),
    ...factLines(f, (b[2] - b[0]) / A).map((t, i, l) =>
      text([b[0], b[3] - (0.06 + (l.length - 1 - i) * 0.125) * A], t, S1 * A, 'start')
    )
  ];
}
const aboutOf = k => D.frames.find(f => isD(f) && f.on && (f.about || f.key) === k),
  refTo = k => {
    const f = aboutOf(k);
    return f ? 'See page ' + sheetNo(byId(f.on)) : '';
  };
const wants = () =>
    cached('wants', () => [
      ...tally(1, true)
        .filter(r => r.layers.length || ty(r.id).look === 'wall')
        .map(r => r.id),
      ...(D.items.some(
        o => o.in && !o.from && !o.only && o.k === 'point' && ['tree', 'evergreen'].includes(ty(o.type).look)
      )
        ? ['*tree']
        : [])
    ]),
  keyName = k => (k === '*tree' ? 'Tree planting' : k === '*shrub' ? 'Shrub planting' : ty(k).name);
function addMap() {
  const s = page(),
    b = siteB(),
    m = 0.06 * Math.max(b[2] - b[0], b[3] - b[1]),
    src = [b[0] - m, b[1] - m, b[2] + m, b[3] + m],
    z = (SCALES.find(x => x[1] >= 120 && (src[2] - src[0]) / x[1] <= 4.6 && (src[3] - src[1]) / x[1] <= 3.6) ||
      SCALES[SCALES.length - 1])[1];
  let f;
  commit(() => {
    f = putF({
      t: 'view',
      map: 1,
      on: s.id,
      src,
      scale: z,
      title: 'Location',
      set: (plans().find(p => p.when === 'after' && p.focus.length === 3) || pg(cs)).id,
      fills: false,
      hide: ''
    });
    memo = new Map();
    place(f);
  });
  goto(s);
  sel = new Set([f.id]);
  panel();
  over();
  say('Location map added.');
}
function addDrawing(k) {
  const s = onDetail() ? page() : sheets().find(x => x.kind === 'detail' && !x.cover && !x.secs);
  commit(() => {
    let q = s;
    if (!q) q = putF({ t: 'sheet', ...pageFrom(), x: 0, y: 0 });
    const f = putF({
      t: 'draw',
      on: q.id,
      scale: 24,
      title: k === '' ? 'New detail' : keyName(k),
      ...(k === '' ? {} : { key: k, about: k })
    });
    if (k) f.scale = scaleK(k);
    if (k === '') ground5(f);
    memo = new Map();
    let ok = place(f);
    if (!ok) {
      const l = sheets().filter(x => x.kind === 'detail' && !x.cover && !x.secs && x !== q);
      ok = l.some(x => {
        f.on = x.id;
        delete f.px;
        delete f.py;
        memo = new Map();
        return place(f);
      });
      if (!ok && onPg(q).length > 1) {
        let n = 2;
        const b = q.title.replace(/ \d+$/, '');
        while (sheets().some(x => x.title === b + ' ' + n)) n++;
        const c = { ...clone(q), id: D.next++, title: b + ' ' + n };
        D.frames.splice(D.frames.indexOf(l.pop() || q) + 1, 0, c);
        f.on = c.id;
        delete f.px;
        delete f.py;
        memo = new Map();
        place(f);
        ok = true;
      }
      q = byId(f.on);
    }
    T.new = [q.id, f.id, ok];
  });
  const [q, f, ok] = T.new;
  if (ap !== q) flip(byId(q));
  if (k === '') goIn(byId(f));
  else {
    goto(page());
    sel = new Set([f]);
    opts();
    over();
    panel();
  }
  say(
    ok
      ? k === ''
        ? 'Detail added.'
        : 'Added. ' + (touch ? 'Double-tap' : 'Double-click') + ' to edit.'
      : 'Sheet full.'
  );
}
const unlock = f =>
  commit(() => {
    const l = gen(f),
      L = D.hl ? dLabels(f) : [],
      A = f.scale;
    delete f.key;
    f.typ = f.typ ?? 1;
    l.forEach(o => {
      const id = D.next++,
        q = L.find(x => x.id === o.id),
        b = q && tb_(o);
      D.items.push({ ...o, id });
      if (q) D.labs['d' + f.id + ':' + id] = { dx: (q.x - b[0]) / A, dy: (q.y - b[1]) / A };
    });
  });
