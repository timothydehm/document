// Solid stone and water: one piece from edge to edge, so nothing in them ever crosses their line
// The lines follow the shape's own sides. Shade is more of them on one side, broken up as they get farther from the edge
const SOLID = { rock: rockMarks, water: waterMarks };
// the shape, d inches in from its line
const inset = (R, d) => grown(solidC(R), -d).map(frC),
  thickness = R => {
    const area = Math.abs(
      R.reduce((t, r) => t + r.reduce((u, p, i) => u + cross2(p, r[(i + 1) % r.length]) / 2, 0), 0)
    );
    return (
      (2 * area) / (R.reduce((t, r) => t + r.reduce((u, p, i) => u + dist(p, r[(i + 1) % r.length]), 0), 0) || 1)
    );
  },
  // the parts of a ring whose sides pass a test on the way they face
  sidesOf = (r, ok) => {
    const n = r.length,
      on = r.map((a, i) => {
        const b = r[(i + 1) % n],
          l = dist(a, b) || 1;
        return ok([(b[1] - a[1]) / l, (a[0] - b[0]) / l]);
      });
    if (on.every(Boolean)) return [[...r, r[0]]];
    const out = [],
      s = on.findIndex((v, i) => v && !on[(i + n - 1) % n]);
    let l = null;
    for (let q = 0; s >= 0 && q < n; q++) {
      const i = (s + q) % n;
      if (!on[i]) l = null;
      else {
        if (!l) out.push((l = [r[i]]));
        l.push(r[(i + 1) % n]);
      }
    }
    return out;
  },
  lengthOf = l => l.slice(1).reduce((t, p, i) => t + dist(l[i], p), 0),
  partOf = (l, a, b) => {
    const o = [];
    let x = 0;
    for (let i = 1; i < l.length; i++) {
      const d = dist(l[i - 1], l[i]),
        at_ = v => V.add(l[i - 1], V.sub(l[i], l[i - 1]), (v - x) / d);
      if (d && x + d > a && x < b) {
        if (!o.length) o.push(at_(Math.max(a, x)));
        o.push(at_(Math.min(b, x + d)));
      }
      x += d;
    }
    return o;
  },
  // a line lifted off the paper here and there. full: how much of it is drawn
  broken = (S, l, full, A, k) => {
    const H = NAT_.chance,
      L = lengthOf(l),
      gap = 0.02 * A,
      id = Math.round(l[0][0]) * 31 + Math.round(l[0][1]);
    for (let x = 0, i = 0; x < L - 0.02 * A; i++) {
      const d = (0.09 + 0.34 * H(id, i, k)) * A,
        e = Math.min(L, x + d);
      if (H(id, i, k + 1) < full && e - x > 0.02 * A) S.push(partOf(l, x, e));
      x = e + gap;
    }
  };
function rockMarks(R, A, up) {
  const { chance: H, drift, within } = NAT_,
    sun = V.unit(shadeV()),
    S = [],
    dots = [],
    step = 0.0095 * A,
    thick = thickness(R),
    away = u => V.dot(u, sun) > 0.3;
  // the side away from the sun, and a little along the foot of the stone as it lies on the page
  const foot = [Math.sin(up), Math.cos(up)];
  [1, 2.1, 3.4, 5, 7, 9.5].forEach((d, q) => {
    if (d * step > thick * 0.36) return;
    const shade = (ok, full, k) =>
      inset(R, d * step).forEach(r =>
        sidesOf(r, ok).forEach(l => {
          const L = lengthOf(l),
            t = Math.min(L * 0.3, (0.012 + 0.02 * q) * A);
          if (L > 0.05 * A) broken(S, partOf(l, t, L - t), full, A, k + q * 2);
        })
      );
    shade(away, [1, 0.86, 0.66, 0.46, 0.3, 0.2][q], 50);
    if (q < 3) shade(u => !away(u) && V.dot(u, foot) > 0.5, [0.75, 0.45, 0.2][q], 110);
  });
  // the face: a few clefts that run with the stone, and specks in patches
  const face = inset(R, Math.min(0.035 * A, thick * 0.2)),
    b = face.length ? bbox(face.flat()) : [0, 0, 0, 0],
    size = Math.sqrt((b[2] - b[0]) * (b[3] - b[1])),
    dir = rad(alongOf(R[0])),
    big = Math.max(1, size / (12 * A)),
    // a small piece still shows what it is
    few = Math.max(0, 1 - size / (1.6 * A)),
    grid = (g, fn) => {
      for (let j = Math.floor(b[1] / g); j * g < b[3]; j++)
        for (let i = Math.floor(b[0] / g); i * g < b[2]; i++)
          fn([(i + 0.15 + 0.7 * H(i, j, 21)) * g, (j + 0.15 + 0.7 * H(i, j, 22)) * g], i, j);
    };
  if (!face.length) return { S, dots };
  grid(0.23 * A * big, (p, i, j) => {
    if (H(i, j, 23) > 0.18 + 0.75 * few + 1.1 * (drift(p, 0.9 * A * big, 24) - 0.25)) return;
    const l = [p];
    // straight runs with a sharp bend between them, the way stone breaks
    let a = dir + (H(i, j, 25) - 0.5) * 0.9;
    for (let q = 0, n = 2 + Math.floor(H(i, j, 26) * 2.4); q < n; q++) {
      const e = l[l.length - 1],
        d = (0.04 + 0.1 * H(i * 9 + q, j, 28)) * A,
        z = [e[0] + Math.cos(a) * d, e[1] + Math.sin(a) * d];
      if (!within(z, face) || !within([(e[0] + z[0]) / 2, (e[1] + z[1]) / 2], face)) break;
      l.push(z);
      a = dir + (H(i * 9 + q, j, 27) - 0.5) * 1.3;
    }
    if (l.length > 2 && within(p, face)) S.push(l);
  });
  grid(0.055 * A * big, (p, i, j) => {
    if (H(i, j, 31) < 0.2 * few + 1.6 * (drift(p, 0.55 * A * big, 32) - 0.48) && within(p, face))
      dots.push([p, [p[0] + 0.0008 * A, p[1]]]);
  });
  return { S, dots };
}
function waterMarks(R, A, up) {
  const { chance: H, drift, within } = NAT_,
    sun = V.unit(shadeV()),
    S = [],
    step = 0.013 * A,
    thick = thickness(R);
  // lines that follow the bank, farther apart as the water gets deeper
  [1, 2.3, 4, 6.3, 9.4, 13.4].forEach((d, q) => {
    if (d * step > thick * 0.45) return;
    inset(R, d * step).forEach(r => broken(S, [...r, r[0]], [1, 0.92, 0.8, 0.66, 0.5, 0.36][q], A, 70 + q * 2));
    // the bank shades the water on the side toward the sun
    if (q < 3)
      inset(R, (d + [0.65, 0.85, 1.1][q]) * step).forEach(r =>
        sidesOf(r, u => V.dot(u, sun) < -0.3).forEach(l => broken(S, l, [0.95, 0.75, 0.5][q], A, 90 + q * 2))
      );
  });
  // open water: a ripple here and there, level on the page
  const mid_ = inset(R, 16 * step);
  if (!mid_.length) return { S, dots: [] };
  const b = bbox(mid_.flat()),
    big = Math.max(1, Math.sqrt((b[2] - b[0]) * (b[3] - b[1])) / (11 * A)),
    g = 0.13 * A * big,
    c = Math.cos(up),
    s = Math.sin(up);
  for (let j = Math.floor(b[1] / g); j * g < b[3]; j++)
    for (let i = Math.floor(b[0] / g); i * g < b[2]; i++) {
      const p = [(i + H(i, j, 61)) * g, (j + 0.2 + 0.6 * H(i, j, 62)) * g];
      if (H(i, j, 63) > 1.7 * (drift(p, 0.9 * A * big, 64) - 0.42)) continue;
      const n = 2 + Math.floor(H(i, j, 65) * 3),
        l = Array.from({ length: n * 6 + 1 }, (_, k) => {
          const x = (k / 6) * 0.05 * A,
            y = Math.sin((k * Math.PI) / 3) * 0.0055 * A;
          return [p[0] + x * c + y * s, p[1] - x * s + y * c];
        });
      if (l.every(q => within(q, mid_))) S.push(l);
    }
  return { S, dots: [] };
}
// a boulder from above: its outline, the edges of its top, and shade on the side away from the sun
function boulderMarks(P, c, A) {
  const r = Math.max(...P.map(p => dist(p, c))),
    S = [];
  if (r < 0.055 * A) return S;
  const n = P.length,
    top = P.map((p, i) => V.add(c, V.sub(p, c), 0.42 + 0.2 * NAT_.chance(i, 5, 3))),
    // the top is cut by a few edges, not one at every corner
    at_ = [0, 2, 3, 5].filter(i => i < n);
  S.push(
    at_.map(i => top[i]),
    ...at_.map(i => [top[i], P[i]])
  );
  S[0].push(S[0][0]);
  if (r < 0.1 * A) return S;
  const sun = V.unit(shadeV());
  [1, 2.1, 3.3].forEach((d, q) => {
    if (d * 0.0095 * A > r * 0.3) return;
    inset([P], d * 0.0095 * A).forEach(e =>
      sidesOf(e, u => V.dot(u, sun) > 0.3).forEach(l => {
        const L = lengthOf(l);
        S.push(partOf(l, L * (0.04 + 0.08 * q), L * (0.96 - 0.1 * q)));
      })
    );
  });
  return S.filter(l => l.length > 1);
}
