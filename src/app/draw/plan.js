// A whole plan or section, back to front
const shownOn = (o, p) =>
  isG(o)
    ? showG(p) && (!o.in || p.when === 'after')
    : !(p.when === 'after' && o.in && isPlant(o) && !p.focus.includes('plant') && !lensHas(p, 'plant'));
// one drawing, shown as each sheet of the set needs it
function plan(A, v) {
  const c0 = CX;
  CX = pg(v.set ?? v.id);
  try {
    return inPar(v.src ? null : scope(CX), () => plan_(A, v));
  } finally {
    CX = c0;
  }
}
// how far the marks of one shape may go: past its line, but not onto a building or a raised deck, and not off the site. Plants hang over paving. Loose stone and mulch stop at it
const SPILLS = new Set(['gravel', 'fines', 'pea', 'river', 'riprap', 'mulch', 'meadow', 'long', 'fern', 'cover']),
  HANGS = new Set(['meadow', 'long', 'fern', 'cover']),
  // an edging, a curb or a wall along the line holds the stone in
  holds = o =>
    o.k === 'line' &&
    ['edging', 'wall'].includes(ty(o.type).look) &&
    !/pipe|conduit|cable|utility|swale/i.test(ty(o.type).name),
  roomOf = (r, solid, A, lines) => {
    const b = bbox(r.ps.flatMap(frC)),
      m = Math.max(0.3 * A, 40),
      box_ = toC([
        [b[0] - m, b[1] - m],
        [b[2] + m, b[1] - m],
        [b[2] + m, b[3] + m],
        [b[0] - m, b[3] + m]
      ]),
      hangs = HANGS.has(natOf(ty(r.type))),
      off = solid
        .filter(s => s.o !== r.o && !(hangs && s.low) && meet(boxP(s.ps), boxP([box_]), 0))
        .flatMap(s => s.ps),
      near = op('ctIntersection', [box_], siteP());
    if (!hangs && r.o.edging) return r.ps.map(frC);
    // only where it runs along this shape
    const near_ = Math.max(4, 0.03 * A),
      along = o =>
        segs(o.pts, o.closed).some(
          e => [0.1, 0.3, 0.5, 0.7, 0.9].filter(t => NAT_.dE(at(e, t), rings, near_) < near_).length > 1
        ),
      rings = r.ps.map(frC),
      held = hangs ? [] : lines.filter(along),
      past = held.length
        ? op(
            'ctDifference',
            held.flatMap(o => solidC(faces2(o, thickOf(ty(o.type), o) + 0.3 * A))),
            r.ps
          )
        : [],
      no = [...off, ...past];
    return (no.length ? op('ctDifference', near, no) : near).map(frC);
  };
function plan_(A, v) {
  const tp = pg(v.set ?? v.id),
    tq = !v.src
      ? !tp.labels || !(tp.when === 'after' && tp.focus.includes('plant') && tp.tags === false)
      : !!byId(v.set ?? v.id) && !tp.labels;
  v = {
    set: v.set ?? v.id,
    hatch: v.fills !== false,
    hide: v.hide || '',
    src: v.src,
    turn: v.turn,
    ins: v.on === v.set
  };
  UPR = rad((v.src ? v.turn : layOf(pg(v.set)).turn) || 0);
  const out = [],
    c = v.set,
    P_ = pg(c),
    W_ = P_.when,
    p = phOf(c),
    all = resolve(p, true),
    D_ = W_ === 'remove',
    Pl = !P_.focus.includes('ground') && !lensHas(P_, 'ground'),
    tone = o =>
      D_ || (W_ === 'after' && (!o.in || (!P_.focus.includes(ty(o.type).plan) && ty(o.type).plan !== 'base')))
        ? GRAY
        : INK,
    hid = r => (r.o ? unseen(r.o, v.hide) : false);
  if (!D_)
    real(p)
      .filter(
        o =>
          isFoot(o) &&
          !unseen(o, v.hide) &&
          !(W_ === 'after' && o.in && !P_.focus.includes('furnish') && !lensHas(P_, 'furnish'))
      )
      .forEach(o => out.push({ k: 'poly', R: [flat(o.pts, true)], fill: '#ececec' }));
  // on the screen only, faint
  if (SCRN && !v.src && !WIRE)
    beyond(p).forEach(r => {
      if (hid(r) || (D_ && r.o.out)) return;
      const l = [],
        R_ = r.ps.map(frC);
      if (!D_ && !Pl && v.hatch) paint(l, R_, ty(r.type), A, r.pts, r.o);
      R_.forEach(q => l.push(path(q, penOf(ty(r.type), A, r.o), A, { closed: true, col: tone(r.o) })));
      out.push(...l.map(q => ({ ...q, faint: 1 })));
    });
  // loose stone and plants cross their own line a little, over the ground next to them. The line stays on top
  const spilt = [],
    lines = real(p).filter(o => o.type !== undefined && holds(o) && !unseen(o, v.hide)),
    solid = all.flatMap(r => {
      if (!r.ps.length || !r.o || hid(r)) return [];
      const t = ty(r.type),
        low = t.look !== 'building' && !(r.o.h > 0);
      return low && (!hardT(t) || SPILLS.has(natOf(t))) ? [] : [{ ...r, low }];
    });
  all.forEach(r => {
    if (!r.ps.length || hid(r) || r.band || D_ || Pl || !v.hatch) return;
    const R_ = r.ps.map(frC),
      t = ty(r.type);
    paint(
      out,
      R_,
      t,
      A,
      r.o && r.pts,
      r.o,
      r.o && SPILLS.has(natOf(t)) && { out: spilt, room: roomOf(r, solid, A, lines) }
    );
  });
  out.push(...spilt);
  const MS_ = [],
    under = out.length;
  // what was marked to come out, lightly hatched
  if (D_)
    all
      .filter(r => r.o && r.o.out === 1 && !r.band && !r.ring && r.ps.length && !hid(r) && !moveOf(r.o))
      .forEach(r => hatch(out, r.ps.map(frC), 'diagonal', A));
  all
    .filter(r => r.o && !r.band && !hid(r) && !(D_ && r.o.out))
    .forEach(r =>
      edges(r, all).forEach(l => {
        out.push(path(l, r.ring ? 'fine' : penOf(ty(r.type), A, r.o), A, { col: r.ring ? GRAY : tone(r.o) }));
        if (r.o.edging && !r.ring) out.push(path(l, truePen(THICK.edging, A), A, { col: tone(r.o) }));
      })
    );
  sites().forEach(x => out.push(path(x.pts, 'light', A, { closed: true, dash: LOOK.property.dash.map(d => d * A) })));
  const st = real(p).filter(o => !unseen(o, v.hide));
  if (!D_)
    st.filter(isFoot).forEach(o => {
      if (P_.when === 'after' && o.in && !P_.focus.includes('furnish') && !lensHas(P_, 'furnish')) return;
      out.push(path(o.pts, 'fine', A, { closed: true, col: '#777777', dash: [0.05 * A, 0.03 * A] }));
    });
  if (showG(P_)) {
    const n0 = out.length;
    gradePrims(out, A, P_);
    if (lensHas(P_, 'grade')) for (let i = n0; i < out.length; i++) out[i].col = GRAY;
  }
  st.filter(o => o.type !== undefined && !isG(o) && o.k !== 'area' && !(D_ && o.out))
    .sort((a, b) => isPlant(a) - isPlant(b))
    .forEach(o => {
      if (!shownOn(o, P_)) return;
      JOIN = joins(o) ? 1 : 0;
      if (JOIN) MS_.push([o, tone(o)]);
      try {
        itemPrims(isPlant(o) && tq ? { ...o, quiet: 1 } : o, A, tone(o), out);
      } finally {
        JOIN = 0;
      }
    });
  const flat_ = [];
  if (MS_.length) massPrims(out, MS_, A, Pl && P_.focus.includes('plant') ? flat_ : null);
  // on the tones and patterns, under every line
  if (P_.shade !== false && !D_ && P_.focus.some(f => f !== 'grade'))
    flat_.push(
      ...shadowPrims(
        st.filter(
          o =>
            o.type !== undefined && shownOn(o, P_) && !(W_ === 'after' && o.in && !P_.focus.includes(ty(o.type).plan))
        ),
        c,
        // a shape cut in two casts as both parts
        all.reduce(
          (m, r) => (r.o && !r.band && !r.ring ? m.set(r.o.id, [...(m.get(r.o.id) || []), ...r.ps]) : m),
          new Map()
        )
      )
    );
  out.splice(under, 0, ...flat_);
  const gone = [];
  if (D_ || (P_.rem && W_ === 'after' && (!v.src || v.ins)))
    items()
      .filter(o => o.out === 1 && !unseen(o, v.hide))
      .forEach(o => {
        const m = moveOf(o);
        // a heavy dashed line comes out, a thinner one goes somewhere else on site
        const w = m ? 'medium' : 'heavy';
        out.push(
          o.pts
            ? path(o.pts, w, A, { closed: closed(o), dash: [0.11 * A, 0.055 * A] })
            : circ([o.x, o.y], wide(o) * 6, w, A, { dash: [0.07 * A, 0.04 * A] })
        );
        if (m) {
          gone.push(o);
          out.push(
            m.pts ? path(m.pts, 'light', A, { closed: closed(m) }) : circ([m.x, m.y], wide(m) * 6, 'light', A)
          );
        }
      });
  moveArrows(gone).forEach(([q, w]) => {
    const u = V.unit(V.sub(w, q)),
      r = 0.09 * A;
    if (dist(q, w) < r) return;
    out.push(
      path([q, w], 'light', A, { dash: [0.12 * A, 0.06 * A] }),
      ...[0.45, -0.45].map(t => path([w, V.add(w, V.rot(u, t), -r)], 'light', A))
    );
  });
  if (!v.src)
    D.items
      .filter(o => o.type === undefined && !o.only && !unseen(o) && (o.set === c || o.set === 'all') && !insetOf(o))
      .forEach(o => itemPrims({ ...o, tr: rad(layOf(P_).turn) }, A, INK, out));
  return out;
}
function secPrims(f, out) {
  if (f.own) return;
  const A = f.scale,
    s = section(f),
    X = s.X,
    Pz = s.Pz,
    pts = (a, b, o) => [
      [a, -(Pz(a + 0.01) + o)],
      ...s.P.filter(q => q[0] > a + 0.5 && q[0] < b - 0.5).map(q => [q[0], -(q[1] + o)]),
      [b, -(Pz(b - 0.01) + o)]
    ],
    strip = (a, b, h0, h1) => [...pts(a, b, h0 * X), ...pts(a, b, h1 * X).reverse()];
  const draw = u => {
    const c = u.s,
      g = -u.g,
      w = u.w / 2,
      h = u.look === 'wall' ? u.h * X : u.h,
      col = u.far || u.d > u.w / 4 ? GRAY : INK,
      el = (cy, rx, ry, from = 0, to = 1) =>
        Array.from({ length: 25 }, (_, i) => {
          const a = (from + ((to - from) * i) / 24) * 2 * Math.PI;
          return [c + rx * Math.cos(a), cy + ry * Math.sin(a)];
        }),
      bx = (a, b, y0, y1) =>
        path(
          [
            [a, y0],
            [a, y1],
            [b, y1],
            [b, y0]
          ],
          'light',
          A,
          { closed: true, col, white: 1 }
        );
    if (u.look === 'run') {
      const top = u.P.map(q => [q[0], -q[1] - h]),
        bot = u.P.map(q => [q[0], -q[1]]);
      out.push(path([...top, ...bot.slice().reverse()], 'fine', A, { closed: true, col, white: 1 }));
      if (u.P.length < 90)
        u.P.forEach(q =>
          out.push(
            path(
              [
                [q[0], -q[1]],
                [q[0], -q[1] - h]
              ],
              'fine',
              A,
              { col }
            )
          )
        );
      return;
    }
    if ((D.blocks[u.id] || {}).side) return blockPrims(out, { k: 'point', type: u.id, x: c, y: g, only: 1 }, A, col);
    if (u.look === 'tree') {
      if (u.plain)
        out.push(
          path(
            [
              [c, g],
              [c, g - h * 0.45]
            ],
            'light',
            A,
            { col }
          ),
          path(el(g - h * 0.65, w, h * 0.35), 'fine', A, { closed: true, col })
        );
      else symbol(out, [c, g], { look: 'treeside', weight: 'light', th: h }, u.w / 12, A, col);
    } else if (u.look === 'evergreen')
      out.push(
        path(
          [
            [c, g],
            [c, g - h * 0.1]
          ],
          'medium',
          A,
          { col }
        ),
        path(
          [
            [c - w, g - h * 0.08],
            [c - w * 0.45, g - h * 0.5],
            [c, g - h],
            [c + w * 0.45, g - h * 0.5],
            [c + w, g - h * 0.08]
          ],
          'light',
          A,
          { closed: true, col, white: 1 }
        )
      );
    else if (u.look === 'shrub' || u.look === 'perennial' || u.look === 'boulder')
      out.push(path(el(g, w, h, 0.5, 1), 'light', A, { closed: true, col, white: 1 }));
    else if (u.look === 'light')
      out.push(
        path(
          [
            [c, g],
            [c, g - h],
            [c + 12, g - h]
          ],
          'medium',
          A,
          { col }
        )
      );
    else if (u.look === 'bench')
      out.push(
        bx(c - w + 3, c - w + 7, g, g - h),
        bx(c + w - 7, c + w - 3, g, g - h),
        bx(c - w, c + w, g - h + 3, g - h)
      );
    else if (u.look === 'wall') {
      const q = [
        [c - w, g + 10 * X],
        [c - w, g - h],
        [c + w, g - h],
        [c + w, g + 10 * X]
      ];
      out.push({ k: 'poly', R: [q], fill: '#d9d9d9' }, path(q, 'medium', A, { closed: true }));
      if (s.any) out.push(text([c, g - h], 'TW ' + fmtE(u.top), S1 * A, 'middle', { halo: 1, d: [0, -0.05 * A] }));
    } else out.push(bx(c - w, c + w, g, g - h));
  };
  const far = s.up.filter(u => u.far);
  far.forEach((u, i) => {
    if (far.length - i > 30) u.plain = 1;
    draw(u);
  });
  if (s.back)
    out.push(
      path(
        s.back.map(q => [q[0], -q[1]]),
        'fine',
        A,
        { col: GRAY }
      )
    );
  const G = [...s.P.map(q => [q[0], -q[1]]), [s.L, s.down], [0, s.down]];
  out.push({ k: 'poly', R: [G], fill: '#ffffff' });
  hatch(out, [G], 'earth', A);
  if (s.E) {
    let r = null;
    const l = [];
    s.E.forEach(q => {
      if (Pz(q[0]) > q[1] + 0.4) {
        if (!r) l.push((r = []));
        r.push(q);
      } else r = null;
    });
    l.filter(r => r.length > 1).forEach(r => {
      const q = [
        ...r.map(p => [p[0], -Pz(p[0])]),
        ...r
          .slice()
          .reverse()
          .map(p => [p[0], -p[1]])
      ];
      out.push({ k: 'poly', R: [q], fill: '#ffffff' });
      hatch(out, [q], 'diagonal', A);
    });
  }
  s.cuts.forEach(c => {
    const t = ty(c.type);
    if (t.look === 'building')
      out.push(
        path(
          [
            [c.a, -Pz(c.a + 1)],
            [c.a, -Pz((c.a + c.b) / 2) - t.height_ft * 12],
            [c.b, -Pz((c.a + c.b) / 2) - t.height_ft * 12],
            [c.b, -Pz(c.b - 1)]
          ],
          'cut',
          A,
          { closed: true, white: 1 }
        )
      );
    let h = 0;
    layersOf(t.layers).forEach(l => {
      const q = strip(c.a, c.b, h, h - l.d);
      out.push({ k: 'poly', R: [q], fill: '#ffffff' });
      paint(out, [q], DM[l.name] ? ty(DM[l.name]) : { fill: 'gray' }, A);
      out.push(path(q, 'light', A, { closed: true }));
      h -= l.d;
    });
  });
  if (s.E)
    out.push(
      path(
        s.E.map(q => [q[0], -q[1]]),
        'light',
        A,
        { dash: [0.07 * A, 0.045 * A] }
      )
    );
  out.push(
    path(
      s.P.map(q => [q[0], -q[1]]),
      'heavy',
      A
    )
  );
  s.up.filter(u => !u.far).forEach(draw);
  if (s.E) {
    const m = s.E.reduce(
      (b, q) => {
        const d = Math.abs(q[1] - Pz(q[0]));
        return d > b[1] && q[0] > 0.5 * A && q[0] < s.L - 0.5 * A ? [q, d] : b;
      },
      [null, 0]
    )[0];
    if (m)
      out.push(
        text([m[0], -m[1]], 'EXISTING GRADE', S1 * A, 'middle', {
          halo: 1,
          d: [0, m[1] > Pz(m[0]) ? -0.045 * A : 0.105 * A]
        })
      );
  }
  const seen_ = new Set(),
    rows = [-1 / 0, -1 / 0, -1 / 0];
  s.cuts.forEach(c => {
    const t = ty(c.type),
      nm = t.name.toUpperCase(),
      m = (c.a + c.b) / 2,
      w = (lw_(nm, S1) / 2) * A;
    if (seen_.has(nm) && c.b - c.a < w * 2) return;
    seen_.add(nm);
    const i = rows.findIndex(x => m - w > x + 0.06 * A);
    if (i < 0) return;
    rows[i] = m + w;
    const y = s.down + 0.13 * A + i * 0.12 * A,
      d = layersOf(t.layers).reduce((a, l) => a + l.d, 0);
    out.push(
      path(
        [
          [m, -Pz(m) + (d / 2) * X],
          [m, y - 0.09 * A]
        ],
        'fine',
        A,
        { col: GRAY }
      ),
      text([m, y], nm, S1 * A, 'middle', { halo: 1 })
    );
  });
  if (s.any) {
    const st = [0.5, 1, 2, 5, 10, 20, 50].find(v => (v * 12 * X) / A >= 0.15) || 100,
      a = s.ref + s.lo / 12 / X,
      b = s.ref + s.hi / 12 / X;
    for (let z = Math.floor(a / st) * st; z <= Math.ceil(b / st) * st + 0.001; z += st) {
      const y = -(z - s.ref) * 12 * X;
      out.push(
        path(
          [
            [-0.12 * A, y],
            [-0.04 * A, y]
          ],
          'fine',
          A
        ),
        text([-0.15 * A, y], fmtE(z), S1 * A, 'end', { d: [0, 0.022 * A] })
      );
    }
  }
}
