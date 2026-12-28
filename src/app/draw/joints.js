// Joints: a pattern is the material's own pieces, at their real size
const JN = {
    joints: "5'",
    pavers: '12x24',
    stack: '12x12',
    herring: '4x8',
    basket: '4x8',
    flag: '24',
    ashlar: '12',
    boards: '5 1/2',
    cobble: '5',
    grid: '12x12'
  },
  // two sizes, and how they are laid
  LAID = {
    pavers: ' pavers',
    stack: ' pavers in a grid',
    herring: ' pavers, herringbone',
    basket: ' pavers, basketweave',
    grid: ' open pavers'
  },
  JNAME = {
    joints: 'Joints, at most',
    pavers: 'Paver size',
    stack: 'Paver size',
    herring: 'Paver size',
    basket: 'Paver size',
    flag: 'Stone size, about',
    ashlar: 'Smallest stone',
    boards: 'Board width',
    cobble: 'Stone size, about',
    grid: 'Paver size'
  },
  isJ = t => !!t && !!JN[t.fill],
  sizeJ = (v, f) => {
    const l = String(v || '')
      .split(/x|×/i)
      .map(q => {
        q = q.trim();
        if (!q) return 0;
        return parseLen(/['"’”]/.test(q) ? q : q + (f === 'joints' ? "'" : '"')) || 0;
      })
      .filter(n => n > 0.4);
    return l.length ? l : null;
  },
  jSize = (t, o) => (o && sizeJ(o.pc, t.fill)) || sizeJ(t.piece, t.fill) || sizeJ(JN[t.fill], t.fill),
  sayJ = (l, f) => (f === 'joints' ? fmt(l[0]) : LAID[f] ? inch(l[0]) + ' x ' + inch(l[1] || l[0]) : inch(l[0])),
  jText = t => {
    if (!isJ(t)) return '';
    const s = sayJ(jSize(t), t.fill);
    return t.fill === 'joints'
      ? 'joints up to ' + s + ' apart'
      : t.fill === 'flag'
        ? 'irregular stones, about ' + s
        : t.fill === 'ashlar'
          ? 'rectangular stones of mixed sizes, ' + s + ' and up'
          : t.fill === 'cobble'
            ? 'cobbles, about ' + s
            : s + (t.fill === 'stack' && t.made === 'Tile' ? ' tiles in a grid' : LAID[t.fill] || ' boards');
  };
// the part of a straight cut that lands on the material
function clipSeg(p, q, R_) {
  const d = V.sub(q, p),
    T_ = [0, 1];
  R_.forEach(r =>
    r.forEach((a, i) => {
      const b = r[(i + 1) % r.length],
        e = V.sub(b, a),
        x = d[0] * e[1] - d[1] * e[0];
      if (Math.abs(x) < 1e-9) return;
      const w = V.sub(a, p),
        t = (w[0] * e[1] - w[1] * e[0]) / x,
        u = (w[0] * d[1] - w[1] * d[0]) / x;
      if (t > 0 && t < 1 && u >= -1e-9 && u <= 1 + 1e-9) T_.push(t);
    })
  );
  T_.sort((a, b) => a - b);
  const out = [],
    L = dist(p, q);
  for (let i = 0; i + 1 < T_.length; i++) {
    if ((T_[i + 1] - T_[i]) * L < 0.3) continue;
    const m = V.add(p, d, (T_[i] + T_[i + 1]) / 2);
    if (inR(m, R_)) {
      const k = out[out.length - 1];
      if (k && Math.abs(k[2] - T_[i]) < 1e-6) k[2] = T_[i + 1];
      else out.push([0, T_[i], T_[i + 1]]);
    }
  }
  return out.map(([, a, b]) => [V.add(p, d, a), V.add(p, d, b)]);
}
const inR = (m, R_) => {
  let c = false;
  R_.forEach(r => {
    for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
      const a = r[i],
        b = r[j];
      if (a[1] > m[1] !== b[1] > m[1] && m[0] < ((b[0] - a[0]) * (m[1] - a[1])) / (b[1] - a[1]) + a[0]) c = !c;
    }
  });
  return c;
};
// a long shape has two ends and two sides. This walks between the sides and keeps, at every step, the straight line that crosses square from one to the other
function crossings(P) {
  P = P.filter((p, i) => dist(p, P[(i + 1) % P.length]) > 0.05);
  const turn = (a, b, c) => {
    const u = V.sub(b, a),
      v = V.sub(c, b);
    return Math.atan2(u[0] * v[1] - u[1] * v[0], V.dot(u, v));
  };
  for (let i = P.length; i-- && P.length > 3;) {
    const n = P.length;
    if (Math.abs(turn(P[(i + n - 1) % n], P[i], P[(i + 1) % n])) < 0.004) P.splice(i, 1);
  }
  const n = P.length;
  let ar = 0,
    pr = 0;
  P.forEach((p, i) => {
    const q = P[(i + 1) % n];
    ar += p[0] * q[1] - q[0] * p[1];
    pr += dist(p, q);
  });
  if (ar < 0) P.reverse();
  ar = Math.abs(ar) / 2;
  const dc = pr * pr - 16 * ar;
  if (dc <= 0) return null;
  const w = (pr - Math.sqrt(dc)) / 4,
    L0 = pr / 2 - w;
  if (L0 < w * 1.6) return null;
  const tn = P.map((p, i) => turn(P[(i + n - 1) % n], p, P[(i + 1) % n])),
    ends = [];
  P.forEach((p, i) => {
    const j = (i + 1) % n,
      l = dist(p, P[j]),
      t = tn[i] + tn[j];
    if (l > w * 0.45 && l < w * 2.6 && tn[i] > 0.5 && tn[j] > 0.5 && t > 2.2 && t < 4.1) ends.push({ i, j, l });
  });
  if (ends.length < 2) return null;
  const walk = (a, b) => {
      const o = [P[a]];
      for (let k = a; k !== b;) {
        k = (k + 1) % n;
        o.push(P[k]);
      }
      return o;
    },
    len = l => l.slice(1).reduce((s, p, i) => s + dist(l[i], p), 0);
  let best = null;
  ends.forEach((e, x) =>
    ends.forEach((f, y) => {
      if (y <= x || e.j === f.i || f.j === e.i) return;
      const a = walk(e.j, f.i),
        b = walk(f.j, e.i),
        la = len(a),
        lb = len(b),
        s = Math.abs(la - lb) / (la + lb) + (e.l + f.l) / pr;
      if (!best || s < best.s) best = { s, a, b: b.reverse(), la, lb };
    })
  );
  if (!best || Math.abs(best.la - best.lb) > 0.6 * Math.max(best.la, best.lb)) return null;
  let [R, Q] = best.la >= best.lb ? [best.a, best.b] : [best.b, best.a];
  const grow = l => {
      const u = V.unit(V.sub(l[0], l[1])),
        v = V.unit(V.sub(l[l.length - 1], l[l.length - 2]));
      return [V.add(l[0], u, w * 3), ...l, V.add(l[l.length - 1], v, w * 3)];
    },
    sharp = l => l.map((p, i) => i && i < l.length - 1 && Math.abs(turn(l[i - 1], p, l[i + 1])) > 0.3);
  const sR = sharp(R),
    sQ = sharp(Q);
  R = grow(R);
  Q = grow(Q);
  sR.unshift(false);
  sQ.unshift(false);
  const cq = [0];
  Q.forEach((p, i) => i && cq.push(cq[i - 1] + dist(Q[i - 1], p)));
  const atQ = s => {
    let i = 1;
    while (i < Q.length - 1 && cq[i] < s) i++;
    const k = Math.max(0, Math.min(1, (s - cq[i - 1]) / (cq[i] - cq[i - 1] || 1)));
    return V.add(Q[i - 1], V.sub(Q[i], Q[i - 1]), k);
  };
  const foot = (p, lo) => {
    let b = null;
    for (let i = 1; i < Q.length; i++) {
      if (cq[i] < lo - 1e-6 || cq[i - 1] > lo + w * 6) continue;
      const d = V.sub(Q[i], Q[i - 1]),
        l2 = V.dot(d, d) || 1;
      let k = Math.max(0, Math.min(1, V.dot(V.sub(p, Q[i - 1]), d) / l2)),
        s = cq[i - 1] + k * Math.sqrt(l2);
      if (s < lo) {
        s = lo;
        k = (lo - cq[i - 1]) / Math.sqrt(l2);
      }
      const q = V.add(Q[i - 1], d, k),
        e = dist(p, q);
      if (!b || e < b.e - 1e-6) b = { e, s, q };
    }
    return b || { e: 0, s: lo, q: atQ(lo) };
  };
  const st = Math.max(1.5, Math.min(w / 10, 8)),
    S = [];
  let lo = 0;
  const step = st * 3;
  for (let i = 0; i < R.length - 1; i++) {
    const l = dist(R[i], R[i + 1]),
      m = Math.max(1, Math.ceil(l / st));
    for (let k = i ? 0 : Math.floor(m * 0.5); k < m; k++) {
      if (i === R.length - 2 && k > m * 0.5) break;
      const a = V.add(R[i], V.sub(R[i + 1], R[i]), k / m),
        f = foot(a, lo),
        z = !k && sR[i];
      if (S.length && f.s - lo > step) {
        const c = Math.ceil((f.s - lo) / st),
          from = lo,
          pre = S[S.length - 1],
          mk = sQ.findIndex((x, j) => x && cq[j] > from + 0.1 && cq[j] < f.s - 0.1);
        for (let j = 1; j < c; j++)
          S.push({
            a: V.add(pre.a, V.sub(a, pre.a), j / c),
            b: atQ(from + ((f.s - from) * j) / c),
            s2: from + ((f.s - from) * j) / c
          });
        const want = mk > 0 ? cq[mk] : (from + f.s) / 2,
          g = S.slice(-c)
            .filter(x => x.s2)
            .sort((x, y) => Math.abs(x.s2 - want) - Math.abs(y.s2 - want))[0];
        if (g && (mk > 0 || sR[i] || sR[i + 1])) {
          g.z = 1;
          if (mk > 0) g.b = Q[mk];
        }
      }
      S.push({ a, b: f.q, s2: f.s, ...(z ? { z: 1 } : {}) });
      lo = f.s;
    }
  }
  // at a sharp inside corner every crossing starts from the same point. A gentle bend gets one cut, corner to corner. A square one gets the two cuts that make a square
  {
    let i = 0;
    while (i < S.length) {
      const g = k => {
          let j = i;
          while (j + 1 < S.length && dist(S[j + 1][k], S[i][k]) < 0.05) j++;
          return j;
        },
        ja = g('a'),
        jb = g('b'),
        j = Math.max(ja, jb),
        k = ja > jb ? 'b' : 'a',
        pv = S[i][ja > jb ? 'a' : 'b'],
        t = j - i > 1 ? Math.abs(turn(S[i][k], pv, S[j][k])) : 0,
        bend = j - i > 1 ? Math.PI - t : 0;
      if (j - i > 1 && bend > 0.2) {
        const f = S.slice(i, j + 1);
        f.forEach(q => (q.fan = 1));
        if (bend > 1) {
          const m = ja > jb ? 'a' : 'b',
            sq = (q, u, v) => {
              const e = V.unit(V.sub(v, u));
              q[m] = V.add(u, e, V.dot(V.sub(q[k], u), e));
            };
          if (dist(f[0][m], f[1][m]) > 0.1) sq(f[0], f[0][m], f[1][m]);
          const n = f.length;
          if (dist(f[n - 1][m], f[n - 2][m]) > 0.1) sq(f[n - 1], f[n - 1][m], f[n - 2][m]);
          f.forEach(q => delete q.z);
          f[0].z = f[f.length - 1].z = 1;
        } else if (!f.some(q => q.z)) f[f.length >> 1].z = 1;
      }
      i = Math.max(j, i + 1);
    }
  }
  let s = 0;
  S.forEach((x, i) => {
    x.c = [(x.a[0] + x.b[0]) / 2, (x.a[1] + x.b[1]) / 2];
    if (i) s += dist(S[i - 1].c, x.c);
    x.s = s;
    x.w = dist(x.a, x.b);
  });
  const ws = S.filter(x => inR(x.c, [P]))
    .map(x => x.w)
    .sort((a, b) => a - b);
  if (ws.length < 4) return null;
  const mid = ws[ws.length >> 1];
  if (ws.filter(x => x < mid * 3 && x > mid * 0.33).length < ws.length * 0.85) return null;
  // sides: the long one and the other, each run on past the ends
  return { S, w: mid, sides: [R, Q] };
}
// where a path is cut: at a bend, where the finish changes, and evenly between, measured from whatever edges it meets, so nothing ends in a sliver
function runsOf(R_, x, sp, hard = []) {
  const { S } = x,
    out = [],
    inn = S.map(q => inR(q.c, R_));
  let i = 0;
  while (i < S.length) {
    if (!inn[i]) {
      i++;
      continue;
    }
    let j = i;
    while (j + 1 < S.length && inn[j + 1]) j++;
    const a = S[i].s,
      b = S[j].s;
    if (b - a > 2) {
      const H = hard.filter(v => v > a + 2 && v < b - 2),
        far = v => v - a > sp * 0.3 && b - v > sp * 0.3 && H.every(h => Math.abs(h - v) > sp * 0.3),
        Z = [];
      S.slice(i, j + 1).forEach(q => {
        const l = Z[Z.length - 1];
        if (q.z && far(q.s) && (!l || (q.fan && l.fan) || q.s - l.s > sp * 0.3)) Z.push(q);
      });
      const k = [...new Set([a, ...H, ...Z.map(q => q.s), b])].sort((u, v) => u - v),
        all = [a];
      for (let h = 0; h + 1 < k.length; h++) {
        const c = Math.max(1, Math.ceil((k[h + 1] - k[h]) / sp - 0.04));
        for (let q = 1; q < c; q++) {
          const v = k[h] + ((k[h + 1] - k[h]) * q) / c;
          let y = i;
          while (y < j && S[y].s < v) y++;
          if (!(S[y].fan && S[Math.max(i, y - 1)].fan)) all.push(v);
        }
        all.push(k[h + 1]);
      }
      out.push({ i, j, a, b, k: all });
    }
    i = j + 1;
  }
  return out;
}
// single: cut straight across and never lengthwise
function cutsOf(R_, P, sp, turn, ang = alongOf(P), hard = [], single = false) {
  const out = [],
    put = (p, q) => out.push(...clipSeg(p, q, R_)),
    rows = x => (x / sp < 1.7 ? 1 : Math.ceil(x / sp - 0.04)),
    x = turn ? null : crossings(P);
  if (x) {
    const { S } = x,
      m = single ? 1 : rows(x.w);
    runsOf(R_, x, sp, hard).forEach(({ i, j, k }) => {
      k.slice(1, -1).forEach(v => {
        let h = i;
        while (h < j && S[h].s < v) h++;
        const q = S[h],
          p = S[Math.max(i, h - 1)],
          t = q.s - p.s > 1e-6 ? (v - p.s) / (q.s - p.s) : 1,
          A_ = V.add(p.a, V.sub(q.a, p.a), t),
          B_ = V.add(p.b, V.sub(q.b, p.b), t),
          u = V.unit(V.sub(B_, A_));
        put(V.add(A_, u, -1), V.add(B_, u, 1));
      });
      for (let r = 1; r < m; r++) {
        let l = [];
        const f = q => V.add(q.a, V.sub(q.b, q.a), r / m);
        for (let h = i; h <= j; h++) l.push(f(S[h]));
        if (l.length > 1) {
          const u = V.unit(V.sub(l[0], l[1])),
            v = V.unit(V.sub(l[l.length - 1], l[l.length - 2]));
          l = [V.add(l[0], u, sp * 0.4), ...l, V.add(l[l.length - 1], v, sp * 0.4)];
          const g = [];
          l.forEach((p, h) => {
            const n = g.length;
            if (n > 1 && h < l.length - 1) {
              const y = g[n - 1],
                z = g[n - 2];
              if (segD(y, z, p) < 0.05) {
                g[n - 1] = p;
                return;
              }
            }
            g.push(p);
          });
          g.slice(1).forEach((p, h) => put(g[h], p));
        }
      }
    });
    return out;
  }
  const t = rad(ang + (turn ? 90 : 0)),
    Z = P.map(p => V.rot(p, -t)),
    b = bbox(Z),
    nx = Math.max(1, Math.ceil((b[2] - b[0]) / sp - 0.04)),
    ny = rows(b[3] - b[1]),
    bk = p => V.rot(p, t);
  for (let i = 1; i < nx; i++) {
    const q = b[0] + ((b[2] - b[0]) * i) / nx;
    put(bk([q, b[1] - 1]), bk([q, b[3] + 1]));
  }
  for (let i = 1; i < ny; i++) {
    const q = b[1] + ((b[3] - b[1]) * i) / ny;
    put(bk([b[0] - 1, q]), bk([b[2] + 1, q]));
  }
  return out;
}
// a step or a border of boards that turns a corner: the boards run along each side of it and meet in a miter, so they are one width all the way around
const STEP_MAX = 72;
function borderOf(R_) {
  const turned = (l, shut) => {
      // straight sides and real corners only
      const n = l.length;
      let bends = 0,
        curve = 0;
      for (let i = shut ? 0 : 1; i < (shut ? n : n - 1); i++) {
        const u = V.sub(l[i], l[(i + n - 1) % n]),
          v = V.sub(l[(i + 1) % n], l[i]),
          t = Math.abs(Math.atan2(u[0] * v[1] - u[1] * v[0], V.dot(u, v)));
        if (t > 0.2) bends++;
        else if (t > 0.02) curve++;
      }
      return { bends, curve };
    },
    tidy = r => r.filter((p, i) => dist(p, r[(i + 1) % r.length]) > 0.05),
    size = r => Math.abs(r.reduce((t, p, i) => t + cross2(p, r[(i + 1) % r.length]) / 2, 0));
  if (R_.length === 1) {
    const x = crossings(tidy(R_[0]).map(p => [...p]));
    if (!x || x.w > STEP_MAX) return null;
    const { bends, curve } = turned(x.sides[0], false);
    // a curved walk or step has its boards laid across it, all as long as it is wide
    return !bends && curve > 2 ? { curve } : { side: x.sides[0], w: x.w, shut: false, bends };
  }
  if (R_.length === 2) {
    // all the way around something
    const [o, h] = R_.map(tidy).sort((a, b) => size(b) - size(a)),
      per = r => r.reduce((t, p, i) => t + dist(p, r[(i + 1) % r.length]), 0),
      w = (2 * (size(o) - size(h))) / (per(o) + per(h)),
      off_ = h.map(p => near(o, p, true).d);
    if (w > STEP_MAX || !inR(h[0], [o]) || Math.max(...off_) > w * 1.5 || Math.min(...off_) < w * 0.6) return null;
    return turned(o, true).bends > 2 ? { side: o, w, shut: true } : null;
  }
  return null;
}
function miterOf(R_, b, a, turn, least) {
  const { side: l, w, shut } = b,
    n = l.length,
    out = [],
    put = (p, q) => out.push(...clipSeg(p, q, R_)),
    dir = i => V.unit(V.sub(l[(i + 1) % n], l[i])),
    legs = shut ? n : n - 1;
  // which way is in
  let vote = 0;
  for (let i = 0; i < legs; i++) {
    const u = dir(i),
      e = Math.min(1, w / 4),
      len = dist(l[i], l[(i + 1) % n]);
    for (let k = 1; k < 24; k++) {
      const p = V.add(l[i], u, (len * k) / 24);
      vote += (inR(V.add(p, V.n(u), e), R_) - inR(V.add(p, V.n(u), -e), R_)) * len;
    }
  }
  const s = vote > 0 ? 1 : -1,
    nrm = i => {
      const u = dir((i + legs) % legs);
      return [-u[1] * s, u[0] * s];
    },
    // the corner line: how far it goes for each inch in
    lean = i => {
      if (!shut && (i === 0 || i === n - 1)) return nrm(i ? n - 2 : 0);
      const p = nrm(i - 1),
        q = nrm(i),
        k = 1 + V.dot(p, q);
      return [(p[0] + q[0]) / k, (p[1] + q[1]) / k];
    },
    L = l.map((_, i) => lean(i)),
    // the same number of whole boards all along
    m = Math.max(w >= 2 * least ? 2 : 1, Math.round(w / a)),
    bw = w / m;
  for (let i = 0; i < legs; i++) {
    const j = (i + 1) % n;
    if (!turn) for (let k = 1; k < m; k++) put(V.add(l[i], L[i], k * bw), V.add(l[j], L[j], k * bw));
    else {
      // laid across: square to each side, even from corner to corner
      const len = dist(l[i], l[j]),
        c = Math.max(1, Math.round(len / a)),
        u = dir(i),
        N = nrm(i);
      for (let k = 0; k <= c; k++) {
        const x = (len * k) / c,
          p = V.add(l[i], u, x),
          // stop at the corner lines
          e = [
            [x, V.dot(L[i], u)],
            [len - x, -V.dot(L[j], u)]
          ].reduce((d, [v, t]) => (t > 1e-6 ? Math.min(d, v / t) : d), w * 1.02);
        if (e > 0.1) put(p, V.add(p, N, e));
      }
      // past an inside corner the first boards start from the corner line
      [
        [i, u, V.dot(L[i], u)],
        [j, [-u[0], -u[1]], -V.dot(L[j], u)]
      ].forEach(([v, d, t]) => {
        if (t > -1e-6) return;
        const q = len / c;
        for (let k = 1; k * q < -t * w; k++) {
          const p = V.add(l[v], d, -k * q);
          put(V.add(p, N, (k * q) / -t), V.add(p, N, w * 1.02));
        }
      });
    }
  }
  for (let i = shut ? 0 : 1; i < (shut ? n : n - 1); i++)
    if (Math.abs(Math.atan2(V.x(nrm(i - 1), nrm(i)), V.dot(nrm(i - 1), nrm(i)))) > 0.2)
      put(l[i], V.add(l[i], L[i], w * 1.3));
  return out;
}
// boards piece by piece: a step follows its own sides, and anything broader is laid one way throughout
function boardsOf(R_, P, l, turn, ang, least) {
  const outer = R_.filter((r, i) => !R_.some((q, j) => i !== j && inR(r[0], [q]))),
    border = Rs => {
      const b = borderOf(Rs);
      if (b && turn && !b.bends && !b.shut) return null;
      if (b && b.curve) return cutsOf(Rs, Rs[0], l[0], false, 0, [], true);
      return b && miterOf(Rs, b, l[0], turn, least);
    };
  if (outer.length === 1) return border(R_) || unitsOf(R_, P, l, turn, ang, 'boards');
  return outer.flatMap(o => {
    const Rs = [o, ...R_.filter(r => r !== o && inR(r[0], [o]))],
      e = segs(o, true).sort((a, b) => slen(b) - slen(a))[0],
      strip = e && dist(e.a, e.b) > 0 && slen(e) * STEP_MAX > sf([toC(o)]) * 144;
    return border(Rs) || unitsOf(Rs, strip ? o : P, l, turn, strip ? alongOf(o) : ang, 'boards') || [];
  });
}
// pavers and boards run with the longest edge, and start full against it
// on: where the pieces show, when they are too small to draw them all
function unitsOf(R_, P, l, turn, ang = alongOf(P), laid = 'pavers', on = null, grass = null) {
  const e = segs(P, true).sort((a, b) => slen(b) - slen(a))[0],
    o = e ? e.a : P[0],
    t = rad(ang + (turn ? 90 : 0) + (laid === 'herring' ? 45 : 0)),
    loc = p => V.rot(V.sub(p, o), -t),
    bk = p => V.add(o, V.rot(p, t)),
    Q = R_.map(r => r.map(loc)),
    out = [],
    a = l[0],
    b = l[1] || (laid === 'boards' ? 0 : a),
    bb = bbox(Q.flat()),
    put = (p, q) => clipSeg(p, q, Q).forEach(s => out.push(s.map(bk)));
  // whole pieces, each side of them once
  if (on && ['pavers', 'stack', 'herring', 'basket', 'grid'].includes(laid)) {
    const seen = new Set();
    return eachPiece(laid, a, b, bb, (x0, y0, x1, y1) => {
      const c = [(x0 + x1) / 2, (y0 + y1) / 2];
      if (c[0] < bb[0] || c[0] > bb[2] || c[1] < bb[1] || c[1] > bb[3] || !on(bk(c)) || !inR(c, Q)) return;
      const C = [
        [x0, y0],
        [x1, y0],
        [x1, y1],
        [x0, y1]
      ];
      C.forEach((p, i) => {
        const q = C[(i + 1) % 4],
          k = [p[0] + q[0], p[1] + q[1]].map(v => Math.round(v * 4)).join();
        if (seen.has(k)) return;
        seen.add(k);
        put(p, q);
      });
    })
      ? out
      : null;
  }
  if (laid === 'ashlar') {
    // stones of mixed sizes, fitted row by row from one corner
    const [i0, j0, i1, j1] = bb.map((v, i) => (i < 2 ? Math.floor(v / a) : Math.ceil(v / a))),
      n = i1 - i0;
    if (n * (j1 - j0) > PIECE_MAX) return null;
    const full = new Set(),
      at_ = (i, j) => (j - j0) * n + i - i0,
      SIZES = [
        [2, 2],
        [3, 2],
        [2, 1],
        [1, 2],
        [2, 3],
        [1, 1]
      ];
    for (let j = j0; j < j1; j++)
      for (let i = i0; i < i1; i++) {
        if (full.has(at_(i, j))) continue;
        let room = 1;
        while (room < 3 && i + room < i1 && !full.has(at_(i + room, j))) room++;
        const h = Math.floor(NAT_.chance(i, j, 77) * 5),
          [w, d] = [...SIZES.slice(h, 5), ...SIZES.slice(0, h), SIZES[5]].find(([w]) => w <= room);
        for (let y = 0; y < d; y++) for (let x = 0; x < w; x++) full.add(at_(i + x, j + y));
        if (on) {
          if (!on(bk([(i + w / 2) * a, (j + d / 2) * a]))) continue;
          put([(i + w) * a, j * a], [(i + w) * a, (j + d) * a]);
          put([i * a, (j + d) * a], [(i + w) * a, (j + d) * a]);
        }
        // its top and its left. The stones after it draw the rest
        put([i * a, j * a], [(i + w) * a, j * a]);
        put([i * a, j * a], [i * a, (j + d) * a]);
      }
    return out;
  }
  if (laid === 'cobble') {
    // short rows of worn blocks, no two quite alike
    const j0 = Math.floor(bb[1] / a);
    if (((bb[2] - bb[0]) * (bb[3] - bb[1])) / a / a > PIECE_MAX) return null;
    for (let j = j0; j * a < bb[3]; j++) {
      let x = Math.floor(bb[0] / a) * a - a * NAT_.chance(j, 3, 51);
      for (let i = 0; x < bb[2]; i++) {
        const w = a * (0.95 + 0.55 * NAT_.chance(i, j, 52)),
          g = a * 0.07,
          [x0, y0, x1, y1] = [x + g, j * a + g, x + w - g, (j + 1) * a - g],
          r = a * 0.2,
          e = k => (NAT_.chance(i * 5 + k, j, 53) - 0.5) * a * 0.09,
          P = [
            [x0 + r, y0 + e(1)],
            [x1 - r, y0 + e(2)],
            [x1 + e(3), y0 + r],
            [x1 + e(4), y1 - r],
            [x1 - r, y1 + e(5)],
            [x0 + r, y1 + e(6)],
            [x0 + e(7), y1 - r],
            [x0 + e(8), y0 + r]
          ];
        x += w;
        if (on && !on(bk([(x0 + x1) / 2, (y0 + y1) / 2]))) continue;
        P.every(p => inR(p, Q)) ? out.push([...P, P[0]].map(bk)) : P.forEach((p, k) => put(p, P[(k + 1) % 8]));
      }
    }
    return out;
  }
  if (laid === 'grid') {
    // open blocks, with grass standing in every one
    const h = b || a;
    if (((bb[2] - bb[0]) * (bb[3] - bb[1])) / a / h > 9000) return null;
    for (let y = Math.floor(bb[1] / a) * a; y < bb[3]; y += a) {
      put([bb[0] - 1, y], [bb[2] + 1, y]);
      for (let x = Math.floor(bb[0] / h) * h; x < bb[2]; x += h) {
        const s = Math.min(a, h),
          c = [x + h / 2, y + a / 2 + s * 0.2],
          n = V.rot([0, -1], -t + UPR);
        if (x > bb[0] + 0.2) put([x, y], [x, y + a]);
        if (grass && !grass(bk(c))) continue;
        // a low tuft, its blades bending outward
        const seed = Math.round(x / h) * 7 + Math.round(y / a);
        [-0.8, -0.35, 0.05, 0.4, 0.85].forEach((q, k) => {
          const l = s * (0.3 + 0.14 * NAT_.chance(seed, k, 54)) * (1 - 0.3 * Math.abs(q)),
            p = V.add(c, V.n(n), q * s * 0.14),
            m = V.add(p, V.rot(n, q * 0.5), l * 0.55),
            e = V.add(m, V.rot(n, q * 1.2), l * 0.5);
          if ([p, m, e].every(v => inR(v, Q))) out.push([p, m, e].map(bk));
        });
      }
    }
    return out;
  }
  if (laid === 'herring' || laid === 'basket') {
    // a unit is n squares long
    const n = Math.max(2, Math.round(Math.max(a, b) / Math.min(a, b))),
      w = Math.min(a, b),
      [i0, j0, i1, j1] = bb.map((v, i) => (i < 2 ? Math.floor(v / w) : Math.ceil(v / w)));
    if ((i1 - i0) * (j1 - j0) > PIECE_MAX) return null;
    const m = (v, k) => ((v % k) + k) % k,
      // is there a joint to the right of this square, and below it
      right = (i, j) =>
        laid === 'herring'
          ? !(m(i - j, 2 * n) < n - 1)
          : m(i + 1, n) === 0 || (Math.floor(i / n) + Math.floor(j / n)) % 2 !== 0,
      below = (i, j) =>
        laid === 'herring'
          ? !(m(i - j, 2 * n) > n)
          : m(j + 1, n) === 0 || (Math.floor(i / n) + Math.floor(j / n)) % 2 === 0,
      // neighbors in a row make one line
      runs = (u0, u1, on, seg) => {
        let s = null;
        for (let u = u0; u <= u1; u++) {
          if (u < u1 && on(u)) s = s ?? u;
          else if (s !== null) {
            seg(s * w, u * w);
            s = null;
          }
        }
      };
    for (let i = i0; i < i1; i++)
      runs(
        j0,
        j1,
        j => right(i, j),
        (u, v) => put([(i + 1) * w, u], [(i + 1) * w, v])
      );
    for (let j = j0; j < j1; j++)
      runs(
        i0,
        i1,
        i => below(i, j),
        (u, v) => put([u, (j + 1) * w], [v, (j + 1) * w])
      );
    return out;
  }
  scanR(Q, 0, a, (x, y, h) => out.push([bk([x, h]), bk([y, h])]));
  if (b) {
    if (laid === 'stack') {
      for (let x = Math.floor(bb[0] / b) * b; x < bb[2]; x += b)
        if (x > bb[0] + 0.2) put([x, bb[1] - 1], [x, bb[3] + 1]);
      return out;
    }
    if (((bb[2] - bb[0]) * (bb[3] - bb[1])) / a / b > PIECE_MAX) return null;
    for (let k = Math.floor(bb[1] / a); k < Math.ceil(bb[3] / a); k++)
      for (let x = Math.floor(bb[0] / b) * b + (k & 1 ? b / 2 : 0); x < bb[2]; x += b)
        if (x > bb[0] + 0.2) put([x, k * a], [x, k * a + a]);
  }
  return out;
}
// how far the pattern of one shape is turned from its usual way. It used to be a quarter turn or nothing, kept as 1
const turnO = o => (!o || !o.jt ? 0 : o.jt === 1 ? 90 : o.jt);
function jointPrims(out, R_, t, A, P, o) {
  const mini = o && o.mini,
    real = mini
      ? {
          joints: [12],
          pavers: [6, 12],
          stack: [8, 8],
          herring: [4, 8],
          basket: [4, 8],
          flag: [9],
          ashlar: [6],
          boards: [4],
          cobble: [6],
          grid: [12, 12]
        }[t.fill]
      : jSize(t, o),
    l = real,
    f = flat(P || R_[0], true).map(xy);
  const tn = turnO(o),
    quarter = tn === 90,
    // any other angle turns the whole pattern. The joints of a slab then make a plain grid
    odd = tn && !quarter,
    an = (o && o.pts ? jDir(o) : alongOf(P || R_[0])) + (odd ? tn - (t.fill === 'joints' ? 90 : 0) : 0),
    hd = o && o.fins ? spansOf(o).flatMap(q => [q.a, q.b]) : [],
    k =
      'jn' +
      hd.map(Math.round) +
      '~' +
      an.toFixed(2) +
      t.fill +
      l +
      '/' +
      A +
      (quarter ? 't' : odd ? 'o' : '') +
      '|' +
      R_.map(
        r =>
          r.length +
          ',' +
          r
            .slice(0, 40)
            .map(p => Math.round(p[0] * 3 + p[1] * 7))
            .join()
      ).join(';'),
    make = () => {
      // too small to read at this scale, the pieces stay their real size and only patches of them show
      const show = least =>
          mini
            ? null
            : patchesOf(R_, A, t.fill === 'boards' ? real.slice(0, 1) : [real[0], real[1] || real[0]], least),
        on = show(READS[t.fill] ?? 0.03);
      if (t.fill === 'joints') return cutsOf(R_, f, l[0], tn, an, hd);
      if (t.fill === 'flag') return NAT_.flags(R_, l[0], on);
      if (t.fill === 'boards') {
        const S = odd
          ? unitsOf(R_, f, l, false, an, 'boards')
          : boardsOf(R_, f, l, quarter, an, Math.max(0.9 * real[0], 0.02 * A));
        return S && on ? breakUp(S, on, A) : S;
      }
      return unitsOf(R_, f, l, quarter, an, t.fill, on, t.fill === 'grid' ? show(0.07) : null);
    },
    S = mini ? make() : cached(k, make);
  if (S && S.length)
    out.push({ k: 'hatch', S, g: Math.max(l[0], 0.03 * A), A, col: HPEN.col, pen: 'fine', w: HPEN.w, cut: 1 });
}
// a patch laid on a path runs the way the path does there. A round shape has no edge of its own to follow, so it takes the parcel's
const jDir = o =>
  cached('jd' + o.id, () => {
    const f = flat(o.pts, true).map(xy),
      b = bbox(f),
      c = inR([(b[0] + b[2]) / 2, (b[1] + b[3]) / 2], [f]) ? [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2] : f[0],
      // a deck is square to itself, whatever it is built over. So is anything with four square corners
      hits =
        o.only || ty(o.type).fill === 'boards' || isRect(o)
          ? []
          : D.items
              .filter(
                q =>
                  q !== o &&
                  q.k === 'area' &&
                  !q.only &&
                  q.type !== undefined &&
                  !q.out === !o.out &&
                  hardT(ty(q.type)) &&
                  inR(c, [flat(q.pts, true)])
              )
              .map(q => ({ x: pathOf(q), q }))
              .filter(h => h.x && h.x.w < Math.max(b[2] - b[0], b[3] - b[1]) * 2.5);
    if (hits.length) {
      const n = hits[hits.length - 1].x.S.reduce((m, k) => (dist(k.c, c) < dist(m.c, c) ? k : m)),
        u = V.sub(n.b, n.a);
      return (Math.atan2(u[1], u[0]) * 180) / Math.PI + 90;
    }
    if (segs(o.pts, true).some(e => !e.k && slen(e) > 24)) return alongOf(o.pts);
    const p = (!o.only && D.sites.find(q => q.id === parOf(o))) || D.sites[0];
    return p ? alongOf(p.pts) : 0;
  });
