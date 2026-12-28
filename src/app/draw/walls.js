// The top of a wall, drawn as what it is laid from: bricks on edge across it, timbers along it, or baskets of stone
const WALLF = {
  courses: { across: 2.67, least: 0.03 },
  timbers: { along: 5.5, least: 0.03 },
  gabion: { across: 36, least: 0.1, stone: 1 }
};
// S: the runs of the wall. What is not a wall has one, its longest side
function wallPrims(out, R_, f, A, S, mini) {
  const m = WALLF[f],
    b = bbox(R_.flat()),
    W = Math.hypot(b[2] - b[0], b[3] - b[1]),
    // too fine to read at this scale, it is drawn with bigger pieces
    step = v => (mini ? 4 : v * Math.max(1, Math.ceil((m.least * A) / v))),
    L = [],
    put = (p, q) => clipSeg(p, q, R_).forEach(s => L.push(s));
  if (m.stone && !mini) NAT_.grain(out, R_, 'river', A);
  S.forEach(s => {
    const len = slen(s);
    if (len < 0.5) return;
    if (m.across) {
      const g = step(m.across),
        n = Math.max(1, Math.round(len / g)),
        // no farther than the wall is thick, so a run does not mark the one it meets
        h = Math.min(W, S.length > 1 || s.k ? thickAt(s, R_) : W);
      for (let i = S.length > 1 ? 0 : 1; i < n; i++) {
        const p = at(s, i / n),
          u = V.n(tan(s, i / n));
        put(V.add(p, u, h), V.add(p, u, -h));
      }
    } else {
      const g = step(m.along),
        h = thickAt(s, R_),
        n = s.k ? 24 : 1,
        k = Math.floor(h / g);
      for (let j = -k; j <= k; j++) {
        // timbers meet at staggered ends
        const l = Array.from({ length: n + 1 }, (_, i) => V.add(at(s, i / n), V.n(tan(s, i / n)), (j + 0.5) * g));
        l.slice(1).forEach((q, i) => put(l[i], q));
        if (!mini)
          for (let d = 48 + (j & 1 ? 48 : 0); d < len; d += 96) {
            const p = at(s, d / len),
              u = V.n(tan(s, d / len));
            put(V.add(p, u, (j - 0.5) * g), V.add(p, u, (j + 0.5) * g));
          }
      }
    }
  });
  if (L.length) out.push({ k: 'hatch', S: L, g: 0.06 * A, A, col: HPEN.col, pen: 'fine', w: HPEN.w, cut: 1 });
}
// how far the shape reaches to the side of a run, at its middle
const thickAt = (s, R_) => {
  const p = at(s, 0.5),
    u = V.n(tan(s, 0.5)),
    l = clipSeg(V.add(p, u, 4e3), V.add(p, u, -4e3), R_).filter(q => segD(p, q[0], q[1]) < 1);
  return Math.max(1, ...l.flat().map(q => dist(p, q))) + 0.5;
};
