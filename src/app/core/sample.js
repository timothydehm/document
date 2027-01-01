// The sample lot
function sample() {
  let n = 1;
  const P = l => l.map(p => [p[0] * F, p[1] * F]),
    R = (a, b, c, d) =>
      P([
        [a, b],
        [c, b],
        [c, d],
        [a, d]
      ]),
    o = x => ({ id: n++, in: 1, ...x }),
    ar = (type, pts, x) => o({ k: 'area', type, pts, ...x }),
    ln = (type, pts, x) => o({ k: 'line', type, pts, ...x }),
    pt = (type, x, y, z) => o({ k: 'point', type, x: x * F, y: y * F, ...z }),
    fl = (type, pts, x) => o({ k: 'fill', type, pts, ...x });
  const pave = ar('paving', R(16, 48, 22, 120)),
    grav = ar('gravel', R(9, 30, 29, 50)),
    rock = pt('boulder', 34, 64, { in: 0, out: 1 });
  const items = [
    ar('concrete', R(28, 78, 38, 120), { in: 0, out: 1 }),
    pt('AR', 31, 16, { in: 0, w: 26, h: 30 }),
    rock,
    pave,
    grav,
    ar(
      'mulch',
      smoothPath(
        P([
          [3, 57],
          [17, 55],
          [19, 70],
          [12, 84],
          [4, 80]
        ]),
        true
      )
    ),
    pt('boulder', 6, 42, { from: rock.id }),
    pt('bench', 10.8, 40, { rot: 90 }),
    pt('bench', 27.2, 40, { rot: 90 }),
    ln(
      'wall',
      P([
        [30.7, 30],
        [30.7, 50]
      ]),
      { note: '' }
    ),
    fl(
      'bollard',
      P([
        [15, 56],
        [15, 116]
      ]),
      { row: 1 }
    ),
    ln(
      'fence',
      P([
        [16, 119],
        [1, 119],
        [1, 1],
        [39, 1],
        [39, 119],
        [22, 119]
      ])
    ),
    ar(
      'meadow',
      smoothPath(
        P([
          [2, 3],
          [20, 2],
          [22, 14],
          [14, 26],
          [3, 25]
        ]),
        true
      )
    ),
    pt('AC', 31, 66),
    pt('AC', 32, 86),
    pt('QB', 9, 104),
    fl('CS', R(3.5, 59, 14, 79)),
    o({
      k: 'dim',
      set: 'mat',
      a: [9 * F, 30 * F],
      b: [29 * F, 30 * F],
      ra: { id: grav.id, k: 'v', i: 0 },
      rb: { id: grav.id, k: 'v', i: 1 },
      ax: 'h',
      off: -3 * F
    }),
    o({
      k: 'dim',
      set: 'mat',
      a: [29 * F, 30 * F],
      b: [29 * F, 50 * F],
      ra: { id: grav.id, k: 'v', i: 1 },
      rb: { id: grav.id, k: 'v', i: 2 },
      ax: 'v',
      off: 3 * F
    }),
    o({
      k: 'dim',
      set: 'mat',
      a: [16 * F, 108 * F],
      b: [22 * F, 108 * F],
      ra: { id: pave.id, k: 'e', i: 3, t: 1 / 6 },
      rb: { id: pave.id, k: 'e', i: 1, t: 5 / 6 },
      ax: 'h',
      off: 0
    }),
    o({
      k: 'dim',
      set: 'mat',
      a: [0, 108 * F],
      b: [16 * F, 108 * F],
      ra: { id: 0, k: 'e', i: 3, t: 0.1 },
      rb: { id: pave.id, k: 'e', i: 3, t: 1 / 6 },
      ax: 'h',
      off: 0
    })
  ];
  const S2 = n++,
    T2 = p => [
      p[0] * Math.cos(0.28) - p[1] * Math.sin(0.28) + 92,
      p[0] * Math.sin(0.28) + p[1] * Math.cos(0.28) + 14
    ],
    Q = l => P(l.map(T2));
  items.push(
    ar(
      'gravel',
      smoothPath(
        Q([
          [0, 38],
          [14, 34],
          [26, 46],
          [40, 44],
          [40, 49],
          [24, 51],
          [13, 39],
          [0, 43]
        ]),
        true
      )
    ),
    ln(
      'fence',
      Q([
        [1, 79],
        [1, 1],
        [39, 1],
        [39, 79]
      ])
    ),
    ...[
      [8, 14],
      [21, 17],
      [33, 14]
    ].map(p => pt('QB', ...T2(p), { w: 16 })),
    ...[
      [9, 62],
      [20, 68],
      [31, 62]
    ].map(p => pt('AC', ...T2(p))),
    pt('bench', ...T2([20, 40]), { rot: 16 })
  );
  const seat = ar(
    'paving',
    circlePts(
      T2([20, 41]).map(v => v * F),
      7 * F
    )
  );
  items.push(seat);
  const L1 = n++,
    L2 = n++,
    L3 = n++,
    frames = [
      'Existing Conditions',
      'Demolition Plan',
      'Materials Plan',
      'Planting Plan',
      'Layout Plan',
      'Details'
    ].map(t => ({ id: n++, t: 'sheet', ...pageFrom(t), x: 0, y: 0, lay: L1 }));
  frames[1].notes = 'Call before you dig. Protect the maple and its roots.';
  Object.assign(frames[4], { lay: L2, title: 'Patio Layout', labels: true });
  delete frames[5].lay;
  const pg6 = { id: n++, t: 'sheet', ...pageFrom('Layout Plan'), title: 'Side Lot Layout', x: 0, y: 0, lay: L3 };
  items.forEach(o => {
    if (o.set) o.set = frames[4].id;
  });
  const on = frames[5].id;
  frames.splice(5, 0, pg6);
  {
    const c = Q([
        [0, 0],
        [40, 0],
        [40, 80]
      ]),
      e = at(segs(seat.pts, true)[1], 0.8);
    items.push(
      o({
        k: 'dim',
        set: pg6.id,
        a: c[0],
        b: c[1],
        ra: { id: S2, k: 'v', i: 0 },
        rb: { id: S2, k: 'v', i: 1 },
        off: -4 * F
      }),
      o({
        k: 'dim',
        set: pg6.id,
        a: c[1],
        b: c[2],
        ra: { id: S2, k: 'v', i: 1 },
        rb: { id: S2, k: 'v', i: 2 },
        off: -4 * F
      }),
      o({
        k: 'dim',
        rad: 1,
        set: pg6.id,
        a: e,
        b: e,
        ra: { id: seat.id, k: 'e', i: 1, t: 0.8 },
        to: T2([33, 60]).map(v => v * F),
        off: 0
      })
    );
  }
  const W = n++,
    dr_ = x => frames.push({ id: n++, t: 'draw', on, ...x });
  frames.push({ id: W, t: 'draw', on, key: 'wall', title: 'Low wall', scale: 24, about: 'wall' });
  dr_({ key: 'paving', about: 'paving', title: 'Paving', scale: 12 });
  dr_({ key: '*tree', about: '*tree', title: 'Tree planting', scale: 24 });
  {
    const sp = (x, y, el) => o({ k: 'point', type: 'spot', x: x * F, y: y * F, in: 0, el });
    items.push(sp(2, 2, 100.9), sp(38, 2, 100.7), sp(38, 118, 100), sp(2, 118, 100.2), sp(24, 58, 100.5));
    items.find(q => q.type === 'mulch').rise = -0.75;
    items.find(q => q.type === 'paving').fa = 180;
    const gp = { id: n++, t: 'sheet', ...pageFrom('Grading Plan'), x: 0, y: 0, lay: L1 },
      se = { id: n++, t: 'sheet', ...pageFrom('Sections'), x: 0, y: 0 };
    frames.splice(3, 0, gp);
    frames.splice(
      frames.findIndex(f => f.kind === 'detail'),
      0,
      se
    );
    frames.push({
      id: n++,
      t: 'section',
      on: se.id,
      a: [0, 68 * F],
      b: [40 * F, 68 * F],
      scale: 96,
      deep: 40,
      title: 'Section A',
      mark: 'A',
      set: gp.id
    });
  }
  return {
    name: 'Sample lot',
    scale: 240,
    base: 'lawn',
    tb: { address: '1234 Sample Avenue, Cleveland, OH 44103', date: today(), paper: '8.5x11', num: 'n' },
    labs: {},
    loc: { lat: '', lon: '', north: 0 },
    sites: [
      { id: 0, k: 'site', name: 'Main Lot', pts: R(0, 0, 40, 120) },
      {
        id: S2,
        k: 'site',
        name: 'Side Lot',
        pts: Q([
          [0, 0],
          [40, 0],
          [40, 80],
          [0, 80]
        ])
      }
    ],
    items,
    frames,
    lays: [
      { id: L1, c: [0, 0], scale: 240, turn: 0, auto: true },
      { id: L2, c: [22 * F, 50 * F], scale: 60, turn: -90, auto: false },
      { id: L3, c: [0, 0], scale: 120, turn: 0, auto: true, par: S2, square: 1 }
    ],
    types: sampleT(),
    field: null,
    hide: [],
    next: n,
    fresh: W,
    v: 11
  };
}
const sampleT = () => defTypes().map(t => (t.id === 'bollard' ? { ...t, width_ft: 0.7, spacing_ft: 15 } : t));
