// Insets: a spot on the plan drawn again, larger, on the same sheet
const isIns = f => !!f && f.t === 'view' && !f.map && f.on && (byId(f.on) || {}).kind === 'plan',
  insOn = s => D.frames.filter(f => f.on === s.id && isIns(f)),
  callsOn = set => D.frames.filter(f => f.t === 'view' && !f.map && f.set === set && f.on);
const srcPts = f => corners(f.src).map(p => V.rot(p, -rad(f.turn)));
// a dimension is given once: drawn inside the box, it moves to the inset
const insetOf = o =>
  !o || o.k !== 'dim' || o.only || o.id === undefined
    ? null
    : cached('io' + o.id, () => {
        const l = callsOn(+o.set)
          .filter(isIns)
          .filter(f =>
            (o.rad ? [...dimEnds(o), o.to] : (g => [g.a, g.b, g.p, g.q])(dimGeo(o))).every(p => {
              const q = V.rot(p, rad(f.turn));
              return q[0] >= f.src[0] - 1 && q[0] <= f.src[2] + 1 && q[1] >= f.src[1] - 1 && q[1] <= f.src[3] + 1;
            })
          );
        return (
          l.sort(
            (a, b) => (a.src[2] - a.src[0]) * (a.src[3] - a.src[1]) - (b.src[2] - b.src[0]) * (b.src[3] - b.src[1])
          )[0] || null
        );
      });
const insDim = (o, f) => ({ ...o, ins: f.id }),
  seeDim = o => {
    const f = ds && byId(ds);
    return f && f.t === 'view' && insetOf(o) === f ? insDim(o, f) : o;
  },
  inSrc = (f, p, m = 0) => {
    const q = V.rot(p, rad(f.turn));
    return q[0] >= f.src[0] + m && q[0] <= f.src[2] - m && q[1] >= f.src[1] + m && q[1] <= f.src[3] - m;
  };
const insDims = f => (isIns(f) ? D.items.filter(o => o.k === 'dim' && insetOf(o) === f) : []);
// insets stand in a row under the drawing, or down its side when that leaves more room. One you drag somewhere else stays where you put it.
const INSH = new Map(),
  insRow = s =>
    cached('ir' + s.id, () =>
      on_(s, () => {
        const g = GR(),
          R_ = g.R - sideW(s),
          l = insOn(s).filter(f => !f.hand),
          out = [];
        if (s.insAt && l.length) {
          let y = g.y0,
            w = 0;
          l.forEach(f => {
            const b = seeBox(f);
            out.push({ f, y, h: b[3] });
            y += b[3] + 0.25;
            w = Math.max(w, b[2]);
          });
          const u = sideOf(s) && underOf(s) ? colGeo(s).h : 0;
          w = Math.ceil((w + 0.3) / g.h - 0.01) * g.h;
          return {
            l: out.map(q => ({ ...q, x: R_ + 0.3 - w })),
            h: 0,
            w,
            side: 1,
            over: y - 0.25 > g.B + 0.15 - u || w > (R_ - g.x0) * 0.6
          };
        }
        let x = g.x0,
          y = 0,
          h = 0;
        l.forEach(f => {
          const b = seeBox(f);
          if (x > g.x0 && x + b[2] > R_ + 0.05) {
            x = g.x0;
            y += h + 0.2;
            h = 0;
          }
          out.push({ f, x, y, h: b[3] });
          h = Math.max(h, b[3]);
          x = onX(x + b[2] + 0.3) >= x + b[2] + 0.29 ? onX(x + b[2] + 0.3) : onX(x + b[2] + 0.3) + g.h;
        });
        return { l: out, h: l.length ? y + h + 0.25 : 0, w: 0 };
      })
    ),
  insRoom = s => {
    if (s.kind !== 'plan') return [0, 0];
    if (drag && ['call', 'paper', 'port'].includes(drag.k) && INSH.has(s.id)) return INSH.get(s.id);
    const r = insRow(s),
      q = [r.w, r.h];
    INSH.set(s.id, q);
    return q;
  };
function setInsets(s) {
  const r = insRow(s);
  if (!r.l.length) return;
  on_(s, () => {
    const g = GR(),
      y0 = r.side ? 0 : g.B + 0.15 - (sideOf(s) && underOf(s) ? colGeo(s).h : 0) - r.h + 0.1;
    r.l.forEach(q => {
      q.f.px = q.f.px ?? 0;
      q.f.py = q.f.py ?? 0;
      putBox(q.f, q.x, y0 + q.y);
    });
  });
}
const calls = (A, set) =>
  callsOn(set).map(f => path(srcPts(f), 'light', A, { closed: true, dash: [0.2 * A, 0.06 * A] }));
// what a new inset is called: the word for the biggest thing that is mostly inside it
function nameIn(q, R) {
  const l = real(1)
    .filter(o => o.type !== undefined && !isPlant(o) && !isG(o) && ty(o.type).plan !== 'base' && !hidden(o))
    .map(o => {
      const b = o.pts
          ? bbox(flat(o.pts, closed(o)).map(R))
          : (p => [p[0] - 12, p[1] - 12, p[0] + 12, p[1] + 12])(R([o.x, o.y])),
        w = Math.max(0, Math.min(b[2], q[2]) - Math.max(b[0], q[0])),
        h = Math.max(0, Math.min(b[3], q[3]) - Math.max(b[1], q[1])),
        a = Math.max(1, (b[2] - b[0]) * (b[3] - b[1]));
      return { o, whole: (w * h) / a, part: (w * h) / ((q[2] - q[0]) * (q[3] - q[1])) };
    })
    .filter(x => x.whole > 0.7 && x.part > 0.15)
    .sort((a, b) => b.part - a.part);
  return l.length ? cap1(tg(l[0].o.type).toLowerCase()) : 'Enlarged plan';
}
// what an enlargement labels: each thing in it that its plan is about, once, by the name the plan gives it
function viewNames(f) {
  const p = pg(f.set),
    ph_ = phOf(f.set),
    R = q => V.rot(q, rad(f.turn)),
    I = q => V.rot(q, -rad(f.turn)),
    wp = [toC(srcPts(f))],
    m = f.scale * 0.05;
  return inPar(null, () => {
    const kinds = {};
    real(ph_).forEach(o => {
      if (o.type === undefined || o.note === '-' || isG(o) || hidden(o, f.hide) || !shownOn(o, p)) return;
      const t = ty(o.type);
      if (t.plan === 'base' || (p.when === 'after' ? !o.in : o.in)) return;
      if (p.when === 'after' && !p.focus.includes(t.plan) && !HLK(f.set, o)) return;
      // plants carry their tags with them
      if (isPlant(o) && o.k !== 'area' && tagsOn(p) && p.labels) return;
      let a, n;
      if (o.k === 'point') [a, n] = inSrc(f, [o.x, o.y]) ? [[o.x, o.y], 1] : [];
      else if (o.k === 'area') {
        const x = resolve(ph_).find(r => r.o === o && !r.ring),
          ps = op('ctIntersection', x ? x.ps : isFoot(o) ? [toC(flat(o.pts, true))] : [], wp);
        if (ps.length) [a, n] = [spotIn(ps, 0.72), sf(ps)];
      } else if (o.k === 'fill') {
        const l = spots(o).filter(q => inSrc(f, q));
        [a, n] = [l[l.length >> 1], l.length];
      } else {
        const l = segs(o.pts, o.closed)
          .flatMap(s => [0.1, 0.3, 0.5, 0.7, 0.9].map(k => at(s, k)))
          .filter(q => inSrc(f, q, m))
          .sort((u, v) => R(v)[0] - R(u)[0]);
        [a, n] = [l[0], l.length];
      }
      if (!a) return;
      const k = o.note || o.type + (isET(o) ? o.id : ''),
        was = kinds[k];
      if (!was) kinds[k] = { o, a, n, all: 1 };
      else {
        was.all++;
        // the largest one of a kind, or the one nearest the labels
        if (o.k === 'point' ? R(a)[0] > R(was.a)[0] : n > was.n) Object.assign(was, { o, a, n });
      }
    });
    return Object.values(kinds).map(({ o, a, all }) => ({
      key: 'd' + f.id + ':' + o.id,
      id: o.id,
      a: R(a),
      u: R(a),
      l: wrapT(
        o.note || (isET(o) ? cap1(trN(o)) : (isPlant(o) && o.k === 'point' && all > 1 ? all + ' ' : '') + tg(o.type)),
        28
      )
    }));
  });
}
// work out the layout partway through a change without losing the view
function arrange_() {
  const o = [AS, WO, WC, WA];
  arrange();
  [AS, WO, WC, WA] = o;
}
const upTo = () => [...SCALES].filter(x => ![96, 192].includes(x[1])).sort((a, b) => b[1] - a[1]);
// open paper on a detail sheet, or else a sheet of its own
function homeFor(f, z) {
  delete f.labels;
  const there = sheets().some(d => {
    if (d.kind !== 'detail' || d.cover || d.secs) return false;
    f.on = d.id;
    f.scale = z;
    memo = new Map();
    return on_(d, () => place(f));
  });
  if (there) return;
  f.on = ownSheet().id;
  delete f.px;
  delete f.py;
  fillSheet(f);
}
// to another sheet, if there is room for it there. On the plan it stands beside the drawing, which never shrinks for it
function moveDrawing(x, v) {
  const s = byId(+v),
    was = JSON.stringify(x);
  let ok = true;
  commit(() => {
    x.on = s ? s.id : ownSheet().id;
    ['hand', 'px', 'py', 'labels'].forEach(k => delete x[k]);
    memo = new Map();
    if (!s) fillSheet(x);
    else if (s.kind === 'detail') ok = on_(s, () => place(x));
    else ok = besidePlan(x, s);
    if (!ok) {
      Object.keys(x).forEach(k => delete x[k]);
      Object.assign(x, JSON.parse(was));
      memo = new Map();
      arrange_();
    }
  });
  if (ok) return seeDrawing(byId(x.id));
  panel();
  say('No room on ' + s.title + '. Make it smaller first, or choose New sheet.');
}
function besidePlan(x, s) {
  const l = layOf(s),
    at0 = s.insAt;
  x.on = 0;
  memo = new Map();
  arrange_();
  const z0 = l.scale,
    whole = layFits(l),
    W = on_(s, () => GR().R - GR().x0) - sideW(s);
  Object.assign(x, { on: s.id, labels: false, sp: 1 });
  const ok = [at0, at0 ? undefined : 'side'].some(at => {
    if (at) s.insAt = at;
    else delete s.insAt;
    memo = new Map();
    const b = seeBox(x);
    if (b[2] > W + 0.02 || b[3] > (at ? 6 : 3.6) || insRow(s).over) return false;
    arrange_();
    memo = new Map();
    return l.auto ? l.scale <= z0 : !whole || layFits(l);
  });
  if (ok || !at0) return ok || (delete s.insAt, false);
  s.insAt = at0;
  return false;
}
// the scale is the gentlest one that gives every dimension inside room to read. The drawing never gets smaller to make way: failing that, the inset goes on a detail sheet.
function addInset(q, s = page(), name) {
  const l = layOf(s),
    z0 = l.scale,
    whole = layFits(l),
    was = inPar(null, () => [l.scale, [...l.c]]),
    t = { t: 'view', src: q.map(r2), set: s.id, hide: '', turn: l.turn, sp: 1 },
    R = p => V.rot(p, rad(l.turn));
  let f,
    ok = false;
  commit(() => {
    f = putF({ ...t, on: s.id, scale: z0 / 2, title: inPar(scope(s), () => name || nameIn(q, R)), labels: false });
    const W = on_(s, () => GR().R - GR().x0) - sideW(s),
      at0 = s.insAt,
      try_ = z =>
        [at0, at0 ? undefined : 'side'].some(at => {
          if (at) s.insAt = at;
          else delete s.insAt;
          f.scale = z;
          memo = new Map();
          const b = seeBox(f);
          if (b[2] > W + 0.02 || b[3] > (at ? 6 : 3.6) || insRow(s).over) return false;
          arrange_();
          memo = new Map();
          return l.auto ? l.scale <= was[0] : !whole || layFits(l);
        });
    const c = upTo()
      .filter(x => x[1] <= z0 * 0.55 && x[1] >= 12)
      .map(x => x[1]);
    const good = c.filter(z => {
      f.scale = z;
      memo = new Map();
      const d = insDims(f)
          .filter(o => !o.rad)
          .map(o => dimNum(insDim(o, f), z)),
        hit = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];
      return d.every(
        (x, i) =>
          (!x.tight || x.L < 18) &&
          x.box.every(p => inSrc(f, p)) &&
          !d.some(
            (y, j) =>
              j !== i &&
              (hit(bbox(x.box.map(R)), bbox(y.box.map(R))) || cutsBox(R(y.g.p), R(y.g.q), bbox(x.box.map(R))))
          )
      );
    });
    for (const z of [...good, ...c.filter(z => !good.includes(z)).reverse()])
      if (try_(z)) {
        ok = true;
        break;
      }
    if (!ok && c.length) {
      if (at0) s.insAt = at0;
      else delete s.insAt;
      homeFor(f, good[0] || c[0]);
    } else if (whole && !l.auto) layShow(l);
  });
  T = { k: 'select' };
  dr = [];
  if (f.on !== ap) flip(byId(f.on));
  sel = new Set([f.id]);
  opts();
  render();
  panel();
  say(
    ok
      ? 'Added at ' + scaleName(f.scale) + '. It can go on another sheet: see On sheet.'
      : 'No room beside the plan, so it is on ' + byId(f.on).title + ', at ' + scaleName(f.scale) + '.'
  );
  return f;
}
// where small dimensions crowd each other, as boxes on the turned plan

function callAt(p, tol) {
  if (onDetail() || ds) return null;
  let b = null;
  callsOn(cs).forEach(f => {
    const q = V.rot(p, rad(f.turn)),
      c = corners(f.src),
      i = c.findIndex(k => dist(k, q) < tol * 1.6),
      e = Math.min(...c.map((k, j) => segD(q, k, c[(j + 1) % 4])));
    if ((i >= 0 || e < tol) && (!b || e < b.e)) b = { f, end: sel.has(f.id) || (i >= 0 && e < tol) ? i : -1, e };
  });
  return b;
}
function dragCall(d, p) {
  const f = byId(d.o.id),
    v = V.rot(V.sub(p, d.p), rad(f.turn)).map(n => Math.round(n / 3) * 3),
    q = [...d.src];
  if (d.end < 0) [0, 1, 2, 3].forEach(i => (q[i] += v[i % 2]));
  else {
    const i = [0, 2, 2, 0][d.end],
      j = [1, 1, 3, 3][d.end];
    q[i] = i ? Math.max(q[0] + 24, q[i] + v[0]) : Math.min(q[2] - 24, q[i] + v[0]);
    q[j] = j === 3 ? Math.max(q[1] + 24, q[j] + v[1]) : Math.min(q[3] - 24, q[j] + v[1]);
  }
  f.src = q.map(r2);
}
