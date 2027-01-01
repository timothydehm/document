// Where each drawing sits on its paper, and at what scale
let AS = null, // the drawing being worked in, measured
  WO = [0, 0], // where its paper starts
  WC = [0, 0], // the middle of its window
  WA = 0; // its scale
// the paper stays put; every page reads the same record through its own layout
function arrange() {
  if (!byId(ap) || byId(ap).t !== 'sheet') ap = cs;
  const f0 = ds && byId(ds);
  if (!f0 || f0.on !== ap) ds = null;
  D.lays = D.lays.filter(l => plans().some(p => p.lay === l.id));
  plans().forEach(p => {
    if (!D.lays.some(l => l.id === p.lay)) {
      const l = newLay();
      p.lay = l.id;
    }
  });
  D.lays.filter(l => l.auto).forEach(autoLay);
  const A = (D.scale = ds ? byId(ds).scale : onDetail() ? 24 : layOf(page()).scale);
  {
    let x = 0;
    sheets().forEach(s => {
      s.x = x;
      s.y = 0;
      x += (paperOf(s)[0] + 0.7) * A;
    });
  }
  D.frames = D.frames.filter(f => !f.on || byId(f.on));
  plans().forEach(setInsets);
  D.frames.forEach(f => {
    const s = f.on && byId(f.on);
    if (s) {
      f.x = s.x + f.px * A;
      f.y = s.y + f.py * A;
    }
  });
  D.items = D.items.filter(o => !o.only || byId(o.only));
  AS = geo(ds ? byId(ds) : page());
  WA = A;
  WO = [page().x, page().y];
  {
    const p = page(),
      w = win(p);
    WC = ds || onDetail() ? WO : [p.x + ((w[0] + w[2]) / 2) * A, p.y + ((w[1] + w[3]) / 2) * A];
  }
}
const newLay = () => {
  const l = { id: D.next++, c: [0, 0], scale: 240, turn: 0, auto: true };
  D.lays.push(l);
  autoLay(l);
  return l;
};
// change something without the page jumping on screen; flipping lays the next page exactly over this one
function hold(fn) {
  const q = Z * (WA || D.scale),
    a = [Sw(WO), Sw(WC)],
    k = onDetail() || !!ds;
  fn();
  arrange();
  Z = q / WA;
  const i = k || onDetail() || ds ? 0 : 1,
    e = i ? WC : WO;
  off = [a[i][0] - e[0] * Z, a[i][1] - e[1] * Z];
}
// a sheet with nothing on it says how to begin
function howTo(p) {
  if (p.kind === 'detail') {
    if (p.cover || drawingsOn(p).length) return '';
    return p.secs ? 'Empty. Draw a section on a plan.' : 'Empty. Pick a detail under Add to this sheet.';
  }
  if (p.when !== 'remove') return '';
  const was = D.items.filter(o => !o.in && !o.only && canGo(o));
  if (!was.length) return 'Empty. Draw what is there on the existing plan first.';
  return was.some(o => o.out || moveOf(o)) ? '' : 'Click what comes out.';
}
function goto(s, f) {
  if (s.id !== ap) {
    LASTP = ap;
    keepView();
    if (LENS.size) setLens([]);
  }
  LV = LH = null;
  if (D.edit && (f ? f.id : 0) !== D.edit.only) doneEdit();
  const kind = onDetail(),
    o_ = ds && (!f || f.id !== ds) && byId(ds);
  memo = new Map();
  if (o_ && isD(o_) && !o_.hand && byId(o_.on).kind === 'detail') {
    const p = byId(o_.on),
      b = fBox(o_),
      w = win(p),
      A = D.scale;
    if (b[2] > p.x + (w[2] + 0.02) * A || b[3] > p.y + (w[3] + 0.02) * A) place(o_);
  }
  hold(() => {
    ap = s.id;
    ds = f ? f.id : null;
    if (s.kind === 'plan') {
      cs = s.id;
      ph = phOf(cs);
    }
  });
  sel.clear();
  lk = null;
  const d = onDetail();
  if (d !== kind) {
    if (d) {
      opt.pt = opt.type;
      opt.type = opt.dt || 'dconc';
      opt.arrow = true;
    } else {
      opt.dt = opt.type;
      opt.type = opt.pt || 'paving';
      opt.arrow = false;
    }
    opt.shape = d ? 'box' : 'path';
    opt.fill = false;
  }
  const start = f ? '' : howTo(page());
  if (start) say(start);
  else if (d && !goto.told && !f) {
    goto.told = 1;
    say((touch ? 'Double-tap' : 'Double-click') + ' to edit.');
  } else if (T.k === 'select') $('#hint').classList.remove('on');
  opts();
  strip();
  render();
  panel();
}
// find open paper for a new drawing: the first place on the grid clear of the boxes o
const openSpotIn = (w, h, o, right) => {
  const g = GR();
  for (let y = g.y0; y + h <= g.B + 0.17; y += g.r)
    for (let i = 0; i < 2 * g.n; i++) {
      const x = g.x0 + i * g.h;
      if (x + w > right + 0.02) break;
      if (!o.some(q => x < q[0] + q[2] + 0.28 && x + w > q[0] - 0.28 && y < q[1] + q[3] + 0.2 && y + h > q[1] - 0.2))
        return [x, y];
    }
  return null;
};
function openSpot(w, h, s, self) {
  const o = onPg(s).filter(f => f !== self && f.px !== undefined);
  return openSpotIn(w, h, o.map(seeBox), GR().R - sideW(s));
}
function place(f) {
  const g = GR(),
    s = byId(f.on);
  f.px = f.px ?? 0;
  f.py = f.py ?? 0;
  f.sp = 1;
  const b = seeBox(f),
    n = onPg(s).length,
    at_ = openSpot(b[2], b[3], s, f);
  putBox(f, ...(at_ || [g.x0, g.y0 + g.r * n]));
  return !!at_;
}
// what won't fit goes on a sheet right after

function pack(s) {
  const l = D.frames.filter(f => f.on === s.id && isD(f));
  l.forEach(f => {
    delete f.px;
  });
  const ok = l.map(place).every(Boolean);
  sameWidth(s);
  return ok;
}
