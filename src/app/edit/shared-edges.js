// A detail's shared edges are one edge: move one, and what touches it follows
const LT5 = 0.06,
  onSeg = (p, a, b) => segD(p, a, b) < LT5,
  lineX = (a, b, c, d) => {
    const u = V.unit(V.sub(b, a)),
      v = V.unit(V.sub(d, c)),
      x = V.x(u, v);
    return Math.abs(x) < 0.2 ? null : V.add(a, u, V.x(V.sub(c, a), v) / x);
  },
  footOn = (p, a, b) => {
    const u = V.unit(V.sub(b, a));
    return V.add(a, u, V.dot(V.sub(p, a), u));
  },
  offL = (p, a, b) => Math.abs(V.x(V.unit(V.sub(b, a)), V.sub(p, a))),
  same5 = (p, q) => dist(p, q) < 0.12;
const tangled = p => {
  const q = flat(p, true),
    n = q.length;
  for (let i = 0; i < n; i++)
    for (let j = i + 2; j < n; j++) {
      if (!i && j === n - 1) continue;
      const a = q[i],
        b = q[(i + 1) % n],
        c = q[j],
        d = q[(j + 1) % n],
        s = (x, y, z) => V.x(V.sub(y, x), V.sub(z, x));
      if (s(a, b, c) * s(a, b, d) < -1e-6 && s(c, d, a) * s(c, d, b) < -1e-6) return true;
    }
  return false;
};
// the edges of a piece that went somewhere: where they were, where they are
const movedE = (p0, p1, cl = true) => {
  if (p0.length !== p1.length) return [];
  const o = areaR(p0) < 0 ? -1 : 1,
    A = segs(p0, cl),
    B_ = segs(p1, cl);
  return A.map((s, i) => ({ a0: s.a, b0: s.b, k0: s.k, a1: B_[i].a, b1: B_[i].b, k1: B_[i].k, o })).filter(
    e =>
      dist(e.a0, e.b0) > 0.01 &&
      dist(e.a1, e.b1) > 0.01 &&
      (e.k0 || e.k1
        ? dist(e.a0, e.a1) > 1e-6 || dist(e.b0, e.b1) > 1e-6 || Math.abs(e.k0 - e.k1) > 1e-6
        : offL(e.a1, e.a0, e.b0) > 1e-6 || offL(e.b1, e.a0, e.b0) > 1e-6)
  );
};
// concrete, timber and steel keep their shape: they follow only along a whole side
const stiff = o => ['dconc', 'dwood', 'dother'].includes(ty(o.type).look);
// one path, following the edges it shares. tie says which old points move to which new ones; side is asked for lines
function followPath(pts, cl, E_, tie, side, see, hard) {
  const o = cl ? (areaR(pts) < 0 ? -1 : 1) : 0,
    S_ = segs(pts, cl),
    subs = [];
  let hit = false;
  S_.forEach(s => {
    const L = slen(s);
    if (L < 0.01) return;
    if (s.k) {
      const e = E_.find(
        e =>
          e.k0 &&
          !e.lim &&
          ((same5(e.a0, s.b) && same5(e.b0, s.a) && Math.abs(e.k0 + s.k) < 0.01) ||
            (same5(e.a0, s.a) && same5(e.b0, s.b) && Math.abs(e.k0 - s.k) < 0.01 && (!cl || e.o !== o)))
      );
      if (e) hit = true;
      subs.push({ ...s, e: e || null, q: s.i });
      return;
    }
    const u = V.unit(V.sub(s.b, s.a)),
      ivs = [];
    E_.forEach(e => {
      if (e.k0 || offL(e.a0, s.a, s.b) > LT5 || offL(e.b0, s.a, s.b) > LT5) return;
      const f = V.dot(V.sub(e.b0, e.a0), u) > 0 ? 1 : -1;
      if (e.lim) {
        if (!cl || f * o * e.o > 0) ivs.push([0, L, e]);
        return;
      }
      let x = V.dot(V.sub(e.a0, s.a), u),
        y = V.dot(V.sub(e.b0, s.a), u);
      if (x > y) [x, y] = [y, x];
      const a = Math.max(0, x),
        b = Math.min(L, y);
      if (b - a < 0.12) return;
      if (cl ? f * o * e.o > 0 : !side(V.add(s.a, u, (a + b) / 2), e)) return;
      const n = V.n(u),
        pt = (t, d) => V.add(V.add(s.a, u, t), n, d);
      let whole = false;
      if (cl) {
        const i = inside(pt((a + b) / 2, 0.08), flat(pts, true)) ? 1 : -1;
        if (![0.1, 0.5, 0.9].some(t => see(pt(a + (b - a) * t, 0.08 * i), 1))) return;
        whole =
          !e.k1 &&
          (b - a) / L >= 0.75 &&
          [
            [0, a],
            [b, L]
          ].every(([p, q]) => q - p < 0.12 || see(pt((p + q) / 2, -0.08 * i), 0));
      }
      if (e.k1 && (a > x + 0.12 || b < y - 0.12)) return;
      if (hard && !whole && (b - a) / L < 0.97) return;
      ivs.push(whole ? [0, L, e] : [a < 0.12 ? 0 : a, b > L - 0.12 ? L : b, e]);
    });
    ivs.sort((a, b) => a[0] - b[0]);
    let c = 0;
    const add = (a, b, e) => {
      if (b - a > 0.01) {
        subs.push({ a: V.add(s.a, u, a), b: V.add(s.a, u, b), k: 0, e, q: s.i });
        if (e) hit = true;
      }
    };
    ivs.forEach(([a, b, e]) => {
      a = Math.max(a, c);
      if (b - a < 0.1) return;
      add(c, a, null);
      add(a, b, e);
      c = b;
    });
    add(c, L, null);
  });
  const n = subs.length,
    out = [],
    was = p => tie.find(t => same5(t[0], p)),
    map = (s, p) => {
      const e = s.e;
      if (!e) return p;
      if (!e.lim) {
        if (same5(p, e.a0)) return e.a1;
        if (same5(p, e.b0)) return e.b1;
      }
      return footOn(p, e.a1, e.b1);
    },
    ln = s => (s.e ? [s.e.a1, s.e.b1] : [s.a, s.b]);
  const end = (s, p) => {
    const t = was(p);
    if (t) {
      hit = true;
      return t[1];
    }
    if (s.e) return map(s, p);
    let b = null;
    if (!s.k)
      E_.forEach(e => {
        if (e.k0 || e.k1 || (!e.lim && !onSeg(p, e.a0, e.b0)) || (e.lim && offL(p, e.a0, e.b0) > LT5)) return;
        const x = lineX(s.a, s.b, e.a1, e.b1);
        if (x && (!b || dist(x, p) < dist(b, p))) b = x;
      });
    if (b) hit = true;
    return b || p;
  };
  if (!n) return null;
  if (!cl) out.push([end(subs[0], subs[0].a), 0, subs[0]]);
  for (let i = 0; i < (cl ? n : n - 1); i++) {
    const u = subs[i],
      w = subs[(i + 1) % n],
      p = u.b,
      own = u.q !== w.q,
      id = own ? (cl ? (u.q + 1) % pts.length : u.q + 1) : undefined,
      t = own && was(p);
    if (t) {
      hit = true;
      out.push([t[1], id, w]);
      continue;
    }
    if (!u.e && !w.e) {
      out.push([p, id, w]);
      continue;
    }
    const run = !u.k && !w.k && Math.abs(V.x(V.unit(V.sub(u.b, u.a)), V.unit(V.sub(w.b, w.a)))) < 0.2;
    if (!run && !u.k && !w.k && !(u.e && u.e.k1) && !(w.e && w.e.k1)) {
      const a = ln(u),
        b = ln(w),
        x = lineX(a[0], a[1], b[0], b[1]),
        m = map(u.e ? u : w, p);
      if (x && dist(x, p) <= 6 * dist(m, p) + 1) {
        out.push([x, id, w]);
        continue;
      }
    }
    if (u.e && w.e) {
      const a = map(u, p),
        b = map(w, p);
      out.push([a, id, dist(a, b) > 0.01 ? null : w]);
      if (dist(a, b) > 0.01) out.push([b, undefined, w]);
    } else if (u.e) {
      const a = map(u, p),
        b = w.k ? p : footOn(a, w.a, w.b);
      out.push([a, id, dist(a, b) > 0.01 ? null : w]);
      if (dist(a, b) > 0.01) out.push([b, undefined, w]);
    } else {
      const b = map(w, p),
        a = u.k ? p : footOn(b, u.a, u.b);
      if (dist(a, b) > 0.01) out.push([a, id, null]);
      out.push([b, dist(a, b) > 0.01 ? undefined : id, w]);
    }
  }
  if (!cl) out.push([end(subs[n - 1], subs[n - 1].b), pts.length - 1, null]);
  if (!hit) return null;
  const r = out.map(([p, id, w]) => {
    let k = 0;
    if (w) {
      if (w.e && (w.e.k0 || w.e.k1)) k = same5(w.a, w.e.a0) ? w.e.k1 : -w.e.k1;
      else k = w.k;
    }
    return { p, id, k };
  });
  // an added point that turned out to do nothing goes again
  for (let i = 0; i < r.length && r.length > 2;) {
    const a = r[(i + r.length - 1) % r.length],
      b = r[i],
      c = r[(i + 1) % r.length],
      mid = cl || (i > 0 && i < r.length - 1);
    if (mid && dist(a.p, b.p) < 0.01 && !a.k) {
      if (a.id === undefined) a.id = b.id;
      a.k = b.k;
      r.splice(i, 1);
      continue;
    }
    if (mid && b.id === undefined && !a.k && !b.k && dist(a.p, c.p) > 0.01 && offL(b.p, a.p, c.p) < 0.01) {
      r.splice(i, 1);
      continue;
    }
    i++;
  }
  const idx = {};
  r.forEach((x, i) => {
    if (x.id !== undefined && idx[x.id] === undefined) idx[x.id] = i;
  });
  return {
    pts: r.map(x => {
      const h = x.id !== undefined && pts[x.id] ? pts[x.id].slice(3) : [];
      return x.k || h.length ? [...x.p.map(r4), x.k || 0, ...h] : x.p.map(r4);
    }),
    idx
  };
}
const r4 = n => +n.toFixed(4);
/* was: every item as it was. live: the same items now, with the moved ones already in place. Everything else is worked out from was each time, so going back undoes it */
function widen(live, bb, to, G0, W, done) {
  [0, 2, 3].forEach(i => {
    if (Math.abs(to[i] - bb[i]) < 0.01) return;
    live.forEach(o => {
      if (!o.pts || !['area', 'line'].includes(o.k) || (i === 3 && o.id !== G0.id)) return;

      let hit = 0;
      o.pts.forEach(p => {
        if (Math.abs(p[i % 2] - bb[i]) < LT5) {
          p[i % 2] = r4(to[i]);
          hit = 1;
        }
      });
      if (hit && done) done.add(o.id);
    });
  });
}
const groundOf = (A0, bb) =>
  A0.slice()
    .sort((a, b) => rank(a) - rank(b))
    .find(o => {
      if (!o.gr && !['earth', 'dfill', 'dsoil'].includes(ty(o.type).look)) return false;
      const b = bbox(flat(o.pts, true));
      return Math.abs(b[0] - bb[0]) < 0.1 && Math.abs(b[2] - bb[2]) < 0.1;
    }) || null;
function linkUp5(was, live, ids, mode, pt, own, alone) {
  const A0 = was.filter(o => o.k === 'area'),
    mv = live.filter(o => ids.has(o.id) && o.k === 'area' && o.pts),
    W = new Map(was.map(o => [o.id, o])),
    done = new Set();
  live.forEach(o => {
    const w = W.get(o.id);
    if (!w) return;
    if (!ids.has(o.id)) {
      ['pts', 'a', 'b', 'ra', 'rb'].forEach(k => {
        if (w[k] !== undefined) o[k] = clone(w[k]);
      });
    } else if (o.k === 'area') {
      if (w.key === undefined) delete o.key;
      else o.key = w.key;
    }
  });
  if (!mv.length || alone) return done;
  const bb = bbox(A0.flatMap(o => flat(o.pts, true))),
    G0 = groundOf(A0, bb),
    atLim = s => (s.k ? -1 : ([0, 2, 3].find(i => [s.a, s.b].every(p => Math.abs(p[i % 2] - bb[i]) < LT5)) ?? -1));
  // a layer that runs off the edge of the drawing still does after it moves
  if (mode === 'move' && G0 && !ids.has(G0.id)) {
    const gl = new Set(segs(G0.pts, true).map(atLim));
    mv.forEach(o => {
      const w = W.get(o.id),
        q = bbox(flat(w.pts, true));
      if (q[2] - q[0] < 1.5 * (q[3] - q[1])) return;
      segs(w.pts, true).forEach(s => {
        const i = atLim(s);
        if (i < 0 || !gl.has(i)) return;
        [s.i, (s.i + 1) % o.pts.length].forEach(j => (o.pts[j][i % 2] = bb[i]));
      });
    });
  }
  const down = A0.slice()
      .sort((a, b) => rank(b) - rank(a) || A0.indexOf(b) - A0.indexOf(a))
      .map(o => [o, flat(o.pts, true)]),
    topAt = p => {
      const t = down.find(x => inside(p, x[1]));
      return t ? t[0] : null;
    },
    E_ = [],
    tie = [];
  mv.forEach(o => {
    const w = W.get(o.id),
      l = movedE(w.pts, o.pts);
    l.forEach(e => {
      e.id = o.id;
      if (mode === 'edge' && G0 && o.id === G0.id && !e.k0 && !e.k1 && atLim({ a: e.a0, b: e.b0, k: 0 }) >= 0)
        e.lim = 1;
    });
    E_.push(...l);
    if (mode === 'point' && w.pts.length === o.pts.length) {
      const i = pt;
      if (w.pts[i] && dist(w.pts[i], o.pts[i]) > 1e-6) tie.push([xy(w.pts[i]), xy(o.pts[i])]);
    }
  });
  const N = live.filter(o => !ids.has(o.id) && W.has(o.id)),
    NA = N.filter(o => o.k === 'area' && o.pts),
    moves = [];
  const side = (m, e) => {
    let any = false,
      ok = false;
    NA.forEach(q => {
      const w = W.get(q.id),
        o = areaR(w.pts) < 0 ? -1 : 1;
      segs(w.pts, true).forEach(s => {
        if (s.k || !onSeg(m, s.a, s.b) || Math.abs(V.x(V.unit(V.sub(s.b, s.a)), V.unit(V.sub(e.b0, e.a0)))) > 0.02)
          return;
        any = true;
        if (V.dot(V.sub(s.b, s.a), V.sub(e.b0, e.a0)) * o * e.o < 0) ok = true;
      });
    });
    return ok || !any;
  };
  if (E_.length || tie.length)
    N.forEach(o => {
      if (!o.pts || !['area', 'line'].includes(o.k)) return;
      const w = W.get(o.id),
        cl = closed(o) || o.k === 'area',
        f = followPath(
          w.pts,
          cl,
          E_,
          tie,
          side,
          (p, mine) => {
            const t = topAt(p);
            return mine ? t === w : !t || ids.has(t.id);
          },
          cl && stiff(w)
        );
      if (!f) return;
      if (cl) {
        const a = areaR(w.pts),
          b = areaR(f.pts);
        if (f.pts.length < 3 || a * b <= 0 || Math.abs(b) < 0.3 || tangled(f.pts)) {
          // pushed right through: the piece that moved takes its place
          const over_ = mv.filter(
            m =>
              E_.some(e => e.id === m.id) &&
              op('ctIntersection', [toC(flat(m.pts, true))], [toC(flat(w.pts, true))]).length
          );
          let q = w.pts;
          over_.forEach(m => {
            const r = shapeOp('take', q, m.pts)
              .filter(r => !r.hole)
              .sort((a, b) => Math.abs(areaR(b.pts)) - Math.abs(areaR(a.pts)))[0];
            if (r) q = r.pts;
            else if (rank(m) <= rank(w)) m.key = rank(w) + 0.5;
          });
          if (q !== w.pts) {
            o.pts = clone(q);
            done.add(o.id);
          }
          return;
        }
      } else if (f.pts.length < 2 || (f.pts.length === 2 && dist(f.pts[0], f.pts[1]) < 0.05)) return;
      o.pts = f.pts;
      done.add(o.id);
      w.pts.forEach((p, i) => f.idx[i] !== undefined && moves.push([xy(p), xy(f.pts[f.idx[i]])]));
      live.forEach(d =>
        ['ra', 'rb'].forEach(k => {
          const q = d[k];
          if (q && q.id === o.id && ['v', 'e', 's'].includes(q.k)) {
            if (f.idx[q.i] === undefined) delete d[k];
            else q.i = f.idx[q.i];
          }
        })
      );
    });
  // the ground runs the full width: a piece that goes past its side or under it takes it along
  if (!own && G0 && !ids.has(G0.id)) {
    const b0 = bbox(mv.flatMap(o => flat(W.get(o.id).pts, true))),
      b1 = bbox(mv.flatMap(o => flat(o.pts, true)));
    widen(
      live,
      bb,
      [0, 1, 2, 3].map(i => {
        if (i === 1) return bb[1];
        const s = i ? 1 : -1,
          m = Math.max(0, (bb[i] - b0[i]) * s);
        return s * Math.max(bb[i] * s, b1[i] * s + (m < LT5 ? 0 : Math.min(6, m)));
      }),
      G0,
      W,
      done
    );
  }
  // something that ran in under the piece, and is now left short, reaches out to it
  if (mode !== 'point')
    mv.forEach(m => {
      const w = W.get(m.id),
        P0 = [toC(flat(w.pts, true))];
      if (m.pts.length !== w.pts.length) return;
      const under = NA.filter(
        q =>
          rank(q) < rank(m) &&
          op('ctIntersection', P0, [toC(flat(W.get(q.id).pts, true))]).reduce(
            (s, p) => s + Math.abs(CL.Clipper.Area(p)),
            0
          ) /
            K /
            K >
            0.5
      );
      if (!under.length) return;
      movedE(w.pts, m.pts).forEach(e => {
        if (e.k0 || e.k1) return;
        const nrm = V.n(V.unit(V.sub(e.b0, e.a0))),
          mid = [(e.a0[0] + e.b0[0]) / 2, (e.a0[1] + e.b0[1]) / 2],
          inn = inside(V.add(mid, nrm, 0.05), flat(w.pts, true)) ? 1 : -1,
          d = V.dot(V.sub(e.a1, e.a0), nrm) * inn;
        if (d < 0.02) return;
        const u = V.unit(V.sub(e.b0, e.a0)),
          L = dist(e.a0, e.b0),
          at_ = (t, k) => V.add(V.add(e.a0, u, t), nrm, k * inn),
          cut = [
            0,
            L,
            ...A0.flatMap(q =>
              segs(flat(q.pts, true), true).map(s => {
                const x = V.dot(V.sub(s.a, at_(0, -0.1)), nrm),
                  y = V.dot(V.sub(s.b, at_(0, -0.1)), nrm);
                return x * y < 0 ? V.dot(V.sub(V.add(s.a, V.sub(s.b, s.a), x / (x - y)), e.a0), u) : -1;
              })
            )
          ]
            .filter(t => t >= 0 && t <= L)
            .sort((a, b) => a - b);
        cut.forEach((t, i) => {
          const t1 = cut[i + 1];
          if (!(t1 - t > 0.1)) return;
          const w1 = topAt(at_((t + t1) / 2, -0.1)),
            q = w1 && under.find(q => q.id === w1.id);
          if (!q) return;
          const gap = op(
            'ctDifference',
            [toC([at_(t, -0.02), at_(t1, -0.02), at_(t1, d), at_(t, d)])],
            [q, ...live.filter(x => x.k === 'area' && x.pts && rank(x) > rank(q))].map(x => toC(flat(x.pts, true)))
          )
            .map(frC)
            .filter(p => Math.abs(areaR(p)) > 0.15);
          if (!gap.length) return;
          const j = shapeOp('join', q.pts, [at_(t, -0.02), at_(t1, -0.02), at_(t1, d), at_(t, d)]).filter(
            r => !r.hole
          );
          if (j.length === 1) {
            q.pts = neat(j[0].pts).map(p => [...xy(p).map(r4), ...p.slice(2)]);
            done.add(q.id);
          }
        });
      });
    });
  // dimensions that sit on a corner go with it
  mv.forEach(o => {
    const w = W.get(o.id);
    if (w.pts.length === o.pts.length) w.pts.forEach((p, i) => moves.unshift([xy(p), xy(o.pts[i])]));
  });
  live.forEach(d => {
    if (d.k !== 'dim' || ids.has(d.id) || d.rad) return;
    [
      ['a', 'ra'],
      ['b', 'rb']
    ].forEach(([k, r]) => {
      if (d[r] || !d[k]) return;
      const p0 = d[k];
      let g = null;
      mv.forEach(o => {
        const a = bbox(flat(W.get(o.id).pts, true)),
          b = bbox(flat(o.pts, true)),
          q = [...p0];
        let n = 0;
        [0, 1].forEach(i => {
          const j = [i, i + 2].find(j => Math.abs(p0[i] - a[j]) < 0.12);
          if (j !== undefined && p0[1 - i] > a[1 - i] - 0.12 && p0[1 - i] < a[3 - i] + 0.12) {
            q[i] = r4(b[j]);
            n++;
          }
        });
        if (n && (!g || n > g.n)) g = { n, q };
      });
      const t = moves.filter(m => same5(m[0], d[k])).sort((x, y) => dist(...y) - dist(...x))[0];
      if (t) d[k] = [...t[1]];
      else if (g) d[k] = g.q;
    });
  });
  return done;
}
/* where it plugs in: drags, arrows, the move tool and typed lengths */
const linkF = () => {
    const f = ds && byId(ds);
    return f && (f.t === 'draw' || f.own) ? f : null;
  },
  mine5 = () => D.items.filter(o => o.only === ds);
// a pushed edge keeps the edges beside it on their own lines, so a sloped layer stays inside its sides
const slide5 = (o, p0, i) => {
  const n = p0.length,
    c = closed(o),
    S_ = segs(p0, c),
    j = (i + 1) % n,
    a = o.pts[i],
    b = o.pts[j],
    w = [
      [i, c || i > 0 ? S_[(i + n - 1) % n] : null],
      [j, c || i + 1 < S_.length ? S_[j] : null]
    ],
    q = w.map(([k, s]) => {
      const x = s && !s.k && lineX(s.a, s.b, a, b);
      return x && dist(x, o.pts[k]) <= 3 * dist(p0[k], o.pts[k]) ? x : null;
    });
  if (q.every(Boolean) && V.dot(V.sub(q[1], q[0]), V.sub(b, a)) <= 0) return;
  w.forEach(([k], m) => {
    if (q[m]) o.pts[k] = [...q[m].map(r4), ...o.pts[k].slice(2)];
  });
};
// in a detail the whole edge is the handle, not only its middle
const edge5 = (o, p) => {
  if (!linkF() || !editable(o) || o.k !== 'area') return null;
  const n = near(o.pts, p, true),
    b = bbox(flat(o.pts, true));
  if (!n || n.s.k || n.d * Z > Math.min(touch ? 14 : 6, 0.25 * Z * Math.min(b[2] - b[0], b[3] - b[1]))) return null;
  return { k: 'e', i: n.s.i, p: n.p };
};

// a label that gives a layer's depth keeps up with it
const thick5 = (was, live, fn) => {
  const r = fn();
  live.forEach(o => {
    const w = was.find(q => q.id === o.id);
    if (!w || !w.note || !o.pts || o.k !== 'area') return;
    const m = /^([\d /]+")( .*)$/.exec(w.note),
      h = q => inch(deep5(q.pts));
    if (!m || m[1] !== h(w)) return;
    o.note = h(o) + m[2];
  });
  return r;
};
// how deep a layer is over most of its width
const deep5 = p => {
  const q = flat(p, true),
    b = bbox(q),
    l = [];
  for (let i = 0; i < 41; i++) {
    const x = b[0] + ((b[2] - b[0]) * (i + 0.5)) / 41,
      y = [];
    q.forEach((a, j) => {
      const c = q[(j + 1) % q.length];
      if (a[0] <= x !== c[0] <= x) y.push(a[1] + ((c[1] - a[1]) * (x - a[0])) / (c[0] - a[0]));
    });
    if (y.length) l.push(Math.max(...y) - Math.min(...y));
  }
  l.sort((a, b) => a - b);
  return l[l.length >> 1] || 0;
};
let TOLD5 = false;
const linkD = d => {
  if (!ds) return followDrag(d);
  const f = linkF();
  if (!f || d.dup || !['move', 'h'].includes(d.k) || (d.h && d.h.k === 'c')) return;
  const w5 = d.was5 || (d.was5 = JSON.parse(d.before).items.filter(o => o.only === ds)),
    live = mine5(),
    ids = new Set(d.k === 'h' ? [d.o.id] : live.filter(o => sel.has(o.id)).map(o => o.id));
  if (!ids.size) return;
  const was = clone(w5);
  if (d.k === 'h') {
    const w = was.find(o => o.id === d.o.id);
    if (w) w.pts = clone(d.o.pts);
    if (d.h.k !== 'v' && !d.arc && !free_) slide5(byId(d.o.id), d.o.pts, d.h.i);
  } else
    live.forEach(o => {
      const w = ids.has(o.id) && o.k === 'area' && was.find(q => q.id === o.id);
      if (w) o.pts = w.pts.map(p => [...V.add(p, d.done), ...p.slice(2)]);
    });
  d.fol = thick5(was, live, () =>
    linkUp5(was, live, ids, d.k === 'move' ? 'move' : d.h.k === 'v' ? 'point' : 'edge', d.h && d.h.i, !!f.own, free_)
  );
  if (d.fol.size && !TOLD5) {
    TOLD5 = true;
    say(touch ? 'Neighbors follow.' : 'Neighbors follow. Hold Ctrl to move it alone.');
  }
};

const link5 = (mode, ids, i, fn) => {
  if (!ds) return followAfter(ids, fn);
  const f = linkF();
  if (!f) return fn();
  const was = clone(mine5()),
    r = fn();
  thick5(was, mine5(), () => linkUp5(was, mine5(), new Set(ids), mode, i, !!f.own));
  return r;
};

// a new piece past the side of the ground takes the ground with it
const grew5 = o => {
  const f = linkF();
  if (!f || f.own || o.k !== 'area') return;
  const live = mine5().filter(x => x.id !== o.id),
    A = live.filter(x => x.k === 'area');
  if (!A.length) return;
  const bb = bbox(A.flatMap(x => flat(x.pts, true))),
    G = groundOf(A, bb),
    b = bbox(flat(o.pts, true));
  if (G) widen(live, bb, [Math.min(bb[0], b[0]), bb[1], Math.max(bb[2], b[2]), Math.max(bb[3], b[3])], G);
};

function overFollow() {
  if (drag && drag.moved && drag.fol && drag.fol.size)
    $('#over').innerHTML += [...drag.fol]
      .map(byId)
      .filter(o => o && o.pts)
      .map(o => line_(o.pts, closed(o) || o.k === 'area', 1.5, 'opacity=".6"'))
      .join('');
}

/* a detail from the list turns into shapes the moment one is dragged */
const takeGen = d => {
  const f = ds && byId(ds);
  if (!f || !f.key || d.add || d.k !== 'box') return;
  const G = gen(f),
    g = matsOf(f)
      .reverse()
      .find(o => o.id < 0 && inside(d.p, flat(o.pts, true)));
  if (!g || ty(g.type).look === 'earth') return;
  const before = JSON.stringify(D),
    id = D.next + G.findIndex(o => o.id === g.id);
  const n = edits;
  unlock(f);
  if (edits > n) undo.pop();
  if (!byId(id)) return;
  sel = new Set([id]);
  panel();
  drag = { s: d.s, p: d.p, before, was5: clone(mine5()), k: 'move', o: byId(id), done: [0, 0] };
  TOLD5 = true;
  say('Now edited by hand, so it stops following the list. Undo to go back.');
};

/* the ground in a new detail */
const ground5 = f => {
  const n = x => D.items.push({ id: D.next++, in: 1, only: f.id, gr: 1, ...x });
  n({
    k: 'area',
    type: 'dsub',
    pts: [
      [0, 0],
      [48, 0],
      [48, 18],
      [0, 18]
    ],
    key: 0,
    note: 'Undisturbed soil'
  });
  n({
    k: 'line',
    type: 'dgrade',
    pts: [
      [0, 0],
      [48, 0]
    ]
  });
};

// the grade line stops at whatever stands through it
const gline = (f, o) => {
  if (!o.gr || o.k !== 'line') return [o];
  const Q = matsOf(f)
    .filter(x => !x.gr)
    .map(x => flat(x.pts, true));
  if (!Q.length) return [o];
  const out = [];
  let run = null;
  segs(flat(o.pts, false), false).forEach(s => {
    const u = V.unit(V.sub(s.b, s.a)),
      n = V.n(u),
      L = dist(s.a, s.b);
    if (L < 0.001) return;
    const c = [
      0,
      L,
      ...Q.flatMap(q =>
        q.flatMap((a, i) => {
          const b = q[(i + 1) % q.length],
            x = V.dot(V.sub(a, s.a), n),
            y = V.dot(V.sub(b, s.a), n);
          return x * y <= 0 && x !== y ? [V.dot(V.sub(V.add(a, V.sub(b, a), x / (x - y)), s.a), u)] : [];
        })
      )
    ]
      .filter(t => t >= 0 && t <= L)
      .sort((a, b) => a - b);
    c.forEach((t, i) => {
      const e = c[i + 1];
      if (!(e - t > 0.01)) return;
      const m = V.add(s.a, u, (t + e) / 2);
      if (Q.some(q => inside(V.add(m, n, 0.1), q) && inside(V.add(m, n, -0.1), q))) {
        run = null;
        return;
      }
      const a = V.add(s.a, u, t),
        b = V.add(s.a, u, e);
      if (run) run.push(b);
      else out.push((run = [a, b]));
    });
  });
  return out.map(p => ({ ...o, pts: neat5(p) }));
};

const neat5 = p => p.filter((b, i) => !i || i === p.length - 1 || offL(b, p[i - 1], p[i + 1]) > 0.005);
