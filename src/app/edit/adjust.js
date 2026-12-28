// Adjust view: the sheet holds still while the drawing on it is moved and its scale changed.
// It works on the plan a sheet shows, or on one enlargement, which keeps its size on the paper
const adjOf = () => (T.f ? byId(T.f) : null),
  adjScales = () => SCALES.map(x => x[1]).filter(z => ![96, 192].includes(z));
function startAdjust() {
  const o = one(),
    f = o && o.t === 'view' && !o.map && o.on === ap ? o : null;
  if (!f && onDetail()) return say('Select an enlarged plan first.');
  sel.clear();
  setTool('adjust', f ? { f: f.id } : {});
}
// the paper stays where it is on screen while what is drawn on it changes size
function stay(fn) {
  const s = page(),
    at = Sw([s.x, s.y]),
    q = Z * D.scale;
  fn();
  memo = new Map();
  arrange();
  const n = page();
  Z = q / D.scale;
  off = [at[0] - n.x * Z, at[1] - n.y * Z];
  render();
}
// a run of scrolling or key presses is one step to undo. The rest of the project follows once it pauses
let adjT = 0;
function adjusting(fn) {
  if (adjT) clearTimeout(adjT);
  else undoStep(JSON.stringify(D));
  adjT = setTimeout(adjDone, 350);
  stay(fn);
}
function adjDone() {
  if (!adjT) return;
  clearTimeout(adjT);
  adjT = 0;
  stay(changed);
  opts();
}
// everything on the plan, turned the way it is shown
const adjBox = f => {
    const l = layOf(f ? byId(f.set) || page() : page());
    return f ? inPar(l.par, () => siteB(p => V.rot(p, rad(f.turn)))) : layBox(l);
  },
  into_ = (c, b) => [0, 1].map(i => Math.min(b[i + 2], Math.max(b[i], c[i])));
// it can be pushed to the side, never off the sheet
function adjKeep() {
  const f = adjOf();
  if (f) {
    const m = [(f.src[0] + f.src[2]) / 2, (f.src[1] + f.src[3]) / 2],
      d = V.sub(into_(m, adjBox(f)), m);
    f.src = f.src.map((n, i) => r2(n + d[i % 2]));
    return;
  }
  const l = layOf(page()),
    t = rad(l.turn);
  l.c = V.rot(into_(V.rot(l.c, t), adjBox()), -t).map(r2);
}
// by how far on the paper, in inches
function adjBy(x, y) {
  const f = adjOf();
  if (f) f.src = f.src.map((n, i) => n - [x, y][i % 2] * f.scale);
  else {
    const l = layOf(page());
    l.auto = false;
    l.c = V.sub(l.c, V.rot([x * l.scale, y * l.scale], -rad(l.turn)));
  }
  adjKeep();
}
// a new scale, around a spot on the screen or the middle of the view
function adjScale(z, at) {
  const f = adjOf(),
    l = layOf(page()),
    was = f ? f.scale : l.scale;
  if (!z || z === was) return;
  const g = geo(f || page()),
    b = g.box,
    w = at && inBox(Mw(at), b) ? Mw(at) : [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2],
    q = g.iu(w),
    k = z / was;
  adjusting(() => {
    if (f) {
      f.src = f.src.map((n, i) => q[i % 2] + (n - q[i % 2]) * k);
      f.scale = z;
      return adjKeep();
    }
    const t = rad(l.turn),
      c = V.rot(l.c, t);
    l.auto = false;
    l.scale = z;
    l.c = V.rot(
      c.map((n, i) => q[i] + (n - q[i]) * k),
      -t
    );
    memo = new Map();
    // once all of it fits, all of it shows
    if (layFits(l)) layShow(l);
    else adjKeep();
  });
  opts();
}
function adjStep(d, at) {
  const l = adjScales(),
    was = (adjOf() || layOf(page())).scale,
    z = d > 0 ? l.filter(x => x < was).pop() : l.find(x => x > was);
  z ? adjScale(z, at) : say(d > 0 ? 'That is as large as it goes.' : 'That is as small as it goes.');
}
// scale from a list, wherever it is asked for: the title block, the settings or the bar
function setScale(v) {
  if (v !== 'auto') {
    const f = T.k === 'adjust' ? T.f : 0,
      k = T;
    if (!f) T = { ...T, f: 0 };
    adjScale(+v);
    T = k;
  } else adjusting(() => (layOf(page()).auto = true));
  adjDone();
}
const scalePick = () => {
  const l = layOf(page());
  return pickList(
    [['auto', l.auto ? 'Fit to sheet, ' + scaleName(l.scale) : 'Fit to sheet'], ...scaleList()],
    l.auto ? 'auto' : l.scale,
    setScale,
    'Scale'
  );
};
function fitSheet() {
  if (onDetail()) return say('Go to a plan first.');
  setScale('auto');
  if (T.k !== 'adjust') jump(ap);
  say('Fits the sheet at ' + scaleName(layOf(page()).scale) + '.');
}
// scrolling changes the scale a step at a time. Two fingers on a trackpad slide the drawing and a pinch scales it
function adjWheel(e, pad) {
  // a quick swipe can look like a wheel, so what follows a slide is one too
  const now = performance.now();
  if (pad || now - (T.slid || -1e4) < 250) {
    T.slid = now;
    return adjusting(() => adjBy(-e.deltaX / (Z * D.scale), -e.deltaY / (Z * D.scale)));
  }
  const d = e.deltaY * (e.ctrlKey && Math.abs(e.deltaY) < 50 ? 6 : e.deltaMode ? 40 : 1);
  if (Math.sign(d) !== Math.sign(T.roll || d)) T.roll = 0;
  T.roll = (T.roll || 0) + d;
  if (Math.abs(T.roll) < 45) return;
  adjStep(-Math.sign(T.roll), loc(e));
  T.roll = 0;
}
function adjKey(k, shift) {
  const a = { arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], arrowdown: [0, 1] }[k];
  if (a) adjusting(() => adjBy(...a.map(n => n * (shift ? 1 : 0.25))));
  else if (k === '+' || k === '=') adjStep(1);
  else if (k === '-' || k === '_') adjStep(-1);
  else return false;
  return true;
}
// the bar: the scale, the way back, and whether the other sheets come along
function adjBar(B) {
  const f = adjOf(),
    label = (n, e) => E('label', { className: 'fb' }, E('span', { textContent: n }), e);
  if (f)
    return [
      label(
        'Scale',
        pickList(scaleList(), f.scale, v => (adjScale(+v), adjDone()), 'Scale')
      )
    ];
  const x = page(),
    n = mates(x).length,
    linked = T.home || x.lay;
  return [
    label('Scale', scalePick()),
    B('Fit to sheet', fitSheet, layOf(x).auto),
    ...(n || T.home
      ? [
          label(
            n ? 'All ' + (n + 1) + ' linked sheets' : 'Linked sheets too',
            boxE(!!n, 'Linked sheets move together', v => {
              adjDone();
              commit(() => (v ? (x.lay = linked) : ownLay(x)));
              T.home = v ? 0 : linked;
              stay(() => {});
              opts();
              say(v ? 'Linked sheets move together.' : 'Only this sheet changes.');
            })
          )
        ]
      : [])
  ];
}
// a layout of its own, so other sheets stay as they are
function ownLay(x) {
  const c = { ...clone(layOf(x)), id: D.next++ };
  D.lays.push(c);
  x.lay = c.id;
}
// the edge of what will show, and the site where it runs past it
function ghostAdjust() {
  const f = adjOf(),
    g = geo(f || page()),
    [a, b] = [Sw(g.box.slice(0, 2)), Sw(g.box.slice(2))];
  return (
    inPar(layOf(page()).par, () => sites())
      .map(
        s =>
          `<path d="M${flat(s.pts, true)
            .map(p => Sw(g.out(p)))
            .join('L')}Z" fill="none" stroke="${RED}" stroke-width="1" stroke-dasharray="5 4" opacity=".7"/>`
      )
      .join('') +
    `<rect x="${a[0]}" y="${a[1]}" width="${b[0] - a[0]}" height="${b[1] - a[1]}" fill="none" stroke="${RED}" stroke-width="1.5"/>`
  );
}
/* an enlargement's lower right corner shows more or less of the plan, at the same scale */
const portGrip = o => o && o.t === 'view' && !o.map && o.on === ap && !ds && Sw(geo(o).box.slice(2));
function dragPort(d, w) {
  const f = byId(d.o.id),
    k = f.scale / D.scale;
  [0, 1].forEach(i => (f.src[i + 2] = r2(Math.max(d.src[i] + 0.75 * f.scale, d.src[i + 2] + (w[i] - d.w[i]) * k))));
}
/* a sheet of its own for part of the plan, as large as it fits */
function ownSheet() {
  const n = sheets().filter(s => /^Enlarged Plan/.test(s.title)).length,
    s = putF({ t: 'sheet', ...pageFrom(), title: 'Enlarged Plan' + (n ? ' ' + (n + 1) : ''), x: 0, y: 0 });
  memo = new Map();
  return s;
}
function fillSheet(f) {
  const g = on_(byId(f.on), GR);
  adjScales().some(z => {
    f.scale = z;
    memo = new Map();
    const b = seeBox(f);
    return b[2] <= g.R - g.x0 + 0.02 && b[3] <= g.B - g.y0 + 0.17;
  });
  memo = new Map();
  on_(byId(f.on), () => place(f));
}
