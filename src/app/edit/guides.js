// Guides: endless lines to draw against. They never print, and one drawn along puts itself away
const GB = '#3f8fd2',
  gdOn = () => ds || 0,
  gdAll = () => (REFV || (onDetail() && !ds) ? [] : (D.guides || []).filter(g => (g.on || 0) === gdOn()));
let GM = 'auto',
  TUK = new Set(),
  TOLD = 0,
  GS = 0,
  GD = null,
  GSK = 0,
  GDN = null,
  GP = null, // the point a selected guide turns about
  CE = null;
const cellOn = () =>
    T.k === 'draw' && !T.par && opt.shape === 'cell' && ['area', 'line'].includes(kindNow()) && (!onDetail() || ds),
  gdFull = () => T.k === 'guide' || cellOn();
const gdVis = () =>
  gdFull() || GM === 'all' ? gdAll() : GM === 'off' ? [] : gdAll().filter(g => !TUK.has(g.id) || g.id === GS);
const off_ = (g, p) => V.dot(V.sub(p, g.a), V.n(g.u)),
  edgesOf = o => [...segs(o.pts, closed(o)), ...(isBand(o) ? [...faces(o, 1), ...faces(o, -1)] : [])];
const alongIt = g =>
  base()
    .filter(
      o =>
        o.id &&
        o.k !== 'site' &&
        o.pts &&
        !unseen(o) &&
        edgesOf(o).some(
          s => !s.k && slen(s) > (ds ? 0.5 : 6) && Math.abs(off_(g, s.a)) < 0.06 && Math.abs(off_(g, s.b)) < 0.06
        )
    )
    .map(o => o.id);
const gdUsed = () =>
  cached(
    'gdu' + gdOn() + cs,
    () =>
      new Set(
        gdAll()
          .filter(g => {
            const w = new Set(g.was || []);
            return alongIt(g).some(i => !w.has(i));
          })
          .map(g => g.id)
      )
  );
const gdSegs = () =>
  gdVis()
    .filter(g => g.id !== GSK)
    .map(g => ({ k: 'guide', pts: [V.add(g.a, g.u, -1.1e5), V.add(g.a, g.u, 1.7e5)] }));

// the part of an endless line that shows in the drawing's window
const gdBox = () => {
  const b = ds ? fBox(byId(ds)) : geo(page()).box;
  if (!b) return null;
  const p = Sw([b[0], b[1]]),
    q = Sw([b[2], b[3]]);
  return [p[0], p[1], q[0], q[1]];
};
const gdLine = (g, b) => {
  const a = S(g.a),
    e = S(V.add(g.a, g.u, 1 / Z)),
    d = V.unit(V.sub(e, a));
  let t0 = -1 / 0,
    t1 = 1 / 0;
  for (const i of [0, 1]) {
    if (Math.abs(d[i]) < 1e-9) {
      if (a[i] < b[i] || a[i] > b[i + 2]) return null;
      continue;
    }
    const x = (b[i] - a[i]) / d[i],
      y = (b[i + 2] - a[i]) / d[i];
    t0 = Math.max(t0, Math.min(x, y));
    t1 = Math.min(t1, Math.max(x, y));
  }
  return t0 < t1 ? [V.add(a, d, t0), V.add(a, d, t1)] : null;
};
const gdDraw = (g, col, w, x = '') => {
  const b = gdBox(),
    l = b && gdLine(g, b);
  return l ? `<path d="M${l[0].map(r1)}L${l[1].map(r1)}" stroke="${col}" stroke-width="${w}" fill="none" ${x}/>` : '';
};
const gdNear = (p, l = gdVis(), px = 7) =>
  l
    .map(g => ({ g, d: Math.abs(off_(g, p)) }))
    .filter(x => x.d < (touch ? 14 : px) / Z)
    .sort((a, b) => a.d - b.d)[0]?.g || null;
const inWin = s => {
  const b = gdBox();
  return !!b && s[0] > b[0] && s[0] < b[2] && s[1] > b[1] && s[1] < b[3];
};
const mkG = (a, u) => {
    const g = { id: D.next++, on: gdOn(), a: xy(a), u: V.unit(u) };
    const w = alongIt(g);
    if (w.length) g.was = w;
    (D.guides = D.guides || []).push(g);
    return g;
  },
  sameG = (a, u) => gdAll().find(g => Math.abs(off_(g, a)) < 0.02 && Math.abs(V.x(g.u, V.unit(u))) < 1e-5);
const gdGrid = () => (ds ? fine() : Z > 2.5 ? 1 : Z > 0.9 ? 3 : 6),
  gdPt = () => ['end', 'corner', 'middle', 'center', 'crossing'].includes(snapAt);
/* what a click would do: start off an edge, start at a point, or place the next one */
function guideAim() {
  const g0 = T.base;
  if (g0) {
    const q = snap(RAW),
      hold = snapAt && (gdPt() || snapAt === 'guide' || snapAt === 'edge'),
      v = off_(g0, RAW),
      e = gdGrid();
    const d = hold ? off_(g0, q) : free_ || noSnap ? v : Math.round(v / e) * e;
    if (!hold) snapAt = null;
    GL = [];
    return { k: 'off', d, g: { a: V.add(g0.a, V.n(g0.u), d), u: g0.u }, p: hold ? q : V.add(RAW, V.n(g0.u), d - v) };
  }
  const q = snap(RAW);
  if (dr.length) {
    const v = V.sub(q, dr[0]);
    return Math.hypot(...v) * Z > 4 ? { k: 'dir', g: { a: xy(dr[0]), u: V.unit(v) }, p: q } : { k: 'wait', p: q };
  }
  if (!gdPt() || snapAt === 'middle') {
    const gg = gdNear(RAW, gdAll(), 8);
    if (gg && !(snapAt = null)) return { k: 'edge', g: gg, id: gg.id, p: V.add(RAW, V.n(gg.u), -off_(gg, RAW)) };
    let b = null;
    base().forEach(o => {
      if (!o.pts || (o.id && unseen(o))) return;
      edgesOf(o).forEach(s => {
        if (s.k) return;
        const t = param(s, RAW);
        if (t < 0 || t > 1) return;
        const w = at(s, t),
          d = dist(w, RAW);
        if (d * Z < (touch ? 16 : 9) && (!b || d < b.d)) b = { d, w, s };
      });
    });
    if (b) {
      snapAt = null;
      return { k: 'edge', g: { a: xy(b.s.a), u: tan(b.s, 0) }, p: b.w };
    }
  }
  return { k: 'pt', p: q };
}
const baseSay = 'Move off it and click, or type a distance. 5,4,5 makes three.';
const guideClick = p => {
  RAW = p;
  const x = guideAim();
  if (x.k === 'edge') {
    T.base = { a: xy(x.g.a), u: V.unit(x.g.u) };
    say(baseSay);
  } else if (x.k === 'pt') {
    dr = [xy(x.p)];
    say('Pick a direction, or type an angle.');
  } else if (x.k === 'dir' || x.k === 'off') addG([x.g], x.d);
  opts();
  over();
};

function addG(l, d) {
  let n;
  const t = T;
  commit(() =>
    l.forEach(g => {
      const s = sameG(g.a, g.u);
      n = s || mkG(g.a, g.u);
    })
  );
  T = t;
  if (d) T.side = Math.sign(d);
  dr = [];
  T.base = { a: n.a, u: n.u };
  say(
    (l.length > 1 ? l.length + ' guides. ' : '') + 'The next one goes off this one. Enter to start somewhere else.'
  );
}
const typedG = v => {
  if (dr.length) {
    const a = parseFloat(String(v).replace('<', ''));
    if (!isFinite(a)) return say('Type an angle, like 45.');
    return addG([{ a: xy(dr[0]), u: AS.I(V.rot([1, 0], (-a * Math.PI) / 180)) }]);
  }
  if (!T.base) return say('Click an edge or a guide first.');
  const L = String(v)
    .split(',')
    .map(s => parseLen(s.trim()));
  if (!L.length || L.some(n => !n)) return say('Type distances, like 5,4,5.');
  const s = Math.sign(off_(T.base, RAW)) || T.side || 1;
  let a = T.base.a;
  addG(
    L.map(n => ({ a: (a = V.add(a, V.n(T.base.u), s * n)), u: T.base.u })),
    s
  );
  opts();
  over();
};
const gdClear = used => {
  const l = used ? [...gdUsed()] : gdAll().map(g => g.id);
  if (!l.length) return say(used ? 'No used guides.' : 'No guides here.');
  GS = 0;
  const t = T;
  commit(() => (D.guides = D.guides.filter(g => !l.includes(g.id))));
  T = t;
  if (T.k === 'guide') T.base = null;
  opts();
  over();
  say(l.length + (l.length > 1 ? ' guides' : ' guide') + ' cleared.');
};
const gdDel = id => {
  GS = 0;
  const t = T;
  commit(() => (D.guides = D.guides.filter(g => g.id !== id)));
  T = t;
  panel();
  over();
  say('Guide deleted.');
};
const gdMode = () => {
  GM = { auto: 'all', all: 'off', off: 'auto' }[GM];
  GS = 0;
  over();
  say({ auto: 'Guides: put away once used.', all: 'Guides: all showing.', off: 'Guides: hidden.' }[GM]);
};
/* a space between guides: every guide is a wall, and so is the site boundary */
const cellAt = p => {
  const R = 9e4;
  let c = [
    [p[0] - R, p[1] - R],
    [p[0] + R, p[1] - R],
    [p[0] + R, p[1] + R],
    [p[0] - R, p[1] + R]
  ];
  for (const g of gdAll()) {
    const s = off_(g, p);
    if (Math.abs(s) < 0.01) return null;
    const k = Math.sign(s),
      o = [];
    c.forEach((a, i) => {
      const b = c[(i + 1) % c.length],
        x = off_(g, a) * k,
        y = off_(g, b) * k;
      if (x >= 0) o.push(a);
      if ((x > 0 && y < 0) || (x < 0 && y > 0)) o.push(V.add(a, V.sub(b, a), x / (x - y)));
    });
    c = o;
  }
  const open = c.some(q => Math.abs(q[0] - p[0]) > R * 0.9 || Math.abs(q[1] - p[1]) > R * 0.9),
    has = q => inside(p, flat(q, true)),
    st = !ds && inPar(scope(page()), () => sites()).find(s => has(s.pts));
  if (st) {
    const r = shapeOp('common', c, st.pts).find(r => !r.hole && has(r.pts));
    if (r) return r.pts;
  } else if (!ds && !open) {
    for (const s of inPar(scope(page()), () => sites())) {
      const r = shapeOp('take', c, s.pts),
        q = r.find(r => !r.hole && has(r.pts));
      if (q && !r.some(r => r.hole)) c = q.pts;
    }
  }
  return open ? null : tidyRing(c);
};
let CLK = {};
const cellNow = p => {
  if (
    CLK.m === memo &&
    CLK.o === gdOn() &&
    CLK.r &&
    CLK.b &&
    p[0] > CLK.b[0] &&
    p[0] < CLK.b[2] &&
    p[1] > CLK.b[1] &&
    p[1] < CLK.b[3] &&
    inside(p, flat(CLK.r, true))
  )
    return CLK.r;
  const r = cellAt(p);
  CLK = { m: memo, o: gdOn(), r, b: r && bbox(flat(r, true)) };
  return r;
};
const cellAdd = p => {
  if (CE.r && inside(p, flat(CE.r, true))) return;
  const c = cellNow(p);
  if (!c) return;
  if (!CE.r) {
    CE.r = c;
    return;
  }
  const j = joinRings(CE.r, [{ pts: c }]);
  if (!j.left.length) CE.r = j.pts;
};
cv.addEventListener(
  'pointerdown',
  e => {
    if (!cellOn() || e.button || ptr.size) return;
    const s = loc(e);
    e.preventDefault();
    e.stopImmediatePropagation();
    document.activeElement?.blur?.();
    cv.setPointerCapture(e.pointerId);
    CE = { id: e.pointerId, p: M(s), r: null };
    cur = RAW = CE.p;
    cellAdd(CE.p);
    over();
  },
  true
);
cv.addEventListener(
  'pointermove',
  e => {
    if (!CE || e.pointerId !== CE.id) return;
    e.stopImmediatePropagation();
    const q = M(loc(e)),
      n = Math.min(60, Math.ceil((dist(q, CE.p) * Z) / 6));
    for (let i = 1; i <= n; i++) cellAdd(V.add(CE.p, V.sub(q, CE.p), i / n));
    CE.p = q;
    over();
  },
  true
);
const ceUp = e => {
  if (!CE || e.pointerId !== CE.id) return;
  e.stopImmediatePropagation();
  const r = CE.r;
  CE = null;
  if (e.type !== 'pointerup') return over();
  if (!r) {
    say(gdAll().length ? 'Not closed in yet. Add another guide.' : 'No guides yet. G draws them.');
    return over();
  }
  const n = edits,
    s = kindNow();
  commit(() => put({ k: s, type: opt.type, ...(s === 'line' ? { ...SZ(), closed: true } : {}), pts: r }));
  over1(n);
  over();
};
cv.addEventListener('pointerup', ceUp, true);
cv.addEventListener('pointercancel', ceUp, true);
/* pressing on an edge and dragging pulls a guide off it. A plain click works too */
cv.addEventListener(
  'pointerdown',
  e => {
    GDN = null;
    if (T.k !== 'guide' || e.button || e.pointerType === 'touch' || T.base || dr.length) return;
    RAW = M(loc(e));
    GDN = { s: loc(e), x: guideAim() };
  },
  true
);
cv.addEventListener(
  'pointermove',
  e => {
    if (T.k !== 'guide') return;
    RAW = M(loc(e));
    if (GDN && e.buttons & 1 && dist(loc(e), GDN.s) > 8) {
      const x = GDN.x;
      GDN = null;
      if (x.k === 'edge') T.base = { a: xy(x.g.a), u: V.unit(x.g.u) };
      else if (x.k === 'pt') dr = [xy(x.p)];
    }
  },
  true
);
/* a selected guide has a dot either side of where you took hold of it. Dragging one turns it about that point */
const gsOn = () => (GS && T.k === 'select' && gdAll().find(g => g.id === GS)) || null;
const gdGrips = g => {
  const b = gdBox(),
    r = cv.getBoundingClientRect(),
    l = b && gdLine(g, [Math.max(b[0], 0), Math.max(b[1], BAR), Math.min(b[2], r.width), Math.min(b[3], r.height)]);
  if (!l || !GP) return [];
  const c = S(GP);
  return l
    .map(e => [e, dist(c, e)])
    .filter(x => x[1] > 34)
    .map(([e, n]) => V.add(c, V.unit(V.sub(e, c)), Math.min(150, n - 14)));
};
// where it is held: the nearest corner or crossing along it, or just that spot
const gdHold = (g, p) => {
  GSK = g.id;
  const q = snap(p),
    at_ = gdPt() && Math.abs(off_(g, q)) < 0.1;
  GSK = 0;
  snapAt = null;
  GL = [];
  return at_ ? xy(q) : V.add(p, V.n(g.u), -off_(g, p));
};
const gdDeg = u => {
  const v = AS.R(u),
    a = (Math.atan2(-v[1], v[0]) * 180) / Math.PI;
  return +((Math.round(a * 10) / 10 + 360) % 180).toFixed(1);
};
const gdTurnTo = (g, a) => {
  g.u = V.unit(AS.I(V.rot([1, 0], (-a * Math.PI) / 180)));
  g.a = xy(GP);
  delete g.was;
  const w = alongIt(g);
  if (w.length) g.was = w;
};
// through a point if there is one, else to 15 degrees when it is close, else to half a degree
const gdAngle = (g, p) => {
  GSK = g.id;
  const q = snap(p);
  GSK = 0;
  const on_ = gdPt() && dist(q, GP) * Z > 12;
  if (!on_) snapAt = null;
  GL = [];
  const a = gdDeg(V.sub(on_ ? q : p, GP));
  if (on_) return a;
  const n = Math.round(a / 15) * 15;
  return shift ? (Math.round(a / 45) * 45) % 180 : (Math.abs(a - n) < 2 && !free_ ? n : Math.round(a * 2) / 2) % 180;
};
function guideBar(k) {
  const g = gsOn();
  k.text('Angle', gdDeg(g.u) + '°', v => {
    const a = parseFloat(v);
    if (!isFinite(a)) return say('Type an angle, like 30.');
    commit(() =>
      gdTurnTo(
        D.guides.find(x => x.id === g.id),
        a
      )
    );
  });
  if (thumbs()) k.act('Delete', () => gdDel(g.id));
}
/* with nothing else under the pointer, a guide can be picked up and slid */
const gdPick = s => {
  if (T.k !== 'select' || bend || REFV || !inWin(s)) return null;
  const w = Mw(s),
    p = M(s),
    g = gdNear(p);
  if (!g || lbAt(w) || (!ds && (frameHit(w) || cutAt(p, 6 / Z)))) return null;
  const o1 = one();
  if (o1 && handles(o1).some(h => dist(S(h.p), s) < 11)) return null;
  if (o1 && grabEdge(p)) return null;
  const o = pick(p);
  return !o || (o.k === 'site' && near(o.pts, p, true).d * Z > 5) ? g : null;
};
cv.addEventListener(
  'pointerdown',
  e => {
    const s = loc(e),
      held = !e.button && !ptr.size && gsOn(),
      rot = !!held && gdGrips(held).some(q => dist(q, s) < (e.pointerType === 'touch' ? 20 : 11)),
      g = rot ? held : !e.button && !e.shiftKey && !ptr.size && gdPick(s);
    if (!g) {
      if (GS && !e.button) {
        GS = 0;
        panel();
        over();
      }
      return;
    }
    e.preventDefault();
    e.stopImmediatePropagation();
    document.activeElement?.blur?.();
    touch = e.pointerType === 'touch';
    sel.clear();
    lk = null;
    EDG = PT = null;
    GS = g.id;
    if (!rot) GP = gdHold(g, M(s));
    panel();
    cv.setPointerCapture(e.pointerId);
    GD = {
      id: e.pointerId,
      s,
      p: M(s),
      a: xy(g.a),
      gp: xy(GP),
      rot,
      before: JSON.stringify(D),
      dup: e.altKey && !rot
    };
    over();
    if (!rot) say('Drag to move it, or a dot to turn it.');
  },
  true
);
cv.addEventListener(
  'pointermove',
  e => {
    if (!GD) {
      return;
    }
    e.stopImmediatePropagation();
    const s = loc(e);
    if (!GD.mv && dist(s, GD.s) < 5) return;
    let g = D.guides.find(g => g.id === GS);
    if (!g) return;
    if (!GD.mv && GD.dup) {
      const c = clone(g);
      c.id = D.next++;
      delete c.was;
      D.guides.push(c);
      g = c;
      GS = c.id;
    }
    GD.mv = 1;
    const p = M(s),
      b = { a: GD.a, u: g.u };
    if (GD.rot) {
      const q = gdAngle(g, p);
      gdTurnTo(g, q);
      GD.q = p;
      memo = new Map();
      return over();
    }
    GSK = GS;
    const q = snap(p);
    GSK = 0;
    const hold = gdPt() || snapAt === 'guide' || snapAt === 'edge',
      v = off_(b, p) - off_(b, GD.p),
      k = gdGrid();
    snapAt = null;
    GL = [];
    const d = hold ? off_(b, q) : free_ || noSnap ? v : Math.round(v / k) * k;
    g.a = V.add(GD.a, V.n(g.u), d);
    GP = V.add(GD.gp, V.n(g.u), d);
    GD.q = p;
    memo = new Map();
    over();
  },
  true
);
const gdUp = e => {
  if (!GD || e.pointerId !== GD.id) return;
  e.stopImmediatePropagation();
  const d = GD;
  GD = null;
  if (d.mv) {
    const g = D.guides.find(g => g.id === GS);
    if (g) {
      delete g.was;
      const w = alongIt(g);
      if (w.length) g.was = w;
    }
    undoStep(d.before);
    changed();
  }
  panel();
  over();
};
cv.addEventListener('pointerup', gdUp, true);
cv.addEventListener('pointercancel', gdUp, true);
let GHOV = 0;
cv.addEventListener('pointermove', e => {
  if (drag || GD || e.pointerType === 'touch' || T.k !== 'select') return;
  const g = gdAll().length ? gdPick(loc(e)) : null,
    n = g ? g.id : 0;
  if (n !== GHOV) {
    GHOV = n;
    over();
  }
  const on_ = gsOn();
  if (on_ && gdGrips(on_).some(q => dist(q, loc(e)) < 11)) cv.style.cursor = 'grab';
  else if (n) cv.style.cursor = 'move';
  else if (['move', 'grab'].includes(cv.style.cursor)) cv.style.cursor = '';
});
// how far it sits from its neighbors, measured where the pointer is
const gdGaps = (g, p) => {
  const l = gdVis()
      .filter(x => x.id !== g.id && Math.abs(V.x(x.u, g.u)) < 1e-4)
      .map(x => -off_(g, x.a) * -1),
    h = [Math.min(...l.filter(d => d > 0.01)), Math.max(...l.filter(d => d < -0.01))].filter(isFinite),
    q = V.add(p, V.n(g.u), -off_(g, p));
  return h
    .map(d => {
      const a = S(q),
        b = S(V.add(q, V.n(g.u), d)),
        m = V.add(a, V.sub(b, a), 0.5);
      return (
        `<path d="M${a.map(r1)}L${b.map(r1)}" stroke="${RED}" stroke-dasharray="2 3"/>` +
        tag_(m, fmt(Math.abs(d)), 7, 4)
      );
    })
    .join('');
};

// says once that a guide has done its work
function guidesTold() {
  if (T.k === 'select' && !drag && !GD) {
    const u = gdUsed(),
      n = [...u].filter(i => !TUK.has(i)).length;
    TUK = u;
    if (n && GM === 'auto' && !TOLD++ && gdAll().length)
      say(
        (n > 1 ? 'Used guides are' : 'The used guide is') + ' put away. Shift+G shows ' + (n > 1 ? 'them.' : 'it.')
      );
  }
}
function overGuides() {
  const l = gdVis(),
    full = T.k !== 'select';
  let h = '';
  l.forEach(g => {
    h += gdDraw(
      g,
      GB,
      g.id === GS || (g.id === GHOV && !full) ? 2 : 1,
      full || g.id === GS || g.id === GHOV ? '' : 'opacity=".65"'
    );
  });
  if (cellOn() && (CE || !touch)) {
    const r = CE ? CE.r : inWin(S(cur)) && cellNow(M_cur());
    if (r)
      h +=
        `<path d="${dOf(r, true, S, Z, r1)}" fill="${RED}" fill-opacity=".12" stroke="${RED}" stroke-width="2"/>` +
        tag_(S(CE ? CE.p : M_cur()), bbSay(r), 14, -12);
  }
  if (h) $('#over').insertAdjacentHTML('afterbegin', h);
  const g = GD && GD.mv && D.guides.find(g => g.id === GS);
  if (g && !GD.rot) $('#over').insertAdjacentHTML('beforeend', gdGaps(g, GD.q));
  const o = gsOn();
  if (o && GP) {
    const c = S(GP);
    $('#over').insertAdjacentHTML(
      'beforeend',
      gdGrips(o)
        .map(q => `<circle cx="${r1(q[0])}" cy="${r1(q[1])}" r="5" fill="${GB}" stroke="#fff" stroke-width="1.5"/>`)
        .join('') +
        `<rect x="${r1(c[0] - 4)}" y="${r1(c[1] - 4)}" width="8" height="8" fill="#fff" stroke="${GB}" stroke-width="1.5"/>` +
        (g && GD.rot ? tag_(S(GD.q), gdDeg(o.u) + '°', 14, -12) : '')
    );
  }
}

const bbSay = r => {
  const b = bbox(flat(r, true).map(AS.R)),
    A = Math.abs(areaR(r)) / 144;
  return (
    fmt(b[2] - b[0]) +
    ' x ' +
    fmt(b[3] - b[1]) +
    (Math.abs(((b[2] - b[0]) * (b[3] - b[1])) / 144 - A) > 1 ? ', ' + Math.round(A) + ' SF' : '')
  );
};

function ghostSvg() {
  if (cellOn()) {
    snapAt = null;
    GL = [];
    return '';
  }
  if (T.k !== 'guide') return ghostKnit();
  const x = guideAim();
  cur = [...x.p];
  const q = S(x.p);
  let h = '';
  if (T.base) h += gdDraw(T.base, RED, 1, 'stroke-dasharray="6 4"');
  if (x.k === 'off') {
    h += gdDraw(x.g, RED, 1.6);
    const e = S(V.add(x.p, V.n(x.g.u), -x.d));
    h +=
      `<path d="M${q.map(r1)}L${e.map(r1)}" stroke="${RED}" stroke-dasharray="2 3"/>` +
      tag_(q, Math.abs(x.d) < 0.01 ? 'on it' : fmt(Math.abs(x.d)));
  } else if (x.k === 'dir') {
    const v = AS.R(x.g.u),
      a = (((Math.round((Math.atan2(-v[1], v[0]) * 1800) / Math.PI) / 10) % 180) + 180) % 180;
    h += gdDraw(x.g, RED, 1.6) + tag_(q, +a.toFixed(1) + '°');
  } else if (x.k === 'edge') {
    h += gdDraw(x.g, RED, 1.6, 'opacity=".7"') + tag_(q, x.id ? 'guide' : 'edge');
  }
  return h;
}

function optsGuide() {
  if (T.k !== 'guide' || (onDetail() && !ds)) return;
  const b = $('#opts');
  b.append(
    ...(gdAll().length
      ? [B('Fill between', () => fillG()), B('Clear used', () => gdClear(true)), B('Clear all', () => gdClear(false))]
      : [])
  );
}

const fillG = () => {
  if (!gdAll().length) return say('No guides yet. G draws them.');
  shape('area', 'cell', 'paving', 'dother');
};

function done_() {
  if (T.k === 'guide' && (T.base || dr.length)) {
    T.base = null;
    dr = [];
    opts();
    over();
    return say(HINT.guide);
  }
  if (cellOn() || T.k === 'align') return setTool('select');
  return doneMain();
}

addEventListener(
  'keydown',
  e => {
    if (
      !$('#home').hidden ||
      /INPUT|SELECT|TEXTAREA/.test(e.target.tagName) ||
      $('#keys, #adds') ||
      e.ctrlKey ||
      e.metaKey ||
      e.altKey
    )
      return;
    const k = e.key.toLowerCase(),
      eat = () => {
        e.preventDefault();
        e.stopImmediatePropagation();
      };
    if (e.shiftKey && !buf && (k === 'w' || k === 'g')) {
      eat();
      return k === 'w' ? wireGo() : gdMode();
    }
    if (k === 'escape') {
      if (GS && T.k === 'select') {
        eat();
        GS = 0;
        panel();
        return over();
      }
      if (T.k === 'guide' && (T.base || dr.length)) {
        eat();
        T.base = null;
        dr = [];
        opts();
        over();
        return say(HINT.guide);
      }
    }
    if (k === 'delete' || k === 'backspace') {
      if (GS && T.k === 'select') {
        eat();
        return gdDel(GS);
      }
      if (T.k === 'guide') {
        eat();
        if (dr.length) {
          dr = [];
          return over();
        }
        const g = gdNear(RAW, gdAll(), 9);
        return g ? ((T.base = null), gdDel(g.id)) : say('Point at a guide to delete it.');
      }
    }
  },
  true
);
