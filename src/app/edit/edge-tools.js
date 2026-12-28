// Working off the edges that are there: draw from one back to it, fill the space between, cut away what is hidden, straighten between two points
// d: what was drawn, open. Gives the closed shape, and the part of it that was traced
function traceBack(d) {
  if (d.length < 2) return null;
  const a = d[0],
    b = d[d.length - 1],
    W = groundOn(),
    A = W.filter(o => onRing(o.pts, a) !== null),
    B = W.filter(o => onRing(o.pts, b) !== null),
    st = inPar(scope(page()), () => sites()).filter(s => onRing(s.pts, a) !== null || onRing(s.pts, b) !== null);
  if ((!A.length && !st.length) || (!B.length && !st.length)) return null;
  // drawn along an edge itself: nothing to close yet
  const mids = segs(d, false).map(s => at(s, 0.5));
  if (!mids.some(q => [...W, ...st].every(o => near(o.pts, q, true).d > 0.5))) return null;
  const R = [];
  A.filter(o => B.includes(o)).forEach(o => R.push([o.pts, 0]));
  if (!R.length)
    A.forEach(o => {
      const j = joinRings(
        o.pts,
        W.filter(x => x !== o && firm(x) > 0)
      );
      R.push([j.pts, 0]);
    });
  // out to the property line, or across the space between things that do not touch
  if (!R.some(([r]) => onRing(r, a) !== null && onRing(r, b) !== null)) {
    const q = mids.map(m => spaceAt(m, true)).find(Boolean);
    if (q) R.push([q, 1]);
  }
  const out = [];
  R.forEach(([r, inn]) => {
    const u = onRing(r, b),
      v = onRing(r, a);
    if (u === null || v === null) return;
    [true, false].forEach(f => {
      const w = goAlong(r, u, v, f);
      if (!w || w.length < 2) return;
      const pts = [...d.slice(0, -1), ...w.slice(0, -1)];
      if (Math.abs(areaR(pts)) < 6 || tangled(pts)) return;
      out.push({ pts, back: w, c: (inn ? 0 : overlap(pts, r)) + Math.abs(areaR(pts)) * 1e-3 });
    });
  });
  return out.sort((x, y) => x.c - y.c)[0] || null;
}
const canTrace = () =>
    T.k === 'draw' &&
    !T.par &&
    !free_ &&
    !ds &&
    kindNow() === 'area' &&
    !rowNow() &&
    !shp() &&
    ['path', 'curve'].includes(opt.shape) &&
    dr.length > 0,
  // what a click at p would close, if it would: the outline ends on an edge it began on
  traceNow = p => {
    if (!canTrace() || dist(dr[dr.length - 1], p) < 1) return null;
    const b = nextBulge(p),
      q = PULL ? Object.assign([...p], { h: PULL.h }) : p;
    // one straight line across a corner is more likely a first side
    if (dr.length === 1 && !b && !PULL) return null;
    const d = [...dr.slice(0, -1), b ? [...xy(dr[dr.length - 1]), b] : dr[dr.length - 1], q];
    return traceBack(opt.shape === 'curve' ? soften(d, false) : d);
  };
/* ---- filling a space ---- */
// the space around a spot that nothing has taken. An island in the middle of it stays on top
function spaceAt(p, quiet) {
  const W = groundOn().filter(o => !quiet || firm(o) > 0);
  if (W.some(o => inside(p, flat(o.pts, true)))) return null;
  const st = inPar(scope(page()), () => sites()).find(s => inside(p, flat(s.pts, true)));
  if (!st) return null;
  let r = st.pts,
    left = W,
    go = true;
  while (go) {
    go = false;
    for (const o of left) {
      if (overlap(r, o.pts) < 2) {
        left = left.filter(x => x !== o);
        continue;
      }
      const q = shapeOp('take', r, o.pts);
      if (q.some(x => x.hole)) continue;
      const k = q.find(x => inside(p, flat(x.pts, true)));
      if (!k) continue;
      r = k.pts;
      left = left.filter(x => x !== o);
      go = true;
      break;
    }
  }
  return tidyRing(r);
}
let SPACE = { k: '', r: null }; // the last space worked out, kept while the pointer stays in it
const spaceNow = p => {
  const k = [edits, ap].join();
  if (SPACE.k === k && SPACE.r && inside(p, flat(SPACE.r, true))) return SPACE.r;
  SPACE = { k, r: spaceAt(p) };
  return SPACE.r;
};
function startFill(s) {
  s = s.trim();
  if (/^between/i.test(s)) return fillG();
  const t = s && findType(s);
  if (s && (!t || t.kind !== 'area' || !fitsT(t))) return say('Nothing to fill with by that name.');
  if (onDetail()) return say('Spaces are filled on a plan.');
  const last = ty(opt.type);
  opt.type = t
    ? t.id
    : last && last.kind === 'area' && fitsT(last) && !isG({ type: last.id })
      ? last.id
      : lu('area', 'lawn').id;
  setTool('space');
  say('Click an empty space to fill it with ' + ty(opt.type).name.toLowerCase() + '.');
}
function fillClick(p) {
  const r = spaceNow(p);
  if (!r)
    return say(
      groundOn().some(o => inside(p, flat(o.pts, true)))
        ? 'Something is there already.'
        : 'Click inside the property line.'
    );
  commit(() => put({ k: 'area', type: opt.type, pts: clone(r) }));
}
/* ---- cutting away what is hidden under other shapes ---- */
const above = (a, b) => rank(a) > rank(b) || (rank(a) === rank(b) && D.items.indexOf(a) > D.items.indexOf(b));
function trimTo(o) {
  let L = [o.pts],
    cut = false;
  groundOn()
    .filter(x => x !== o && above(x, o))
    .forEach(x => {
      L = L.flatMap(r => {
        if (overlap(r, x.pts) < 2) return [r];
        const q = shapeOp('take', r, x.pts);
        // what stands in the middle of it stays on top
        if (q.some(y => y.hole)) return [r];
        cut = true;
        return q.map(y => y.pts).filter(y => Math.abs(areaR(y)) > 72);
      });
    });
  return cut ? L.sort((a, b) => Math.abs(areaR(b)) - Math.abs(areaR(a))) : null;
}
function trimHidden() {
  if (onDetail()) return say('Hidden parts are trimmed on a plan.');
  const l = (sel.size ? picked() : groundOn()).filter(o => o.k === 'area' && !isG(o) && !stays(o));
  let n = 0;
  commit(() =>
    l.forEach(o => {
      memo = new Map();
      const L = trimTo(o);
      if (!L || !L.length) return;
      untie(o.id);
      n++;
      o.pts = L[0];
      L.slice(1).forEach(pts => D.items.splice(D.items.indexOf(o) + 1, 0, { ...clone(o), id: D.next++, pts }));
    })
  );
  say(n ? 'Trimmed ' + n + (n > 1 ? ' shapes.' : ' shape.') : 'Nothing is hidden at an edge.');
}
/* ---- straightening ---- */
// the spot on an edge nearest to p, a corner first. from: only on shapes that have that spot on them too
function spotOn(p, corner, tol, from) {
  const l = groundOn().filter(o => firmIn(o) < 3 && (!from || onRing(o.pts, from) !== null)),
    c = l
      .flatMap(o => nodesOf(o.pts).map(i => xy(o.pts[i])))
      .map(q => ({ p: q, d: dist(q, p) }))
      .sort((a, b) => a.d - b.d)[0];
  if (c && c.d < corner) return c.p;
  const e = l.map(o => near(o.pts, p, true)).sort((a, b) => a.d - b.d)[0];
  return e && e.d < tol ? xy(e.p) : null;
}
// what straightening from a to b would change: every shape with that whole edge, each with its old way between them
function straightWay(a, b) {
  if (dist(a, b) < 2) return null;
  const chord = [xy(a), xy(b)],
    // how much ground lies between an edge and the straight line
    gap = w => (w.length < 3 && !w[0][2] ? 0 : Math.abs(areaR([...w.slice(0, -1), xy(b)]))),
    ways = groundOn()
      .filter(o => firmIn(o) < 3)
      .flatMap(o => {
        const u = onRing(o.pts, a),
          v = onRing(o.pts, b);
        if (u === null || v === null) return [];
        return [true, false]
          .map(fwd => ({ o, fwd, w: goAlong(o.pts, u, v, fwd), back: goAlong(o.pts, v, u, fwd) }))
          .filter(x => x.w && x.back && x.w.length > 1 && x.back.length > 1);
      });
  const best = ways.sort((x, y) => gap(x.w) - gap(y.w) || plen(x.w, false) - plen(y.w, false))[0];
  if (!best) return null;
  const same = w => segs(w, false).every(s => [0.25, 0.5, 0.75].every(t => near(best.w, at(s, t), false).d < 0.2));
  const seen = new Set(),
    l = ways.filter(
      x => !seen.has(x.o) && same(x.w) && Math.abs(plen(x.w, false) - plen(best.w, false)) < 1 && seen.add(x.o)
    );
  return {
    w: best.w,
    l,
    // that would take off a good part of the shape
    much: l.some(x => gap(best.w) > 0.35 * Math.abs(areaR(x.o.pts))),
    off: Math.max(...flat(best.w, false).map(p => near(chord, p, false).d))
  };
}
const straightAim = p => spotOn(p, (touch ? 20 : 10) / Z, (touch ? 30 : 16) / Z, dr[0]);
function straightClick(p) {
  const b = straightAim(p);
  if (!b) return say(dr.length ? 'Pick another point on the same shape.' : 'Pick a point on the edge of a shape.');
  if (!dr.length) {
    dr = [b];
    over();
    return say('Pick the other end.');
  }
  const a = xy(dr[0]);
  if (dist(a, b) < 2) return;
  const q = straightWay(a, b);
  if (!q) return say('Pick another point on the same shape.');
  if (q.much) return say('Pick two points along one side.');
  dr = [];
  if (q.off < 0.05) {
    over();
    return say('That is straight already.');
  }
  const was = tiedNow(D.items),
    before = JSON.stringify(D.items);
  let bad = false;
  commit(() => {
    q.l.forEach(({ o, w, back }) => {
      // the same corners laid out along the line, so what is around can be matched up
      const L = plen(w, false);
      let run = 0;
      const line = segs(w, false).map(s => {
        const r = V.add(a, V.sub(b, a), run / L);
        run += slen(s);
        return r;
      });
      was.find(x => x.id === o.id).pts = [...clone(w.slice(0, -1)), ...clone(back.slice(0, -1))];
      o.pts = [...line, ...clone(back.slice(0, -1))];
    });
    const now = JSON.parse(before);
    follow(was, new Set(q.l.map(x => x.o.id)), q.off < 24 ? 'near' : 'far');
    q.l.forEach(({ o }) => (o.pts = tidyRing(o.pts)));
    const all = groundOn();
    memo = new Map();
    // dimensions are matched from the shapes as they were drawn
    retie(tiedNow(now), all, new Map(now.map(o => [o.id, o])));
    bad = all.some(o => tangled(o.pts) || Math.abs(areaR(o.pts)) < 72);
    if (bad) D.items = JSON.parse(before);
  });
  say(bad ? 'A straight line there would cut across the shape.' : 'Straightened. Pick the next edge, or Esc.');
}
// what a click would do, before it is made
function ghostEdges() {
  if (T.k === 'space') {
    const r = inWin(S(cur)) && spaceNow(RAW);
    return r
      ? `<path d="${dOf(r, true, S, Z, r1)}" fill="${RED}" fill-opacity=".12" stroke="${RED}" stroke-width="2"/>`
      : '';
  }
  if (T.k !== 'straight') return '';
  const b = !touch && straightAim(RAW),
    a = dr[0],
    dot = (p, k) => {
      const q = S(p);
      return `<rect x="${r1(q[0] - k)}" y="${r1(q[1] - k)}" width="${2 * k}" height="${2 * k}" fill="${k > 4 ? RED : '#fff'}" stroke="${RED}" stroke-width="1.5"/>`;
    },
    on = b || a;
  let h = '';
  if (on)
    groundOn()
      .filter(o => firmIn(o) < 3 && onRing(o.pts, on) !== null)
      .forEach(o => nodesOf(o.pts).forEach(i => (h += dot(o.pts[i], 3))));
  const q = a && b && straightWay(a, b);
  if (q && !q.much)
    h += line_(q.w, false, 6, 'opacity=".3"') + `<path d="M${S(a)}L${S(b)}" stroke="${RED}" stroke-width="2"/>`;
  if (a) h += dot(a, 5);
  if (b) h += dot(b, 5);
  return h;
}
