// The tool in hand, and putting things into the project
// a plain number typed now is a size, not a name
const SZOK = () =>
    T.k === 'guide' ||
    T.k === 'two' ||
    !!edOn() ||
    T.k === 'addpt' ||
    (!dr.length && !!canSize() && ty(opt.type).kind === 'point'),
  isNum = v => {
    if (T.k === 'two' && /\d/.test(v)) return true;
    const m = /^[-\d.'"@<,x\s\/]+$/i.test(v) && /\d/.test(v);
    return (
      (m && (SZOK() || NUMT.includes(T.k) || dr.length > 0 || (T.k !== 'select' && /[,x]/i.test(v)))) ||
      (T.k === 'draw' && dr.length > 0 && /^r-?\s*[\d.]/i.test(v))
    );
  };
const NEEDS = ['ed', 'nt', 'ba'],
  NUMT = ['offset', 'fillet', 'array', 'rotate'];
let sayT = 0;
const phone = () => innerWidth <= 820;
const say = t => {
    const h = $('#hint');
    if (phone())
      t = t
        .replace(/ or type [^.]*(?=\.)/, '')
        .replace(/ A turns arcs on\./, '')
        .replace(/ Enter to finish\./, ' Finish when you’re done.')
        .replace(/Click/g, 'Tap')
        .replace(/click/g, 'tap');
    h.textContent = t;
    h.classList.toggle('on', !!t);
    seatHint();
    clearTimeout(sayT);
    if (T.k === 'select' && !bend) sayT = setTimeout(() => h.classList.remove('on'), t.length > 70 ? 5200 : 3200);
  },
  kindNow = () => {
    if (T.par) return 'area';
    const k = ty(opt.type).kind;
    return k === 'point' && opt.fill ? 'fill' : k;
  },
  pathy = () => ['path', 'curve', 'tilt', 'free', 'cell'].includes(opt.shape),
  shp = () => !pathy() && !rowNow() && ['area', 'line'].includes(kindNow()),
  rowNow = () => T.k === 'draw' && !T.par && ty(opt.type).kind === 'point' && opt.fill === 'row';
function nextBulge(c) {
  if (BOW != null && T.k === 'draw') return BOW;
  if (T.k === 'draw' && !T.par && ['curve', 'tilt'].includes(opt.shape)) return 0;
  if (T.r && dr.length && T.k === 'draw') {
    const d = dist(dr[dr.length - 1], c),
      R = Math.abs(T.r);
    return d > 1e-6 && d <= 2 * R ? Math.sign(T.r) * Math.tan(Math.asin(d / 2 / R) / 2) : 0;
  }
  if (!arcOn || T.k !== 'draw' || dr.length < 1) return 0;
  const n = dr.length,
    a = dr[n - 1];
  if (n < 2) return 0;
  const s = { a: xy(dr[n - 2]), b: xy(a), k: dr[n - 2][2] || 0 };
  return Math.tan(ang(tan(s, 1), V.sub(c, a)) / 2);
}
const put = o => {
    if (T.par && o.k === 'area') {
      const x = { id: D.next++, k: 'site', name: '', pts: o.pts },
        d_ = D.sites[0];
      if (D.sites.length === 1 && d_.dflt === JSON.stringify(d_.pts)) {
        x.id = d_.id;
        D.sites = [x];
      } else {
        x.name = 'Site ' + (D.sites.length + 1);
        if (D.sites.length === 1 && !d_.name) d_.name = 'Site 1';
        D.sites.push(x);
      }
      T = { k: 'select' };
      queueMicrotask(() => {
        sel = new Set([x.id]);
        opts();
        over();
        panel();
        say(D.sites.length > 1 ? 'Site added.' : 'Site boundary set.');
      });
      return x;
    }
    o = { id: D.next++, in: ph, ...o };
    if (o.type !== undefined) unmark(o);
    if (isG(o)) o.in = isShape(o) ? 1 : 0;
    if (ds) {
      o.only = ds;
      o.in = 1;
      delete o.set;
      delete o.out;
      if (o.k === 'area') o.key = 1 + Math.max(0, ...D.items.filter(x => x.only === ds && x.k === 'area').map(rank));
    } else if (o.type === undefined) {
      o.in = 1;
      if (!o.set) o.set = cs;
    }
    D.items.push(o);
    if (ds) grew5(o);
    if (o.type !== undefined) joinT(D.types.find(t => t.id === o.type));
    if (opt.trunk && o.k === 'point' && !o.in) o.trunk = opt.trunk;
    return o;
  },
  putF = f => {
    f = { id: D.next++, ...f };
    D.frames.push(f);
    return f;
  };
const HINT = {
  select: '',
  label: 'Pick an object, then the label location.',
  line: 'Pick points or type length. Press and drag to curve. Right-click to finish.',
  area: 'Pick corners, drag a box, or type 10x20. Backspace takes back a point.',
  box: 'Pick two corners, or type 10,20.',
  circle: 'Pick center, then radius.',
  curve: 'Pick points, or press and pull a handle. Right-click to finish.',
  tilt: 'Pick one side, then how deep.',
  free: 'Press and drag to draw by hand.',
  cell: 'Click a space between guides to fill it. Drag across several to make one shape.',
  axis: 'Click an edge that runs the way you want, or two points.',
  guide: 'Click an edge to go off it, or a point to start. To turn one, select it and drag a dot.',
  knit: '',
  split: 'Pick two points across the shape.',
  overlaps: 'Click what stays. Click again to switch.',
  match: 'Click what it should be the same as.',
  space: 'Click an empty space to fill it.',
  straight: 'Pick two points on a shape. The edge between them goes straight.',
  addpt: 'Click along an edge, or type a distance from its nearer end.',
  point: 'Pick location.',
  fill: 'Outline area to fill.',
  text: 'Pick text location.',
  dim: 'Pick start, end, then line position.',
  radius: 'Pick a curve, then text location.',
  view: 'Drag a box around the part to enlarge.',
  section: 'Pick start and end of cut.',
  relocate: 'Click where it goes.',
  offset: 'Pick side.',
  trim: 'Pick cutting edge, or Enter for all.',
  extend: 'Pick end to extend.',
  fillet: 'Pick corner.',
  move: 'Pick base point, then destination.',
  copy: 'Pick base point, then destination.',
  mirror: 'Pick mirror line.',
  array: 'Pick row direction.',
  fall: 'Pick high side, then low side.',
  measure: 'Pick two points.',
  pin: 'Pick field points.',
  align: 'Click a spot on the picture.',
  adjust: 'Drag to move it. Scroll to change the scale. Enter when done.',
  movepar: 'Pick base point, then destination.',
  rotate: ''
};
function setTool(k, ...a) {
  const p = NEWP;
  NEWP = '';
  if (k !== 'select') clearTable();
  if (k !== 'select' && offPage()) jump(ap);
  const x = takeTool(k, ...a);
  if (NEWT && (T.k !== 'draw' || opt.type !== NEWT)) unname();
  if (T.k === 'draw' && NEWT) NEWP = NEWT;
  else if (T.k === 'draw' && p === opt.type) NEWP = p;
  else if (k === 'select' && p && !sel.size && ty(p) && D.items.some(o => o.type === p)) {
    const q = rowsOut().find(q => q.id === p);
    if (q) pickRow(q, 1);
  }
  return x;
}
function takeTool(k, x = {}) {
  const was = T.k;
  if (REFV && !ON_PIC(k, x)) drawOn();
  if (k !== 'select') GS = 0;
  if (k === 'draw' && !fitsT(ty(opt.type))) {
    if (onDetail()) opt.type = opt.dt || 'dconc';
    else {
      const s = sheets().find(s => s.kind === 'detail' && !s.cover && !s.secs),
        f = s && D.frames.find(f => f.on === s.id && f.t === 'draw');
      if (!f) return say('Detail sheets only.');
      const t = opt.type;
      flip(s, f);
      opt.type = t;
    }
  }
  if (ds && !onDetail() && ['section', 'view', 'adjust'].includes(k)) goto(page());
  if (k === 'section' && onDetail()) return needPlan(k);
  if (onDetail() && !ds && !['select', ...ON_SEL].includes(k)) {
    const q = one(),
      l = drawingsOn(page()),
      f = q && isD(q) && q.on === ap ? q : l.length === 1 ? l[0] : null;
    if (f) goto(page(), f);
  }
  if (k === 'trim' && sel.size && !x.cut) {
    const c = picked().filter(o => !isF(o) && o.pts);
    if (c.length) x = { ...x, cut: new Set(c.map(o => o.id)) };
  }
  if (k === 'select' && T.k !== 'select' && BACK) {
    T = { k };
    dr = [];
    lk = null;
    return goBack();
  }
  T = { k, ...x };
  if (k !== 'select') printing = false;
  if (!['section', 'view'].includes(k)) toPg = 0;
  dr = [];
  arcOn = false;
  bend = false;
  lk = null;
  LV = LH = null;
  if (k === 'draw' && !x.par && !onDetail()) borrow(ty(opt.type));
  if (!['select', ...ON_SEL].includes(k)) sel.clear();
  if (k === 'select') {
    if (was !== 'select' && LENS.size && !sel.size) {
      const n = lent().pop();
      if (n) sel = new Set([n.id]);
    }
    say('');
    opts();
    render();
    return panel();
  }
  opts();
  render();
  panel();
  say(
    k === 'trim' && T.cut
      ? 'Pick parts to trim. Enter to finish.'
      : onDetail() && !ds && !['select', ...ON_SEL].includes(k)
        ? 'Pick a drawing.'
        : HINT[
            k === 'draw'
              ? ['area', 'line'].includes(kindNow()) && !T.par && opt.shape !== 'path'
                ? opt.shape
                : kindNow()
              : k
          ] || ''
  );
}
const ON_SEL = ['adjust', 'knit', 'split', 'addpt', 'offset', 'fillet', 'move', 'copy', 'mirror', 'array', 'rotate'];
// drawing something this page leaves out: lay that kind over it in gray while the tool is on
function borrow(t) {
  const p = pg(cs),
    c = t.plan;
  if (c === 'grade' && !showG(p)) {
    if (p.when !== 'after') return gradePage(t);
    if (!plans().some(q => showG(q) && q.when === 'after')) gradePage(t, true);
  }
  if (p.when !== 'after' || c === 'base' || p.focus.includes(c) || LENS.has(c)) return;
  setLens([c]);
}
const need = () => {
  const l = picked().filter(o => !isF(o) && o.k !== 'site');
  if (!l.length) say('Nothing selected.');
  return l;
};
function shiftItem(o, d) {
  const m = p => [p[0] + d[0], p[1] + d[1], ...p.slice(2)];
  if (o.pts) o.pts = o.pts.map(m);
  if (o.to) o.to = m(o.to);
  if (o.a && o.k === 'dim') {
    delete o.ra;
    delete o.rb;
    o.a = m(o.a);
    o.b = m(o.b);
  }
  if (o.x !== undefined) {
    o.x += d[0];
    o.y += d[1];
  }
  return o;
}
function mapItem(o, f, flip, turn = 0) {
  if (o.fa != null) {
    const a = f([0, 0]),
      b = f(dirOf(o.fa).map(v => v * 1000)),
      v = V.sub(b, a);
    o.fa = r2(((Math.atan2(v[1], v[0]) * 180) / Math.PI + 360) % 360);
  }
  if (flip && o.jt > 1) o.jt = r2(180 - o.jt);
  if (o.pts)
    o.pts = o.pts.map(p => [...f(p), ...(p[2] || p.length > 3 ? [(flip ? -p[2] : p[2]) || 0] : []), ...p.slice(3)]);
  if (o.to) o.to = f(o.to);
  if (o.a) {
    o.a = f(o.a);
    o.b = f(o.b);
    if (flip) {
      o.off = -o.off;
      if (o.nt) o.nt = [o.nt[0], -o.nt[1]];
    }
  }
  if (o.x !== undefined) {
    [o.x, o.y] = f([o.x, o.y]);
    if (o.k === 'point' && flip && (D.blocks || {})[o.type]) {
      const v = V.sub(f([0, 1]), f([0, 0])),
        a = (Math.atan2(-v[0], v[1]) * 180) / Math.PI;
      o.rot = r2((a - (o.rot || 0)) % 360);
      o.fl = o.fl ? 0 : 1;
    } else if (o.k === 'point') o.rot = ((flip ? -(o.rot || 0) : o.rot || 0) + turn) % 360;
  }
  return o;
}
const dupe = o => {
  const c = { ...clone(o), id: D.next++ };
  delete c.grp;
  delete c.from;
  delete c.ra;
  delete c.rb;
  delete c.say;
  delete c.ks;
  if (c.type !== undefined) {
    c.in = ph;
    delete c.out;
  }
  return put(c);
};
