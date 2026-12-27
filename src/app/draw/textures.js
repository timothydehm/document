// Textures: mulch, grass and meadow drawn with their own pieces
// Every piece has a real size and one fixed place in the world. A sheet shows the pieces big enough to read at its scale, and zooming in only makes the same ones bigger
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
    mulch: { s: 1.7, open: 0.3, edge: 0.6, k: 2, min: 0.052 },
    lawn: { s: 1.5, open: 0.07, edge: 0.5, k: 3, min: 0.066 },
    meadow: { s: 15, open: 0.34, edge: 0.45, k: 4, min: 0.085 }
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
  /* a stone fills the room its neighbors leave it */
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
  const HC = '#9a9a9a';
  /* the marks of one material: [{S lines, w width on paper, col}] */
  function marks_(kind, R, A, up, W) {
    const m = M[kind],
      mp = m.s / A,
      b = bb(R),
      band = Math.max(0.3 * A, m.s * 1.5),
      full = ss(0.045, 0.12, mp) * (kind === 'lawn' ? 0.45 : kind === 'meadow' ? 0.3 : 1);
    if (b[0] >= b[2] || b[1] >= b[3]) return [];
    // ok: may a mark reach here. rooted: may a piece sit here, which near the line can be just past it
    const ok = p => inP(p, W),
      past = 0.022 * A,
      rooted = (x, y) =>
        inP([x, y], R) ||
        (W !== R && ok([x, y]) && dE([x, y], R, past) < past * H(Math.round(x * 4), Math.round(y * 4), 5)),
      on = (x, y, u) => {
        const p = [x, y];
        if (!rooted(x, y)) return false;
        if (full >= 1) return true;
        const e = (1 - ss(0, 1, dE(p, R, band) / band)) ** 2,
          n = vn(x, y, 110, m.k + 40) * 0.65 + vn(x, y, 34, m.k + 41) * 0.35;
        return u < mix(m.open * (0.25 + 1.6 * ss(0.3, 0.75, n)) + (1 - m.open) * e * m.edge, 1, full);
      },
      g = fn =>
        each(m, b, A, (x, y, u, i, j) => {
          if (on(x, y, u)) fn(x, y, i, j);
        });
    const S = [];
    if (kind === 'mulch') {
      const heavy = [];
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
          if (!V_.every(ok)) return;
          S.push([...V_, V_[0]]);
          // the long side away from the sun
          heavy.push(V_[0][1] + V_[2][1] > V_[3][1] + V_[5][1] === shadeV()[1] > 0 ? V_.slice(0, 3) : V_.slice(3));
        });
        return [
          { S, w: 0.0038, col: '#ababab' },
          { S: heavy, w: 0.0075, col: '#a5a5a5' }
        ];
      }
      const L = Math.max(m.s * 1.5, 0.022 * A);
      g((x, y, i, j) => {
        const t = H(i, j, 61) * 3.14159,
          l = L * (0.35 + 0.35 * H(i, j, 62)),
          c = Math.cos(t) * l,
          s = Math.sin(t) * l;
        (H(i, j, 65) < 0.4 ? heavy : S).push([
          [x - c, y - s],
          [x + c, y + s]
        ]);
      });
      return [
        { S, w: 0.0045, col: '#a8a8a8' },
        { S: heavy, w: 0.0085, col: '#a4a4a4' }
      ];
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
    const ct = Math.cos(up),
      st = Math.sin(up),
      to = (x, y, a, c) => [x + a * ct + c * st, y - a * st + c * ct],
      bR = bb(R),
      DS = Math.max(
        0.5,
        Math.min(
          Math.max(1, A / 105),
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
      each({ s: z[0], min: z[1], k: z[2] }, b, A, (x, y, u, i, j) => {
        const q = q_(x, y),
          f = f_(q, x, y);
        if (u < f && rooted(x, y)) fn(x, y, i, j, q);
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
      { S, w: 0.0036, col: '#a6a6a6' },
      // heavy at the root, where the plant shades itself
      { S: S.map(l => l.slice(0, l.length > 4 ? 4 : 2)), w: 0.0058, col: '#a6a6a6' },
      { S: S3, w: mix(0.0068, 0.0053, fine), col: '#a6a6a6' },
      { S: F, w: mix(0.0125, 0.0105, fine), col: '#a2a2a2' },
      { S: K, w: 0.0042, col: '#aeaeae' }
    ];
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
  // stones that fit each other with no pattern, cut off where the ground ends. s: about how big
  function flags(R, s) {
    const m = { s, k: 7 },
      b = bb(R),
      seen = new Set(),
      S = [];
    if (((b[2] - b[0]) * (b[3] - b[1])) / s / s > 9000) return S;
    for (let j = Math.floor(b[1] / s) - 1; j * s < b[3] + s; j++)
      for (let i = Math.floor(b[0] / s) - 1; i * s < b[2] + s; i++) {
        const p = pebble(m, i, j, 0);
        if (!p) continue;
        p.forEach((a, k) => {
          const c = p[(k + 1) % p.length],
            id = [Math.round(a[0] + c[0]), Math.round(a[1] + c[1])].join();
          // two stones share each side
          if (seen.has(id) || Math.hypot(a[0] - c[0], a[1] - c[1]) < 0.3) return;
          seen.add(id);
          S.push(...clipSeg(a, c, R));
        });
      }
    return S;
  }
  return {
    // the same number every time for one place
    chance: H,
    drift: (p, size, k) => vn(p[0], p[1], size, k + 40),
    within: inP,
    dE,
    keep,
    sum,
    flags,
    // up: which way is up on the page, so that plants stand
    // room: how far marks may go past the line. Without it nothing crosses
    grain(out, R, kind, A, room) {
      const W = room || R,
        up = kind === 'meadow' || LEAVES[kind] ? UPR : 0,
        v = shadeV(),
        id = kind + Math.round(Math.atan2(v[1], v[0]) * 20) + up.toFixed(3) + sum(R) + (room ? sum(W) : '') + '|' + A,
        put = l =>
          l.forEach(q => {
            if (q.S.length) out.push({ k: 'hatch', S: q.S, g: 0.06 * A, A, col: q.col, pen: 'fine', w: q.w });
          });
      if (STONES[kind] || LEAVES[kind]) {
        const q = keep('g' + id, () => (STONES[kind] ? stones(kind, R, A, W) : leaves(kind, R, W, A, up)));
        // a piece that crosses the line hides what it lies on
        if (q.veil.length) q.veil.forEach(P => out.push({ k: 'poly', R: [P], fill: '#ffffff' }));
        return put(STONES[kind] ? q.l : q.S.map((S, i) => ({ S, w: LEAF_W[i], col: LEAF_C[i] })));
      }
      const l = keep('g' + id, () =>
        // only whole marks, none across the edge
        marks_(kind, R, A, up, W).map(q => {
          const e = q.w * A * 0.6,
            round = [
              [e, 0],
              [-e, 0],
              [0, e],
              [0, -e]
            ];
          return { ...q, S: q.S.filter(l => l.every(p => round.every(d => inP([p[0] + d[0], p[1] + d[1]], W)))) };
        })
      );
      put(l);
    }
  };
})();
