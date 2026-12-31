// What is under the pointer, and what it snaps to
function pickIn(l, p, tol) {
  l = [...l].reverse();
  return (
    l.find(o => {
      if (o.type !== undefined) return false;
      if (o.k === 'dim' && insetOf(o) && insetOf(o).id !== ds) return false;
      o = seeDim(o);
      if (o.k === 'dim' && !o.rad) {
        const g = dimGeo(o),
          A = D.scale;
        return segD(p, g.p, g.q) < Math.max(tol, 0.05 * A) || inside(p, dimNum(o, A).box);
      }
      return inBox(p, bounds(o), tol / 2);
    }) ||
    l
      .filter(
        o =>
          o.k === 'point' &&
          (artOf(o) ? inBox(p, bounds(o), tol) : dist(p, [o.x, o.y]) < Math.max(Math.min(wide(o) * 6, 30 / Z), tol))
      )
      .sort((a, b) => dist(p, [a.x, a.y]) - dist(p, [b.x, b.y]))[0] ||
    l.find(o => o.k === 'line' && near(o.pts, p, o.closed).d < tol + (isBand(o) ? wide(o) * 6 : 0)) ||
    l.find(o => o.k === 'fill' && near(o.pts, p, closed(o)).d < tol)
  );
}
const onPage = o => (o.type !== undefined ? shownOn(o, pg(cs)) : o.set === cs || o.set === 'all');
function pick(p) {
  return lensed(() => pick_(p));
}
function pick_(p) {
  const tol = (touch ? 14 : 7) / Z;
  if (ds) {
    const f = byId(ds),
      q = pickIn(
        here().filter(o => o.k !== 'area'),
        p,
        tol
      );
    if (q) return q;
    return (
      matsOf(f)
        .reverse()
        .find(o => o.id > 0 && !(o.gr && !sel.has(o.id)) && inside(p, flat(o.pts, true))) || null
    );
  }
  if (onDetail()) return null;
  const l = (
      remOn(page()) && !onDetail() ? inPar(scope(page()), () => items().filter(o => o.out === 1 && !moveOf(o))) : []
    )
      .concat(here())
      .concat(ph ? [] : D.items.filter(o => o.type === undefined && o.in && !o.only))
      .filter(o => !unseen(o) && !locked(o) && onPage(o)),
    q =
      ((pg(cs).focus.join() === 'grade' || lensHas(pg(cs), 'grade')) &&
        (pickIn(l.filter(isG), p, tol) ||
          [...ground().shapes]
            .reverse()
            .map(s => s.o)
            .find(o => o.k === 'area' && l.includes(o) && inside(p, flat(o.pts, true))))) ||
      pickIn(l, p, tol);
  if (q) return q;
  if (showG(pg(cs))) {
    const G_ = l.filter(o => isG(o) && o.k === 'area').reverse(),
      e_ =
        G_.find(o => near(o.pts, p, true).d < tol) ||
        ((pg(cs).focus.join() === 'grade' || lensHas(pg(cs), 'grade')) && G_.find(o => inside(p, flat(o.pts, true))));
    if (e_) return e_;
  }
  const fl = l
    .filter(o => o.k === 'fill' && !o.row)
    .reverse()
    .find(o => inside(p, flat(o.pts, true)));
  if (fl) return fl;
  return inPar(scope(page()), () => {
    const x = resolve(ph, true).find(r => r.o && !r.ring && !unseen(r.o) && inRings(p, r.ps));
    const f_ = l.filter(isFoot).reverse(),
      fe = f_.find(o => near(o.pts, p, true).d < tol) || (!x && f_.find(o => inside(p, flat(o.pts, true))));
    if (!fe && x && locked(x.o)) return null;
    const out_ =
      !fe &&
      !x &&
      [...beyond(ph)].reverse().find(r => !unseen(r.o) && !locked(r.o) && l.includes(r.o) && inRings(p, r.ps));
    if (out_) return out_.o;
    return fe || (x ? x.o : null) || sites().find(s => inside(p, flat(s.pts, true))) || null;
  });
}
// step onto the page or drawing under a tap; the paper stays still on screen
function clear_() {
  if (!phone()) return;
  const l = picked().filter(o => !isF(o));
  if (l.length !== 1) return;
  const b = bbox(corners(bounds(l[0])).map(S)),
    h = room().height - 10;
  if (b[3] > h && b[3] - b[1] < h) {
    const o = [...off];
    off[1] -= b[3] - h;
    render();
    fly(Z, o);
  }
}
const frameHit = w =>
    !ds
      ? D.frames
          .filter(f => isD(f) && f.on === ap)
          .reverse()
          .find(f => inBox(w, fBox(f))) || null
      : null,
  inDs = w => !!ds && isD(byId(ds)) && inBox(w, fBox(byId(ds)));
function enter(s) {
  const w = Mw(s);
  if (inDs(w)) return;
  const q = sheetAt(w);
  if (!q) return;
  if (q.id !== ap) BACK = 0;
  const f = q.kind === 'detail' ? frameAt(w) : null;
  if (q.id === ap && (!f || f.id === ds)) return;
  goto(q, f);
  return f && f.id;
}
function snap(p, s) {
  const q = findSnap(p, s);
  if (snapRef && snapRef.id === undefined) {
    snapRef = null;
    if (snapAt === 'edge') snapAt = 'guide';
  }
  return q;
}
function findSnap(p, skip) {
  snapAt = null;
  snapRef = null;
  GL = [];
  if (T.k === 'fall' || T.k === 'label' || T.k === 'knit' || T.k === 'addpt') return p;
  const a = dr[dr.length - 1];
  if ((ortho || shift) && a && !arcOn && T.k !== 'view' && !(T.k === 'draw' && opt.shape === 'box' && shp())) {
    const v = AX.R(V.sub(p, a));
    p = V.add(a, AX.I(Math.abs(v[0]) > Math.abs(v[1]) ? [v[0], 0] : [0, v[1]]));
  }
  const lk_ = T.dir && a && !dimNow(p) && AX.I(T.dir),
    onto = q => V.add(xy(a), lk_, Math.max(0, V.dot(V.sub(q, a), lk_)));
  if (lk_) p = onto(p);
  if (free_ || noSnap) return p;
  if (T.k === 'pin' || T.k === 'two' || (T.k === 'align' && dr.length % 2 === 0)) return p;
  let b = null,
    bd = (touch ? 14 : 10) / Z;
  const t = (q, n, f = null) => {
      const d = dist(p, q);
      if (d < bd) {
        bd = d;
        b = q;
        snapAt = n;
        snapRef = f;
      }
    },
    close = [];
  [...base().filter(o => !o.id || !unseen(o)), ...(ds ? gen(byId(ds)) : []), ...gdSegs()].forEach(o => {
    if (o === skip) return;
    if (o.k === 'point') {
      t([o.x, o.y], 'center', { id: o.id, k: 'c' });
      if (artOf(o)) blockPts(o).forEach((q, i) => t(q, 'corner', { id: o.id, k: 'b', i }));
    }
    if (o.pts) {
      segs(o.pts, closed(o)).forEach(s => {
        const e = (s.i + 1) % o.pts.length;
        // a curve with handles ends only where its points are
        if (!isMid(o.pts[s.i])) t(s.a, 'end', { id: o.id, k: 'v', i: s.i });
        if (!isMid(o.pts[e])) t(s.b, 'end', { id: o.id, k: 'v', i: e });
        if (s.cv) return;
        t(at(s, 0.5), 'middle', { id: o.id, k: 'e', i: s.i, t: 0.5 });
        if (s.k) t(arc(s).c, 'center');
      });
      if (isBand(o))
        [1, -1].forEach(sd =>
          faces(o, sd).forEach(s => {
            [
              [0, 'corner'],
              [1, 'corner'],
              [0.5, 'middle']
            ].forEach(([f, n]) => t(at(s, f), n, { id: o.id, k: 's', side: sd, i: s.i, t: f }));
            const u = param(s, p);
            if (u > 0 && u < 1) {
              const q = at(s, u),
                d = dist(p, q);
              if (d < 7 / Z) {
                close.push({ d, p: q, s, face: { id: o.id, k: 's', side: sd, i: s.i, t: u } });
              }
            }
          })
        );
      bandsOf(o).forEach(b => {
        const l = b.ln,
          D_ = l.slice(1).map((q, i) => dist(l[i], q)),
          L = D_.reduce((x, y) => x + y, 0);
        t(l[0], 'band', { id: o.id, k: 'f', i: b.i, t: 0 });
        t(l[l.length - 1], 'band', { id: o.id, k: 'f', i: b.i, t: 1 });
        let d0 = 0;
        D_.forEach((m, i) => {
          const sg = { a: l[i], b: l[i + 1], k: 0, i },
            u = param(sg, p);
          if (u > 0 && u < 1) {
            const q = at(sg, u),
              d = dist(p, q);
            if (d < 7 / Z) close.push({ d, p: q, s: sg, face: { id: o.id, k: 'f', i: b.i, t: (d0 + u * m) / L } });
          }
          d0 += m;
        });
      });
      const n = near(o.pts, p, closed(o));
      n.id = o.id;
      if (n.d < 14 / Z) close.push(n);
    }
  });
  dr.forEach(q => t(xy(q), 'end'));
  if (a && ['dim', 'draw', 'measure'].includes(T.k))
    base().forEach(
      o =>
        o !== skip &&
        o.pts &&
        [...segs(o.pts, closed(o)), ...(isBand(o) ? [...faces(o, 1), ...faces(o, -1)] : [])].forEach(s => {
          if (s.k) return;
          const f = param(s, a);
          if (f > 1e-4 && f < 1 - 1e-4 && dist(at(s, f), a) > 0.5)
            t(at(s, f), 'square', { id: o.id, k: 'e', i: s.i, t: f });
        })
    );
  for (let i = 0; i < close.length; i++)
    for (let j = i + 1; j < close.length; j++) cross(close[i].s, close[j].s).forEach(q => t(q, 'crossing'));
  if (lk_) {
    if (b) {
      snapRef = null;
      return onto(b);
    }
    snapAt = 'locked';
    const g = fine();
    return V.add(xy(a), lk_, Math.max(g, Math.round(V.dot(V.sub(p, a), lk_) / g) * g));
  }
  if (b) return [...b];
  close.sort((x, y) => x.d - y.d);
  if (
    a &&
    !arcOn &&
    !T.r &&
    !ortho &&
    !shift &&
    !touch &&
    ['draw', 'measure', 'move', 'copy', 'section', 'split', 'guide'].includes(T.k) &&
    !(T.k === 'draw' && shp())
  ) {
    const v = AX.R(V.sub(p, a)),
      L = Math.hypot(...v),
      pr = dr.length > 1 && V.unit(AX.R(V.sub(a, dr[dr.length - 2]))),
      q2 = Math.SQRT1_2,
      dirs = [
        [[1, 0], axNow() ? 'on axis' : 'level'],
        [[0, 1], axNow() ? 'on axis' : 'upright'],
        ...(pr
          ? [
              [V.n(pr), 'square'],
              [pr, 'straight on']
            ]
          : []),
        ...(T.k === 'draw' || T.k === 'guide'
          ? [
              [[q2, q2], '45°'],
              [[q2, -q2], '45°']
            ]
          : [])
      ];
    if (L * Z > 24)
      for (const [u, n] of dirs) {
        const w = V.dot(v, u),
          o_ = Math.abs(V.dot(v, V.n(u)));
        if (o_ < Math.max(0.035 * L, 3 / Z) && o_ * Z < 14) {
          const U = AX.I(u);

          if (close[0] && close[0].d < 7 / Z && !close[0].s.k) {
            const x = segX(xy(a), V.add(xy(a), U, w * 1.4), close[0].s.a, close[0].s.b);
            if (x && dist(x, p) < 16 / Z) {
              snapAt = n;
              return x;
            }
            if (!x) break;
          }
          {
            let bt = null;
            [...lineP(), ...dr.slice(0, -1).map(q => ({ r: AX.R(xy(q)), q: xy(q) }))].forEach(x => {
              const m = V.dot(V.sub(x.r, AX.R(xy(a))), u),
                e = Math.abs(m - w),
                f = Math.abs(V.dot(V.sub(x.r, AX.R(xy(a))), V.n(u)));
              if (e * Z < 7 && m * Math.sign(w) > 0 && f * Z > 3 && (!bt || e * Z * 40 + f * Z < bt.c))
                bt = { c: e * Z * 40 + f * Z, m, x };
            });
            if (bt) {
              const q = V.add(xy(a), U, bt.m);
              GL = [[bt.x.q, q]];
              snapAt = 'in line';
              return q;
            }
          }
          const g = ds ? fine() : Z > 2.5 ? 1 : Z > 0.9 ? 3 : 6;
          snapAt = n;
          return V.add(xy(a), U, Math.round(w / g) * g);
        }
      }
  }
  if (close[0] && close[0].d < 7 / Z && !((ortho || shift) && a)) {
    snapAt = 'edge';
    snapRef = close[0].face || { id: close[0].id, k: 'e', i: close[0].s.i, t: close[0].t };
    return close[0].p;
  }
  const g = ds ? fine() : Z > 2.5 ? 1 : Z > 0.9 ? 3 : 6;
  if (!arcOn && !['view', 'section', 'fall', 'adjust'].includes(T.k)) {
    const P = AX.R(p),
      bx = lineTo(P, 0, skip),
      by = lineTo(P, 1, skip);
    if (bx || by) {
      const P0 = AX.R(roundTo(p, g, a)),
        q = [
          bx ? bx.r[0] : axNow() ? P0[0] : Math.round(P[0] / g) * g,
          by ? by.r[1] : axNow() ? P0[1] : Math.round(P[1] / g) * g
        ],
        w = AX.I(q);
      GL = [bx && [bx.q, w], by && [by.q, w]].filter(Boolean);
      snapAt = 'in line';
      return w;
    }
  }
  return roundTo(p, g, a);
}
/* lining up: anything you place looks for a corner it is level with */
let GL = [];
const lineP = () =>
  cached('lp' + cs + '|' + (ds || 0) + '|' + AX.t, () => {
    const out = [];
    base()
      .filter(o => !o.id || !unseen(o))
      .forEach(o => {
        if (isG(o)) return;
        if (o.k === 'point') out.push({ q: [o.x, o.y], r: AX.R([o.x, o.y]), id: o.id });
        else if (o.pts)
          flat(o.pts, closed(o)).length < 200 &&
            o.pts.forEach(p => !isMid(p) && out.push({ q: xy(p), r: AX.R(xy(p)), id: o.id }));
      });
    return out;
  });
// along one direction from a, or in both directions at once
function lineTo(P, ax, skip) {
  let b = null;
  const lim = 6 / Z;
  [...lineP(), ...GPT(), ...VP, ...dr.map(p => ({ q: xy(p), r: AX.R(xy(p)) }))].forEach(x => {
    if (skip && x.id === skip.id) return;
    const e = Math.abs(x.r[ax] - P[ax]);
    if (e > lim) return;
    const f = Math.abs(x.r[1 - ax] - P[1 - ax]);
    if (f * Z < 3) return;
    const c = e * Z * 40 + f * Z;
    if (!b || c < b.c) b = { c, x };
  });
  return b && b.x;
}
