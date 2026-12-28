// The project, D, and everything the app remembers while it is open. Every change goes through commit()
// fill in what needs the drawing in place, and bring older projects forward
function ready() {
  memo = new Map();
  D.blocks = D.blocks || {};
  {
    const u = usedT();
    D.types.forEach(t => {
      if (u.has(t.id) && t.project !== 'yes') joinT(t);
    });
  }
  memo = new Map();
  treeFix();
  memo = new Map();
  D.items.forEach(o => {
    if (typeof o.set === 'string' && /^\d+$/.test(o.set)) o.set = +o.set;
  });
  D.cols = D.cols || [];
  D.types.forEach(t => {
    if (t.botanical === undefined) {
      const p = SPEC0[t.id] || [];
      ['botanical', 'size', 'root', 'notes'].forEach((k, i) => (t[k] = t[k] ?? p[i] ?? ''));
    }
  });
  if (D.site) {
    D.sites = [D.site];
    delete D.site;
  }
  if (!(D.v >= 11)) {
    const N = Object.fromEntries(defTypes().map(t => [t.id, t]));
    D.types.forEach(t => {
      delete t.color;
      if (!t.fill) t.fill = FILL[t.id] || 'none';
      if (t.id === 'wall' && !t.width_ft)
        Object.assign(t, { width_ft: 4 / 3, weight: 'medium', height_ft: t.height_ft === 2 ? 1.667 : t.height_ft });
      if (t.id === 'fence' && !t.spacing_ft) Object.assign(t, { spacing_ft: 8, weight: 'light' });
    });
    ['curb', 'bollard', 'footprint'].forEach(k => {
      if (!D.types.some(t => t.id === k))
        D.types.splice(D.types.findIndex(t => t.id === (k === 'curb' ? 'wall' : 'bench')) + 1, 0, N[k]);
    });
    D.v = 11;
  }
  if (!D.lays) {
    D.lays = [];
    const l = { id: D.next++, c: [0, 0], scale: 240, turn: 0, auto: true };
    D.lays.push(l);
    D.frames = D.frames.filter(f => f.key !== 'view');
    D.frames.forEach(f => {
      if (f.t === 'sheet' && f.kind === 'plan') f.lay = l.id;
      if (f.t === 'detail') {
        f.t = 'draw';
        f.about = f.key;
        f.title = f.key === '*tree' ? 'Tree planting' : (D.types.find(t => t.id === f.key) || {}).name || f.key;
        f.scale = 24;
      }
      if (f.t !== 'sheet') delete f.fixed;
      if (PF.includes(f.t)) delete f.px;
    });
    Object.keys(D.labs).forEach(k => {
      if (!D.labs[k].off) delete D.labs[k];
    });
  }
  [...defTypes().filter(t => t.plan === 'detail'), ...GT].forEach(t => {
    if (!D.types.some(x => x.id === t.id)) D.types.push({ ...t });
  });
  if (D.fresh) {
    delete D.fresh;
    D.lays.forEach(l => {
      if (l.square) {
        delete l.square;
        cover(l, l.par);
      }
    });
  }
  toColumn();
  arrange();
  sheets()
    .filter(s => s.kind === 'detail')
    .forEach(s => {
      D.frames.filter(f => f.on === s.id && isD(f) && f.px === undefined).forEach(place);
    });
  memo = new Map();
  arrange();
}
// what the app remembers while it is open
let D = sample(), // the project: everything that is saved
  IMG = {}, // pictures by file name
  ph = 1, // 0 for existing conditions and demolition, 1 for the finished job
  cs = 0, // id of the plan being drawn on
  ap = 0, // id of the sheet on screen
  ds = null, // id of the drawing being worked in, when not the sheet itself
  lk = null, // key of the selected label
  snapRef = null, // the edge the pointer has caught
  sel = new Set(), // ids of what is selected
  T = { k: 'select' }, // the tool in hand, by k
  dr = [], // points placed so far
  cur = [0, 0], // the pointer, in inches on the ground
  snapAt = null, // what the pointer has caught, in words
  arcOn = false, // the next edge is an arc
  ortho = false, // lines only go square
  shift = false, // Shift is down
  free_ = false, // Ctrl or Cmd is down: no rounding or snapping
  noSnap = false, // snapping is off
  bend = false, // midpoints bend edges
  printing = false, // the Print card is open
  undo = [], // earlier versions of D, as text
  redo = [], // versions undone
  Z = 0.3, // zoom: screen pixels to an inch
  off = [0, 0], // where the ground's 0,0 falls on screen
  last = '', // the last command, for Enter to repeat
  touch = false, // the last press was a finger
  seeOrig = false; // show the photo as it came, before fitting
// what the next thing drawn will be
let opt = { type: 'paving', shape: 'path', fill: false, note: '', size: 'Note', arrow: false };
const ty = id =>
  D.types.find(t => t.id === id) || {
    id,
    name: id || 'Unknown',
    plan: 'base',
    group: 'Other',
    kind: 'line',
    look: 'sketch',
    weight: 'light',
    order: 0,
    fill: 'none',
    layers: '',
    width_ft: 3,
    height_ft: 1,
    spacing_ft: 3,
    mulch_ring_ft: 0,
    clear_in: 0,
    unit_cost: 0,
    base_past_edge_in: 0
  };
const isF = o => !!o.t,
  byId = id => D.sites.find(o => o.id === id) || D.items.find(o => o.id === id) || D.frames.find(o => o.id === id),
  // on a picture's own page only the site outline can be picked
  picked = () => [...sel].map(byId).filter(o => o && !held_(o) && (!REFV || o.k === 'site')),
  closed = o => (o.k !== 'line' && !o.row) || !!o.closed;
const real = (p = ph) => items().filter(o => !o.only && o.in <= p && (o.out == null || o.out > p)),
  here = () =>
    ds
      ? [...D.items.filter(o => o.only === ds), ...insDims(byId(ds))]
      : onDetail()
        ? []
        : inPar(scope(page()), () => real()),
  base = () =>
    ds
      ? [...here(), ...(byId(ds).t === 'view' ? [...D.sites, ...real()] : [])]
      : onDetail()
        ? []
        : [...inPar(scope(page()), sites), ...here()],
  isPlant = o => o.type !== undefined && PLANTS.includes(ty(o.type).look);
const plans = () => D.frames.filter(f => f.t === 'sheet' && f.kind === 'plan'),
  pg = i => {
    const p = plans();
    return p.find(f => f.id === i) || p.find(f => f.when === 'after') || p[0];
  },
  phOf = i => (pg(i).when === 'after' ? 1 : 0),
  inSite = () => !!REFV && !!D.field;
cs = ap = pg(0).id;
let REFV = '', // key of the photo whose own page is open
  NEWR = null, // a photo being added
  PASTE_ = 0, // waiting to see if a paste brings a picture
  SCRN = false; // drawing for the screen, not for paper
const unders = () => [D.field, ...(D.more || [])].filter(Boolean),
  refKey = f => f.key || 'aerial',
  refName = f => f.name || 'Aerial',
  airOf = (s, f) => (s.und || {})[refKey(f)] ?? (refKey(f) === 'aerial' ? s.air || '' : ''),
  setAir = (s, f, v) => {
    s.und = { ...s.und, [refKey(f)]: v };
    if (refKey(f) === 'aerial') s.air = v;
  };
let memo = new Map(), // answers worked out since the last change, see cached()
  PAR = null; // the detail being worked out, or null for the site
const HID = new Map(), // labels left off, by key
  LASTL = new Map(); // where each label last sat, so a drag does not shuffle them
const cached = (k, f) => {
  k = (PAR ?? '*') + '|' + k;
  if (!memo.has(k)) memo.set(k, f());
  return memo.get(k);
};
// a project can hold several parcels. Looking through one of them limits the drawing, the labels and the counts to it.
const inPar = (id, fn) => {
    const p = PAR;
    PAR = id ?? null;
    try {
      return fn();
    } finally {
      PAR = p;
    }
  },
  sites = () => {
    const l = PAR === null ? D.sites : D.sites.filter(s => s.id === PAR);
    return l.length ? l : D.sites;
  },
  siteP = () =>
    cached('siteP', () =>
      op(
        'ctUnion',
        sites().map(s => toC(flat(s.pts, true))),
        []
      )
    ),
  siteB = (R = xy) => bbox(sites().flatMap(s => flat(s.pts, true).map(R))),
  scope = p => (p && p.kind === 'plan' ? (layOf(p).par ?? null) : null);
const parOf = o =>
  D.sites.length < 2
    ? D.sites[0].id
    : inPar(null, () =>
        cached('po' + o.id, () => {
          const q = o.pts ? flat(o.pts, closed(o)) : [o.k === 'dim' ? o.a : [o.x, o.y]],
            v = D.sites.map(s => {
              const l = flat(s.pts, true);
              return [s.id, q.filter(p => inside(p, l)).length, near(s.pts, q[0], true).d];
            });
          return v.sort((a, b) => b[1] - a[1] || a[2] - b[2])[0][0];
        })
      );
const inS = o =>
    PAR === null ||
    (o.k === 'area'
      ? cached('in' + o.id, () => op('ctIntersection', [toC(flat(o.pts, true))], siteP()).length > 0)
      : parOf(o) === PAR),
  items = () => D.items.filter(inS);
// Tools have one or two letters. Every material has three, from its name, and never starts with a tool's pair.
const toolOf = x => CM.find(c => c.a && (c.a === x || (c.a.length > 1 && (x.startsWith(c.a) || c.a.startsWith(x))))),
  codeT = t => '';
function autoCode(t, used) {
  const ok = x => x && x.length === 3 && !used.has(x) && !toolOf(x),
    W = s =>
      String(s || '')
        .toLowerCase()
        .replace(/['’]/g, '')
        .replace(/[^a-z ]/g, ' ')
        .split(/\s+/)
        .filter(x => x.length > 1),
    sk = w => w[0] + w.slice(1).replace(/[aeiou]/g, ''),
    ws = W(t.name.split(/,| or | for /)[0]),
    f = ws[0] || 'xxx',
    l = ws[ws.length - 1] || f,
    c = [];
  if (PLANTS.includes(t.look)) {
    const k = t.id.toLowerCase().replace(/[^a-z]/g, ''),
      [g, s] = W(t.botanical);
    if (k.length === 3) c.push(k);
    if (g && s) c.push(k.length === 2 ? k + s[1] : '', g[0] + s.slice(0, 2), g.slice(0, 2) + s[0], g.slice(0, 3));
    if (k.length === 2) c.push(k + l[0]);
  }
  c.push(f.slice(0, 3));
  if (ws.length > 1) c.push(f[0] + ws[1].slice(0, 2), f.slice(0, 2) + ws[1][0]);
  if (ws.length > 2)
    c.push(
      ws
        .slice(0, 3)
        .map(x => x[0])
        .join('')
    );
  c.push(sk(f).slice(0, 3), l.slice(0, 3), sk(l).slice(0, 3));
  const hit = c.find(ok);
  if (hit) return hit;
  const p = f + l + 'abcdefghijklmnopqrstuvwxyz';
  for (const a of p) for (const b of p) for (const d of p) if (ok(a + b + d)) return a + b + d;
  return '';
}
// the library is everything you've ever set up; a project uses some of it. Drawing with a material brings it in.
const usedT = () =>
    cached(
      'usedT',
      () =>
        new Set([
          D.base,
          ...D.items.map(o => o.type),
          ...Object.values(D.blocks || {}).flatMap(b => [...(b.top || []), ...(b.side || [])].map(o => o.type))
        ])
    ),
  inProj = t => t.project === 'yes' || usedT().has(t.id),
  fitsT = t =>
    onDetail() || ds ? t.plan === 'detail' || !!((D.blocks || {})[t.id] || {}).side : t.plan !== 'detail',
  joinT = t => {
    if (t && t.project !== 'yes') t.project = 'yes';
    if (t) t.regular = 'yes';
  };
// a plant also answers to the key on the drawing
const byKey = v => D.types.find(t => PLANTS.includes(t.look) && t.id.toLowerCase() === v),
  byCode = v => (v ? byKey(v) : undefined);
const SH = new Map();
function drawT(t) {
  LU[(t.plan === 'detail') + (t.kind === 'area' ? 'area' : t.width_ft ? 'wall' : 'line')] = t.id;
  const away = onDetail() && !fitsT(t);
  if (away) lend(pg(cs));
  opt.type = t.id;
  opt.shape = SH.get(t.id) || (onDetail() && t.kind === 'area' ? 'box' : 'path');
  opt.fill = false;
  setTool('draw');
  if (away) say('Active sheet: ' + page().title + '.');
}
// counts every change. The undo list can't stand in for it: that one stops growing when it is full
let edits = 0;
// the drawing as it was goes on the undo list
function undoStep(before) {
  undo.push(before);
  if (undo.length > 60) undo.shift();
  redo = [];
  edits++;
}
// Every change goes through here. One that fails halfway is put back whole, and one that changes nothing leaves no undo step
// make a change: undo, redrawing and saving follow. If fn fails, nothing changes
function commit(fn) {
  const before = JSON.stringify(D);
  try {
    fn();
    inStep();
  } catch (e) {
    D = JSON.parse(before);
    changed();
    say('That didn’t work, so nothing was changed.');
    throw e;
  }
  if (JSON.stringify(D) !== before) undoStep(before);
  show();
}
function changed() {
  inStep();
  show();
}
// brings the rest of the project in step with a change
function inStep() {
  memo = new Map();
  treeFix();
  memo = new Map();
  hold(() => {
    if (!byId(ap)) ap = cs;
    cs = pg(byId(ap) && byId(ap).kind === 'plan' ? ap : cs).id;
    if (!byId(ap)) ap = cs;
    ph = phOf(cs);
    sel = new Set([...sel].filter(i => byId(i) && !held_(byId(i))));
    tidy();
  });
  memo = new Map();
}
function show() {
  strip();
  render();
  panel();
  save();
}
function hist(a, b) {
  if (!a.length) return;
  b.push(JSON.stringify(D));
  D = JSON.parse(a.pop());
  edits++;
  dr = [];
  changed();
  opts();
  under_();
}
const wide = o => o.w ?? ty(o.type).width_ft,
  tall = o => o.h ?? ty(o.type).height_ft;
const norm = s =>
    String(s)
      .toLowerCase()
      .match(/[a-z0-9.]+/g) || [],
  sing = t => (t.length > 3 && /[^s]s$/.test(t) ? t.slice(0, -1) : t);
const groupOf = o => (o.type !== undefined ? ty(o.type).group : o.k === 'dim' ? 'Dimensions' : 'Notes'),
  tw = t => [
    ...norm(t.id),
    ...norm(t.name),
    ...norm(t.botanical || ''),
    ...norm(t.group),
    ...norm(PLANS[t.plan]),
    ...(PLANTS.includes(t.look) ? ['plant'] : [])
  ];
const words = o =>
  (o.type === undefined
    ? norm(groupOf(o))
    : [
        ...tw(ty(o.type)),
        ...norm(o.tag || ''),
        ...norm(o.note && o.note !== '-' ? o.note : ''),
        ...(o.in ? ['new'] : ['existing']),
        ...(o.out ? ['remove'] : [])
      ]
  ).flatMap(w => [w, sing(w)]);
const hits = (w, q) => {
    const t = norm(q).map(sing);
    return t.length > 0 && t.every(x => w.some(y => y.startsWith(x)));
  },
  matches = (o, q) => q.split(',').some(p => hits(words(o), p)),
  hidden = (o, q) => D.hide.some(h => matches(o, h)) || !!(q && matches(o, q));
