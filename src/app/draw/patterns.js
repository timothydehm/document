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
  flatFill = t => ({ gray: '#ebebeb', dark: '#6b6b6b' })[t.fill];
/* natural materials: lines are exact, and only what's inside them is natural
   Every piece has a real size and one fixed place in the world. A sheet shows the pieces big enough to read at its scale;
   closer in, the same pieces open up and the ones between them appear. */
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
  /* s: the piece, in inches. min: how close pieces may sit on paper. open: how much shows away from an edge. mix: how far it strays over a loose edge */
  const M = {
    gravel: { s: 1.15, open: 0.2, edge: 0.7, k: 1, min: 0.044, mix: 3.5 },
    fines: { s: 0.4, open: 0.16, edge: 0.55, k: 8, min: 0.044, mix: 2.5 },
    stone: { s: 3.4, open: 0.45, edge: 0.7, k: 7, min: 0.05, mix: 4 },
    mulch: { s: 1.7, open: 0.3, edge: 0.6, k: 2, min: 0.052, mix: 4 },
    lawn: { s: 1.5, open: 0.07, edge: 0.5, k: 3, min: 0.066, mix: 5 },
    meadow: { s: 15, open: 0.34, edge: 0.45, k: 4, min: 0.085, mix: 12 }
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
  const arc = (a, b, c) => [
    a,
    [a[0] * 0.36 + b[0] * 0.48 + c[0] * 0.16, a[1] * 0.36 + b[1] * 0.48 + c[1] * 0.16],
    [a[0] * 0.04 + b[0] * 0.32 + c[0] * 0.64, a[1] * 0.04 + b[1] * 0.32 + c[1] * 0.64],
    c
  ];
  const HC = '#9a9a9a',
    box_ = (R, v, g) => {
      const b = bb(R);
      b[0] -= g;
      b[1] -= g;
      b[2] += g;
      b[3] += g;
      return v ? [Math.max(b[0], v[0]), Math.max(b[1], v[1]), Math.min(b[2], v[2]), Math.min(b[3], v[3])] : b;
    };
  /* the marks of one material: [{S lines, w width on paper, col}] */
  function ground_(kind, R, X_, A, v, thin, A0) {
    const m = thin ? { ...M[kind], min: M[kind].min * thin } : M[kind],
      mp = m.s / A,
      Z = X_.Z,
      mx = Z ? m.mix * ss(0.02, 0.06, m.mix / A) : 0,
      b = box_(R, v, mx),
      band = Math.max(0.3 * A, m.s * 1.5),
      full = ss(0.045, 0.12, mp) * (kind === 'lawn' ? 0.45 : kind === 'meadow' ? 0.3 : 1),
      T = [],
      N = [];
    X_.T.forEach(c => T.push(c));
    X_.N.forEach(c => N.push(c));
    if (b[0] >= b[2] || b[1] >= b[3]) return [];
    const under = (p, L) => L.some(c => (p[0] - c[0]) ** 2 + (p[1] - c[1]) ** 2 < c[2] * c[2]),
      lets = (p, u) => !(N.length && under(p, N)) && (!T.length || u < 0.4 || !under(p, T)),
      ok = p => inP(p, R) || (mx > 0 && inP(p, Z));
    const on = (x, y, u) => {
        const p = [x, y];
        let D;
        if (!inP(p, R)) {
          if (!mx || !inP(p, Z)) return 0;
          const w = mx * (0.35 + 1.3 * vn(x, y, mx * 2.2, m.k + 70)),
            d = dE(p, R, w);
          D = d < w ? 0.6 * (1 - d / w) ** 1.5 * mix(Math.max(m.open, 0.3), 1, full) : 0;
          return u < D && lets(p, u / D);
        }
        if (full >= 1) return lets(p, u);
        const e = (1 - ss(0, 1, dE(p, R, band) / band)) ** 2,
          n = vn(x, y, 110, m.k + 40) * 0.65 + vn(x, y, 34, m.k + 41) * 0.35;
        D = mix(m.open * (0.25 + 1.6 * ss(0.3, 0.75, n)) + (1 - m.open) * e * m.edge, 1, full);
        return u < D && lets(p, u / D);
      },
      g = fn =>
        each(m, b, A, (x, y, u, i, j) => {
          if (on(x, y, u)) fn(x, y, i, j);
        });
    const S = [],
      S2 = [];
    if (kind === 'gravel' || kind === 'stone' || kind === 'fines') {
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
    if (kind === 'mulch') {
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
    const blade = (x, y, t, e, k) => {
      const c = [x + Math.cos(t) * e, y + Math.sin(t) * e];
      if (!ok(c)) return;
      S.push(k ? arc([x, y], [x + Math.cos(t - 0.25) * e * 0.6, y + Math.sin(t - 0.25) * e * 0.6], c) : [[x, y], c]);
    };
    if (kind === 'lawn') {
      const l = Math.max(2.6, 0.021 * A),
        n = mp > 0.06 ? 3 : mp > 0.03 ? 2 : 1;
      g((x, y, i, j) => {
        const a = H(i, j, 61);
        for (let q = 0; q < n; q++)
          blade(
            x,
            y,
            -1.57 + (a - 0.5) * 1.5 + (q - (n - 1) / 2) * 0.62,
            l * (0.65 + 0.6 * H(i * 7 + q, j, 31)),
            mp > 0.06
          );
      });
      return [{ S, w: 0.005, col: mp > 0.06 ? HC : '#a6a6a6' }];
    }
    /* a meadow is drifts: long tapering bands that lean one way and lock together, each one kind of plant, over low grass. Plants stand up on the page however it is turned, and only whole ones are drawn */
    const t_ = X_.up || 0,
      ct = Math.cos(t_),
      st = Math.sin(t_),
      to = (x, y, a, c) => [x + a * ct + c * st, y - a * st + c * ct],
      bR = bb(R),
      DS = Math.max(
        0.5,
        Math.min(
          Math.max(1, (A0 || A) / 105),
          2 ** (Math.floor(Math.log2(Math.min(bR[2] - bR[0], bR[3] - bR[1]) / 180) * 2) / 2)
        )
      ),
      DL = 165 * DS,
      DW = 54 * DS,
      cl = 0.92,
      sl = -0.39,
      q_ = (x, y) => {
        const w = (vn(x, y, 150 * DS, 81) - 0.5) * 95 * DS,
          U = x * cl + y * sl,
          V_ = -x * sl + y * cl + w,
          j0 = Math.floor(V_ / DW),
          r = { d: 9, k: -1 };
        for (let j = j0 - 1; j < j0 + 2; j++) {
          const o = ((j & 1) * 0.5 + (H(j, 3, 82) - 0.5) * 0.3) * DL,
            i0 = Math.floor((U - o) / DL);
          for (let i = i0 - 1; i < i0 + 2; i++) {
            const du =
                Math.abs(U - o - (i + 0.5 + (H(i, j, 86) - 0.5) * 0.3) * DL) / (DL * (0.42 + 0.26 * H(i, j, 84))),
              dv = Math.abs(V_ - (j + 0.5 + (H(i, j, 87) - 0.5) * 0.3) * DW) / (DW * (0.42 + 0.24 * H(i, j, 85))),
              d = du ** 1.6 + dv ** 1.6;
            if (d < r.d) {
              r.d = d;
              r.k = H(i, j, 83) < 0.12 ? 3 : (((i + j * 2) % 3) + 3) % 3;
            }
          }
        }
        return r;
      };
    const S3 = [],
      F = [],
      K = [],
      near = (x, y) => 1 - ss(0, 1, dE([x, y], R, band) / band),
      big = mp > 0.2,
      cv_ = (a, p, c) =>
        big
          ? Array.from({ length: 9 }, (_, i) => {
              const t = i / 8,
                s = 1 - t;
              return [s * s * a[0] + 2 * s * t * p[0] + t * t * c[0], s * s * a[1] + 2 * s * t * p[1] + t * t * c[1]];
            })
          : arc(a, p, c);
    const fits = (x, y, h, w) =>
      [
        [0, 0],
        [0, -h],
        [-w, -h * 0.6],
        [w, -h * 0.6]
      ].every(p => ok(to(x, y, ...p)));
    /* blades from one root, the outer ones bending over */
    const tuft = (x, y, h, n, i, j, L) => {
      if (!fits(x, y, h, h * 0.7)) return;
      const lean = (H(i, j, 91) - 0.5) * 0.24;
      for (let q = 0; q < n; q++) {
        const s = (q / (n - 1)) * 2 - 1,
          r = h * (1 - 0.34 * s * s) * (0.86 + 0.28 * H(i * 7 + q, j, 92)),
          t = s * 0.5 + lean,
          e = t + s * 0.42;
        L.push(
          cv_(
            [x, y],
            to(x, y, Math.sin(t * 0.55) * r * 0.55, -r * 0.6),
            to(x, y, Math.sin(e) * r * 0.92, -Math.cos(e) * r)
          )
        );
      }
    };
    /* stems from one root, with a seed head or a spike of bloom on each */
    const stems = (x, y, h, n, i, j, sp) => {
      if (!fits(x, y, h, h * 0.4)) return;
      for (let q = 0; q < n; q++) {
        const s = (q / (n - 1)) * 2 - 1 + (H(i * 5 + q, j, 93) - 0.5) * 0.35,
          r = h * (0.62 + 0.4 * H(i * 3 + q, j, 94)),
          e = s * (sp ? 0.34 : 0.44),
          at = k => to(x, y, Math.sin(e * k) * r * k, -Math.cos(e * k) * r * k),
          c = at(1),
          d = to(0, 0, 0.0012 * A, 0);
        S.push(cv_([x, y], at(0.5), sp ? at(0.55) : c));
        if (sp) S3.push([at(0.55), c]);
        else
          F.push([
            [c[0] - d[0], c[1] - d[1]],
            [c[0] + d[0], c[1] + d[1]]
          ]);
      }
    };
    /* low grass: a few short blades, no taller in the middle */
    const low = (x, y, h, i, j) => {
      if (!fits(x, y, h, h * 0.5)) return;
      const l = (H(i, j, 91) - 0.5) * 0.5;
      [-0.36, 0.03, 0.34].forEach((t, q) => {
        const r = h * (0.7 + 0.5 * H(i * 7 + q, j, 92)),
          e = t + l,
          o = (q - 1) * h * 0.05;
        K.push([to(x, y, o, 0), to(x, y, o + Math.sin(e) * r, -Math.cos(e) * r)]);
      });
    };
    const fine = ss(40, 200, A),
      hg = Math.max(10, 0.058 * A),
      lg = Math.max(4.5, 0.03 * A);
    const sow = (z, f_, fn) =>
      each({ s: z[0], min: z[1] * (thin || 1), k: z[2] }, b, A, (x, y, u, i, j) => {
        const q = q_(x, y),
          f = f_(q, x, y);
        if (inP([x, y], R) ? u < f && lets([x, y], u / f) : on(x, y, u / 0.55)) fn(x, y, i, j, q);
      });
    sow(
      [10.5, 0.098, 41],
      q => 0.008 + (q.k === 3 ? 0 : 0.94 * (1 - ss(0.6, 0.92, q.d))),
      (x, y, i, j, q) => {
        const m = H(i, j, 62),
          k = q.k === 3 || q.d > 0.92 || H(i, j, 65) < 0.015 ? Math.floor(H(i, j, 66) * 3) : q.k;
        if (k === 0) tuft(x, y, hg * (0.75 + 0.45 * m), big ? 7 : A < 100 ? 5 : 4, i, j, S);
        else stems(x, y, hg * (k === 1 ? 0.9 + 0.35 * m : 1 + 0.4 * m), 3, i, j, k === 2);
      }
    );
    sow(
      [9, 0.115, 44],
      (q, x, y) => (q.k === 3 ? 0.34 : 0.34 * ss(0.75, 1.1, q.d)) + 0.12 * near(x, y),
      (x, y, i, j) => low(x, y, lg * (0.8 + 0.4 * H(i, j, 62)), i, j)
    );
    return [
      { S, w: 0.0045, col: '#a2a2a2' },
      { S: S3, w: mix(0.0068, 0.0053, fine), col: '#a6a6a6' },
      { S: F, w: mix(0.0125, 0.0105, fine), col: '#a2a2a2' },
      { S: K, w: 0.0042, col: '#aeaeae' }
    ];
  }
  /* leaves gather on the side away from the afternoon sun, which is the northeast */
  function leaves_(R, leaf, C, ever, A, v) {
    const m = { s: leaf * 1.25, k: 20 + Math.round(leaf * 2), min: 0.05 },
      b = box_(R, v, 0),
      band = leaf * 8,
      sh = leaf * 6,
      big = leaf / A > 0.07,
      S = [];
    if (b[0] >= b[2] || b[1] >= b[3]) return [];
    each(m, b, A, (x, y, u, i, j) => {
      const p = [x, y];
      if (u > 0.86 || !inP(p, R)) return;
      const far = !inP([x + sh, y - sh], R),
        D = (big ? 0.05 : 0.012) + (1 - ss(0, 1, dE(p, R, band) / band)) * (far ? 0.78 : 0.05);
      if (u > D) return;
      let t = H(i, j, 33) * 6.283;
      if (ever) {
        let q = C[0],
          n = 1e18;
        C.forEach(c => {
          const d = (c[0] - x) ** 2 + (c[1] - y) ** 2;
          if (d < n) {
            n = d;
            q = c;
          }
        });
        t = Math.atan2(y - q[1], x - q[0]) + (H(i, j, 34) - 0.5) * 0.5;
      }
      const l = big ? leaf * 0.55 : Math.max(leaf * 0.3, 0.0065 * A) * (ever ? 1.5 : 1),
        c = Math.cos(t) * l,
        s = Math.sin(t) * l,
        a = [x - c, y - s],
        e = [x + c, y + s];
      if (!big || ever) return S.push([a, e]);
      const f = 0.88;
      S.push([...arc(a, [x - s * f, y + c * f], e), ...arc(e, [x + s * f, y - c * f], a).slice(1)]);
    });
    return [{ S, w: 0.005, col: '#969696' }];
  }
  /* worked out once for each shape and scale, then kept */
  const KEEP = new Map(),
    keep = (k, f) => {
      let v = KEEP.get(k);
      if (v) {
        KEEP.delete(k);
        KEEP.set(k, v);
        return v;
      }
      KEEP.set(k, (v = f()));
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
  const put = (out, A, key, f) =>
    keep(key + A, () => f(A, null)).forEach((q, i) => {
      if (q.S.length || q.S)
        out.push({
          k: 'hatch',
          S: q.S,
          g: 0.06 * A,
          A,
          col: q.col,
          pen: 'fine',
          w: q.w,
          nat: (a, v) => keep(key + a.toFixed(2) + '@' + v, () => f(a, v))[i]
        });
    });
  let X0 = { Z: null, T: [], N: [] };
  return {
    inP,
    dE,
    keep,
    sum,
    kinds: M,
    set: x => (X0 = x || { Z: null, T: [], N: [] }),
    grain(out, R, kind, A) {
      const X_ = X0,
        fast = typeof drag !== 'undefined' && drag && drag.moved,
        key =
          'g' +
          kind +
          (kind === 'meadow' ? A + 'm' : '') +
          sum(R) +
          'z' +
          (X_.Z ? sum(X_.Z) : '') +
          't' +
          sum([X_.T, X_.N]) +
          (X_.up || 0).toFixed(3) +
          (fast ? 'f' : '');
      put(out, A, key, (a, v) => ground_(kind, R, X_, a, v, fast ? 1.5 : 0, A));
    },
    leaves(out, R, leaf, C, ever, A) {
      put(out, A, 'l' + leaf + ever + sum(R), (a, v) => leaves_(R, leaf, C, ever, a, v));
    },
    /* past reading size on the screen, look closer: the same pieces, drawn for what's in view */
    closer(p, Tf, z) {
      const e = p.A * z,
        F = 150;
      if (e <= F * 1.05) return p;
      const o = Tf([0, 0]),
        a = Tf([1000, 0]),
        c = Tf([0, 1000]),
        m = [(a[0] - o[0]) / 1e3, (a[1] - o[1]) / 1e3, (c[0] - o[0]) / 1e3, (c[1] - o[1]) / 1e3],
        d = m[0] * m[3] - m[1] * m[2],
        r = cv.getBoundingClientRect(),
        g = 0.2,
        P = [
          [-g, -g],
          [1 + g, -g],
          [1 + g, 1 + g],
          [-g, 1 + g]
        ].map(([x, y]) => {
          const u = x * r.width - o[0],
            w = y * r.height - o[1];
          return [(u * m[3] - w * m[2]) / d, (w * m[0] - u * m[1]) / d];
        }),
        b = bb([P]).map(n => Math.round(n)),
        A2 = F / z,
        q = p.nat(A2, b);
      return { ...p, S: q ? q.S : [], w: q ? q.w : p.w, A: A2, g: A2 };
    }
  };
})();
const natOf = t => {
  if (!t || t.id === undefined) return '';
  if (t.plan === 'detail') return { dgravel: 'gravel', dstone: 'gravel', dmulch: 'mulch' }[t.id] || '';
  const f = t.fill;
  return f === 'stipple'
    ? /dust|fine|sand|decomposed|screening/i.test(t.name + (t.made || ''))
      ? 'fines'
      : 'gravel'
    : f === 'tufts'
      ? 'meadow'
      : { lawn: 'lawn', mulch: 'mulch', stone: 'stone' }[f] || '';
};
/* older drawings said mulch with a slash hatch and lawn with nothing */
const natFix = () => {
  if (D.nat) return;
  D.nat = 1;
  D.types.forEach(t => {
    if (t.look === 'lawn' && t.fill === 'none' && /lawn|turf|grass/i.test(t.name)) t.fill = 'lawn';
    if (t.fill === 'diagonal' && t.plan !== 'detail' && (t.look === 'mulch' || /mulch|chip/i.test(t.name)))
      t.fill = 'mulch';
  });
};
/* a loose edge lets the two materials stray into each other. Steel edging, or anything built, doesn't.
   Only what is close enough to stray into counts, so moving one bed leaves the pattern in the others alone */
const STRAY = 48,
  looseRings = all =>
    all
      .filter(x => x.ps.length && !x.ring && !x.band && !(x.o && x.o.edging) && natOf(ty(x.type)))
      .flatMap(x => x.ps.map(p => ({ x, ring: frC(p), b: bbox(frC(p)) }))),
  looseZ = (r, L) => {
    if (r.o && r.o.edging) return null;
    const b = bbox(r.ps.flatMap(frC)),
      l = L.filter(
        q =>
          q.x !== r &&
          q.b[0] < b[2] + STRAY &&
          q.b[2] > b[0] - STRAY &&
          q.b[1] < b[3] + STRAY &&
          q.b[3] > b[1] - STRAY
      );
    return l.length ? l.map(q => q.ring) : null;
  };
/* plants of one kind that touch become one mass. Every center stays */
let JOIN = 0;
const joins = o => isPlant(o) && !artOf(o) && (o.k === 'point' || o.k === 'fill'),
  circlesOf = o => {
    const r = wide(o) * 6;
    return (o.k === 'fill' ? spots(o) : [[o.x, o.y]]).map(c => [c[0], c[1], r]);
  },
  storey = o => (/^(tree|evergreen)$/.test(ty(o.type).look) ? 'T' : 'N');
function massPrims(out, L, A) {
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
          leaf = { tree: 5, shrub: 2.6, perennial: 1.7 }[S_],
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
        NAT_.leaves(out, R, leaf, g.C, g.t.look === 'evergreen', A);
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
function hatch(out, R_, fill, A, along = 0, col = HATCH) {
  const m = PAT[fill];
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
        S.push([q, [q[0] + 0.007 * A, q[1]]]);
      }
    });
  if (m.tuft)
    scanR(R_, 0, g, (a, b, y, _, k) => {
      const u = 0.021 * A;
      for (let x = Math.ceil(a / g) * g + (k & 1 ? g / 2 : 0); x < b; x += g) {
        const j = x + (rnd(x * 12.9 + k * 78.2) - 0.5) * g * 0.5;
        if (j - u * 2 > a && j + u * 2 < b)
          [
            [-0.75, 1.5, -2, 2],
            [-0.35, 2, -0.85, 3.4],
            [0, 2, 0.1, 3.9],
            [0.4, 2, 1, 3.3],
            [0.75, 1.4, 2.1, 1.9]
          ].forEach(q =>
            S.push([
              [j, y],
              [j + q[0] * u, y - q[1] * u],
              [j + q[2] * u, y - q[3] * u]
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
  if (S.length) out.push({ k: 'hatch', S, g, A, col, pen: 'fine' });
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
    const f = flatFill(t);
    if (JN[t.fill]) {
      finPrims(out, R_, t, A, o);
      jointPrims(out, R_, t, A, pts, o);
      finEdges(out, R_, t, A, o);
      return;
    }
    if (f) out.push({ k: 'poly', R: R_, fill: f });
    else if (!(o && o.mini) && natOf(t)) NAT_.grain(out, R_, natOf(t), A);
    else
      hatch(
        out,
        R_,
        t.fill,
        A,
        o && o.pts && t.fill === 'across' ? jDir(o) + (o.jt ? 90 : 0) : pts ? alongOf(pts) : 0
      );
    finPrims(out, R_, t, A, o);
    finEdges(out, R_, t, A, o);
  };
