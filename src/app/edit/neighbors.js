// Shapes on a plan that meet at an edge: their neighbors come along with a move when that is asked for
// Which one gives way: lawn and meadow first, then beds, then paving. Buildings, and what is locked or was there before, never do
const firm = o => {
    const k = ty(o.type).look;
    return ['lawn', 'meadow'].includes(k)
      ? 0
      : PLANTS.includes(k) || k === 'mulch'
        ? 1
        : ['building', 'footprint'].includes(k)
          ? 3
          : 2;
  },
  stays = o => locked(o) || (o.in || 0) !== ph,
  firmIn = o => (stays(o) ? 3 : firm(o)),
  groundOn = () => here().filter(o => o.k === 'area' && o.pts && !isG(o) && !unseen(o)),
  // where a spot falls along a ring: which edge, and how far along it
  onRing = (r, p, tol = 0.15) => {
    const n = near(r, xy(p), true);
    return n && n.d < tol ? n.s.i + n.t : null;
  },
  apart = (a, b) => {
    const p = bbox(flat(a, true)),
      q = bbox(flat(b, true));
    return p[0] > q[2] + 0.2 || q[0] > p[2] + 0.2 || p[1] > q[3] + 0.2 || q[1] > p[3] + 0.2;
  },
  overlap = (a, b) =>
    apart(a, b)
      ? 0
      : op('ctIntersection', [toC(flat(a, true))], [toC(flat(b, true))]).reduce(
          (s, p) => s + Math.abs(CL.Clipper.Area(p)) / K / K,
          0
        ),
  // the way along a ring from one spot on it to another
  goAlong = (r, u, v, fwd) => {
    const s = segs(r, true),
      N = s.length;
    if (Math.abs(u - v) < 1e-4) return [xy(at(s[Math.floor(u) % N], u % 1))];
    if (fwd) return stretch(s, u, v > u ? v : v + N);
    const q = stretch(s, v, u > v ? u : u + N);
    return q && revPath(q);
  };
// the edges of a ring, cut where another ring has corners, each marked if it runs along that ring
function sharedBits(F, w) {
  const V_ = segs(w, true).map(s => s.a);
  return segs(F, true).flatMap(s => {
    const L = slen(s);
    if (L < 0.02) return [];
    const ts = s.cv
      ? [0, 1]
      : [
          0,
          ...V_.map(v => param(s, v))
            .filter((t, i) => t * L > 0.2 && (1 - t) * L > 0.2 && dist(at(s, t), V_[i]) < 0.15)
            .sort((a, b) => a - b),
          1
        ];
    return ts.slice(1).map((t1, i) => {
      const t0 = ts[i];
      return {
        i: s.i,
        t0,
        t1,
        on: [0.04, 0.27, 0.5, 0.73, 0.96].every(f => near(w, at(s, t0 + (t1 - t0) * f), true).d < 0.15)
      };
    });
  });
}
// side by side along an edge. One lying on top of the other is not a neighbor
const meets = (a, b) =>
  !apart(a, b) &&
  sharedBits(a, b).some(s => s.on) &&
  overlap(a, b) < Math.max(6, 0.02 * Math.min(Math.abs(areaR(a)), Math.abs(areaR(b))));
// F0: a ring as it was, along w. F1: where it is now. Gives it back running along m instead
function reEdge(F0, F1, w, m) {
  const B0 = sharedBits(F0, w);
  if (!B0.some(b => b.on)) return null;
  if (F0.length !== F1.length || B0.every(b => b.on)) return undefined;
  const A = segs(F0, true),
    B = segs(F1, true),
    k0 = B0.findIndex((b, i) => !b.on && B0[(i + B0.length - 1) % B0.length].on),
    l = [...B0.slice(k0), ...B0.slice(0, k0)],
    M_ = segs(m, true),
    parts = [];
  l.forEach(b => {
    const e = parts[parts.length - 1];
    if (e && e.on === b.on) e.l.push(b);
    else parts.push({ on: b.on, l: [b] });
  });
  const mk = b => part(B[b.i], b.t0, b.t1),
    // where the edge that comes from the far side meets the ring
    land = (s, end) => {
      const p = end ? s.b : s.a,
        a = end ? s.a : s.b,
        n = near(m, p, true);
      if (!s.k && !s.cv) {
        const u = V.unit(V.sub(p, a)),
          x = M_.flatMap(e =>
            crossAll({ a, b: p, k: 0 }, e).filter(q => {
              const t = param(e, q);
              return t > -1e-4 && t < 1 + 1e-4;
            })
          )
            .map(q => [V.dot(V.sub(q, a), u), q])
            .filter(q => q[0] > 0.5)
            .sort((q, r) => q[0] - r[0])[0];
        if (x) return [x[1]];
        // past the end of it: on to the same line, then back along it
        if (n.d > 0.3) {
          const y = M_.filter(e => !e.k && !e.cv && Math.min(dist(e.a, n.p), dist(e.b, n.p)) < 0.2)
            .flatMap(e => crossAll({ a, b: p, k: 0 }, e))
            .filter(q => V.dot(V.sub(q, a), u) > 0.5 && dist(q, p) < n.d * 1.5 + 1)
            .sort((q, r) => dist(q, p) - dist(r, p))[0];
          if (y) return [y, near(m, y, true).p];
        }
        return n.d > 0.3 ? [p, n.p] : [n.p];
      }
      return [n.p];
    };
  const free = parts.filter(p => !p.on),
    runs = parts.filter(p => p.on),
    C = free.map(p => rejoin(p.l.map(mk), false)),
    ends = runs.map((r, i) => {
      const f = free[i],
        g = free[(i + 1) % free.length];
      return [land(mk(f.l[f.l.length - 1]), true), land(mk(g.l[0]), false)];
    });
  let out = [];
  const same = [];
  C.forEach((c, i) => {
    const n = runs.length,
      q = ends[(i + n - 1) % n][1],
      p = ends[i][0],
      c1 = movePts(c, false, [
        [0, q[0]],
        [c.length - 1, p[0]]
      ]),
      x = p[p.length - 1],
      y = ends[i][1][ends[i][1].length - 1],
      r = runs[i].l,
      h = r[r.length >> 1],
      h0 = at(A[h.i], (h.t0 + h.t1) / 2),
      a0 = at(A[r[0].i], r[0].t0),
      b0 = at(A[r[r.length - 1].i], r[r.length - 1].t1),
      wa = onRing(w, a0, 0.5),
      wb = onRing(w, b0, 0.5),
      fw = wa !== null && wb !== null && goAlong(w, wa, wb, true),
      fwd = !!fw && fw.length > 1 && near(fw, h0, false).d < 0.3,
      ux = onRing(m, x, 0.5),
      uy = onRing(m, y, 0.5);
    if (ux === null || uy === null) return same.push(1);
    let g = goAlong(m, ux, uy, fwd);
    // the two ends have passed each other: straight across
    if (
      !g ||
      (g.length > 1 &&
        plen(g, false) > 0.6 * plen(m, true) &&
        plen(g, false) > 2 * r.reduce((s, b) => s + slen(part(A[b.i], b.t0, b.t1)), 0))
    )
      g = [xy(x), xy(y)];
    out.push(...c1.slice(0, -1));
    p.slice(0, -1).forEach(z => out.push(xy(z)));
    out.push(...g.slice(0, -1));
    if (g.length < 2) out.push(xy(g[0]));
    const e = ends[i][1];
    if (e.length > 1) out.push(xy(e[1]));
  });
  if (same.length) return undefined;
  out = tidyRing(out.map(q => [...xy(q).map(r4), ...q.slice(2)]));
  const a = areaR(F0),
    b = areaR(out);
  if (out.length < 2 || a * b <= 0 || Math.abs(b) < 72 || tangled(out)) return undefined;
  // it can gain no more ground than the other gave up, and never what the other has. More means it went the wrong way round
  const gave = Math.abs(areaR(w)) + Math.abs(areaR(m)) - 2 * overlap(w, m),
    own = Math.abs(areaR(F1)) + Math.abs(a) - 2 * overlap(F0, F1);
  if (
    Math.abs(b) - overlap(out, F0) > 2 * gave + own + 0.03 * Math.abs(a) + 72 ||
    overlap(out, m) > Math.min(0.02 * Math.abs(b), 0.1 * Math.abs(areaR(m))) + 6
  )
    return undefined;
  return out;
}
// cut back instead, when it was pushed right through
const giveWay = (F, m) => {
  if (overlap(F, m) < 2) return F;
  const q = shapeOp('take', F, m)
    .filter(r => !r.hole)
    .sort((a, b) => Math.abs(areaR(b.pts)) - Math.abs(areaR(a.pts)))[0];
  return q ? q.pts : F;
};
// x keeps its place when o moves: it is firmer, or its edge runs straight on past where o ends
function staysPut(x, o, O) {
  const a = firmIn(x),
    b = firm(o);
  // paving pulled off a house comes off whole; a bed stays on its patio
  if (a !== b) return a > b && b < 2;
  const X = x.pts,
    bits = sharedBits(O, X),
    n = bits.length,
    S_ = segs(O, true),
    past = p => {
      const q = near(X, p, true),
        L = slen(q.s);
      return q.t * L > 0.5 && (1 - q.t) * L > 0.5;
    };
  return bits.some(
    (c, i) =>
      c.on &&
      ((!bits[(i + 1) % n].on && c.t1 === 1 && past(at(S_[c.i], 1))) ||
        (!bits[(i + n - 1) % n].on && c.t0 === 0 && past(at(S_[c.i], 0))))
  );
}
// shapes that touch, as one ring each
const joined = l => {
  const out = [];
  let left = l;
  while (left.length) {
    const j = joinRings(
        left[0],
        left.slice(1).map(pts => ({ pts }))
      ),
      rest = left.slice(1).filter(r => !near_(j.pts, r));
    out.push(j.pts);
    left = rest;
  }
  return out;
};
const near_ = (big, r) => {
  const f = flat(big, true);
  return segs(r, true).every(s =>
    [0.25, 0.5, 0.75].every(t => inside(at(s, t), f) || near(big, at(s, t), true).d < 0.2)
  );
};
// o ran along everything in H, and still does
function holdTo(o, O, H, W) {
  if (!H.length) return;
  const w = joined(H.map(x => W.get(x.id).pts)),
    m = joined(H.map(x => x.pts));
  let r = w.length === 1 && m.length === 1 ? reEdge(O, o.pts, w[0], m[0]) : undefined;
  if (!r) {
    // not one piece: one after the other
    let was = O;
    r = o.pts;
    H.forEach(x => {
      const q = reEdge(was, r, W.get(x.id).pts, x.pts);
      if (q) was = r = q;
      else r = giveWay(r, x.pts);
    });
  }
  o.pts = r;
}
/* was: everything as it was. ids: what is being moved, already where it goes. Worked out from was each time, so going back undoes it.
   line: an edge that was straightened. The line stands, and what runs along it comes to it: all of it when it hardly moved, what is softer when it moved a lot */
function follow(was, ids, line, alone) {
  const W = new Map(was.map(o => [o.id, o])),
    G = groundOn(),
    all = G.filter(o => W.has(o.id)),
    moved = new Set(),
    held = [];
  all.forEach(o => {
    if (!ids.has(o.id)) o.pts = clone(W.get(o.id).pts);
  });
  const lead = all.filter(o => ids.has(o.id)),
    rest = all.filter(o => !lead.includes(o)).sort((a, b) => firm(b) - firm(a)),
    queue = [],
    put0 = new Map(lead.map(o => [o.id, JSON.stringify(o.pts)])),
    done = () => {
      retie(
        was,
        all.filter(o => !ids.has(o.id) || !hasCv(o) || JSON.stringify(o.pts) !== put0.get(o.id)),
        W
      );
      return moved;
    };
  // on its own, or back where it began
  if (alone || all.every(o => JSON.stringify(o.pts) === JSON.stringify(W.get(o.id).pts))) return done();
  // what is moved keeps to the edges of what holds still
  lead.forEach(o => {
    const O = W.get(o.id).pts,
      H = rest.filter(x => (!line || stays(x) || firm(x) === 3) && meets(O, x.pts) && staysPut(x, o, O));
    holdTo(o, O, H, W);
    held.push(...H);
    queue.push([O, o]);
  });
  while (queue.length) {
    const [w, o] = queue.shift();
    rest.forEach(x => {
      if (
        x === o ||
        held.includes(x) ||
        firmIn(x) === 3 ||
        (firm(x) > firm(o) && line !== 'near') ||
        (!lead.includes(o) && firm(x) >= firm(o)) ||
        !meets(x.pts, w)
      )
        return;
      const old = x.pts,
        r = reEdge(old, old, w, o.pts) || giveWay(old, o.pts);
      if (JSON.stringify(r) === JSON.stringify(old)) return;
      x.pts = r;
      moved.add(x.id);
      queue.push([old, x]);
    });
  }
  // things that met at an edge never end up on top of each other
  [...all]
    .sort((a, b) => firm(b) - firm(a))
    .filter(o => firmIn(o) < 3)
    .forEach(o =>
      all.forEach(x => {
        // of two alike, the one that was not moved, or the one underneath
        const under = firmIn(x) === firm(o) && (ids.has(o.id) === ids.has(x.id) ? above(x, o) : ids.has(x.id));
        if (
          x === o ||
          (firmIn(x) <= firm(o) && !under) ||
          overlap(o.pts, x.pts) < 6 ||
          !meets(W.get(o.id).pts, W.get(x.id).pts)
        )
          return;
        const q = giveWay(o.pts, x.pts);
        if (Math.abs(areaR(q)) < 0.3 * Math.abs(areaR(o.pts))) return;
        o.pts = q;
        if (!ids.has(o.id)) moved.add(o.id);
      })
    );
  return done();
}
// a reshaped shape starts at the corner it started at, and dimensions stay on the corners and edges they were on
function retie(was, all, W) {
  const maps = new Map();
  all.forEach(o => {
    const old = W.get(o.id).pts;
    if (o.pts.length === old.length && o.pts.every((p, i) => dist(p, old[i]) < 1e-6)) return;
    const n = o.pts.length,
      ns = nodesOf(o.pts),
      off_ = i => (n === old.length ? o.pts.reduce((s, _, j) => s + dist(o.pts[(i + j) % n], old[j]), 0) : 0),
      first = ns.sort((a, b) => off_(a) - off_(b) || dist(o.pts[a], old[0]) - dist(o.pts[b], old[0]))[0];
    o.pts = [...o.pts.slice(first), ...o.pts.slice(0, first)];
    if (n === old.length) return;
    // the corners that did not move first, then each of the others to the nearest one left
    const m = old.map(p => o.pts.findIndex(q => dist(p, q) < 0.05));
    old.forEach((p, i) => {
      if (m[i] >= 0) return;
      const left = o.pts.map((q, j) => [dist(p, q), j]).filter(([, j]) => !m.includes(j));
      if (left.length) m[i] = left.sort((a, b) => a[0] - b[0])[0][1];
    });
    maps.set(o.id, { m, old, now: o.pts });
  });
  const T0 = new Map(was.filter(o => o.ra || o.rb).map(o => [o.id, o]));
  D.items.forEach(o => {
    const w = T0.get(o.id);
    if (w)
      ['ra', 'rb'].forEach(k => {
        const q = w[k],
          c = q && maps.get(q.id);
        if (!q || !all.some(x => x.id === q.id)) return;
        o[k] = clone(q);
        if (!c) return;
        const i = c.m[q.i];
        if (q.k === 'v') {
          if (i >= 0) o[k].i = i;
          else delete o[k];
        } else if (q.k === 'e') {
          if (i >= 0 && c.m[(q.i + 1) % c.old.length] === (i + 1) % c.now.length) o[k].i = i;
          else {
            const s = near(c.now, at(segs(c.old, true)[q.i], q.t), true);
            Object.assign(o[k], { i: s.s.i, t: s.t });
          }
        }
      });
  });
}
/* only when asked: N during a drag brings the neighbors along for that one move, and N again leaves them */
const tiedNow = l => clone(l.filter(o => (o.k === 'area' && !o.only) || o.ra || o.rb)),
  movedIn = d => (d.k === 'h' ? [d.o.id] : [...sel]),
  canBring = d => !!d && !ds && !d.dup && ['move', 'h'].includes(d.k) && !(d.h && d.h.k === 'c');
let TOLD_N = false;
function followDrag(d) {
  if (!canBring(d)) return;
  if (d.bring === undefined) {
    // said once, the first time something with neighbors is moved
    if (TOLD_N || !d.moved) return;
    const W = JSON.parse(d.before).items,
      l = movedIn(d)
        .map(id => W.find(o => o.id === id))
        .filter(o => o && o.k === 'area' && o.pts);
    d.bring = false;
    if (!l.some(o => groundOn().some(x => x.id !== o.id && !sel.has(x.id) && firmIn(x) < 3 && meets(o.pts, x.pts))))
      return;
    TOLD_N = true;
    return say('Press N to bring its neighbors along.');
  }
  if (!d.bring && !d.was5) return;
  const was = d.was5 || (d.was5 = tiedNow(JSON.parse(d.before).items)),
    ids = new Set(movedIn(d));
  if (!was.some(o => ids.has(o.id) && o.k === 'area')) return;
  if (d.k === 'move')
    was.forEach(w => {
      const o = w.k === 'area' && ids.has(w.id) && byId(w.id);
      if (o) o.pts = w.pts.map(p => [...V.add(p, d.done), ...p.slice(2)]);
    });
  memo = new Map();
  follow(was, ids, '', !d.bring);
  memo = new Map();
}
addEventListener(
  'keydown',
  e => {
    if (!canBring(drag) || e.key.toLowerCase() !== 'n' || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (e.repeat) return;
    drag.bring = !drag.bring;
    TOLD_N = true;
    followDrag(drag);
    render();
    say(drag.bring ? 'Neighbors come along. N to leave them.' : 'Neighbors stay.');
  },
  true
);
