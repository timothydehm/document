// Dimensions: where the line goes, and where its number fits
const dimMates = o =>
  cached('dm' + o.id + (o.ins || ''), () => {
    const g = dimGeo(D.items.find(x => x.id === o.id) || o),
      u = g.u,
      l =
        o.id === undefined
          ? []
          : D.items
              .filter(
                x =>
                  x.k === 'dim' &&
                  !x.rad &&
                  x.id !== o.id &&
                  x.set === o.set &&
                  x.only === o.only &&
                  (o.id === undefined ||
                    ((insetOf(x) || {}).id || 0) === (o.ins || (o.only ? 0 : (insetOf(o) || {}).id) || 0))
              )
              .map(x => ({ x, g: dimGeo(x) }))
              .filter(
                q => q.g.L > 0.5 && Math.abs(V.dot(q.g.u, u)) > 0.999 && Math.abs(V.dot(V.sub(q.g.p, g.p), g.n)) < 1.5
              ),
      at_ = e => l.find(q => dist(q.g.p, e) < 1.5 || dist(q.g.q, e) < 1.5);
    return [at_(g.p), at_(g.q)];
  });
const dimTight = (o, A) => dimGeo(o).L < lw_(fmtD(dimGeo(o).L), S2) * A + 0.17 * A;
function dimNum(o, A) {
  const g = dimGeo(o),
    { p, q, L } = g,
    u = L > 1e-6 ? V.unit(V.sub(q, p)) : g.u,
    str = fmtD(L),
    w = lw_(str, S2) * A,
    tight = dimTight(o, A),
    m = V.add(p, V.sub(q, p), 0.5),
    [a_, b_] = tight || o.nt ? dimMates(o) : [null, null];
  let s = 0,
    k = 0;
  if (o.nt) {
    s = o.nt[0] * A;
    k = o.nt[1];
  } else if (tight) {
    const far = L / 2 + 0.2 * A + w / 2;
    if (!b_) s = far;
    else if (!a_) s = -far;
    else {
      k = V.dot(V.sub(p, g.a), g.n) < 0 ? -1 : 1;
      let c = a_,
        n = 0;
      while (c && dimTight(c.x, A) && n < 9) {
        n++;
        c = dimMates(c.x)[0];
      }
      k *= [1, -1, 2, -2][n % 4];
      const f = !o.only && !o.ins && (CX || byId(o.set));
      if (f && f.kind === 'plan' && f.x !== undefined) {
        const G = geo(f),
          z = G.out(V.add(V.add(m, g.n, k * 0.13 * A), [0, 0]));
        if (!inBox(z, G.box, -0.06 * D.scale)) k = -Math.sign(k);
      }
    }
  }
  if (o.ins && !o.nt && tight) {
    const F_ = byId(o.ins),
      far = L / 2 + 0.2 * A + w / 2,
      ok = (s, k) =>
        [-1, 1].every(x => inSrc(F_, V.add(V.add(V.add(m, u, s), g.n, k * 0.13 * A), u, (x * w) / 2), 0.04 * A)),
      c = [...(b_ ? [] : [[far, 0]]), ...(a_ ? [] : [[-far, 0]]), [0, 1], [0, -1]].find(q => ok(...q));
    if (c) [s, k] = c;
  }
  const c = V.add(V.add(m, u, s), g.n, k * 0.13 * A);
  return {
    g,
    u,
    L,
    str,
    w,
    tight,
    m,
    c,
    s,
    k,
    a_,
    b_,
    box: [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1]
    ].map(([x, y]) => V.add(V.add(c, u, x * (w / 2 + 0.03 * A)), g.n, y * 0.055 * A))
  };
}
function dimPrims(o, A, col, out) {
  const d = dimNum(o, A),
    { g, u, L, tight, a_, b_, c, s, k, w } = d,
    { a, b, p, q } = g,
    neg = u.map(x => -x);
  [
    [a, p],
    [b, q]
  ].forEach(e => dist(...e) > 0.02 * A && out.push(path(e, 'fine', A, { col, dash: [0.012 * A, 0.024 * A] })));
  let lo = 0,
    hi = L;
  const end = (e, v, n) => {
    if (!tight) {
      out.push(tip(e, v, A, col));
      return;
    }
    if (!n) {
      out.push(
        tip(
          e,
          v.map(x => -x),
          A,
          col
        )
      );
      return true;
    }
    if (dimTight(n.x, A)) out.push(circ(e, 0.013 * A, 'fine', A, { dot: 1, col }));
  };
  if (end(p, u, a_)) lo = -0.15 * A;
  if (end(q, neg, b_)) hi = L + 0.15 * A;
  if (!k) {
    const x = L / 2 + s;
    if (x - w / 2 > hi) hi = x - w / 2 - 0.04 * A;
    if (x + w / 2 < lo) lo = x + w / 2 + 0.04 * A;
  }
  out.push(
    path([V.add(p, u, lo), V.add(p, u, hi)], 'light', A, { col }),
    text(c, d.str, S2 * A, 'middle', { col, along: u, ...(k ? { halo: 1 } : { gap: 1 }), d: [0, 0.03 * A] })
  );
  return out;
}
// slide a number along its line. Pull it off the line and it sits beside it.
function slideNum(o, p, A, free) {
  const d = dimNum({ ...seeDim(o), nt: null }, A),
    v = V.sub(p, d.m);
  let s = V.dot(v, d.u) / A,
    k = V.dot(v, d.g.n) / (0.13 * A);
  if (!free) {
    k = Math.abs(k) < 0.55 ? 0 : Math.sign(k);
    if (Math.abs(s) < 0.07) s = 0;
  }
  o.nt = [r2(s), r2(k)];
}
const onNum = (o, p) => o && o.k === 'dim' && !o.rad && inside(p, dimNum(seeDim(o), D.scale).box);
// a typed dimension moves the edge it ends on
// dimension every edge of the selected shapes at once
function autoDim() {
  const l = need().filter(o => o.pts && !isF(o));
  if (!l.length) return say('Select a shape.');
  let n = 0;
  commit(() =>
    l.forEach(o => {
      const c = closed(o) && o.k !== 'fill',
        S_ = segs(o.pts, closed(o)),
        A = D.scale,
        ps = flat(o.pts, closed(o)),
        rect_ =
          c &&
          S_.length === 4 &&
          S_.every((s, i) => !s.k && Math.abs(V.dot(tan(s, 0), tan(S_[(i + 1) % 4], 0))) < 0.01),
        cir = S_.length === 2 && S_.every(s => s.k);
      (rect_ ? S_.slice(0, 2) : cir ? S_.slice(0, 1) : S_).slice(0, 40).forEach(s => {
        const m = at(s, 0.5),
          N = V.n(tan(s, 0.5)),
          out_ = c && inside(V.add(m, N, 0.5), ps) ? -1 : 1;
        if (s.k) {
          if (slen(s) < 12 && !ds) return;
          put({
            k: 'dim',
            rad: 1,
            set: cs,
            a: m,
            b: m,
            ra: { id: o.id, k: 'e', i: s.i, t: 0.5 },
            to: V.add(V.add(m, N, out_ * 0.35 * A), tan(s, 0.5), 0.15 * A),
            off: 0
          });
        } else {
          if (slen(s) < (ds ? 0.5 : 12)) return;
          const u = tan(s, 0),
            ax = Math.abs(u[1]) < 1e-6 ? 'h' : Math.abs(u[0]) < 1e-6 ? 'v' : null,
            [, n_] = dimAxis(ax, s.a, s.b);
          put({
            k: 'dim',
            set: cs,
            a: s.a,
            b: s.b,
            ra: { id: o.id, k: 'v', i: s.i },
            rb: { id: o.id, k: 'v', i: (s.i + 1) % o.pts.length },
            ...(ax ? { ax } : {}),
            off:
              out_ * 0.35 * A * Math.sign(V.dot(N, n_) || 1) +
              out_ * Math.sign(V.dot(N, n_) || 1) * (isBand(o) ? wide(o) * 6 : 0)
          });
        }
        n++;
      });
    })
  );
  say(n + ' dimension' + (n === 1 ? '' : 's') + ' added.');
}
function setDim(o, L) {
  if ([o.ra, o.rb].some(q => q && q.k === 'f')) {
    panel();
    return say('Select the band to set its width.');
  }
  const g = dimGeo(o),
    q = o.rb && byId(o.rb.id);
  if (!q) return say('Dimension not attached.');
  const sg = Math.sign(g.d) || 1,
    m = g.u.map(x => x * (sg * L - g.d)),
    k = V.dot(g.b, g.u),
    w = 0.6 + (isBand(q) ? wide(q) * 6 : 0);
  commit(() => {
    if (q.pts)
      q.pts = q.pts.map(p => (Math.abs(V.dot(p, g.u) - k) < w ? [p[0] + m[0], p[1] + m[1], ...p.slice(2)] : p));
    else {
      q.x += m[0];
      q.y += m[1];
    }
  });
  say('Moved to ' + fmt(L) + '.');
}
