// One ground, shaped by the heights drawn on it. Contours, sections and earthwork all read it
const GT = [
  ['mound', 'Mound', 'area', 'grade', 2, 4],
  ['basin', 'Basin', 'area', 'grade', -0.75, 4],
  ['level', 'Flat area', 'area', 'grade', 0, 4],
  ['berm', 'Berm', 'line', 'grade', 1.5, 4],
  ['swale', 'Swale', 'line', 'grade', -0.5, 4],
  ['spot', 'Spot height', 'point', 'spot', 0, 0],
  ['contour', 'Existing contour', 'line', 'contour', 0, 0]
].map(([id, name, kind, look, rise_ft, run]) => ({
  ...Object.fromEntries(TC0.filter(k => k !== 'color').map(k => [k, TN.has(k) ? 0 : ''])),
  id,
  name,
  plan: 'grade',
  group: 'Grading',
  kind,
  look,
  weight: 'light',
  fill: 'none',
  width_ft: kind === 'point' ? 1 : 0,
  rise_ft,
  run
}));
const isG = o => !!o && o.type !== undefined && ty(o.type).plan === 'grade',
  isShape = o => isG(o) && ty(o.type).look === 'grade',
  riseOf = o => o.rise ?? (ty(o.type).rise_ft || 0),
  runOf = o => o.run || ty(o.type).run || 4,
  lifts = o => isShape(o) || (o.k === 'area' && !!o.in && o.type !== undefined && (o.el != null || !!riseOf(o))),
  showG = p => !!p && p.kind === 'plan' && (p.focus.includes('grade') || lensHas(p, 'grade')) && p.when !== 'remove';
const fmtE = z => {
    const s = (Math.round(z * 100) / 100).toFixed(2);
    return s.endsWith('0') ? s.slice(0, -1) : s;
  },
  fmtR = r => (r > 0 ? '+' : r < 0 ? '-' : '') + fmt(Math.abs(r) * 12);
// a sign, a foot mark or an inch mark means up or down from the ground; a plain number like 100.5 is a height
function readH(v) {
  v = String(v).trim();
  if (!v) return null;
  if (/^[+-]/.test(v) || /['"’”]/.test(v)) {
    const n = parseLen(v.replace(/^[+-]\s*/, ''));
    return isFinite(n) ? { rise: r2(((v[0] === '-' ? -1 : 1) * n) / 12) } : null;
  }
  const n = parseFloat(v);
  return isFinite(n) ? (Math.abs(n) < 20 ? { rise: n } : { el: n }) : null;
}
const IVS = [0.25, 0.5, 1, 2, 5, 10],
  SLOPES = [
    [2, '2 to 1, too steep to mow'],
    [3, '3 to 1, steepest you can mow'],
    [4, '4 to 1'],
    [5, '5 to 1'],
    [8, '8 to 1'],
    [12, '12 to 1'],
    [20, '20 to 1, a gentle walk']
  ];
let GX = { k: '' },
  GN = { k: '' };
// the ground as measured: exact at every measured spot, smooth between them, level at 100 when nothing is measured
function exist(B_, st) {
  const P = [],
    far = q => !P.some(p => dist(p, q) < 4);
  D.items.forEach(o => {
    if (!isG(o) || o.el == null) return;
    const l = ty(o.type).look;
    if (l === 'spot' && far([o.x, o.y])) P.push([o.x, o.y, o.el]);
  });
  const C = D.items.filter(o => isG(o) && ty(o.type).look === 'contour' && o.el != null),
    tot = C.reduce((s, o) => s + plen(o.pts, false), 0),
    gap = Math.max(96, tot / Math.max(40, 240 - P.length));
  C.forEach(o => {
    const l = flat(o.pts, false);
    let run = gap;
    l.forEach((a, i) => {
      const b = l[i + 1];
      if (!b) {
        if (far(a)) P.push([a[0], a[1], o.el]);
        return;
      }
      const L = dist(a, b);
      let t = gap - run;
      for (; t <= L; t += gap) {
        const q = [a[0] + ((b[0] - a[0]) * t) / L, a[1] + ((b[1] - a[1]) * t) / L];
        if (far(q)) P.push([...q, o.el]);
      }
      run = L - (t - gap);
    });
  });
  const key = JSON.stringify([P, B_, st]);
  if (GX.k === key) return GX;
  const n = P.length,
    NX = Math.ceil((B_[2] - B_[0]) / st) + 1,
    NY = Math.ceil((B_[3] - B_[1]) / st) + 1,
    ex = new Float32Array(NX * NY),
    c = n ? [0, 1].map(j => P.reduce((s, p) => s + p[j], 0) / n) : [0, 0];
  let f = () => (n ? P[0][2] : 100);
  if (n > 1) {
    let xx = 0,
      yy = 0,
      xy_ = 0;
    P.forEach(p => {
      const a = p[0] - c[0],
        b = p[1] - c[1];
      xx += a * a;
      yy += b * b;
      xy_ += a * b;
    });
    const th = 0.5 * Math.atan2(2 * xy_, xx - yy),
      u = [Math.cos(th), Math.sin(th)],
      off_ = Math.max(...P.map(p => Math.abs(V.x(u, V.sub(p, c)))));
    if (n < 3 || off_ < 24) {
      const l = P.map(p => [V.dot(V.sub(p, c), u), p[2]]).sort((a, b) => a[0] - b[0]);
      f = (x, y) => {
        const t = (x - c[0]) * u[0] + (y - c[1]) * u[1];
        if (t <= l[0][0]) return l[0][1];
        for (let i = 1; i < l.length; i++)
          if (t <= l[i][0])
            return l[i - 1][1] + ((l[i][1] - l[i - 1][1]) * (t - l[i - 1][0])) / (l[i][0] - l[i - 1][0] || 1);
        return l[l.length - 1][1];
      };
    } else {
      const S_ = 600,
        U = r => (r > 0 ? (r * Math.log(r)) / 2 : 0),
        q = P.map(p => [(p[0] - c[0]) / S_, (p[1] - c[1]) / S_]),
        A = [],
        b = [];
      for (let i = 0; i < n + 3; i++) {
        A.push(new Float64Array(n + 3));
        b.push(i < n ? P[i][2] : 0);
      }
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) A[i][j] = U((q[i][0] - q[j][0]) ** 2 + (q[i][1] - q[j][1]) ** 2);
        [1, q[i][0], q[i][1]].forEach((v, j) => {
          A[i][n + j] = v;
          A[n + j][i] = v;
        });
      }
      const w = solveN(A, b);
      f = (x, y) => {
        const X = (x - c[0]) / S_,
          Y = (y - c[1]) / S_;
        let v = w[n] + w[n + 1] * X + w[n + 2] * Y;
        for (let i = 0; i < n; i++) v += w[i] * U((X - q[i][0]) ** 2 + (Y - q[i][1]) ** 2);
        return v;
      };
    }
  }
  // with many points, work out every few feet and curve between
  const m = n > 50 ? Math.max(1, Math.round(n / 40)) : 1;
  if (m === 1)
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) ex[j * NX + i] = f(B_[0] + i * st, B_[1] + j * st);
  else {
    const nx = Math.ceil((NX - 1) / m) + 4,
      ny = Math.ceil((NY - 1) / m) + 4,
      G = new Float32Array(nx * ny);
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) G[j * nx + i] = f(B_[0] + (i - 1) * m * st, B_[1] + (j - 1) * m * st);
    const cr = (a, b, c, d, t) => b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
    for (let j = 0; j < NY; j++)
      for (let i = 0; i < NX; i++) {
        const u = i / m,
          v = j / m,
          I = Math.floor(u),
          J = Math.floor(v),
          r = [0, 1, 2, 3].map(k => {
            const o = (J + k) * nx + I;
            return cr(G[o], G[o + 1], G[o + 2], G[o + 3], u - I);
          });
        ex[j * NX + i] = cr(...r, v - J);
      }
  }
  let lo = 1 / 0,
    hi = -1 / 0;
  for (const v of ex) {
    if (v < lo) lo = v;
    if (v > hi) hi = v;
  }
  return (GX = { k: key, B: B_, st, NX, NY, ex, lo, hi, n });
}
const grid = (g, Z_) => (x, y) => {
  const u = Math.max(0, Math.min(g.NX - 1.001, (x - g.B[0]) / g.st)),
    v = Math.max(0, Math.min(g.NY - 1.001, (y - g.B[1]) / g.st)),
    i = Math.floor(u),
    j = Math.floor(v),
    a = u - i,
    b = v - j,
    k = j * g.NX + i;
  return (Z_[k] * (1 - a) + Z_[k + 1] * a) * (1 - b) + (Z_[k + g.NX] * (1 - a) + Z_[k + g.NX + 1] * a) * b;
};
function ground() {
  return cached('ground', () =>
    inPar(null, () => {
      const sh = D.items.filter(o => !o.only && o.in && !hidden(o) && o.out == null && lifts(o)),
        sb = siteB(),
        pad = sh.length ? bbox([[sb[0], sb[1]], [sb[2], sb[3]], ...sh.flatMap(o => flat(o.pts, closed(o)))]) : sb,
        q = n => Math.round(n / 60) * 60,
        B_ = [q(pad[0]) - 240, q(pad[1]) - 240, q(pad[2]) + 240, q(pad[3]) + 240],
        w = B_[2] - B_[0],
        h = B_[3] - B_[1],
        st = Math.max(6, Math.sqrt((w * h) / (drag && drag.moved ? 14e3 : 42e3))),
        X = exist(B_, r2(st)),
        exF = grid(X, X.ex);
      const W_ = D.items.filter(
          o => !o.only && o.k === 'line' && o.out == null && isBand(o) && ['wall', 'curb'].includes(ty(o.type).look)
        ),
        walls = W_.map(o => ({
          o,
          l: segs(flat(o.pts, o.closed), o.closed),
          w: wide(o) * 6,
          b: bbox(flat(o.pts, o.closed))
        })),
        shp_ = sh.map(o => {
          const area = o.k === 'area',
            l = flat(o.pts, closed(o)),
            rise = riseOf(o),
            run = runOf(o),
            mean_ = l.reduce((s, p) => s + exF(...p), 0) / l.length,
            at0 = o.el ?? (area ? mean_ + rise : null),
            reach =
              (at0 != null
                ? Math.max(Math.abs(at0 - X.lo), Math.abs(at0 - X.hi))
                : Math.abs(rise) + Math.min(X.hi - X.lo, 3)) *
                run *
                12 +
              1,
            b = bbox(l);
          const inw = area && !isShape(o) && ty(o.type).group !== 'Hardscape' && ty(o.type).look !== 'building';
          let R_ = null,
            S_ = segs(l, area || o.closed);
          if (inw) {
            const al = resolve(1),
              i = al.findIndex(r => r.o === o && !r.ring),
              up = al
                .slice(i + 1)
                .filter(r => r.o && !r.ring && r.o !== o)
                .flatMap(r => (r.band ? bandC(r.o) : [toC(flat(r.pts, true))]));
            R_ = up.length ? op('ctDifference', [toC(l)], up) : [toC(l)];
            S_ = R_.map(frC).flatMap(q => segs(q, true));
          }
          return {
            inw,
            R_,
            o,
            area,
            l,
            S: S_,
            rise,
            run,
            h: at0,
            b: inw ? b : [b[0] - reach, b[1] - reach, b[2] + reach, b[3] + reach],
            reach: inw ? 0 : reach
          };
        });
      // a wall stops a slope, which then has to come around the end of it
      const ends = walls
        .filter(w => !w.o.closed)
        .flatMap(w =>
          [w.o.pts[0], w.o.pts[w.o.pts.length - 1]]
            .map(xy)
            .filter(e => !walls.some(v => v !== w && v.l.some(q => segD(e, q.a, q.b) < v.w + 3)))
        );
      shp_.forEach(
        s =>
          (s.ends = ends
            .map(e => {
              let b = null;
              s.S.forEach(q => {
                const t = Math.max(0, Math.min(1, param(q, e))),
                  n = at(q, t),
                  d = dist(n, e);
                if (!b || d < b.d) b = { p: e, n, d };
              });
              return b;
            })
            .filter(b => b && b.d < s.reach))
      );
      const key = JSON.stringify([
        X.k,
        shp_.map(s => [s.l, s.h, s.rise, s.run, s.area, s.R_]),
        walls.map(x => [x.l, x.w]),
        D.sites.map(x => x.pts)
      ]);
      if (GN.k === key && GN.X === X) return Object.assign(GN, { shapes: shp_, walls });
      const newF = (x, y, z) => {
        for (const s of shp_) {
          if (x < s.b[0] || x > s.b[2] || y < s.b[1] || y > s.b[3]) continue;
          const p = [x, y];
          if (s.inw) {
            if (!inRings(p, s.R_)) continue;
            let d = 1 / 0;
            for (const e of s.S) d = Math.min(d, segD(p, e.a, e.b));
            const k = d / 12 / s.run;
            z += Math.max(-k, Math.min(k, s.h - z));
            continue;
          }
          let d = 0,
            n = p;
          if (!s.area || !inside(p, s.l)) {
            d = 1 / 0;
            for (const e of s.S) {
              const dx = e.b[0] - e.a[0],
                dy = e.b[1] - e.a[1],
                t = Math.max(0, Math.min(1, ((x - e.a[0]) * dx + (y - e.a[1]) * dy) / (dx * dx + dy * dy || 1))),
                a = e.a[0] + dx * t,
                b = e.a[1] + dy * t,
                v = Math.hypot(x - a, y - b);
              if (v < d) {
                d = v;
                n = [a, b];
              }
            }
            if (d > s.reach) continue;
            if (
              d > 1 &&
              walls.some(
                w =>
                  Math.min(x, n[0]) <= w.b[2] &&
                  Math.max(x, n[0]) >= w.b[0] &&
                  Math.min(y, n[1]) <= w.b[3] &&
                  Math.max(y, n[1]) >= w.b[1] &&
                  w.l.some(e => segX(p, n, e.a, e.b))
              )
            ) {
              let m = null;
              for (const e of s.ends) {
                const v = e.d + Math.hypot(x - e.p[0], y - e.p[1]);
                if (!m || v < m.v) m = { v, n: e.n };
              }
              if (!m || m.v > s.reach) continue;
              d = m.v;
              n = m.n;
            }
          }
          const h = s.h ?? exF(n[0], n[1]) + s.rise,
            k = d / 12 / s.run;
          z = Math.min(Math.max(z, h - k), h + k);
        }
        return z;
      };
      let pr = X.ex;
      if (shp_.length) {
        pr = new Float32Array(X.ex);
        for (let j = 0; j < X.NY; j++)
          for (let i = 0; i < X.NX; i++) {
            const k = j * X.NX + i;
            pr[k] = newF(B_[0] + i * X.st, B_[1] + j * X.st, pr[k]);
          }
      }
      let lo = X.lo,
        hi = X.hi;
      if (pr !== X.ex)
        for (const v of pr) {
          if (v < lo) lo = v;
          if (v > hi) hi = v;
        }
      return (GN = {
        ...X,
        k: key,
        X,
        pr,
        lo,
        hi,
        exF,
        newF: (x, y) => newF(x, y, exF(x, y)),
        shapes: shp_,
        walls,
        any: X.n > 0 || shp_.length > 0,
        vol: {},
        cl: {}
      });
    })
  );
}
const heightAt = (p, q) => {
    const g = ground();
    return p ? g.newF(q[0], q[1]) : g.exF(q[0], q[1]);
  },
  gradeP = () => plans().find(p => showG(p) && p.when === 'after') || pg(cs),
  interval = (A = layOf(gradeP()).scale) =>
    D.iv ||
    (g =>
      IVS.find(
        v =>
          (g.hi - g.lo) / v <= 13 &&
          (!g.shapes.length || (v * Math.min(4, ...g.shapes.map(s => s.run)) * 12) / A >= 0.055)
      ) || 10)(ground()),
  ivT = A => (v => (v < 1 ? v * 12 + '"' : v + "'"))(interval(A));
// dirt moved, for the whole job or one parcel
function earth() {
  const g = ground(),
    k = PAR ?? '*';
  if (g.vol[k]) return g.vol[k];
  const r = { cut: 0, fill: 0, area: 0, spill: 0 };
  if (g.shapes.length) {
    const a = (g.st * g.st) / 144,
      l = D.sites.map(s => [s.id, flat(s.pts, true), bbox(flat(s.pts, true))]);
    for (let j = 0; j < g.NY; j++)
      for (let i = 0; i < g.NX; i++) {
        const n = j * g.NX + i,
          d = g.pr[n] - g.ex[n];
        if (Math.abs(d) < 0.003) continue;
        const p = [g.B[0] + i * g.st, g.B[1] + j * g.st],
          on = l.find(x => inBox(p, x[2]) && inside(p, x[1]));
        if (!on && Math.abs(d) > 0.04) r.spill += a;
        if (PAR !== null && (!on || on[0] !== PAR)) continue;
        if (d > 0) r.fill += (d * a) / 27;
        else r.cut -= (d * a) / 27;
        if (Math.abs(d) > 0.02) r.area += a;
      }
  }
  return (g.vol[k] = r);
}
/* contours are worked out, never drawn */
function thin(p, e) {
  const n = p.length;
  if (n < 3) return p;
  const k = new Uint8Array(n),
    s = [[0, n - 1]];
  k[0] = k[n - 1] = 1;
  while (s.length) {
    const [a, b] = s.pop();
    let m = 0,
      j = -1;
    for (let i = a + 1; i < b; i++) {
      const d = segD(p[i], p[a], p[b]);
      if (d > m) {
        m = d;
        j = i;
      }
    }
    if (m > e) {
      k[j] = 1;
      s.push([a, j], [j, b]);
    }
  }
  return p.filter((_, i) => k[i]);
}
function lines_(g, Z_, iv) {
  const NX = g.NX,
    NY = g.NY,
    out = [];
  let lo = 1 / 0,
    hi = -1 / 0;
  for (const v of Z_) {
    if (v < lo) lo = v;
    if (v > hi) hi = v;
  }
  for (let L = Math.ceil((lo - 1e-3) / iv) * iv; L <= hi + 1e-3; L += iv) {
    const l = L - 4e-4,
      sg = [],
      M_ = new Map(),
      E_ = (a, b) => {
        const s = [a, b];
        sg.push(s);
        s.forEach(x => {
          const r = M_.get(x.k);
          r ? r.push(s) : M_.set(x.k, [s]);
        });
      };
    for (let j = 0; j < NY - 1; j++)
      for (let i = 0; i < NX - 1; i++) {
        const o = j * NX + i,
          a = Z_[o],
          b = Z_[o + 1],
          c = Z_[o + NX + 1],
          d = Z_[o + NX],
          m = (a > l) | ((b > l) << 1) | ((c > l) << 2) | ((d > l) << 3);
        if (!m || m === 15) continue;
        const e = k =>
            k === 0
              ? { k: o * 2, p: [i + (l - a) / (b - a), j] }
              : k === 1
                ? { k: (o + 1) * 2 + 1, p: [i + 1, j + (l - b) / (c - b)] }
                : k === 2
                  ? { k: (o + NX) * 2, p: [i + (l - d) / (c - d), j + 1] }
                  : { k: o * 2 + 1, p: [i, j + (l - a) / (d - a)] },
          T_ = {
            1: [3, 0],
            2: [0, 1],
            3: [3, 1],
            4: [1, 2],
            5: [3, 0, 1, 2],
            6: [0, 2],
            7: [3, 2],
            8: [2, 3],
            9: [2, 0],
            10: [0, 1, 2, 3],
            11: [2, 1],
            12: [1, 3],
            13: [1, 0],
            14: [0, 3]
          }[m];
        for (let q = 0; q < T_.length; q += 2) E_(e(T_[q]), e(T_[q + 1]));
      }
    const used = new Set(),
      paths = [];
    sg.forEach(s => {
      if (used.has(s)) return;
      used.add(s);
      const p = [s[0], s[1]];
      for (const end of [1, 0])
        for (;;) {
          const t = end ? p[p.length - 1] : p[0],
            n = (M_.get(t.k) || []).find(x => !used.has(x));
          if (!n) break;
          used.add(n);
          const o = n[0].k === t.k ? n[1] : n[0];
          end ? p.push(o) : p.unshift(o);
        }
      paths.push(p.map(x => [g.B[0] + x.p[0] * g.st, g.B[1] + x.p[1] * g.st]));
    });
    out.push({ L: Math.round(L * 100) / 100, paths });
  }
  return out;
}
// existing lines stay on the parcels; new ones show only where the ground really changed
function contours(A) {
  const g = ground(),
    iv = interval(A),
    k = iv + '|' + PAR;
  if (g.cl[k]) return g.cl[k];
  const lots = sites().map(s => flat(s.pts, true)),
    wl = g.walls.map(w => ({ ...w, m: w.w + g.st * 0.8 })),
    on = p => lots.some(l => inside(p, l)),
    clear = p => !wl.some(w => inBox(p, w.b, w.m) && w.l.some(e => segD(p, e.a, e.b) < w.m)),
    prF = grid(g, g.pr),
    chg = p => Math.abs(prF(...p) - g.exF(...p)) > 0.025 && clear(p) && (PAR === null || on(p)),
    cut = (cs_, ok, min) =>
      cs_
        .map(c => ({
          L: c.L,
          paths: c.paths.flatMap(p => {
            const o = [];
            let r = [];
            const end = () => {
              if (r.length > 1 && plen(r, false) > min) o.push(thin(r, 0.5));
              r = [];
            };
            p.forEach(q => (ok(q) ? r.push(q) : end()));
            end();
            return o;
          })
        }))
        .filter(c => c.paths.length);
  // the edge of a flat top is itself a contour, so use the shape that was drawn
  const pr = g.shapes.length ? lines_(g, g.pr, iv) : [];
  g.shapes.forEach(s => {
    if (!s.area || s.inw || s.h == null || Math.abs(s.h / iv - Math.round(s.h / iv)) > 0.004) return;
    const L = Math.round(s.h * 100) / 100;
    let c = pr.find(c => c.L === L);
    if (!c) pr.push((c = { L, paths: [] }));
    c.paths = c.paths.flatMap(p => {
      const o = [];
      let r = [];
      p.forEach(q => {
        if (s.S.some(e => segD(q, e.a, e.b) < g.st * 1.6)) {
          if (r.length > 1) o.push(r);
          r = [];
        } else r.push(q);
      });
      if (r.length > 1) o.push(r);
      return o;
    });
    c.paths.push(
      [...s.l, s.l[0]].flatMap((a, i, l) => {
        const b = l[i + 1];
        if (!b) return [a];
        const n = Math.max(1, Math.ceil(dist(a, b) / 12));
        return Array.from({ length: n }, (_, k) => [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
      })
    );
  });
  return (g.cl[k] = { iv, ex: cut(lines_(g, g.ex, iv), on, 24), pr: cut(pr, chg, 24) });
}
function gradePrims(out, A, P_) {
  const g = ground(),
    C = contours(A),
    aft = P_.when === 'after',
    busy = falls()
      .filter(o => showFall(P_, o))
      .map(o => fallAt(o, A)),
    big = L => Math.abs(L / C.iv / (C.iv === 0.25 ? 4 : 5) - Math.round(L / C.iv / (C.iv === 0.25 ? 4 : 5))) < 0.01,
    tags = [];
  [
    [C.ex, 1],
    [C.pr, 0]
  ].forEach(([l, old]) =>
    l.forEach(c => {
      const col = old && aft ? GRAY : INK;
      c.paths.forEach(p => {
        out.push(
          path(p, old ? (big(c.L) ? 'light' : 'fine') : big(c.L) ? 'medium' : 'light', A, {
            col,
            ...(old ? { dash: [0.09 * A, 0.05 * A] } : {})
          })
        );
        if (plen(p, false) > 1.1 * A) tags.push({ p, L: c.L, old, col, big: big(c.L) });
      });
    })
  );
  tags
    .sort((a, b) => a.old - b.old || b.big - a.big)
    .forEach(t => {
      const S_ = segs(t.p, false),
        L = S_.reduce((s, e) => s + slen(e), 0);
      for (const f of [0.5, 0.3, 0.7, 0.15, 0.85]) {
        let d = L * f,
          i = 0;
        while (i < S_.length - 1 && d > slen(S_[i])) d -= slen(S_[i++]);
        const q = at(S_[i], Math.min(1, d / (slen(S_[i]) || 1)));
        if (busy.some(b => dist(b, q) < 0.42 * A)) continue;
        let a = S_[i].a,
          b = S_[i].b;
        for (let k = 1; k < 6 && dist(a, b) < 0.25 * A; k++) {
          a = (S_[i - k] || S_[0]).a;
          b = (S_[i + k] || S_[S_.length - 1]).b;
        }
        busy.push(q);
        out.push(
          text(q, fmtE(t.L), S1 * A, 'middle', { along: V.unit(V.sub(b, a)), gap: 1, col: t.col, d: [0, 0.025 * A] })
        );
        break;
      }
    });
  if (aft)
    g.shapes.forEach(s => {
      const o = s.o;
      if (!isShape(o)) return;
      out.push(path(o.pts, 'fine', A, { closed: closed(o), dash: [0.03 * A, 0.03 * A] }));
      if (!s.area) {
        const L = plen(o.pts, false),
          a = s.l[0],
          b = s.l[s.l.length - 1],
          z = [a, b].map(p => g.newF(...p)),
          pc = (Math.abs(z[0] - z[1]) / L) * 1200;
        if (pc > 0.15 && L > 1.2 * A) {
          const S_ = segs(o.pts, false);
          let d = L * 0.5,
            i = 0;
          while (i < S_.length - 1 && d > slen(S_[i])) d -= slen(S_[i++]);
          const m = at(S_[i], d / slen(S_[i])),
            u = tan(S_[i], d / slen(S_[i])).map(v => (z[0] > z[1] ? v : -v)),
            n = V.n(u);
          const p = V.add(m, n, 0.12 * A),
            e = V.add(p, u, 0.3 * A);
          out.push(
            path([V.add(p, u, -0.3 * A), e], 'fine', A),
            tip(
              e,
              u.map(v => -v),
              A
            ),
            text(p, pc.toFixed(1) + '%', S1 * A, 'middle', { along: u, halo: 1, d: [0, -0.035 * A] })
          );
        }
      }
    });
  real(phOf(P_.id))
    .filter(o => isG(o) && !hidden(o))
    .forEach(o => {
      const l = ty(o.type).look;
      if (l === 'contour') {
        if (o.el == null || Math.abs(o.el / C.iv - Math.round(o.el / C.iv)) > 0.01)
          out.push(path(o.pts, 'fine', A, { col: GRAY }));
        return;
      }
      if (l !== 'spot') return;
      const c = [o.x, o.y],
        e = g.exF(...c),
        z = aft ? g.newF(...c) : e,
        u = 0.035 * A,
        tr = rad(layOf(P_).turn);
      [
        [1, 1],
        [1, -1]
      ].forEach(v => out.push(path([V.add(c, V.rot(v, -tr), -u), V.add(c, V.rot(v, -tr), u)], 'light', A)));
      out.push(text(c, fmtE(z), S1 * A, 'start', { halo: 1, d: [0.06 * A, -0.03 * A] }));
      if (Math.abs(z - e) > 0.02)
        out.push(text(c, '(' + fmtE(e) + ')', S1 * A, 'start', { halo: 1, col: GRAY, d: [0.06 * A, 0.07 * A] }));
    });
}
const riseText = (o, s) => {
  const r = s && s.h != null && o.el != null ? null : riseOf(o);
  return r == null
    ? ''
    : !r
      ? ''
      : fmt(Math.abs(r) * 12)
          .replace(/'-0"$/, "'")
          .replace(/^0'-/, '') + (r > 0 ? ' high' : ' deep');
};
// grading gets a page of its own the first time you need one, lined up with the plan you were on
function gradePage(t, stay) {
  const p = pg(cs);
  if (!onDetail() && showG(p) && (t.look !== 'grade' || p.when === 'after')) return;
  if (t && t.look !== 'grade' && !onDetail() && p.when === 'before')
    return commit(() => (p.focus = [...p.focus, 'grade']));
  const l = plans().filter(q => showG(q) && q.when === 'after'),
    q = l.find(q => q.lay === p.lay) || l[0];
  if (q) return goto(q);
  let f;
  const lay = (
    scope(p) === null && layOf(p).auto ? p : plans().find(x => x.when === 'after' && scope(x) === null) || p
  ).lay;
  commit(() => {
    f = putF({ t: 'sheet', ...pageFrom('Grading Plan'), x: 0, y: 0, lay });
    const l = D.frames,
      k =
        plans()
          .filter(q => q !== f && q.lay === lay && q.when === 'after' && q.focus.includes('ground'))
          .pop() || p;
    l.splice(l.indexOf(f), 1);
    l.splice(l.indexOf(k) + 1, 0, f);
  });
  if (stay) return;
  goto(f);
  say('Grading sheet added.');
}
const slopeList = () => SLOPES.map(([v, n]) => [v, n]);
function heightFields(k, o) {
  const s = ground().shapes.find(s => s.o === o),
    shape_ = isShape(o);
  k.text(
    shape_ ? 'Height' : 'Above ground',
    o.el != null ? fmtE(o.el) : riseOf(o) || shape_ ? fmtR(riseOf(o)) : '',
    v => {
      const h = readH(v);
      if (v.trim() && !h) return say('Type a height: +2\', -9" or 101.5.');
      commit(() => {
        delete o.el;
        delete o.rise;
        if (h) Object.assign(o, h);
        else if (!shape_ && ty(o.type).rise_ft) o.rise = 0;
      });
    }
  );
  if (!s) return;
  const l = slopeList();
  k.pick('Side slopes', l.some(([v]) => +v === s.run) ? l : [...l, [s.run, s.run + ' to 1']], s.run, v =>
    commit(() => (o.run = +v))
  );
}
