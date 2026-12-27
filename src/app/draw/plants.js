// Long grass and ferns, drawn plant by plant from the front to the back
// A leaf hides what is behind it. One pen draws them all, and shade is a few more lines
const LEAVES = {
  /* h: a blade or a frond, in inches. min: the shortest it is drawn, on paper. most: strokes in one bed */
  long: { h: 20, min: 0.135, most: 26000 },
  fern: { h: 15, min: 0.1, most: 42000 },
  cover: { h: 4, min: 0.05, most: 5000 }
};
/* R: where plants are rooted. W: how far their leaves may reach. Returns the strokes, and the leaves that hang over the edge */
function leaves(kind, R, W, A, up) {
  const { chance: H, drift, within, dE } = NAT_,
    m = LEAVES[kind],
    h = Math.max(m.h, m.min * A),
    b = bbox(R.flat()),
    S = [],
    veil = [],
    sun = V.unit(shadeV()),
    fern = kind === 'fern',
    dx = h * (fern ? 1.3 : 0.6),
    dy = h * (fern ? 1.12 : 0.52),
    area = Math.abs(R.reduce((t, r) => t + r.reduce((u, p, i) => u + cross2(p, r[(i + 1) % r.length]) / 2, 0), 0));
  if (!(area > 0)) return { S, veil };
  if (kind === 'cover') return { S: sprigs(R, W, h, area, m.most, h > 0.07 * A), veil };
  // what is already in front
  const G = new Map(),
    c = h / 2,
    cover = P => {
      const q = bbox(P);
      for (let x = Math.floor(q[0] / c); x * c <= q[2]; x++)
        for (let y = Math.floor(q[1] / c); y * c <= q[3]; y++) {
          const k = x * 65536 + y;
          if (!G.has(k)) G.set(k, []);
          G.get(k).push({ q, P });
        }
    },
    hid = p =>
      (G.get(Math.floor(p[0] / c) * 65536 + Math.floor(p[1] / c)) || []).some(({ q, P }) => {
        if (p[0] < q[0] || p[0] > q[2] || p[1] < q[1] || p[1] > q[3]) return false;
        let in_ = false;
        for (let i = 0, j = P.length - 1; i < P.length; j = i++)
          if (
            P[i][1] > p[1] !== P[j][1] > p[1] &&
            p[0] < ((P[j][0] - P[i][0]) * (p[1] - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0]
          )
            in_ = !in_;
        return in_;
      }),
    // the parts of a stroke that show
    show = l => {
      let o = null;
      const end = () => {
        // a scrap too short to read as a leaf is left out
        if (o && o.length > 1 && (o.length === l.length || dist(o[0], o[o.length - 1]) > h * (fern ? 0.05 : 0.16)))
          S.push(o);
        o = null;
      };
      for (let i = 0; i < l.length; i++) {
        const a = l[i];
        if (!hid(a)) (o = o || []).push(a);
        else end();
        if (i + 1 < l.length && o && dist(a, l[i + 1]) > h * 0.12 && hid(mid(a, l[i + 1]))) end();
      }
      end();
    },
    mid = (a, e) => [(a[0] + e[0]) / 2, (a[1] + e[1]) / 2],
    // up the page from p by y, and over by x
    cu = Math.cos(up),
    su = Math.sin(up),
    to = (p, x, y) => [p[0] + x * cu - y * su, p[1] - x * su - y * cu],
    spill = W !== R,
    // most ferns sit back from the line, so only their tips cross it
    rooted = (p, i, j) => within(p, R) && (!spill || !fern || H(i, j, 7) < 0.4 || dE(p, R, h * 0.34) >= h * 0.33),
    // the bed is thick at its line and thins toward the middle, where a few drifts are left. That keeps a big one light
    each_ = fern ? 80 : 12,
    all = area / (dx * dy),
    open = Math.min(1, m.most / each_ / all),
    band = h * (fern ? 2.6 : 2.2),
    seats = [];
  for (let j = Math.floor(b[1] / dy) - 1; j * dy < b[3] + dy; j++)
    for (let i = Math.floor(b[0] / dx) - 1; i * dx < b[2] + dx; i++) {
      const p = [
        (i + 0.5 + (j & 1 ? 0.5 : 0) + (H(i, j, 1) - 0.5) * 0.6) * dx,
        (j + 0.5 + (H(i, j, 2) - 0.5) * 0.6) * dy
      ];
      if (!rooted(p, i, j)) continue;
      const n = drift(p, h * 6, 3) * 0.7 + drift(p, h * 2.2, 5) * 0.3,
        // 1 on the line, 0 past the band
        edge = 1 - Math.min(1, dE(p, R, band) / band),
        // the thick part is wider in some places than in others
        ring = Math.max(0, Math.min(1, (edge - 0.42 + (n - 0.48) * 0.6) * 2.4)),
        clump = Math.max(0, n - 0.5) * 2.2;
      if (H(i, j, 4) > Math.max(ring * 0.88, clump, 0.12) * open) continue;
      seats.push({ p, i, j, n, z: p[0] * su + p[1] * cu + (fern ? H(i, j, 6) * h * 1.6 : 0) });
    }
  seats.sort((a, e) => e.z - a.z);
  const bow = (a, m_, e, n) =>
      Array.from({ length: n + 1 }, (_, i) => {
        const t = i / n,
          s = 1 - t;
        return [s * s * a[0] + 2 * s * t * m_[0] + t * t * e[0], s * s * a[1] + 2 * s * t * m_[1] + t * t * e[1]];
      }),
    reach = l => l.every(p => within(p, W)),
    over = P => spill && P.some(p => !within(p, R)) && veil.push(P);
  for (const { p, i, j, n } of seats) {
    const r = q => H(i * 13 + q, j, 9),
      size = h * (0.72 + 0.3 * n + 0.22 * r(0));
    if (!fern) {
      // one plant: blades from one root that all bend with the wind, which turns slowly over the bed
      const wind = 0.35 + 0.75 * (drift(p, h * 9, 11) - 0.3) * 2,
        N = 6,
        tips = [];
      const L = [];
      for (let q = 0; q < N; q++) {
        const s = (q / (N - 1)) * 2 - 1 + (r(q + 1) - 0.5) * 0.3,
          l = size * (1 - 0.22 * s * s) * (0.82 + 0.3 * r(q + 20)),
          t = wind * 0.45 + s * 0.42,
          e = t + wind * 0.75 + s * 0.4,
          a = to(p, s * size * 0.05, 0),
          k = to(p, Math.sin(t) * l * 0.62, Math.cos(t) * l * 0.62),
          z = to(p, Math.sin(t) * l * 0.62 + Math.sin(e) * l * 0.5, Math.cos(t) * l * 0.62 + Math.cos(e) * l * 0.5),
          B = bow(a, k, z, 9);
        if (!reach([B[5], B[9]])) continue;
        L.push(B);
        tips.push(B[6]);
      }
      if (L.length < 3) continue;
      L.forEach(show);
      // some plants are fuller under the bend: a blade between each two there
      if (h > 0.2 * A && r(50) < 0.35) {
        const k = wind > 0 ? L.length - 3 : 0;
        [k, k + 1].forEach(q => L[q + 1] && show(L[q].map((e, x) => mid(e, L[q + 1][x])).slice(0, 7)));
      }
      const l0 = L[0],
        l1 = L[L.length - 1];
      cover([l0[0], l0[3], l0[5], ...tips, l1[5], l1[3], l1[0]]);
      continue;
    }
    // one fern: fronds arching out from the crown, the ones toward you in front
    const N = 6 + Math.floor(r(1) * 2.4),
      a0 = r(2) * 6.283,
      F = Array.from({ length: N }, (_, q) => {
        const a = a0 + ((q + (r(q + 3) - 0.5) * 0.45) / N) * 6.283;
        return { a, q, z: Math.sin(a + up) + (r(q + 30) - 0.5) * 0.5 };
      }).sort((x, y) => y.z - x.z);
    for (const { a, q } of F) {
      const l = size * (0.78 + 0.3 * r(q + 40)),
        turn = (r(q + 50) < 0.5 ? -1 : 1) * (0.25 + 0.35 * r(q + 60)),
        d1 = [Math.cos(a), Math.sin(a)],
        d2 = [Math.cos(a + turn), Math.sin(a + turn)],
        k = V.add(p, d1, l * 0.55),
        z = V.add(k, d2, l * 0.47),
        n = Math.max(5, Math.min(13, Math.round(l / A / 0.0155))),
        B = bow(p, k, z, n + 2),
        wide_ = t => l * 0.2 * Math.min(1, (t + 0.05) / 0.22) * Math.max(0.04, 1 - t) ** 0.72 * 1.12,
        sides = [[], []];
      if (!reach([B[n + 2], B[Math.round(n / 2)]])) continue;
      const pin = [];
      for (let s = 2; s <= n + 1; s++) {
        const t = s / (n + 2),
          u = V.unit(V.sub(B[Math.min(n + 2, s + 1)], B[s - 1])),
          v = V.n(u),
          w = wide_(t);
        [1, -1].forEach((g, x) => {
          const f = w * (0.88 + 0.24 * H(i * 31 + q * 7 + s, j, x + 70)),
            e = V.add(V.add(B[s], v, g * f), u, f * 0.62);
          sides[x].push(e);
          pin.push([[B[s], V.add(V.add(B[s], v, g * f * 0.55), u, f * 0.2), e], cross2(sun, u) * g * -1]);
        });
      }
      show(B);
      pin.forEach(([e]) => show(e));
      // some fronds are shaded: twice the leaflets on the side away from the sun
      if (l > 0.17 * A && r(q + 70) < 0.35)
        pin.forEach(([e, d], x) => {
          const f = pin[x + 2];
          if (f && d > 0.2) show(e.map((o, y) => mid(o, f[0][y])));
        });
      const P = [B[0], ...sides[0], B[n + 2], ...sides[1].reverse()];
      cover(P);
      over(P);
    }
  }
  return { S, veil };
}
// groundcover: sprigs of a few small leaves, close together at the edges and in drifts, open between them
function sprigs(R, W, h, area, most, vein) {
  const { chance: H, drift, within, dE } = NAT_,
    b = bbox(R.flat()),
    S = [],
    s = h * 1.05,
    band = h * 4,
    open = Math.min(1, most / (area / (s * s * 0.87)));
  for (let j = Math.floor(b[1] / s / 0.87) - 1; j * s * 0.87 < b[3] + s; j++)
    for (let i = Math.floor(b[0] / s) - 1; i * s < b[2] + s; i++) {
      const p = [
        (i + 0.5 + (j & 1 ? 0.5 : 0) + (H(i, j, 1) - 0.5) * 0.34) * s,
        (j + 0.5 + (H(i, j, 2) - 0.5) * 0.34) * s * 0.87
      ];
      if (!within(p, R)) continue;
      const n = drift(p, h * 9, 13),
        edge = 1 - Math.min(1, dE(p, R, band) / band);
      if (H(i, j, 3) > Math.max((0.62 + (n - 0.4) * 3) * open, 0.75 * edge * Math.min(1, open * 3))) continue;
      const a0 = H(i, j, 4) * 6.283,
        m = 3 + Math.floor(H(i, j, 8) * 3);
      for (let q = 0; q < m; q++) {
        const l = h * (0.34 + 0.24 * H(i * 5 + q, j, 5)),
          a = a0 + ((q + (H(i * 5 + q, j, 6) - 0.5) * 0.6) * 6.283) / m,
          w = m > 4 ? 0.22 : 0.3,
          at_ = (x, y) => V.add(p, V.rot([x * l, y * l], a)),
          L = [at_(0.16, 0), at_(0.42, w), at_(0.76, w * 0.9), at_(1.08, 0), at_(0.76, -w * 0.9), at_(0.42, -w)];
        if (!L.every(e => within(e, W))) continue;
        S.push([...L, L[0]]);
        // where the page has room, some patches have the vein of each leaf
        if (vein && n > 0.5 && H(i, j, 7) < 0.6) S.push([L[0], at_(0.78, 0)]);
      }
    }
  return S;
}
