// Plant tags: one tag for a group, with a line through its plants
// plants of one kind that stand together share a tag. Neighbors group themselves; a group made by hand stays as made.
const groupsOf = () =>
  cached('groups', () => {
    const by = {};
    real(1)
      .filter(o => o.in && o.k === 'point' && isPlant(o) && !hidden(o))
      .forEach(o => {
        const k = o.type + '|' + (o.grp ? 'g' + o.grp : parOf(o)) + (o.from ? 'm' : '');
        (by[k] = by[k] || []).push(o);
      });
    return Object.values(by).flatMap(l => {
      if (l[0].grp) return [l];
      const lim = Math.max(wide(l[0]) * 1.9, ty(l[0].type).spacing_ft * 2.4) * 12,
        left = new Set(l),
        out = [];
      while (left.size) {
        const a = [...left][0],
          g = [a];
        left.delete(a);
        for (let i = 0; i < g.length; i++)
          for (const o of [...left])
            if (dist([g[i].x, g[i].y], [o.x, o.y]) <= lim) {
              g.push(o);
              left.delete(o);
            }
        out.push(g);
      }
      return out;
    });
  });
// the shortest line through a group, left to right
function chain(p) {
  const n = p.length;
  if (n < 3) return p.slice().sort((a, b) => a[0] - b[0]);
  let best = null;
  const S0 = [...p].sort((a, b) => a[0] - b[0]),
    T0 = [...p].sort((a, b) => a[1] - b[1]);
  [S0[0], S0[n - 1], T0[0], T0[n - 1]].forEach(s => {
    const l = [s],
      r = new Set(p);
    r.delete(s);
    while (r.size) {
      const e = l[l.length - 1];
      let m = null,
        d = 1 / 0;
      r.forEach(q => {
        const x = dist(e, q);
        if (x < d) {
          d = x;
          m = q;
        }
      });
      l.push(m);
      r.delete(m);
    }
    if (n <= 70)
      for (let k = 0, go = true; go && k < 30; k++) {
        go = false;
        for (let i = 0; i < n - 1; i++)
          for (let j = i + 1; j < n; j++) {
            const a = i ? dist(l[i - 1], l[i]) : 0,
              b = j < n - 1 ? dist(l[j], l[j + 1]) : 0,
              c = i ? dist(l[i - 1], l[j]) : 0,
              d = j < n - 1 ? dist(l[i], l[j + 1]) : 0;
            if (c + d < a + b - 1e-6) {
              l.splice(i, j - i + 1, ...l.slice(i, j + 1).reverse());
              go = true;
            }
          }
      }
    const t = l.reduce((s, q, i) => (i ? s + dist(l[i - 1], q) : 0), 0);
    if (!best || t < best.t - 1e-6) best = { t, l };
  });
  const l = best.l;
  return l[0][0] > l[n - 1][0] ? l.reverse() : l;
}
const garland = l => {
  let sg = 0;
  return l.map((p, i) => {
    const q = l[i + 1];
    if (!q) return [...p];
    if (!sg) sg = q[0] >= p[0] ? 1 : -1;
    return [p[0], p[1], 0.3 * sg];
  });
};
// tags for one page: each group gets its line, and a box on the nearest column line where the paper is clear, in step with the other tags
function tagsFor(set, A, t_, wb, busy) {
  const R = p => V.rot(p, t_),
    bh = 0.17 * A,
    can = real(1)
      .filter(o => isPlant(o) && !hidden(o) && (o.k === 'point' || (o.k === 'fill' && o.in)))
      .flatMap(o =>
        (o.k === 'point' ? [[o.x, o.y]] : spots(o)).map(p => ({
          id: o.id,
          bed: o.k === 'fill',
          c: R(p),
          r: wide(o) * 6
        }))
      ),
    lots = sites().map(s => flat(s.pts, true).map(R)),
    on = p => inBox(p, wb),
    g_ = GR(),
    wn = win(pg(set)),
    lx = Array.from({ length: 2 * g_.n }, (_, i) => wb[0] + (g_.x0 + i * g_.h - wn[0]) * A),
    span = (g_.h - 0.3) * A,
    hit = (a, b, m) => a[0] < b[2] + m && a[2] > b[0] - m && a[1] < b[3] + m && a[3] > b[1] - m;
  if (D.sites.length > 1 && PAR === null)
    D.sites.forEach(x => {
      if (!x.name) return;
      const b = bbox(flat(x.pts, true).map(R));
      busy = [...busy, [b[0], b[1] - 0.24 * A, b[0] + lw_(x.name, S3) * A, b[1] - 0.05 * A]];
    });
  // the box edge that stands on a column line: the left edge on a left line, or the right edge on a right one
  const snapX = (x, w) => {
    let b = null;
    lx.forEach(l =>
      [l + w / 2, l + span - w / 2].forEach(c => {
        if (b === null || Math.abs(c - x) < Math.abs(b - x)) b = c;
      })
    );
    return b;
  };
  const T_ = [
    ...groupsOf().map(g => ({
      g,
      pts: g.map(o => R([o.x, o.y])).filter(on),
      r: wide(g[0]) * 6,
      id: g[0].grp ? 'g' + g[0].grp : Math.min(...g.map(o => o.id))
    })),
    ...real(1)
      .filter(o => o.in && o.k === 'fill' && isPlant(o) && !hidden(o))
      .map(o => {
        const p = R(mean(o));
        return { g: [o], pts: on(p) ? [p] : [], r: 0, id: o.id, n: spots(o).length };
      })
  ]
    .filter(x => x.pts.length)
    .sort((a, b) => b.pts.length - a.pts.length)
    .map(x => {
      const l = garland(chain(x.pts)),
        key = set + ':t' + x.id,
        o = D.labs[key] || {},
        code = x.g[0].type,
        w = (lw_(String(x.n || x.pts.length) + ' ' + code, S2) + 0.1) * A,
        ends = l.length > 1 ? [xy(l[0]), xy(l[l.length - 1])] : [xy(l[0])],
        mid_ = [0, 1].map(i => l.reduce((s, p) => s + p[i], 0) / l.length),
        t = {
          key,
          id: x.g[0].id,
          ids: x.g.map(o => o.id),
          u: mid_,
          chain: l,
          tag: [code, String(x.n || x.pts.length)],
          o,
          l: [ty(code).name],
          w,
          h: bh
        };
      if (o.off) HID.set(key, t);
      return {
        t,
        x,
        ends,
        w,
        off: o.off,
        bed:
          x.g[0].k === 'fill'
            ? (b => Math.max(b[2] - b[0], b[3] - b[1]) / 2)(bbox(spots(x.g[0]).length ? spots(x.g[0]) : [[0, 0]]))
            : 0,
        own: new Set(x.g.map(o => o.id))
      };
    })
    .filter(q => !q.off && (!D.hl || q.t.o.dx !== undefined));
  const boxAt = (q, c) => [c[0] - q.w / 2, c[1] - bh / 2, c[0] + q.w / 2, c[1] + bh / 2],
    from = (c, e, w) =>
      [
        [c[0] - w / 2, c[1]],
        [c[0] + w / 2, c[1]]
      ].sort((a, b) => dist(a, e) - dist(b, e))[0];
  const place_t = (q, c, e, s) => ({ q, c, e, s, b: boxAt(q, c), p: from(c, e, q.w) });
  const pick = T_.map(q => {
    const o = q.t.o;
    if (o.dx === undefined) return null;
    const m = q.t.u,
      c = [m[0] + o.dx * A, m[1] + o.dy * A];
    if (D.hl) {
      c[0] = Math.max(wb[0] + q.w / 2 + 0.05 * A, Math.min(wb[2] - q.w / 2 - 0.05 * A, c[0]));
      c[1] = Math.max(wb[1] + 0.15 * A, Math.min(wb[3] - 0.15 * A, c[1]));
    }
    if (o.g) c[0] = snapX(c[0], q.w);
    return place_t(q, c, q.ends.slice().sort((a, b) => dist(a, c) - dist(b, c))[0], 0);
  });
  const cand = T_.map((q, qi) => {
    if (pick[qi]) return [];
    const far = 2 * A + Math.min(q.x.r + q.bed, 2.5 * A),
      out = [],
      seen = new Set();
    q.ends.forEach(e => {
      const ys = [e[1]];
      for (let y = wb[1] + 0.15 * A; y < wb[3]; y += (g_.r / 2) * A) if (Math.abs(y - e[1]) < far) ys.push(y);
      const nb = can.filter(k => dist(k.c, e) < k.r + far + A);
      lx.forEach(l =>
        [l + q.w / 2, l + span - q.w / 2].forEach(x => {
          if (Math.abs(x - e[0]) > far) return;
          ys.forEach(y => {
            const c = [x, y],
              k = Math.round(x) + ',' + Math.round(y) + ',' + q.ends.indexOf(e);
            if (seen.has(k)) return;
            seen.add(k);
            const b = boxAt(q, c);
            if (
              b[0] < wb[0] + 0.05 * A ||
              b[2] > wb[2] - 0.05 * A ||
              b[1] < wb[1] + 0.05 * A ||
              b[3] > wb[3] - 0.05 * A ||
              inBox(e, [b[0] - 0.08 * A, b[1] - 0.08 * A, b[2] + 0.08 * A, b[3] + 0.08 * A])
            )
              return;
            const p = from(c, e, q.w),
              L = dist(p, e) / A;
            let s = L * 0.9 + Math.max(0, L - 1.6 - q.bed / A) * 1.5,
              cv = 0;
            nb.forEach(z => {
              const nx = Math.max(b[0], Math.min(z.c[0], b[2])),
                ny = Math.max(b[1], Math.min(z.c[1], b[3])),
                d = Math.hypot(z.c[0] - nx, z.c[1] - ny);
              if (d < z.r) cv += d < z.r * 0.35 ? 1.6 : 0.8;
              if (dist(z.c, e) > 1 && segD(z.c, e, p) < Math.min(z.r * 0.45, 0.16 * A))
                s += !q.own.has(z.id) ? 0.9 : z.bed ? 0 : 0.35;
            });
            busy.forEach(z => {
              if (hit(b, z, 0.04 * A)) s += 12;
              else if (cutsBox(e, p, z)) s += 2;
            });
            s += Math.min(cv, 4);
            if (lots.some(z => inside(c, z))) s += 0.6;
            lots.forEach(z =>
              z.forEach((a, i) => {
                const n = z[(i + 1) % z.length];
                if (cutsBox(a, n, [b[0] - 0.04 * A, b[1] - 0.04 * A, b[2] + 0.04 * A, b[3] + 0.04 * A])) s += 1.6;
              })
            );
            out.push(place_t(q, c, e, s));
          });
        })
      );
    });
    return out.sort((a, b) => a.s - b.s).slice(0, 60);
  });
  const cost = (k, i) => {
    let s = k.s,
      m = 0,
      r = 0,
      near_ = 0;
    pick.forEach((o, j) => {
      if (!o || j === i) return;
      if (hit(k.b, o.b, 0.06 * A)) s += 30;
      if (cutsBox(k.e, k.p, o.b)) s += 5;
      if (cutsBox(o.e, o.p, k.b)) s += 5;
      if (segX(k.e, k.p, o.e, o.p)) s += 4;
      const dx = Math.min(Math.abs(o.b[0] - k.b[0]), Math.abs(o.b[2] - k.b[2])) / A,
        dy = Math.abs(o.c[1] - k.c[1]) / A,
        d = dist(o.c, k.c) / A;
      if (d > 5) return;
      if (dx < 0.02) m++;
      else if (dy < 0.02) r++;
      else if (dx < 0.6 || dy < 0.25) near_++;
    });
    T_.forEach((o, j) => {
      if (j !== i)
        for (let n = 0; n + 1 < o.t.chain.length; n++)
          if (cutsBox(xy(o.t.chain[n]), xy(o.t.chain[n + 1]), k.b)) s += 0.5;
    });
    const w = drag && LASTL.get(k.q.t.key);
    if (w && dist(w, k.c) < 0.02 * A) s -= 1.5;
    return s - 0.5 * Math.min(2, m) - 0.4 * Math.min(2, r) + 0.25 * Math.min(2, near_);
  };
  for (let n = 0; n < 6; n++) {
    let ch = false;
    T_.forEach((q, i) => {
      if (!cand[i].length) return;
      let b = null,
        bc = 1e9;
      cand[i].forEach(k => {
        if (k.s - 3.4 >= bc) return;
        const c = cost(k, i);
        if (c < bc - 1e-6) {
          bc = c;
          b = k;
        }
      });
      if (b !== pick[i]) {
        pick[i] = b;
        ch = true;
      }
    });
    if (!ch) break;
  }
  return T_.map((q, i) => {
    const k = pick[i],
      e = q.ends[0],
      c = k ? k.c : [e[0] + 0.5 * A, e[1] - 0.5 * A];
    if (!drag) LASTL.set(q.t.key, c);
    return { ...q.t, x: c[0], y: c[1], box: boxAt(q, c) };
  });
}
function tagPrims(l, A, col = INK) {
  const out = [],
    [x0, y0, x1, y1] = l.box,
    m = (y0 + y1) / 2,
    c = [(x0 + x1) / 2, m],
    e0 = l.chain[0],
    e1 = l.chain[l.chain.length - 1],
    e = dist(e0, c) <= dist(e1, c) ? e0 : e1,
    q = [
      [x0, m],
      [x1, m]
    ].sort((a, b) => dist(a, e) - dist(b, e))[0];
  if (l.chain.length > 1) out.push(path(l.chain, 'fine', A, { col }));
  out.push(
    path([[e[0], e[1], l.ids && l.chain.length > 1 ? 0.18 * (q[0] >= e[0] ? 1 : -1) : 0], q], 'fine', A, { col }),
    { k: 'poly', R: [corners(l.box)], fill: '#ffffff' },
    text([c[0], m + 0.0275 * A], l.tag[1] + ' ' + l.tag[0], S2 * A, 'middle', { col })
  );
  return out;
}
