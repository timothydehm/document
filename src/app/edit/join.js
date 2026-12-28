// Join, subtract and split shapes. Arcs stay arcs; Clipper checks the answer and stands in when it is wrong
const areaR = p => {
  const q = flat(p, true);
  let s = 0;
  for (let i = 0, j = q.length - 1; i < q.length; j = i++) s += q[j][0] * q[i][1] - q[i][0] * q[j][1];
  return s / 2;
};
const revRing = p =>
  p.some(q => q.length > 3)
    ? rejoin(segs(p, true).reverse().map(flipSeg), true)
    : p.map((_, j) => {
        const n = p.length,
          k = p[(2 * n - 2 - j) % n][2];
        return k ? [...xy(p[n - 1 - j]), -k] : xy(p[n - 1 - j]);
      });
const nudgeW = p => {
  const q = p.filter((a, i) => dist(a, p[(i + 1) % p.length]) > 0.03);
  return areaR(q) < 0 ? revRing(q) : q;
};
// drop points that do nothing: the middle of a straight run, or of one arc
function tidyRing(p, cl = true) {
  let l = segs(p, cl).filter(s => slen(s) > 0.03);
  for (let i = 0; i < l.length && l.length > 2;) {
    const j = i + 1 < l.length ? i + 1 : cl ? 0 : -1;
    if (j < 0) break;
    const a = l[i],
      b = l[j];
    let m = null;
    if (!a.k && !b.k && !a.cv && !b.cv) {
      if (
        Math.abs(V.x(V.sub(b.b, a.a), V.sub(a.b, a.a))) / (dist(a.a, b.b) || 1) < 0.03 &&
        V.dot(V.sub(a.b, a.a), V.sub(b.b, b.a)) > 0
      )
        m = { a: a.a, b: b.b, k: 0 };
    } else if (a.k && b.k && a.k * b.k > 0) {
      const q = arc(a),
        r = arc(b),
        th = q.th + r.th;
      if (dist(q.c, r.c) < 0.05 && Math.abs(q.r - r.r) < 0.05 && Math.abs(th) < Math.PI * 1.2)
        m = { a: a.a, b: b.b, k: Math.tan(th / 4), ...(a.cv === b.cv ? { cv: a.cv } : {}) };
    }
    if (m) {
      l[i] = m;
      l.splice(j, 1);
      if (j === 0) i--;
      i = Math.max(0, i);
    } else i++;
  }
  return rejoin(l, cl);
}
function ringBits(A, B) {
  const S_ = segs(B, true),
    F_ = flat(B, true),
    out = [];
  segs(A, true).forEach(s => {
    const L = slen(s),
      ts = [0, 1],
      add = w => {
        const t = param(s, w);
        if (t > 0 && t < 1 && t * L > 0.03 && (1 - t) * L > 0.03 && dist(at(s, t), w) < 0.05) ts.push(t);
      };
    S_.forEach(q => {
      cross(s, q).forEach(add);
      add(q.a);
    });
    ts.sort((a, b) => a - b);
    for (let i = 0; i < ts.length - 1; i++) {
      if ((ts[i + 1] - ts[i]) * L < 0.03) continue;
      const g = part(s, ts[i], ts[i + 1]),
        n = near(B, at(g, 0.5), true),
        on = n.d < 0.05 && near(B, at(g, 0.25), true).d < 0.05 && near(B, at(g, 0.8), true).d < 0.05;
      out.push({
        ...g,
        w: on ? (V.dot(tan(g, 0.5), tan(n.s, n.t)) > 0 ? 'same' : 'back') : inside(at(g, 0.5), F_) ? 'in' : 'out'
      });
    }
  });
  return out;
}
const flipSeg = s => ({ a: s.b, b: s.a, k: -s.k, ...(s.cv ? { cv: s.cv } : {}) });
// kind: join, take (b out of a) or common. Gives rings, each {pts, hole}, or null
function shapeOp(kind, a, b) {
  const A = nudgeW(a),
    B = nudgeW(b),
    fa = [toC(flat(A, true))],
    fb = [toC(flat(B, true))],
    want = op({ join: 'ctUnion', take: 'ctDifference', common: 'ctIntersection' }[kind], fa, fb).filter(
      p => Math.abs(CL.Clipper.Area(p)) / K / K > 2
    ),
    sum = want.reduce((t, p) => t + CL.Clipper.Area(p), 0) / K / K;
  const a_ = ringBits(A, B),
    b_ = ringBits(B, A);
  let l =
    kind === 'join'
      ? [...a_.filter(s => s.w === 'out' || s.w === 'same'), ...b_.filter(s => s.w === 'out')]
      : kind === 'take'
        ? [...a_.filter(s => s.w === 'out' || s.w === 'back'), ...b_.filter(s => s.w === 'in').map(flipSeg)]
        : [...a_.filter(s => s.w === 'in' || s.w === 'same'), ...b_.filter(s => s.w === 'in')];
  const R = [];
  let ok = true;
  while (l.length && ok) {
    const r = [l.shift()];
    for (;;) {
      const e = r[r.length - 1];
      if (dist(e.b, r[0].a) < 0.08) {
        e.b = r[0].a;
        break;
      }
      const c = l
        .map((s, i) => [i, dist(s.a, e.b)])
        .filter(x => x[1] < 0.08)
        .sort((x, y) => x[1] - y[1] || ang(tan(e, 1), tan(l[x[0]], 0)) - ang(tan(e, 1), tan(l[y[0]], 0)))[0];
      if (!c) {
        ok = false;
        break;
      }
      const s = l.splice(c[0], 1)[0];
      r.push({ ...s, a: e.b });
    }
    if (ok && (r.length > 2 || r.some(s => s.k))) R.push(rejoin(r, true));
  }
  const rings = R.map(p => ({ pts: tidyRing(p), ar: areaR(p) })).filter(r => Math.abs(r.ar) > 2),
    tot = rings.reduce((t, r) => t + r.ar, 0),
    nO = want.filter(p => CL.Clipper.Orientation(p)).length;
  if (ok && Math.abs(tot - sum) < Math.max(6, Math.abs(sum) * 0.002) && rings.filter(r => r.ar > 0).length === nO)
    return rings.map(r => ({ pts: r.pts, hole: r.ar < 0 }));
  // a hair apart, or a tangle: close the gap and take the polygon
  const W = kind === 'join' ? grown(op('ctUnion', grown(fa, 0.2), grown(fb, 0.2)), -0.2) : want;
  return W.map(p => ({ pts: neat(frC(p)), hole: !CL.Clipper.Orientation(p) })).filter(r => r.pts.length > 2);
}
const pinch_ = p =>
  p.some((a, i) => p.some((b, j) => j > i + 1 && !(i === 0 && j === p.length - 1) && dist(a, b) < 0.1));
// add every shape that touches; leave says which did not
function joinRings(first, rest) {
  let p = first,
    left = [...rest],
    hole = false;
  for (let go = true; go;) {
    go = false;
    for (const o of left) {
      const r = shapeOp('join', p, o.pts),
        outer = r.filter(x => !x.hole);
      if (outer.length !== 1 || pinch_(outer[0].pts)) continue;
      if (r.length > 1) {
        hole = true;
        continue;
      }
      p = outer[0].pts;
      left = left.filter(x => x !== o);
      go = true;
      break;
    }
  }
  return { pts: p, left, hole: hole && left.length > 0 };
}
// two open lines: weld ends that touch, run straight ends on to where they meet, or bridge the gap
function joinLines(p, q, tol, near_) {
  const P_ = [p, revPath(p)],
    Q_ = [q, revPath(q)],
    end = x => xy(x[x.length - 1]);
  let b = null;
  P_.forEach(a =>
    Q_.forEach(c => {
      const d = dist(end(a), c[0]);
      if (!b || d < b.d) b = { a, c, d };
    })
  );
  const { a, c, d } = b,
    weld = (m, x = a, y = c) => [...x.slice(0, -1), [...m, ...y[0].slice(2)], ...y.slice(1)];
  if (d < tol) return { pts: weld(end(a)), how: 'touch' };
  const s = segs(a).pop(),
    e = segs(c)[0];
  if (!s.k && !e.k) {
    const w = crossAll(s, e)[0];
    if (w) {
      const t = param(s, w),
        u = param(e, w),
        r = Math.max(dist(w, s.b), dist(w, e.a));
      if (t > 0.02 && u < 0.98 && r < Math.max(d * 4, 24)) return { pts: weld(w), how: 'corner' };
    }
  }
  return { pts: [...a, ...c], how: 'bridge' };
}
// one straight cut, all the way through
function splitRing(p, a, b) {
  const c = bbox(flat(p, true)),
    R = 4 * (dist([c[0], c[1]], [c[2], c[3]]) + dist(a, [c[0], c[1]]) + dist(a, b)),
    u = V.unit(V.sub(b, a)),
    n = V.n(u),
    half = k => [V.add(a, u, -R), V.add(a, u, R), V.add(V.add(a, u, R), n, k * R), V.add(V.add(a, u, -R), n, k * R)],
    l = [1, -1].map(k =>
      shapeOp('common', p, half(k))
        .filter(r => !r.hole)
        .map(r => r.pts)
    );
  return l[0].length && l[1].length ? l.flat() : null;
}
function splitLine(o, a, b) {
  const c = !!o.closed,
    S_ = segs(o.pts, c),
    N = S_.length,
    q = { a, b, k: 0 },
    ts = [
      ...new Set(S_.flatMap(s => cross(s, q).map(w => +(s.i + Math.max(0, Math.min(1, param(s, w)))).toFixed(6))))
    ]
      .sort((x, y) => x - y)
      .filter(t => c || (t > 1e-3 && t < N - 1e-3));
  if (!ts.length) return null;
  const take = (x, y) => {
    const l = [];
    for (let i = Math.floor(x); i < y - 1e-6; i++) {
      const t0 = Math.max(0, x - i),
        t1 = Math.min(1, y - i);
      if (t1 - t0 > 1e-5) l.push(part(S_[i % N], t0, t1));
    }
    return l.length ? rejoin(l, false) : null;
  };
  return (
    c
      ? ts.map((t, i) => take(t, i + 1 < ts.length ? ts[i + 1] : ts[0] + N))
      : [0, ...ts].map((t, i) => take(t, ts[i] ?? N))
  ).filter(Boolean);
}

/* join, subtract, common: what will happen is drawn before the click */
const RAWT = ['trim', 'knit', 'addpt'];
const rawTool = k => RAWT.includes(k) || k === 'guide';

const KNIT = {
  join: ['Join', 'to join'],
  take: ['Subtract', 'to cut out'],
  common: ['Common', 'to keep the overlap with']
};
const okShape = o => o && !isF(o) && o.pts && o.k !== 'site' && !isG(o) && !(ds && o.gr),
  drop_o = l => {
    const g = new Set(l.map(o => o.id));
    D.items = D.items.filter(o => !g.has(o.id));
  };
// what one operation gives, without doing it: {keep:[points], gone:[shapes]}, or a reason it can't
function knit(kind, a, rest) {
  if (a.k === 'line') {
    if (kind !== 'join') return 'Pick an area first.';
    const L = rest.filter(o => o.k === 'line' && !o.closed);
    if (a.closed || !L.length) return 'Pick two open lines, or two areas.';
    const tol = ds ? 0.3 : 1.5;
    let p = a.pts,
      left = [...L],
      how = '';
    while (left.length) {
      const e = q => Math.min(...[q[0], q[q.length - 1]].flatMap(x => [p[0], p[p.length - 1]].map(y => dist(x, y)))),
        o = left.sort((x, y) => e(x.pts) - e(y.pts))[0],
        r = joinLines(p, o.pts, tol);
      p = r.pts;
      how = r.how;
      left = left.filter(x => x !== o);
    }
    let shut_ = false;
    if (p.length > 3 && dist(xy(p[0]), xy(p[p.length - 1])) < tol) {
      p = p.slice(0, -1);
      shut_ = true;
    }
    return { keep: [p], gone: L, shut: shut_, how };
  }
  const R = rest.filter(o => o.k === a.k && closed(o));
  if (!closed(a) || !R.length) return 'Pick another area.';
  if (kind === 'join') {
    const r = joinRings(a.pts, R);
    if (r.left.length === R.length)
      return r.hole ? 'That would close off a gap in the middle.' : 'These don’t touch.';
    return { keep: [r.pts], gone: R.filter(o => !r.left.includes(o)), left: r.left.length };
  }
  let ps = [a.pts];
  for (const o of R) {
    const n = [];
    for (const p of ps) {
      const r = shapeOp(kind, p, o.pts);
      if (r.some(x => x.hole))
        return 'That would leave a hole. Put the piece on top instead: it already takes its own space.';
      n.push(...r.map(x => x.pts));
    }
    ps = n;
  }
  if (!ps.length) return kind === 'take' ? 'Nothing would be left.' : 'These don’t overlap.';
  if (kind === 'take' && ps.length === 1 && Math.abs(Math.abs(areaR(ps[0])) - Math.abs(areaR(a.pts))) < 2)
    return 'These don’t overlap.';
  return { keep: ps, gone: R };
}
function knitDo(kind, a, rest) {
  const r = knit(kind, a, rest);
  if (typeof r === 'string') {
    say(r);
    return false;
  }
  const nm = o => (o.type !== undefined ? ty(o.type).name.toLowerCase() : 'one');
  commit(() => {
    setPts(a, r.keep);
    if (r.shut) a.closed = true;
    drop_o(r.gone);
  });
  say(
    (kind === 'join' ? 'Joined as ' + nm(a) + '.' : kind === 'take' ? 'Cut out.' : 'Kept the overlap.') +
      (r.left ? ' ' + r.left + ' not touching.' : '') +
      (r.how === 'corner' ? ' Lines run on to their corner.' : '')
  );
  return true;
}
// the first piece keeps its name and ties; the rest are copies of it
function setPts(a, l) {
  const k = clone(a);
  untie(a.id);
  a.pts = l[0];
  const i = D.items.indexOf(a),
    ids = [a.id];
  l.slice(1).forEach((p, n) => {
    const c = { ...clone(k), id: D.next++, pts: p };
    delete c.ks;
    delete c.say;
    delete c.from;
    D.items.splice(i + 1 + n, 0, c);
    ids.push(c.id);
  });
  sel = new Set(ids);
  return ids;
}
const knitStart = kind => {
  EDG = PT = null;
  const l = [...sel].map(byId).filter(okShape);
  if (l.length > 1) {
    T = { k: 'select' };
    knitDo(kind, l[0], l.slice(1));
    return fresh_();
  }
  if (!l.length) sel.clear();
  setTool('knit', { op: kind, base: l[0] && l[0].id });
  say(l.length ? 'Click the shape ' + KNIT[kind][1] + '.' : 'Click the shape to keep.');
};
const knitAim = () => {
  const a = T.base && byId(T.base),
    o = pick(RAW);
  return { a, o: okShape(o) && o !== a ? o : null };
};
const knitClick = p => {
  RAW = p;
  const { a, o } = knitAim();
  if (!o) return say(a ? 'Click the shape ' + KNIT[T.op][1] + '.' : 'Click the shape to keep.');
  if (!a) {
    T.base = o.id;
    sel = new Set([o.id]);
    say('Now click the shape ' + KNIT[T.op][1] + '.');
    opts();
    return over();
  }
  const t = T;
  if (knitDo(t.op, a, [o]) && T === t) {
    sel = new Set([a.id]);
    over();
    if (t.op !== 'join') setTool('select');
  }
};

let KG = {};

function ghostKnit() {
  if (T.k === 'knit') {
    const { a, o } = knitAim();
    if (!o) return '';
    if (!a) return line_(o.pts, closed(o), 2.5);
    const k = [T.op, a.id, o.id, edits].join();
    if (KG.k !== k) KG = { k, r: knit(T.op, a, [o]) };
    const r = KG.r;
    return typeof r === 'string'
      ? line_(o.pts, closed(o), 1.5, 'stroke-dasharray="4 3" opacity=".6"') + tag_(S(RAW), r)
      : r.keep
          .map(
            p =>
              `<path d="${dOf(p, closed(a) || !!r.shut, S, Z, r1)}" fill="${closed(a) ? RED : 'none'}" fill-opacity=".12" stroke="${RED}" stroke-width="3"/>`
          )
          .join('');
  }
  if (T.k === 'addpt') {
    const x = ptAim();
    if (!x) return '';
    const q = S(x.n.p),
      s = x.n.s,
      L = slen(s);
    return (
      line_(rejoin([s], false), false, 3, 'opacity=".6"') +
      `<circle cx="${q[0]}" cy="${q[1]}" r="6.5" fill="#fff" stroke="${RED}" stroke-width="2"/><path d="M${q[0] - 3} ${q[1]}h6M${q[0]} ${q[1] - 3}v6" stroke="${RED}" stroke-width="1.5"/>` +
      tag_(q, x.mid ? 'middle, ' + fmt(L / 2) : fmt(x.n.t * L) + ' | ' + fmt((1 - x.n.t) * L))
    );
  }
  if (T.k === 'fillet') {
    const f = cornerAt(xy(cur)),
      r = f && filletAt(f.o.pts, closed(f.o), f.i, T.d);
    return r ? line_(r, closed(f.o), 2.5) : f ? tag_(S(f.o.pts[f.i]), 'Radius too large') : '';
  }
  if (T.k === 'extend') {
    const c = nearestPath(xy(cur), o => o.k === 'line' && !o.closed),
      r = c && c.n.d <= 30 / Z && extendAt(c.o, xy(cur));
    return r ? line_(r, false, 2.5) : '';
  }
  return ghostTool();
}

const splitGo = (a, b) => {
  const S_ = picked().filter(okShape),
    m = 6 / Z,
    u = V.unit(V.sub(b, a)),
    A = V.add(a, u, -m),
    B_ = V.add(b, u, m),
    l = S_.length ? S_ : here().filter(o => okShape(o) && !unseen(o) && !locked(o) && onPage(o)),
    out = [];
  l.forEach(o => {
    if (closed(o) && o.k !== 'line') {
      if (!segs(o.pts, true).some(s => cross(s, { a: A, b: B_, k: 0 }).length)) return;
      const r = splitRing(o.pts, a, b);
      if (r) out.push([o, r]);
    } else {
      const r = splitLine(o, A, B_);
      if (r) out.push([o, r]);
    }
  });
  if (!out.length) {
    dr = [];
    over();
    return say('The cut has to cross a shape.');
  }
  commit(() => {
    const ids = [];
    out.forEach(([o, r]) => {
      const c = o.closed;
      if (c) delete o.closed;
      ids.push(...setPts(o, r));
    });
    sel = new Set(ids);
  });
  setTool('select');
  say('Split into ' + out.reduce((n, x) => n + x[1].length, 0) + ' pieces.');
};
