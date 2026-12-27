// Loose stone: gravel, fine gravel, pea gravel and river stone, each with its own look at every scale
// Every stone is whole. On a plan the ones along the edge lie across the line. Where they may not, each takes the room there is, so the ground is filled right up to the line
const STONES = {
    /* s: the stone, in inches. min: the smallest it is drawn, on paper. loose: how uneven the rows are. gap: the room between two */
    river: { s: 2.2, min: 0.043, loose: 0.75, gap: 0.05, k: 7 },
    pea: { s: 0.4, min: 0.026, loose: 0.42, gap: 0.07, k: 11 },
    gravel: { s: 1, min: 0.034, loose: 0.8, gap: 0.09, k: 1 },
    fines: { s: 0.2, min: 0.021, loose: 0.85, gap: 0, k: 8 }
  },
  STONE_MAX = 5000,
  cross2 = (a, b) => a[0] * b[1] - a[1] * b[0];
// R: where stones sit. W: how far they may reach
function stones(kind, R, A, W = R) {
  const H = NAT_.chance,
    m = STONES[kind],
    b = bbox(R.flat()),
    len = R.reduce((t, r) => t + r.reduce((u, p, i) => u + dist(p, r[(i + 1) % r.length]), 0), 0),
    area = Math.abs(R.reduce((t, r) => t + r.reduce((u, p, i) => u + cross2(p, r[(i + 1) % r.length]) / 2, 0), 0)),
    // a strip narrower than one stone gets stones as wide as it is
    s = Math.min(Math.max(m.s, m.min * A), Math.max((1.7 * area) / (len || 1), m.min * A * 0.4)),
    rise = s * 0.87,
    pen = 0.006 * A,
    edge = Math.max(pen * 0.9, m.gap * s);
  if (!(area > 0)) return { l: [], veil: [] };
  // the sides of the shape, by where they are
  const c = s * 2,
    G = new Map();
  W.forEach(r =>
    r.forEach((p, i) => {
      const q = r[(i + 1) % r.length],
        n = Math.max(1, Math.ceil(dist(p, q) / c)),
        done = new Set();
      for (let j = 0; j <= n; j++) {
        const x = Math.floor((p[0] + ((q[0] - p[0]) * j) / n) / c),
          y = Math.floor((p[1] + ((q[1] - p[1]) * j) / n) / c);
        for (let u = x - 1; u <= x + 1; u++)
          for (let v = y - 1; v <= y + 1; v++) {
            const k = u + ',' + v;
            if (done.has(k)) continue;
            done.add(k);
            if (!G.has(k)) G.set(k, []);
            G.get(k).push([p, q]);
          }
      }
    })
  );
  // the closest point of each side near p, closest first
  const sides = p =>
    (G.get(Math.floor(p[0] / c) + ',' + Math.floor(p[1] / c)) || [])
      .map(([a, e]) => {
        const x = e[0] - a[0],
          y = e[1] - a[1],
          t = Math.max(0, Math.min(1, ((p[0] - a[0]) * x + (p[1] - a[1]) * y) / (x * x + y * y || 1))),
          q = [a[0] + x * t, a[1] + y * t];
        return { q, d: Math.hypot(q[0] - p[0], q[1] - p[1]) };
      })
      .sort((u, v) => u.d - v.d);
  const SEAT = new Map(),
    // where a stone sits, moved in from the edge a little if it is too close to it
    seat = (i, j) => {
      const k = i * 65536 + j;
      let v = SEAT.get(k);
      if (v !== undefined) return v;
      let p = [
        (i + 0.5 + (j & 1 ? 0.5 : 0) + (H(i, j, m.k) - 0.5) * m.loose) * s,
        (j + 0.5 + (H(i, j, m.k + 9) - 0.5) * m.loose) * rise
      ];
      v = null;
      const spill = W !== R,
        in_ =
          NAT_.within(p, R) ||
          (spill && NAT_.within(p, W) && NAT_.dE(p, R, s * 0.2) < s * 0.2 && H(i, j, m.k + 31) < 0.3),
        [e] = sides(p),
        far = s * 0.42;
      if (in_ ? e && e.d < far : !spill && e && e.d < s * 0.16) {
        p = e.d > 1e-6 ? V.add(e.q, V.sub(p, e.q), ((in_ ? 1 : -1) * far) / e.d) : null;
        if (p && !NAT_.within(p, W)) p = null;
      } else if (!in_) p = null;
      if (p) v = { p, w: 0.75 + 0.5 * H(i, j, m.k + 5) };
      SEAT.set(k, v);
      return v;
    };
  const cut = (P, c, u, h) => {
    const o = [];
    for (let k = 0; k < P.length; k++) {
      const a = P[k],
        e = P[(k + 1) % P.length],
        da = (a[0] - c[0]) * u[0] + (a[1] - c[1]) * u[1] - h,
        de = (e[0] - c[0]) * u[0] + (e[1] - c[1]) * u[1] - h;
      if (da <= 0) o.push(a);
      if (da < 0 !== de < 0) {
        const t = da / (da - de);
        o.push([a[0] + (e[0] - a[0]) * t, a[1] + (e[1] - a[1]) * t]);
      }
    }
    return o;
  };
  // the room its neighbors and the edge leave one stone
  const room_ = (i, j) => {
    const { p, w } = seat(i, j),
      r = s * 0.95;
    let P = Array.from({ length: 8 }, (_, k) => [
      p[0] + r * Math.cos(((k + 0.5) * Math.PI) / 4),
      p[1] + r * Math.sin(((k + 0.5) * Math.PI) / 4)
    ]);
    for (let y = -2; y < 3; y++)
      for (let x = -2; x < 3; x++) {
        const q = (x || y) && seat(i + x, j + y);
        if (!q) continue;
        const d = V.sub(q.p, p),
          l = Math.hypot(...d) || 1;
        if (l < s * 2) P = cut(P, p, [d[0] / l, d[1] / l], (l * w) / (w + q.w) - (m.gap * s) / 2);
        if (P.length < 3) return null;
      }
    for (const { q, d } of sides(p)) {
      if (d > r) break;
      const u = [(q[0] - p[0]) / d, (q[1] - p[1]) / d];
      P = cut(P, p, u, d - edge);
      if (P.length < 3) return null;
    }
    return P;
  };
  const worn = (P, n) => {
    for (; n--;)
      P = P.flatMap((a, i) => {
        const e = P[(i + 1) % P.length];
        return [
          [a[0] * 0.75 + e[0] * 0.25, a[1] * 0.75 + e[1] * 0.25],
          [a[0] * 0.25 + e[0] * 0.75, a[1] * 0.25 + e[1] * 0.75]
        ];
      });
    return P;
  };
  // a big area is full along its edges and thins to drifts in the middle, so it reads without going black
  const all = area / (s * rise),
    band = Math.min(Math.max(0.35 * A, s * 4), (1.5 * STONE_MAX * s * rise) / len),
    open = all <= STONE_MAX ? 1 : (0.6 * STONE_MAX) / all,
    keep = (i, j, p) => {
      if (open >= 1) return true;
      const e = (1 - Math.min(1, NAT_.dE(p, R, band) / band)) ** 2,
        n = NAT_.drift(p, 0.9 * A, m.k);
      return H(i, j, m.k + 17) < Math.max(e, open * (n < 0.5 ? n * 1.2 : 0.6 + (n - 0.5) * 2.8));
    };
  const S = [],
    S2 = [],
    veil = [],
    put = P => {
      S.push([...P, P[0]]);
      dark(P);
      if (W !== R && P.some(q => !NAT_.within(q, R))) veil.push(P);
    },
    dot = (l, p) => l.push([p, [p[0] + 0.0008 * A, p[1]]]);
  // the side of a stone away from the sun is drawn heavier, so it looks round
  const sun = V.unit(shadeV()),
    dark = P => {
      const n = P.length;
      let l = null;
      const at_ = i => {
        const a = P[i % n],
          e = P[(i + 1) % n];
        return (e[1] - a[1]) * sun[0] - (e[0] - a[0]) * sun[1] > 0.45 * dist(a, e);
      };
      let i0 = 0;
      while (i0 < n && at_(i0)) i0++;
      for (let i = i0; i < i0 + n; i++) {
        if (at_(i)) (l = l || [P[i % n]]).push(P[(i + 1) % n]);
        else if (l) {
          if (l.length > 2) S2.push(l);
          l = null;
        }
      }
      if (l && l.length > 2) S2.push(l);
    };
  for (let j = Math.floor(b[1] / rise) - 1; j * rise < b[3] + s; j++)
    for (let i = Math.floor(b[0] / s) - 1; i * s < b[2] + s; i++) {
      const q = seat(i, j);
      if (!q || !keep(i, j, q.p)) continue;
      const h = H(i, j, m.k + 23);
      if (kind === 'fines') {
        // mostly sand, a grain here and there
        if (h > 0.35) dot(h > 0.86 ? S2 : S, q.p);
        continue;
      }
      let P = room_(i, j);
      if (!P) continue;
      if (kind === 'gravel') {
        // broken stone: sharp corners, all sizes, chips lying between
        if (h < 0.5) {
          dot(h < 0.2 ? S2 : S, q.p);
          continue;
        }
        const n = Math.min(P.length, 3 + Math.floor(H(i, j, 71) * 2.6)),
          o = Math.floor(H(i, j, 72) * P.length),
          f = 0.6 + 0.4 * H(i, j, 73);
        P = Array.from({ length: n }, (_, k) => P[(o + Math.floor((k * P.length) / n)) % P.length]).map(a => [
          q.p[0] + (a[0] - q.p[0]) * f,
          q.p[1] + (a[1] - q.p[1]) * f
        ]);
        put(P);
        continue;
      }
      put(worn(P, kind === 'river' ? 2 : 1));
    }
  const l = {
    fines: [
      { S, w: 0.005, col: '#adadad' },
      { S: S2, w: 0.0085, col: '#a9a9a9' }
    ],
    gravel: [
      { S, w: 0.0035, col: '#a9a9a9' },
      { S: S2, w: 0.0065, col: '#a9a9a9' }
    ],
    pea: [
      { S, w: 0.003, col: '#bcbcbc' },
      { S: S2, w: 0.005, col: '#b0b0b0' }
    ],
    river: [
      { S, w: 0.0035, col: '#b2b2b2' },
      { S: S2, w: 0.0075, col: '#ababab' }
    ]
  }[kind];
  return { l, veil };
}
