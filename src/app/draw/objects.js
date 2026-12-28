// How each thing is drawn on a plan. A line is as thick as the thing it draws
// Solid lines are things you could touch. A thing with a thickness is drawn that thick at the sheet's scale, until it is wider than the heaviest pen and opens into its two faces.
// Where one surface only meets another there is no thickness, so the line is the finest that reads. Lines for things that are not there, like a property line, are broken.
const THICK = { fence: 2.25, edging: 0.1875, building: 8 },
  thin_ = t => t.kind === 'line' && (t.look === 'fence' || t.look === 'edging'),
  thickOf = (t, o) =>
    t.plan === 'base' && t.look !== 'building'
      ? 0
      : t.kind === 'line'
        ? thin_(t) || (!t.width_ft && !(o && o.w))
          ? t.thick_in || THICK[t.look] || 0
          : (o ? wide(o) : t.width_ft) * 12
        : t.look === 'building'
          ? t.thick_in || THICK.building
          : 0,
  PMIN = 0.0075,
  PMAX = PEN.cut[0],
  PN = p => (typeof p === 'number' ? [p, p * 135] : PEN[p] || PEN.light),
  truePen = (n, A) => Math.max(PMIN, Math.min(PMAX, n / A)),
  opens = (n, A) => n / A > PMAX,
  hardT = t => t.group === 'Hardscape',
  penOf = (t, A, o) =>
    t.plan === 'detail' || t.plan === 'grade'
      ? (o && o.pen) || t.weight
      : t.plan === 'base' && t.look !== 'building'
        ? t.look === 'property'
          ? 'light'
          : t.weight
        : (n => (n ? truePen(n, A) : t.kind === 'area' ? (hardT(t) ? 'light' : 'fine') : 'light'))(thickOf(t, o));
const faces2 = (o, n) => {
  const c = new CL.ClipperOffset(4, 25),
    out = [];
  c.AddPath(
    flat(o.pts, o.closed).map(a => ({ X: Math.round(a[0] * K), Y: Math.round(a[1] * K) })),
    CL.JoinType.jtMiter,
    o.closed ? CL.EndType.etClosedLine : CL.EndType.etOpenButt
  );
  c.Execute(out, (n / 2) * K);
  return out.map(frC);
};
const inch = n => {
  let q = Math.round(n * 16),
    w = Math.floor(q / 16),
    d = 16;
  q %= 16;
  while (q && q % 2 === 0) {
    q /= 2;
    d /= 2;
  }
  return [w || !q ? w : '', q ? q + '/' + d : ''].filter(x => x !== '').join(' ') + '"';
};
function symbol(out, c, t, w, A, col, mini, rot = 0) {
  const r = w * 6,
    pen = t.plan && t.plan !== 'detail' && t.plan !== 'grade' ? 'light' : t.weight,
    ring = (n, f) =>
      Array.from({ length: n }, (_, i) => {
        const a = (i / n) * Math.PI * 2,
          q = r * f(i, a);
        return [c[0] + q * Math.cos(a), c[1] + q * Math.sin(a)];
      }),
    turned = p => p.map(q => V.add(c, V.rot(V.sub(q, c), (rot * Math.PI) / 180))),
    loop = p => out.push(path(turned(p), pen, A, { closed: true, col }));
  if (t.look === 'bench') {
    loop([
      [c[0] - r, c[1] - 9],
      [c[0] + r, c[1] - 9],
      [c[0] + r, c[1] + 9],
      [c[0] - r, c[1] + 9]
    ]);
    return;
  }
  if (t.look === 'bollard') {
    out.push(
      circ(c, Math.max(r, 0.022 * A), pen, A, { col, white: 1 }),
      circ(c, Math.max(r, 0.022 * A) * 0.3, 'fine', A, { dot: 1, col })
    );
    return;
  }
  if (t.look === 'boulder') {
    const P = turned(ring(7, i => [1, 0.8, 0.95, 0.75, 1, 0.85, 0.9][i])),
      S = boulderMarks(P, c, A);
    out.push({ k: 'poly', R: [P], fill: '#ffffff' });
    if (S.length) out.push({ k: 'hatch', S, g: 0.06 * A, A, col: HPEN.col, pen: 'fine', w: HPEN.w });
    return out.push(path(P, pen, A, { closed: true, col }));
  }
  if (t.look === 'light') {
    out.push(
      circ(c, r, pen, A, { col }),
      path(
        [
          [c[0] - r, c[1]],
          [c[0] + r, c[1]]
        ],
        'fine',
        A,
        { col }
      ),
      path(
        [
          [c[0], c[1] - r],
          [c[0], c[1] + r]
        ],
        'fine',
        A,
        { col }
      )
    );
    return;
  }
  if (t.look === 'spot') {
    const u = Math.max(3, 0.035 * A);
    out.push(
      path(
        [
          [c[0] - u, c[1] - u],
          [c[0] + u, c[1] + u]
        ],
        pen,
        A,
        { col }
      ),
      path(
        [
          [c[0] - u, c[1] + u],
          [c[0] + u, c[1] - u]
        ],
        pen,
        A,
        { col }
      )
    );
    return;
  }
  if (t.look === 'person') {
    const s = w / 2,
      g = (x, y) => [c[0] + x * s, c[1] - y * s],
      R_ = [
        [1.7, 59.4],
        [2.4, 57.4],
        [7.6, 55.2],
        [9.4, 47],
        [9.9, 40],
        [9.2, 32],
        [7.7, 30.6],
        [7.1, 33],
        [7, 42],
        [5.9, 49],
        [5, 42],
        [6.1, 35],
        [5.2, 19],
        [3.7, 4],
        [5.4, 0.4],
        [1.6, 0],
        [1.7, 17],
        [0.3, 31]
      ],
      B_ = smoothPath(
        [
          ...R_.map(p => g(...p)),
          ...R_.slice()
            .reverse()
            .map(p => g(-p[0], p[1]))
        ],
        true
      );
    out.push(
      path(B_, pen, A, { closed: true, col, white: 1 }),
      path(
        smoothPath(
          Array.from({ length: 8 }, (_, i) =>
            g(3.7 * Math.cos((i * Math.PI) / 4), 63.6 + 4.7 * Math.sin((i * Math.PI) / 4))
          ),
          true
        ),
        pen,
        A,
        { closed: true, col, white: 1 }
      )
    );
    return;
  }
  if (t.look === 'seated') {
    const s = w / 2.6,
      g = (x, y) => [c[0] + x * s, c[1] - y * s],
      k = l =>
        smoothPath(
          l.map(p => g(...p)),
          true
        );
    out.push(
      path(
        k([
          [1.2, 43],
          [4.6, 39.5],
          [6.6, 32],
          [6.9, 24],
          [6.2, 18.6],
          [2, 17.4],
          [-8, 16.6],
          [-9.6, 14.5],
          [-9, 4.5],
          [-9.2, 0.3],
          [-14, 0],
          [-17.8, 0.6],
          [-14.2, 3.2],
          [-13.2, 5],
          [-14.6, 15],
          [-14.6, 20.4],
          [-11, 22.6],
          [-3.6, 23.8],
          [-4, 30],
          [-4.6, 36.5],
          [-2.6, 41.2]
        ]),
        pen,
        A,
        { closed: true, col, white: 1 }
      ),
      path(
        k([
          [2.4, 38.6],
          [3.4, 33],
          [1.6, 27.6],
          [-6, 25.4],
          [-10.4, 25],
          [-10.6, 23.2],
          [-5, 22.8],
          [3, 24],
          [5.6, 29],
          [5.4, 36]
        ]),
        pen,
        A,
        { closed: true, col, white: 1 }
      ),
      path(
        k(
          Array.from({ length: 8 }, (_, i) => [
            -1.4 + 3.9 * Math.cos((i * Math.PI) / 4),
            47.2 + 4.7 * Math.sin((i * Math.PI) / 4)
          ])
        ),
        pen,
        A,
        { closed: true, col, white: 1 }
      )
    );
    return;
  }
  if (t.look === 'treeside') {
    const h = t.th || (w * 12) / 0.7,
      S = [],
      rn = n => (((Math.sin(n * 127.1) * 43758.5) % 1) + 1) % 1,
      P = (x, y) => [c[0] + x * r, c[1] - y * h];
    let n = 1;
    const tw = 0.022;
    S.push(
      [
        [-tw * 2.2, 0],
        [-tw * 1.5, 0.12],
        [-tw, 0.34]
      ],
      [
        [tw * 2.4, 0],
        [tw * 1.6, 0.12],
        [tw * 1.1, 0.33]
      ]
    );
    const leaf = (x, y, a) => {
        const q = 0.014 + 0.01 * rn(n++),
          l = [];
        for (let i = 0; i <= 6; i++) {
          const b = (i * Math.PI) / 3;
          l.push([
            x + (q * 2.2 + q * 2.2 * Math.cos(b)) * Math.cos(a) - q * Math.sin(b) * Math.sin(a),
            y + (((q * 2.2 + q * 2.2 * Math.cos(b)) * Math.sin(a) + q * Math.sin(b) * Math.cos(a)) * r) / h
          ]);
        }
        S.push(l);
      },
      grow = (x, y, a, l, d) => {
        const k = a + (rn(n++) - 0.5) * 0.3,
          m = [x + l * 0.55 * Math.cos(k), y + (l * 0.55 * Math.sin(k) * r) / h],
          e = [x + l * Math.cos(a), y + (l * Math.sin(a) * r) / h];
        S.push([[x, y], m, e]);
        if (d === 0) {
          leaf(...e, a);
          if (rn(n++) > 0.55) leaf(...m, a + 1.1);
          return;
        }
        const c_ = d > 3 ? 3 : 2 + (rn(n++) > 0.45);
        for (let i = 0; i < c_; i++)
          grow(
            ...(i === c_ - 1 && c_ > 2 ? m : e),
            a + (i - (c_ - 1) / 2) * (0.62 + 0.3 * rn(n++)) + (Math.PI / 2 - a) * 0.06,
            l * (0.66 + 0.12 * rn(n++)),
            d - 1
          );
      };
    grow(0, 0.33, 1.55, 0.52, 4);
    grow(-0.01, 0.3, 2.6, 0.42, 3);
    grow(0.02, 0.33, 0.52, 0.42, 3);
    grow(0, 0.4, 2.1, 0.46, 3);
    grow(0.01, 0.42, 0.98, 0.46, 3);
    grow(0, 0.5, 1.8, 0.3, 2);
    grow(0, 0.52, 1.2, 0.3, 2);
    out.push({ k: 'hatch', S: S.map(l => l.map(p => P(...p))), g: A, A, col: col || INK, pen: 'fine' });
    return;
  }
  if (!JOIN) out.push(circ(c, r, pen, A, { col }));
  const u = Math.min(r * 0.3, 0.035 * A);
  out.push(
    path(
      [
        [c[0] - u, c[1]],
        [c[0] + u, c[1]]
      ],
      'light',
      A,
      { col }
    ),
    path(
      [
        [c[0], c[1] - u],
        [c[0], c[1] + u]
      ],
      'light',
      A,
      { col }
    )
  );
}
function itemPrims(o, A, col, out = []) {
  if (o.k === 'text') o = asTag(o);
  const t = o.type !== undefined ? ty(o.type) : null;
  if (o.k === 'line') {
    const L = LOOK[t.look] || {};
    if (t.look === 'sketch') col = col === RED ? RED : GRAY;
    out.push(path(o.pts, penOf(t, A, o), A, { closed: o.closed, col, dash: L.dash && L.dash.map(d => d * A) }));
    {
      const n = thickOf(t, o);
      if (n && opens(n, A)) {
        const R_ = isBand(o) ? bandC(o).map(frC) : faces2(o, n);
        out.pop();
        out.push({ k: 'poly', R: R_, fill: '#ffffff' });
        if (WALLF[t.fill]) wallPrims(out, R_, t.fill, A, segs(o.pts, o.closed));
        else paint(out, R_, t, A, o.pts);
        R_.forEach(q => out.push(path(q, 'light', A, { closed: true, col })));
      }
    }
    if (t.look === 'fence') {
      const z = Math.max(1.75, 0.0125 * A);
      posts(o).forEach(([c, u]) => {
        const n = V.n(u),
          q = [
            [1, 1],
            [1, -1],
            [-1, -1],
            [-1, 1]
          ].map(([a, b]) => V.add(V.add(c, u, a * z), n, b * z));
        out.push({ k: 'poly', R: [q], fill: col });
      });
    }
    if (L.ticks) {
      const u = 0.032 * A,
        g = 0.25 * A;
      segs(o.pts, o.closed).forEach(s => {
        const l = slen(s);
        for (let d = g / 2; d < l; d += g) {
          const [x, q] = at(s, d / l);
          out.push(
            path(
              [
                [x - u, q - u],
                [x + u, q + u]
              ],
              'fine',
              A,
              { col }
            ),
            path(
              [
                [x - u, q + u],
                [x + u, q - u]
              ],
              'fine',
              A,
              { col }
            )
          );
        }
      });
    }
  } else if (o.k === 'area' || o.k === 'site')
    out.push(path(o.pts, t ? penOf(t, A, o) : 'light', A, { closed: true, col }));
  else if (o.k === 'point') {
    if (artOf(o)) blockPrims(out, o, A, col);
    else {
      symbol(
        out,
        [o.x, o.y],
        o.h && t.look === 'treeside' ? { ...t, th: o.h * 12 } : t,
        wide(o),
        A,
        col,
        false,
        o.rot
      );
      if (oldTree(o)) {
        out.splice(-2);
        out.push(circ([o.x, o.y], Math.max(trunkOf(o) / 2, 0.02 * A), 'light', A, { dot: 1, col }));
      }
    }
    if (isPlant(o) && !o.quiet && !isET(o))
      out.push(
        text([o.x, o.y], o.type, S2 * A, 'middle', {
          col,
          d: [0, Math.min(Math.max(wide(o) * 3.6, 0.1 * A), 0.17 * A)]
        })
      );
  } else if (o.k === 'fill') {
    const c = spots(o),
      f = flat(o.pts, true),
      b = bbox(f);
    if (!o.row) out.push(path(o.pts, 'fine', A, { closed: true, col, dash: [0.06 * A, 0.05 * A] }));
    c.forEach(q => (artOf(o) ? blockPrims(out, o, A, col, q) : symbol(out, q, t, wide(o), A, col, true)));
    if (!o.quiet && isPlant(o))
      out.push(
        text([(b[0] + b[2]) / 2, (b[1] + b[3]) / 2], c.length + ' ' + t.id, S2 * A, 'middle', {
          halo: 1,
          col,
          d: [0, 0.04 * A]
        })
      );
  } else if (o.k === 'text' && o.cloud) {
    const l = noteL(o),
      z = TXT[o.size] * A,
      t_ = o.tr || 0,
      P = V.rot([o.x, o.y], t_),
      w = Math.max(...l.map(x => tw_(x, z * 1.35))),
      b = [P[0] - 0.16 * A, P[1] - z - 0.16 * A, P[0] + w + 0.1 * A, P[1] + (l.length - 1) * z * 1.6 + 0.2 * A],
      c = corners(b),
      ring = [];
    c.forEach((a, i) => {
      const e = c[(i + 1) % 4],
        n = Math.max(2, Math.round(dist(a, e) / (0.3 * A)));
      for (let k = 0; k < n; k++) {
        const q = V.rot([a[0] + ((e[0] - a[0]) * k) / n, a[1] + ((e[1] - a[1]) * k) / n], -t_);
        ring.push([...q, 0.62]);
      }
    });
    out.push(path(ring, 'light', A, { closed: true, col, white: 1 }));
    l.forEach((q, i) => out.push(text([o.x, o.y], q, z, 'start', { col, d: [0, i * z * 1.6] })));
  } else if (o.k === 'text') {
    const l = noteL(o),
      z = TXT[o.size] * A;
    l.forEach((q, i) => out.push(text([o.x, o.y], q.toUpperCase(), z, 'start', { col, d: [0, i * z * 1.6] })));
    if (o.to) {
      const t_ = o.tr || 0,
        p = V.rot([o.x, o.y], t_),
        q = V.rot(o.to, t_),
        R = p[0] >= q[0] || q[0] < p[0] + z,
        e = [R ? p[0] - 0.05 * A : p[0] + Math.max(...l.map(x => x.length)) * z * CH + 0.05 * A, p[1] - z * 0.4],
        k = [e[0] + (R ? -1 : 1) * 0.1 * A, e[1]];
      leader(
        out,
        [e, k, q].map(x => V.rot(x, -t_)),
        A,
        col
      );
    }
  } else if (o.rad) {
    const a = dimEnds(o)[0],
      g = radOf(o),
      str = g
        ? 'R' + (Math.abs(g.r / 12 - Math.round(g.r / 12)) < 0.02 ? Math.round(g.r / 12) + "'" : fmt(g.r))
        : 'No curve',
      t_ = o.tr || 0,
      P = V.rot(o.to, t_),
      Q = V.rot(a, t_),
      R = P[0] >= Q[0],
      e = [P[0] - (R ? 1 : -1) * 0.04 * A, P[1]],
      k = [e[0] - (R ? 1 : -1) * 0.1 * A, e[1]];
    leader(
      out,
      [e, k, Q].map(x => V.rot(x, -t_)),
      A,
      col
    );
    out.push(text(o.to, str, S2 * A, R ? 'start' : 'end', { col, halo: 1, d: [0, 0.03 * A] }));
    if (g) [g.s.a, g.s.b].forEach(x => out.push(circ(x, 0.012 * A, 'fine', A, { dot: 1, col })));
  } else if (o.k === 'dim') dimPrims(o, A, col, out);
  return out;
}
const fmtD = L => fmt(D.tb.rd ? Math.round(L / D.tb.rd) * D.tb.rd : L),
  noteL = o => (wrapT(o.str, o.cloud ? 32 : 38).length ? wrapT(o.str, o.cloud ? 32 : 38) : ['']),
  tip = (p, u, A, col = INK) => ({
    k: 'poly',
    fill: col,
    R: [[p, V.add(V.add(p, u, 0.075 * A), V.n(u), 0.02 * A), V.add(V.add(p, u, 0.075 * A), V.n(u), -0.02 * A)]]
  }),
  leader = (out, l, A, col) => {
    out.push(path(l, 'fine', A, { col }));
    const n = l.length;
    out.push(tip(l[n - 1], V.unit(V.sub(l[n - 2], l[n - 1])), A, col));
  };
