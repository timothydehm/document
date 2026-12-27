// Hatches. Lines are exact, and only what is inside them looks natural
const INK = '#141414',
  GRAY = '#8e8e8e',
  RED = '#d9381e',
  path = (pts, pen, A, x = {}) => ({ k: 'path', pts, pen, A, ...x }),
  circ = (c, r, pen, A, x = {}) => ({ k: 'circ', c, r, pen, A, ...x }),
  text = (p, str, size, anchor = 'middle', x = {}) => ({ k: 'text', p, str: String(str), size, anchor, ...x });
// every hatch on a plan is drawn with one pen in one gray. Where it should look darker it has more lines, never thicker ones
const HPEN = { w: 0.0032, col: '#a0a0a0', dot: 0.0062 },
  HATCH = '#b9b9b9',
  PAT = {
    mulch: { h: [[45, 0.06]] },
    lawn: { tuft: 0.17 },
    across: { h: [['a', 0.036]] },
    diagonal: { h: [[45, 0.06]] },
    cross: {
      h: [
        [45, 0.06],
        [-45, 0.06]
      ]
    },
    stipple: { dots: 0.055 },
    tufts: { tuft: 0.17 },
    stone: { pebble: 0.085 },
    earth: { earth: 0.17 },
    concrete: { fleck: 0.085 },
    ripple: { wave: 0.13 }
  },
  // on a plan the tone does the work, so the marks over it are few and pale
  QUIET = {
    stipple: { dots: 0.125, w: 0.013 },
    tufts: { tuft: 0.24 },
    stone: { pebble: 0.15 },
    lawn: null,
    mulch: null
  },
  flatFill = t => ({ gray: '#ebebeb', dark: '#6b6b6b' })[t.fill];
/* Tones: a material with no hatch is one flat gray. It comes from what the thing is made of, until someone picks another */
const TONES = ['#ffffff', '#f4f4f4', '#ebebeb', '#dedede', '#d0d0d0', '#bfbfbf', '#6b6b6b'],
  TONE_NAMES = ['White', 'Palest', 'Pale', 'Light', 'Medium', 'Deep', 'Dark'],
  // the first that fits
  TONE_OF = [
    [/asphalt|rubber/i, 4],
    [/crushed|decomposed|gravel|dust|screening|\bsand\b/i, 2],
    [/granite|limestone|slate|flagstone|bluestone|sandstone|boulder|\bstone\b/i, 3],
    [/brick|paver/i, 2],
    [/mulch|chips?\b|compost|soil/i, 2]
  ],
  toned = t => t.plan === 'ground' || t.plan === 'furnish',
  usualTone = t => {
    if (t.look === 'lawn') return 0;
    if (t.look === 'meadow') return 1;
    if (t.look === 'building') return 2;
    if (t.fill === 'dark') return 6;
    const words = [t.name, t.made, (layersOf(t.layers)[0] || {}).name].join(' '),
      f = TONE_OF.find(([r]) => r.test(words));
    return f ? f[1] : t.fill === 'gray' || t.look === 'mulch' ? 2 : t.group === 'Hardscape' ? 1 : 0;
  },
  // a hatch is line work on white. The gray is for what has no lines of its own
  hatched = t => !!(JN[t.fill] || NATF[t.fill] || (PAT[t.fill] && QUIET[t.fill] !== null)),
  toneN = t => (hatched(t) ? 0 : TONES[t.tone] ? +t.tone : usualTone(t)),
  toneOf = t => (toned(t) ? TONES[toneN(t)] : flatFill(t));
// a hard material starts out unlike the others in the drawing. n: the gray to stay near
function ownTone(t, n = usualTone(t)) {
  if (t.tone || hatched(t) || !hardT(t) || t.kind !== 'area') return;
  const look = (n, t) => n + (JN[t.fill] || QUIET[t.fill] || NATF[t.fill] ? t.fill : ''),
    taken = new Set(
      D.types
        .filter(x => x !== t && x.plan === 'ground' && D.items.some(o => o.type === x.id && !o.only))
        .map(x => look(toneN(x), x))
    ),
    free = [0, 1, -1, 2, -2, 3, -3, -4].map(d => n + d).find(v => v > 0 && v < 6 && !taken.has(look(v, t)));
  if (free !== undefined && free !== usualTone(t)) t.tone = String(free);
}
// which texture a material is drawn with, if any
const NATF = {
    gravel: 'gravel',
    fines: 'fines',
    pea: 'pea',
    river: 'river',
    chips: 'mulch',
    grass: 'lawn',
    drifts: 'meadow',
    long: 'long',
    fern: 'fern'
  },
  natOf = t =>
    NATF[t.fill] || (t.plan === 'detail' && { dgravel: 'gravel', dstone: 'gravel', dmulch: 'mulch' }[t.id]) || '';
let UPR = 0;
/* plants of one kind that touch become one mass. Every center stays */
let JOIN = 0;
const joins = o => isPlant(o) && !artOf(o) && (o.k === 'point' || o.k === 'fill'),
  circlesOf = o => {
    const r = wide(o) * 6;
    return (o.k === 'fill' ? spots(o) : [[o.x, o.y]]).map(c => [c[0], c[1], r]);
  };
const CANOPY = { tree: 1, shrub: 2, perennial: 1, evergreen: 3 };
// tint: a flat gray for each kind of plant, laid under everything else
function massPrims(out, L, A, tint) {
  for (const S_ of ['tree', 'shrub', 'perennial']) {
    const G = new Map();
    L.forEach(([o, col]) => {
      const k = ty(o.type).look;
      if ((k === 'evergreen' ? 'tree' : k) !== S_) return;
      const id = o.type + (isET(o) ? trN(o) : '') + col;
      if (!G.has(id)) G.set(id, { t: ty(o.type), col, C: [] });
      G.get(id).C.push(...circlesOf(o));
    });
    let top = [];
    [...G.values()]
      .sort((a, b) => (b.col === INK) - (a.col === INK) || b.C[0][2] - a.C[0][2])
      .forEach(g => {
        const pen = 'light',
          me = NAT_.keep(
            'm' +
              NAT_.sum([g.C]) +
              g.C.map(c => c[2])
                .join()
                .slice(0, 300),
            () =>
              op(
                'ctUnion',
                g.C.map(c =>
                  toC(
                    Array.from({ length: 96 }, (_, i) => [
                      c[0] + c[2] * Math.cos((i * Math.PI) / 48),
                      c[1] + c[2] * Math.sin((i * Math.PI) / 48)
                    ])
                  )
                ),
                []
              )
          ),
          R = (top.length ? op('ctDifference', me, top) : me).map(frC),
          T_ = top.map(frC);
        R.forEach(r => {
          let run = [];
          const n = r.length,
            on = r.map((a, i) => {
              const b = r[(i + 1) % n];
              return !(T_.length && NAT_.dE([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], T_, 1) < 0.12);
            });
          if (on.every(Boolean)) return out.push(path(r, pen, A, { closed: true, col: g.col }));
          const s0 = on.findIndex((v, i) => v && !on[(i - 1 + n) % n]);
          if (s0 < 0) return;
          for (let q = 0; q < n; q++) {
            const i = (s0 + q) % n;
            if (on[i]) {
              if (!run.length) run.push(r[i]);
              run.push(r[(i + 1) % n]);
            } else if (run.length) {
              out.push(path(run, pen, A, { col: g.col }));
              run = [];
            }
          }
          if (run.length) out.push(path(run, pen, A, { col: g.col }));
        });
        if (tint && R.length) tint.push({ k: 'poly', R, fill: TONES[CANOPY[g.t.look] || 1] });
        top = top.length ? op('ctUnion', top, me) : me;
      });
  }
}

function cells(R_, g, fn) {
  const b = bbox(R_.flat()),
    R = R_.map(p => p.map(q => ({ X: q[0] * K, Y: q[1] * K })));
  if (((b[2] - b[0]) * (b[3] - b[1])) / g / g > 9000) return;
  for (let j = Math.floor(b[1] / g); j * g < b[3]; j++)
    for (let i = Math.floor(b[0] / g); i * g < b[2]; i++) {
      const c = [(i + 0.5 + (j & 1) * 0.5) * g, (j + 0.5) * g];
      fn(c, i, j, q => inRings(q, R));
    }
}
// a whole pattern is one stroke, so it stays light on the page and quick on the screen
function hatch(out, R_, fill, A, along = 0, col = HATCH, m = PAT[fill]) {
  if (NATF[fill]) return NAT_.grain(out, R_, NATF[fill], A);
  if (!m) return;
  const S = [],
    g =
      Math.min(
        ...(m.h || []).map(x => x[1]),
        m.dots || 9,
        m.tuft || 9,
        m.pebble || 9,
        m.earth || 9,
        m.fleck || 9,
        m.wave || 9
      ) * A,
    rnd = n => (((Math.sin(n) * 43758.5) % 1) + 1) % 1;
  (m.h || []).forEach(([d, q]) =>
    scanR(R_, d === 'a' ? along + 90 : d, q * A, (a, b, y, back) => S.push([back([a, y]), back([b, y])]))
  );
  if (m.dots)
    scanR(R_, 0, g, (a, b, y, _, k) => {
      for (let x = Math.ceil(a / g) * g + (k & 1 ? g / 2 : 0); x < b; x += g) {
        const q = [x + (rnd(x * 1.9 + k * 78.2) - 0.5) * g * 0.7, y + (rnd(x * 3.1 + k * 12.7) - 0.5) * g * 0.7];
        if (m.w) {
          // a round dot, and only where all of it fits
          const d = 0.02 * A;
          if (
            ![
              [d, 0],
              [-d, 0],
              [0, d],
              [0, -d]
            ].every(c => inR(V.add(q, c), R_))
          )
            continue;
        }
        S.push([q, [q[0] + (m.w ? 0.001 : 0.007) * A, q[1]]]);
      }
    });
  if (m.tuft)
    scanR(R_, 0, g, (a, b, y, _, k) => {
      const u = 0.021 * A;
      for (let x = Math.ceil(a / g) * g + (k & 1 ? g / 2 : 0); x < b; x += g) {
        const j = x + (rnd(x * 12.9 + k * 78.2) - 0.5) * g * 0.5,
          v = y + (rnd(x * 4.7 + k * 31.3) - 0.5) * g * 0.6;
        if (j - u * 2 > a && j + u * 2 < b && inR([j, v], R_) && inR([j, v - 4 * u], R_))
          [
            [-0.75, 1.5, -2, 2],
            [-0.35, 2, -0.85, 3.4],
            [0, 2, 0.1, 3.9],
            [0.4, 2, 1, 3.3],
            [0.75, 1.4, 2.1, 1.9]
          ].forEach(q =>
            S.push([
              [j, v],
              [j + q[0] * u, v - q[1] * u],
              [j + q[2] * u, v - q[3] * u]
            ])
          );
      }
    });
  // aggregate: mostly sand, with a chip here and there
  if (m.fleck)
    scanR(R_, 0, g, (a, b, y, _, k) => {
      for (let x = Math.ceil(a / g) * g; x < b; x += g) {
        const n = q => rnd(x * 1.7 + k * 41.3 + q * 9.1),
          c = [x + (n(1) - 0.5) * g, y + (n(2) - 0.5) * g],
          r = 0.013 * A;
        if (![0, 1, 2, 3].every(q => inR(V.add(c, V.rot([2 * r, 0], (q * Math.PI) / 2)), R_))) continue;
        if (n(3) > 0.2) S.push([c, [c[0] + 0.001 * A, c[1]]]);
        else S.push([0, 1, 2, 0].map(q => V.add(c, V.rot([r * (1 + n(q + 4)), 0], n(8) * 6 + q * 2.1))));
      }
    });
  if (m.wave)
    scanR(R_, 0, g * 0.6, (a, b, y, _, k) => {
      const l = g * 0.42;
      for (let x = Math.floor(a / g / 2.4) * g * 2.4; x < b; x += g * 2.4) {
        const n = q => rnd(x * 2.3 + k * 57.7 + q * 5.3),
          x0 = x + n(1) * g,
          c = 2 + Math.floor(n(2) * 3),
          p = Array.from({ length: c * 8 + 1 }, (_, i) => [
            x0 + (i * l) / 8,
            y + Math.sin((i * Math.PI) / 4) * 0.007 * A
          ]);
        if (n(3) > 0.12 && p.every(q => inR(q, R_))) S.push(p);
      }
    });
  if (m.earth)
    cells(R_, g, (c, i, j, in_) => {
      const s = (i + j) & 1 ? 1 : -1,
        h = g * 0.36;
      [-1, 0, 1].forEach(q => {
        const o = q * h * 0.55,
          a = [c[0] - h + o, c[1] - s * h - s * o],
          b = [c[0] + h + o, c[1] + s * h - s * o];
        if (in_(a) && in_(b)) S.push([a, b]);
      });
    });
  if (m.pebble)
    cells(R_, g, (c, i, j, in_) => {
      const q = n => rnd(i * 127.1 + j * 311.7 + n * 74.7),
        a = q(1) * Math.PI,
        w = g * (0.3 + 0.14 * q(2)),
        h = w * (0.5 + 0.25 * q(3)),
        p = [0, 1, 2, 3, 4, 5, 6, 7].map(k =>
          V.add(c, V.rot([w * Math.cos(k * 0.8976), h * Math.sin(k * 0.8976)], a))
        );
      if (p.every(in_)) S.push(p);
    });
  if (S.length) out.push({ k: 'hatch', S, g, A, col, pen: 'fine', ...(m.w ? { w: m.w, dot: !!m.dots } : {}) });
}
const alongOf = p => {
    const e = segs(p, true)
      .filter(x => !x.k)
      .sort((a, b) => slen(b) - slen(a))[0];
    if (!e) return 0;
    const u = tan(e, 0);
    return (Math.atan2(u[1], u[0]) * 180) / Math.PI;
  },
  // over: where a natural hatch may cross its line, and the list its marks go in to be drawn on the ground around it
  paint = (out, R_, t, A, pts, o, over) => {
    const f = toneOf(t);
    if (f && f !== TONES[0]) out.push({ k: 'poly', R: R_, fill: f });
    if (JN[t.fill]) {
      finPrims(out, R_, t, A, o);
      jointPrims(out, R_, t, A, pts, o);
      return finEdges(out, R_, t, A, o);
    }
    if (natOf(t) && !(o && o.mini)) NAT_.grain(over ? over.out : out, R_, natOf(t), A, over && over.room);
    else {
      const along = o && o.pts && t.fill === 'across' ? jDir(o) + (o.jt ? 90 : 0) : pts ? alongOf(pts) : 0;
      hatch(out, R_, t.fill, A, along, HATCH, toned(t) && t.fill in QUIET ? QUIET[t.fill] : PAT[t.fill]);
    }
    finPrims(out, R_, t, A, o);
    finEdges(out, R_, t, A, o);
  };
