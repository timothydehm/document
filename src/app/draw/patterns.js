// Hatches. Lines are exact, and only what is inside them looks natural
const INK = '#141414',
  GRAY = '#8e8e8e',
  RED = '#d9381e',
  path = (pts, pen, A, x = {}) => ({ k: 'path', pts, pen, A, ...x }),
  circ = (c, r, pen, A, x = {}) => ({ k: 'circ', c, r, pen, A, ...x }),
  text = (p, str, size, anchor = 'middle', x = {}) => ({ k: 'text', p, str: String(str), size, anchor, ...x });
const HATCH = '#b9b9b9',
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
    earth: { earth: 0.17 }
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
/* Tones: every material on a plan is one flat gray. It comes from what the thing is made of, until someone picks another */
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
  toneN = t => (TONES[t.tone] ? +t.tone : usualTone(t)),
  toneOf = t => (toned(t) ? TONES[toneN(t)] : flatFill(t));
// a hard material starts out unlike the others in the drawing. n: the gray to stay near
function ownTone(t, n = usualTone(t)) {
  if (t.tone || !hardT(t) || t.kind !== 'area') return;
  const look = (n, t) => n + (JN[t.fill] || QUIET[t.fill] ? t.fill : ''),
    taken = new Set(
      D.types
        .filter(x => x !== t && x.plan === 'ground' && D.items.some(o => o.type === x.id && !o.only))
        .map(x => look(toneN(x), x))
    ),
    free = [0, 1, -1, 2, -2, 3, -3, -4].map(d => n + d).find(v => v > 0 && v < 6 && !taken.has(look(v, t)));
  if (free !== undefined && free !== usualTone(t)) t.tone = String(free);
}
/* the pieces in a detail: each has a real size and one fixed place, and a drawing shows those big enough to read at its scale */
const NAT_ = (() => {
  const H = (a, b, c = 0) => {
      let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 2147483647 - c * 77);
      h = Math.imul(h ^ (h >>> 13), 1274126177);
      h = Math.imul(h ^ (h >>> 16), 2246822519);
      return ((h ^ (h >>> 14)) >>> 0) / 4294967296;
    },
    mix = (a, b, t) => a + (b - a) * t,
    ss = (a, b, x) => {
      x = Math.max(0, Math.min(1, (x - a) / (b - a)));
      return x * x * (3 - 2 * x);
    },
    vn = (x, y, s, k) => {
      x /= s;
      y /= s;
      const i = Math.floor(x),
        j = Math.floor(y),
        u = ss(0, 1, x - i),
        v = ss(0, 1, y - j);
      return mix(mix(H(i, j, k), H(i + 1, j, k), u), mix(H(i, j + 1, k), H(i + 1, j + 1, k), u), v);
    };
  const bb = R => {
      const b = [1e9, 1e9, -1e9, -1e9];
      for (const r of R)
        for (const p of r) {
          b[0] = Math.min(b[0], p[0]);
          b[1] = Math.min(b[1], p[1]);
          b[2] = Math.max(b[2], p[0]);
          b[3] = Math.max(b[3], p[1]);
        }
      return b;
    },
    BX = new WeakMap(),
    bx = r => {
      let q = BX.get(r);
      if (!q) BX.set(r, (q = bb([r])));
      return q;
    };
  const inP = (p, R) => {
    let c = false;
    for (const r of R) {
      const q = bx(r);
      if (p[0] < q[0] || p[1] < q[1] || p[0] > q[2] || p[1] > q[3]) continue;
      for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
        const a = r[i],
          b = r[j];
        if (a[1] > p[1] !== b[1] > p[1] && p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0]) c = !c;
      }
    }
    return c;
  };
  const dE = (p, R, max) => {
    let m = max * max;
    for (const r of R) {
      const q = bx(r);
      if (p[0] < q[0] - max || p[1] < q[1] - max || p[0] > q[2] + max || p[1] > q[3] + max) continue;
      for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
        const a = r[j],
          b = r[i];
        if (
          Math.min(a[0], b[0]) - max > p[0] ||
          Math.max(a[0], b[0]) + max < p[0] ||
          Math.min(a[1], b[1]) - max > p[1] ||
          Math.max(a[1], b[1]) + max < p[1]
        )
          continue;
        const x = b[0] - a[0],
          y = b[1] - a[1],
          l = x * x + y * y || 1,
          t = Math.max(0, Math.min(1, ((p[0] - a[0]) * x + (p[1] - a[1]) * y) / l)),
          u = a[0] + x * t - p[0],
          v = a[1] + y * t - p[1],
          d = u * u + v * v;
        if (d < m) m = d;
      }
    }
    return Math.sqrt(m);
  };
  /* s: the piece, in inches. min: how close pieces may sit on paper. open: how much shows away from an edge */
  const M = {
    gravel: { s: 1.15, open: 0.2, edge: 0.7, k: 1, min: 0.044 },
    mulch: { s: 1.7, open: 0.3, edge: 0.6, k: 2, min: 0.052 }
  };
  const seat = (m, i, j) => [
    (i + 0.5 + (H(i, j, m.k) - 0.5) * 0.78) * m.s,
    (j + 0.5 + (H(i, j, m.k + 9) - 0.5) * 0.78) * m.s
  ];
  const each = (m, b, A, fn) => {
    const f = Math.max(0, Math.log2((m.min * A) / m.s)),
      n = Math.floor(f),
      t = f - n,
      c = m.s * 2 ** n;
    for (let j = Math.floor(b[1] / c) - 1; j * c < b[3] + c; j++)
      for (let i = Math.floor(b[0] / c) - 1; i * c < b[2] + c; i++) {
        if (
          t > 0 &&
          Math.floor(H(i >> 1, j >> 1, m.k * 31 + n) * 4) !== ((i & 1) | ((j & 1) << 1)) &&
          H(i, j, m.k * 53 + n) < t
        )
          continue;
        let a = i,
          d = j;
        for (let q = n - 1; q >= 0; q--) {
          const h = Math.floor(H(a, d, m.k * 31 + q) * 4);
          a = 2 * a + (h & 1);
          d = 2 * d + (h >> 1);
        }
        const p = seat(m, a, d);
        fn(p[0], p[1], H(a, d, m.k + 17), a, d);
      }
  };
  /* a stone fills the room its neighbors leave it, with its corners worn off */
  const pebble = (m, i, j, gap) => {
      const c = seat(m, i, j),
        w = m.s * 1.4;
      let P = [
        [c[0] - w, c[1] - w],
        [c[0] + w, c[1] - w],
        [c[0] + w, c[1] + w],
        [c[0] - w, c[1] + w]
      ];
      for (let y = -2; y < 3; y++)
        for (let x = -2; x < 3; x++) {
          if (!x && !y) continue;
          const q = seat(m, i + x, j + y),
            dx = q[0] - c[0],
            dy = q[1] - c[1],
            l = Math.hypot(dx, dy);
          if (l > m.s * 2.9) continue;
          const h = l / 2 - gap,
            o = [];
          for (let k = 0; k < P.length; k++) {
            const a = P[k],
              b = P[(k + 1) % P.length],
              da = ((a[0] - c[0]) * dx + (a[1] - c[1]) * dy) / l - h,
              db = ((b[0] - c[0]) * dx + (b[1] - c[1]) * dy) / l - h;
            if (da <= 0) o.push(a);
            if (da < 0 !== db < 0) {
              const t = da / (da - db);
              o.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
            }
          }
          P = o;
          if (P.length < 3) return null;
        }
      return P;
    },
    worn = (P, n) => {
      for (; n--;) {
        const o = [];
        P.forEach((a, i) => {
          const b = P[(i + 1) % P.length];
          o.push(
            [a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25],
            [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]
          );
        });
        P = o;
      }
      return [...P, P[0]];
    };
  const chip = (m, i, j) => {
      const [x, y] = seat(m, i, j),
        t = H(i, j, 61) * 3.14159,
        l = m.s * (0.42 + 0.5 * H(i, j, 62)),
        e = m.s * (0.12 + 0.13 * H(i, j, 63)),
        c = Math.cos(t),
        s = Math.sin(t);
      return { a: [x - c * l, y - s * l], b: [x + c * l, y + s * l], e, x, y, c, s, l, r: H(i, j, 64) };
    },
    sg = (a, b, p) => {
      const x = b[0] - a[0],
        y = b[1] - a[1],
        t = Math.max(0, Math.min(1, ((p[0] - a[0]) * x + (p[1] - a[1]) * y) / (x * x + y * y || 1)));
      return Math.hypot(a[0] + x * t - p[0], a[1] + y * t - p[1]);
    },
    cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]),
    hits = (p, q) =>
      (cr(p.a, p.b, q.a) * cr(p.a, p.b, q.b) < 0 && cr(q.a, q.b, p.a) * cr(q.a, q.b, p.b) < 0) ||
      Math.min(sg(p.a, p.b, q.a), sg(p.a, p.b, q.b), sg(q.a, q.b, p.a), sg(q.a, q.b, p.b)) < (p.e + q.e) * 1.05;
  const HC = '#9a9a9a';
  /* worked out once for each shape and scale, then kept */
  const KEEP = new Map(),
    keep = (k, f) => {
      let v = KEEP.get(k);
      if (v) KEEP.delete(k);
      else v = f();
      KEEP.set(k, v);
      if (KEEP.size > 240) KEEP.delete(KEEP.keys().next().value);
      return v;
    },
    sum = R => {
      let h = 7,
        n = 0;
      for (const r of R)
        for (const p of r) {
          h = Math.imul(h ^ Math.round(p[0] * 8), 16777619) ^ Math.round(p[1] * 8);
          n++;
        }
      return h + '.' + n + '.' + R.length;
    };
  /* the marks of one material: [{S lines, w width on paper, col}] */
  function marks_(kind, R, A) {
    const m = M[kind],
      mp = m.s / A,
      b = bb(R),
      band = Math.max(0.3 * A, m.s * 1.5),
      full = ss(0.045, 0.12, mp),
      S = [],
      S2 = [];
    if (b[0] >= b[2] || b[1] >= b[3]) return [];
    const ok = p => inP(p, R),
      on = (x, y, u) => {
        if (!ok([x, y])) return false;
        if (full >= 1) return true;
        const e = (1 - ss(0, 1, dE([x, y], R, band) / band)) ** 2,
          n = vn(x, y, 110, m.k + 40) * 0.65 + vn(x, y, 34, m.k + 41) * 0.35;
        return u < mix(m.open * (0.25 + 1.6 * ss(0.3, 0.75, n)) + (1 - m.open) * e * m.edge, 1, full);
      },
      g = fn =>
        each(m, b, A, (x, y, u, i, j) => {
          if (on(x, y, u)) fn(x, y, i, j);
        });
    if (kind === 'gravel') {
      if (mp > m.min * 0.92) {
        g((x, y, i, j) => {
          const p = pebble(m, i, j, m.s * (0.035 + 0.05 * H(i, j, 61)));
          if (p && p.every(ok)) S.push(worn(p, mp > 0.3 ? 2 : 1));
        });
        return [{ S, w: mp > 0.2 ? 0.0062 : 0.005, col: HC }];
      }
      g((x, y, i, j) =>
        (H(i, j, 61) > 0.62 ? S2 : S).push([
          [x, y],
          [x + 0.0012 * A, y]
        ])
      );
      return [
        { S, w: 0.0095, col: '#8f8f8f' },
        { S: S2, w: 0.0145, col: '#8f8f8f' }
      ];
    }
    if (mp > 0.07) {
      g((x, y, i, j) => {
        const p = chip(m, i, j);
        for (let a = -2; a < 3; a++)
          for (let d = -2; d < 3; d++) {
            if (!a && !d) continue;
            const q = chip(m, i + a, j + d);
            if (q.r < p.r && hits(p, q) && on(q.x, q.y, H(i + a, j + d, m.k + 17))) return;
          }
        const V_ = [
          [-p.l, -p.e * 0.7],
          [-p.l * 0.2, -p.e],
          [p.l, -p.e * 0.5],
          [p.l * 0.9, p.e * 0.6],
          [p.l * 0.1, p.e],
          [-p.l * 0.9, p.e * 0.8]
        ].map(([a, d]) => [p.x + a * p.c - d * p.s, p.y + a * p.s + d * p.c]);
        if (V_.every(ok)) S.push([...V_, V_[0]]);
      });
      return [{ S, w: 0.0055, col: HC }];
    }
    const L = Math.max(m.s * 1.5, 0.022 * A);
    g((x, y, i, j) => {
      const t = H(i, j, 61) * 3.14159,
        l = L * (0.35 + 0.35 * H(i, j, 62)),
        c = Math.cos(t) * l,
        s = Math.sin(t) * l;
      S.push([
        [x - c, y - s],
        [x + c, y + s]
      ]);
    });
    return [{ S, w: 0.0055, col: '#868686' }];
  }
  return {
    dE,
    keep,
    sum,
    grain(out, R, kind, A) {
      keep('g' + kind + sum(R) + '|' + A, () => marks_(kind, R, A)).forEach(q => {
        if (q.S.length) out.push({ k: 'hatch', S: q.S, g: 0.06 * A, A, col: q.col, pen: 'fine', w: q.w });
      });
    }
  };
})();
const natOf = t => (t && t.plan === 'detail' && { dgravel: 'gravel', dstone: 'gravel', dmulch: 'mulch' }[t.id]) || '';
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
  if (!m) return;
  const S = [],
    g = Math.min(...(m.h || []).map(x => x[1]), m.dots || 9, m.tuft || 9, m.pebble || 9, m.earth || 9) * A,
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
  if (S.length) out.push({ k: 'hatch', S, g, A, col, pen: 'fine', ...(m.w ? { w: m.w } : {}) });
}
const alongOf = p => {
    const e = segs(p, true)
      .filter(x => !x.k)
      .sort((a, b) => slen(b) - slen(a))[0];
    if (!e) return 0;
    const u = tan(e, 0);
    return (Math.atan2(u[1], u[0]) * 180) / Math.PI;
  },
  paint = (out, R_, t, A, pts, o) => {
    const f = toneOf(t);
    if (f && f !== TONES[0]) out.push({ k: 'poly', R: R_, fill: f });
    if (JN[t.fill]) {
      finPrims(out, R_, t, A, o);
      jointPrims(out, R_, t, A, pts, o);
      return finEdges(out, R_, t, A, o);
    }
    if (natOf(t) && !(o && o.mini)) NAT_.grain(out, R_, natOf(t), A);
    else {
      const along = o && o.pts && t.fill === 'across' ? jDir(o) + (o.jt ? 90 : 0) : pts ? alongOf(pts) : 0;
      hatch(out, R_, t.fill, A, along, HATCH, toned(t) && t.fill in QUIET ? QUIET[t.fill] : PAT[t.fill]);
    }
    finPrims(out, R_, t, A, o);
    finEdges(out, R_, t, A, o);
  };
