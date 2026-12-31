// What a click does with each tool, and finishing a shape
let RAWL = 0;
const HLK = (s, o) => D.hl && (RAWL || !!D.labs[s + ':' + o.id]),
  tb_ = o => (o.x !== undefined ? [o.x, o.y] : mean(o));

let refs = [],
  toPg = 0;
function addDetail(f, sec_) {
  let s = byId(toPg);
  if (!s || s.kind !== 'detail')
    s = sec_
      ? sheets()
          .filter(s => s.secs)
          .pop()
      : sheets().find(s => s.kind === 'detail' && !s.cover && !s.secs);
  toPg = 0;
  let q;
  const mk = () => (sec_ ? secPage() : putF({ t: 'sheet', ...pageFrom(), x: 0, y: 0 }));
  commit(() => {
    if (!s) s = mk();
    q = putF({ ...f, on: s.id });
    memo = new Map();
    if (!place(q) && sec_ && D.frames.some(o => o !== q && o.on === s.id)) {
      s = mk();
      q.on = s.id;
      memo = new Map();
      place(q);
    }
  });
  const from = BACK;
  BACK = 0;
  T = { k: 'select' };
  if (!sec_ || from || onDetail()) flip(s);
  sel = new Set([q.id]);
  opts();
  over();
  panel();
}
// pull the line straight up or down for a level dimension, straight out to the side for an upright one, or keep it close to follow the slope
const axFor = (a, b, c) => {
  const [A, B_, C] = [a, b, c].map(AX.R),
    dx = Math.abs(B_[0] - A[0]),
    dy = Math.abs(B_[1] - A[1]),
    td = r2((-AX.t * 180) / Math.PI),
    x0 = Math.min(A[0], B_[0]),
    x1 = Math.max(A[0], B_[0]),
    y0 = Math.min(A[1], B_[1]),
    y1 = Math.max(A[1], B_[1]),
    h = td || 'h',
    v = td ? td + 90 : 'v';
  if (dy < dx * 0.12) return h;
  if (dx < dy * 0.12) return v;
  const ox = Math.max(x0 - C[0], C[0] - x1),
    oy = Math.max(y0 - C[1], C[1] - y1),
    e = 1e-6;
  return oy > e && oy > ox ? h : ox > e && ox > oy ? v : null;
};
const dimNow = c => {
  if (T.k !== 'dim') return null;
  if (T.chain && dr.length === 1) {
    const a = xy(dr[0]);
    if (dist(a, c) < 1) return null;
    const [, n] = dimAxis(T.chain.ax, a, c);
    return { k: 'dim', a, b: c, ax: T.chain.ax, off: V.dot(V.sub(T.chain.p, a), n) };
  }
  if (dr.length !== 2) return null;
  const [a, b] = dr.map(xy),
    ax = axFor(a, b, c),
    [, n] = dimAxis(ax, a, b);
  return { k: 'dim', a, b, ...(ax != null ? { ax } : {}), off: V.dot(V.sub(c, a), n) };
};
// a tool does its job once and hands back what it made, or keeps going. Each kind of tool remembers which
const LOOPS = { shape: false, plant: true, dim: true, label: true, note: false, copy: true };
try {
  Object.assign(LOOPS, JSON.parse(localStorage.getItem('repeat') || '{}'));
} catch (e) {}
const loopOf = () =>
    T.par
      ? ''
      : T.k === 'draw'
        ? ty(opt.type).kind === 'point'
          ? 'plant'
          : 'shape'
        : { space: 'shape', dim: 'dim', radius: 'dim', label: 'label', text: 'note', copy: 'copy' }[T.k] || '',
  setLoop = on => {
    LOOPS[loopOf()] = on;
    try {
      localStorage.setItem('repeat', JSON.stringify(LOOPS));
    } catch (e) {}
    opts();
  },
  loopBtn = () => {
    const on = LOOPS[loopOf()],
      b = B(
        'Repeat',
        () => setLoop(!on),
        on,
        on
          ? 'On: keeps going until Esc. Key: L, once you have started'
          : 'Off: does it once. Key: L, once you have started'
      );
    b.ariaPressed = on;
    return b;
  };
const over1 = n => {
  const k = loopOf(),
    drew = ['draw', 'space'].includes(T.k);
  if (!k || edits <= n || (dr.length && !T.chain) || (drew && !D.items.some(o => o.type === opt.type))) return;
  const first = drew && opt.type === NEWT;
  if (first) NEWT = '';
  if (LOOPS[k]) {
    if (k === 'plant') JUST = { id: D.items[D.items.length - 1].id, n: edits };
    if (first) opts();
    if (k === 'plant' && blank_(D.items[D.items.length - 1])) return say('Type its name, or pick the next location.');
    return first && k === 'plant' ? say('Pick next location. Enter to finish.') : undefined;
  }
  const o = drew && D.items[D.items.length - 1];
  T.chain = null;
  dr = [];
  setTool('select');
  if (!o || isG(o) || !byId(o.id)) return;
  sel = new Set([o.id]);
  opts();
  over();
  panel();
};
function click(p) {
  const n = edits,
    sg = T.seg;
  const was = dr.length;
  click_(p);
  // what comes next, once it has begun
  if (T.k === 'draw' && !was && dr.length === 1 && !rowNow())
    say(
      opt.shape === 'box'
        ? 'Pick the other corner, or type 10x20.'
        : opt.shape === 'circle'
          ? 'Pick the radius, or type it.'
          : ['path', 'curve'].includes(opt.shape)
            ? 'Next point, or type a length. A for arcs. Backspace takes one back. Enter to finish.'
            : HINT[opt.shape] || ''
    );
  if (sg && T.seg && dr.length === 2) finish(false);
  over1(n);
}
function click_(p) {
  const k = T.k;
  T.dir = null;
  if (onDetail() && !ds) return say('Pick a drawing.');
  if (k === 'label') return labClick(p);
  if (k === 'text') {
    if (!opt.arrow || opt.cloud) return writeNote(p);
    if (!dr.length) {
      dr = [p];
      over();
      return say('Pick text location.');
    }
    return writeNote(p, dr[0]);
  }
  if (k === 'relocate') return relocate(xy(p));
  if (k === 'align') return matchPt(p);
  if (k === 'two') return twoPt(p);
  if (k === 'pin') {
    const f = D.field;
    return commit(() => {
      f.pts.push({ id: Math.max(0, ...f.pts.map(q => q.id)) + 1, 0: p[0], 1: p[1] });
      plan2(f);
      f.adj = null;
    });
  }
  if (k === 'fall') return drainClick(p);
  if (k === 'axis') return axisClick(p);
  if (k === 'addon') return addonClick(p);
  if (k === 'offset') return doOffset(p);
  if (k === 'rotate') {
    if (T.level) return levelTo(p);
    if (dr.length && dist(p, dr[0]) < 1e-6) return;
    if (dr.length < 2) {
      dr.push([...p]);
      over();
      return say(dr.length < 2 ? 'Pick reference point, or type angle.' : 'Pick angle, or type it.');
    }
    const [c, a] = dr.map(xy),
      g = turnBy(c, a, xy(p));
    dr = [];
    return spinAll(g, c);
  }
  if (k === 'trim') return trimClick(p);
  if (k === 'knit') return knitClick(p);
  if (k === 'guide') return guideClick(p);
  if (k === 'addpt') return ptClick(p);
  if (k === 'overlaps') return cutClick(p);
  if (k === 'match') return matchClick(p);
  if (k === 'space') return fillClick(p);
  if (k === 'straight') return straightClick(p);
  if (k === 'extend') {
    const c = nearestPath(p, o => o.k === 'line' && !o.closed);
    if (!c || c.n.d > 30 / Z) return say('Pick the end of an open line.');
    const r = extendAt(c.o, p);
    if (!r) return say('No edge to extend to.');
    return commit(() => (c.o.pts = r));
  }
  if (k === 'fillet') {
    const b = cornerAt(p);
    if (!b) return say('Pick a corner.');
    const r = filletAt(b.o.pts, closed(b.o), b.i, T.d);
    if (!r) return say('Radius too large: ' + fmt(T.d) + ' radius.');
    return commit(() => {
      b.o.pts = r;
      untie(b.o.id, b.i);
    });
  }
  if (k === 'array') {
    const l = need();
    if (!l.length) return setTool('select');
    const u = arrayDir(l, p);
    commit(() => {
      const ids = [...sel];
      for (let i = 1; i < T.n; i++)
        l.forEach(o =>
          ids.push(
            shiftItem(
              dupe(o),
              u.map(x => x * T.d * i)
            ).id
          )
        );
      sel = new Set(ids);
    });
    return setTool('select');
  }
  const s = k === 'draw' ? kindNow() : k;
  if (s === 'point') {
    let q;
    commit(() => (q = put({ k: 'point', type: opt.type, x: p[0], y: p[1], ...SZ() })));
    if (isG(q)) askH(q);
    return;
  }
  if (
    ['line', 'area', 'fill'].includes(s) &&
    !rowNow() &&
    !shp() &&
    dr.length > 2 &&
    dist(p, dr[0]) < (T.ex ? 0.02 : 9 / Z)
  ) {
    const b = nextBulge(dr[0]);
    if (b) dr[dr.length - 1] = [...xy(dr[dr.length - 1]), b];
    return finish(true);
  }
  if (k === 'radius') {
    if (!dr.length) {
      const c = base()
        .filter(o => o.pts)
        .flatMap(o =>
          segs(o.pts, closed(o))
            .filter(x => x.k)
            .map(x => {
              const t = Math.max(0, Math.min(1, param(x, p)));
              return { o, x, t, d: dist(at(x, t), p) };
            })
        )
        .sort((a, b) => a.d - b.d)[0];
      if (!c || c.d > 26 / Z) return say('Pick a curve.');
      T.ref = { id: c.o.id, k: 'e', i: c.x.i, t: c.t };
      dr = [at(c.x, c.t)];
      over();
      return say('Pick text location.');
    }
    const a = xy(dr[0]),
      ra = T.ref;
    dr = [];
    commit(() => put({ k: 'dim', rad: 1, set: cs, a, b: a, ra, to: xy(p), off: 0 }));
    return say('Pick next curve.');
  }
  if (k === 'dim' && T.chain && dr.length === 1) {
    const a = xy(dr[0]),
      b = xy(p),
      ra = refs[0],
      rb = snapRef;
    if (dist(a, b) < 1e-6) return;
    const c = T.chain,
      [, n] = dimAxis(c.ax, a, b);
    dr = [b];
    refs = [rb];
    return commit(() =>
      put({
        k: 'dim',
        set: cs,
        a,
        b,
        ...(ra ? { ra } : {}),
        ...(rb ? { rb } : {}),
        ax: c.ax,
        off: V.dot(V.sub(c.p, a), n)
      })
    );
  }
  if (dr.length && dist(p, dr[dr.length - 1]) < 1e-6) return;
  if (
    k === 'draw' &&
    !T.par &&
    opt.shape === 'tilt' &&
    !rowNow() &&
    ['line', 'area'].includes(s) &&
    dr.length === 2
  ) {
    const q = tiltBox(dr[0], dr[1], p);
    if (dist(q[1], q[2]) < (ds ? 0.2 : 1)) return;
    dr = [];
    return commit(() => put({ k: s, type: opt.type, ...(s === 'line' ? { ...SZ(), closed: true } : {}), pts: q }));
  }
  const tb = traceNow(p);
  if (tb) {
    dr = [];
    arcOn = false;
    commit(() => put({ k: 'area', type: opt.type, pts: tb.pts }));
    opts();
    return over();
  }
  const b = nextBulge(p);
  if (b) dr[dr.length - 1] = [...xy(dr[dr.length - 1]), b];
  T.r = 0;
  dr.push([...p]);
  if (PULL) dr[dr.length - 1].h = PULL.h;
  if (k === 'dim') {
    if (dr.length === 1) refs = [];
    refs.push(snapRef);
  }
  if (dr.length === 2) {
    const [a, c] = dr;
    if (shp() && T.k === 'draw' && opt.shape === 'box') {
      dr = [];

      const z = psize(a, c);
      if (Math.min(...z) < (ds ? 0.2 : 1)) return over();
      return commit(() => put({ k: s, type: opt.type, pts: pbox(a, c), ...(s === 'line' ? { closed: true } : {}) }));
    }
    if (shp() && T.k === 'draw' && opt.shape === 'circle') {
      dr = [];
      return commit(() =>
        put({ k: s, type: opt.type, pts: circlePts(a, dist(a, c)), ...(s === 'line' ? { closed: true } : {}) })
      );
    }
    if (s === 'view') {
      dr = [];
      const q = bbox([AS.R(a), AS.R(c)]);
      if (q[2] - q[0] < 12 || q[3] - q[1] < 12) return over();
      if (toPg === 'new') return enlargeOwn(q);
      if (!toPg && !onDetail()) return addInset(q);
      const w = paperOf()[0] - 1.2,
        h = paperOf()[1] - TBH - 1.6,
        z = (SCALES.find(x => (q[2] - q[0]) / x[1] <= Math.min(w, 5) && (q[3] - q[1]) / x[1] <= Math.min(h, 5)) ||
          SCALES[SCALES.length - 1])[1];
      addDetail({
        t: 'view',
        src: q,
        scale: z,
        title: 'Enlargement',
        set: cs,
        color: false,
        hide: '',
        turn: layOf(page()).turn
      });
      return say('Enlargement added.');
    }
    if (s === 'section') {
      dr = [];
      if (dist(a, c) < 24) return over();
      return addSection(a, c, cs);
    }
    if (s === 'movepar') {
      dr = [];
      const x = byId(T.id),
        d = V.sub(c, a);
      parMap(x, p => V.add(xy(p), d), 0);
      setTool('select');
      sel = new Set([x.id]);
      over();
      return panel();
    }
    if (s === 'move' || s === 'copy') {
      const d = V.sub(c, a);
      dr = [];
      shiftBy(d, s === 'copy');
      // the same base point again, so each click sets down another
      if (T.k === 'copy') dr = [a];
      return over();
    }
    if (s === 'mirror') {
      dr = [];
      const f = flipOver(a, c),
        l = need();
      if (l.length) commit(() => (sel = new Set(l.map(o => mapItem(dupe(o), f, true).id))));
      return setTool('select');
    }
    if (s === 'split') {
      dr = [];
      return splitGo(xy(a), xy(c));
    }
    if (s === 'measure') {
      say(fmt(dist(a, c)) + ' apart.');
      dr = [xy(c)];
      return over();
    }
  }
  if (dr.length === 3 && s === 'dim') {
    const [a, b, c] = dr.map(xy),
      [ra, rb] = refs,
      ax = axFor(a, b, c),
      [u, n] = dimAxis(ax, a, b),
      off_ = V.dot(V.sub(c, a), n);
    T.chain = { ax: ax ?? r2((Math.atan2(u[1], u[0]) * 180) / Math.PI), p: V.add(a, n, off_) };
    dr = [b];
    refs = [rb];
    if (Math.abs(V.dot(V.sub(b, a), u)) < 0.05) {
      T.chain = null;
      dr = [];
      return over();
    }
    say('Pick next point, or Enter.');
    return commit(() =>
      put({
        k: 'dim',
        set: cs,
        a,
        b,
        ...(ra ? { ra } : {}),
        ...(rb ? { rb } : {}),
        ...(ax != null ? { ax } : {}),
        off: off_
      })
    );
  }
  opts();
  over();
}
// change where this page looks; every page sharing the layout follows
// part of the plan on a sheet of its own
function enlargeOwn(q) {
  let f;
  commit(() => {
    const s = ownSheet();
    f = putF({
      t: 'view',
      on: s.id,
      src: q.map(r2),
      scale: 48,
      title: 'Enlarged plan',
      set: cs,
      hide: '',
      turn: layOf(page()).turn
    });
    fillSheet(f);
  });
  toPg = BACK = 0;
  T = { k: 'select' };
  seeDrawing(f);
  say('Added at ' + scaleName(f.scale) + '.');
}
// go to the sheet a drawing is on, with it selected
function seeDrawing(f) {
  flip(byId(f.on));
  sel = new Set([f.id]);
  opts();
  over();
  panel();
}
function setLay(fn) {
  const n = mates(page()).length;
  commit(() => fn(layOf(page())));
  if (n) say('Updated on ' + (n + 1) + ' linked sheets.');
}
function shiftBy(d, copy) {
  const l = copy ? need() : picked().filter(o => o.k !== 'site');
  if (!l.length) return setTool('select');
  const again = copy && T.k === 'copy' && LOOPS.copy;
  commit(() => {
    if (copy) {
      const c = l.map(o => shiftItem(dupe(o), d).id);
      if (!again) sel = new Set(c);
    } else
      link5(
        'move',
        l.map(o => o.id),
        0,
        () => {
          const q = carry(l);
          q.forEach(o => shiftItem(o, d));
          unmove(q);
        }
      );
  });
  if (again) say('Copied. Click for another, or Esc.');
  else setTool('select');
}
function finish(close) {
  const n = edits;
  finish_(close);
  const q = edits > n && D.items[D.items.length - 1];
  if (q && isG(q) && ty(q.type).look === 'contour') askH(q);
  over1(n);
}
// type a height right where it was measured
function askH(o) {
  const con = o.k === 'line',
    c = con ? o.pts[o.pts.length >> 1] : [o.x, o.y],
    G_ = AS.out(c),
    prev = D.items.filter(x => x !== o && x.type === o.type && x.el != null).pop(),
    v = o.el != null ? fmtE(o.el) : '';
  editAt(
    [G_[0] + 8 / Z, G_[1] - 14 / Z, G_[0] + 8 / Z, G_[1]],
    v,
    t => {
      t = t.trim();
      const h = t ? readH(t) : null;
      const z = h && (h.el ?? (prev ? null : h.rise));
      if (t && !isFinite(z ?? NaN)) return say('Type a height, like 100.5.');
      commit(() => {
        const x = byId(o.id);
        if (!x) return;
        if (z == null) delete x.el;
        else x.el = z;
      });
    },
    { w: 86, name: 'Height', say: con ? 'Contour height' : 'Measured height' }
  );
}
// ground has no corners: outlines and contours are smoothed as you finish them
const tiltBox = (a, b, c) => {
  const n = V.n(V.unit(V.sub(b, a))),
    d = V.dot(V.sub(c, a), n),
    g = fine(),
    h = snapAt && snapAt !== 'in line' ? d : Math.round(d / g) * g;
  return [xy(a), xy(b), V.add(b, n, h), V.add(a, n, h)];
};
const soften = (p, c) =>
  opt.shape === 'curve' && !T.par && T.k === 'draw'
    ? p.length > 2 || p.some(q => q.h)
      ? curveVia(p, c)
      : p
    : ty(opt.type).plan === 'grade' && opt.type !== 'level' && p.length > 2 && !p.some(q => q[2])
      ? smoothPath(p, c)
      : p;
function finish_(close) {
  const s = kindNow(),
    p = dr;
  dr = [];
  T.dir = null;
  if (T.chain) {
    T.chain = null;
    refs = [];
    say('Pick next start point.');
  }
  if (T.k === 'draw') {
    if (s === 'line' && p.length > 1)
      commit(() =>
        put({
          k: 'line',
          type: opt.type,
          ...SZ(),
          pts:
            (opt.al &&
              ty(opt.type).width_ft &&
              offsetPath(p, close, opt.al * (opt.w || ty(opt.type).width_ft) * 6)) ||
            soften(p, close),
          ...(close ? { closed: true } : {})
        })
      );
    else if (rowNow() && p.length > 1)
      commit(() => put({ k: 'fill', row: 1, type: opt.type, pts: p, ...(close ? { closed: true } : {}) }));
    else if (
      (s === 'area' || s === 'fill') &&
      !rowNow() &&
      (p.length > 2 || (p.length === 2 && p.some(q => q[2] || q.h)))
    )
      commit(() => put({ k: s, type: opt.type, pts: soften(p, true) }));
  }
  arcOn = false;
  opts();
  over();
}
