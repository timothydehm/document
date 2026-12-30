// The two drawers over the desk: the sheets on the left, the table on the right. A tab or a key opens one, and it stays until it is closed
let DRW = { L: 1, R: 0 },
  PUSH = null; // where the page was before a drawer moved it
try {
  DRW = { ...DRW, ...JSON.parse(localStorage.getItem('desk-drawers') || '{}') };
} catch (e) {}
const TABW = 26,
  DRE = { L: lpE, R: tabE },
  tabOf = (k, name, key) => {
    const b = E('button', {
      type: 'button',
      className: 'dtab',
      id: 'tab' + k,
      textContent: name,
      title: 'Key ' + key
    });
    b.onclick = () => {
      b.blur();
      drawer(k);
    };
    stE.append(b);
    return b;
  },
  DTAB = { L: tabOf('L', 'Sheets', '['), R: tabOf('R', 'Table', ']') },
  // a picture's own page needs its settings, and has no table
  opened = k => (k === 'L' ? !!(DRW.L || REFV) : !!DRW.R && !REFV),
  // it hides the drawing, so whatever needs the drawing closes it
  covers = () => !tabE.hidden && (TV === 'all' || phone()),
  clearTable = () => covers() && drawer('R', 0);
// the part of the window the page has to itself
function area() {
  const r = stE.getBoundingClientRect(),
    side = k => (phone() ? 8 : (opened(k) && !(k === 'R' && covers()) ? DRE[k].offsetWidth : 0) + TABW + 8);
  return [side('L'), BAR + 12, r.width - side('R'), r.height - (COARSE ? 100 : ONTOP() ? 14 : 48)];
}
const areaW = () => {
    const a = area();
    return Math.round(a[2] - a[0]);
  },
  // the zoom and place that puts a box in the middle of it
  fitOf = b => {
    const a = area(),
      w = b[2] - b[0],
      h = b[3] - b[1],
      z = Math.min((a[2] - a[0]) / w, (a[3] - a[1]) / h);
    if (!(z > 0)) return { z: Z, off };
    return { z, off: [(a[0] + a[2] - w * z) / 2 - b[0] * z, (a[1] + a[3] - h * z) / 2 - b[1] * z] };
  },
  // the whole page, as large as it goes
  isFit = () => {
    const f = fitOf(sBox(page()));
    return Math.abs(f.z / Z - 1) < 0.002 && Math.abs(f.off[0] - off[0]) < 2 && Math.abs(f.off[1] - off[1]) < 2;
  };
function seatDrawers() {
  const home_ = !$('#home').hidden;
  Object.keys(DRE).forEach(k => {
    const e = DRE[k],
      on = opened(k) && !home_,
      was = !e.hidden;
    e.hidden = !on;
    if (on && !was) k === 'R' ? drawTable() : (seeSheet(), thumbsSoon(60));
    DTAB[k].hidden = home_ || phone() || (k === 'R' && !!REFV) || (k === 'L' && !!REFV);
    DTAB[k].classList.toggle('on', on);
    DTAB[k].ariaExpanded = on;
    if (k === 'L') stE.style.setProperty('--dl', (on ? e.offsetWidth : 0) + 'px');
    DTAB[k].style[k === 'L' ? 'left' : 'right'] = (on ? e.offsetWidth - 1 : -1) + 'px';
  });
}
function drawer(k, on = !DRW[k]) {
  if (REFV || !!DRW[k] === !!on) return;
  const fits = isFit() && !covers();
  DRW[k] = +!!on;
  if (on && phone()) DRW[k === 'L' ? 'R' : 'L'] = 0;
  try {
    localStorage.setItem('desk-drawers', JSON.stringify(DRW));
  } catch (e) {}
  if (!on && k === 'R') ROWAT = HR = null;
  if (phone()) return over();
  // a page that filled the room it had fills the room it gets
  if (!on && fits) {
    PUSH = null;
    seatDrawers();
    return jump(ap);
  }
  makeRoom(seatDrawers);
  if (on && !calm() && DRE[k].animate)
    DRE[k].animate([{ transform: `translateX(${k === 'L' ? -100 : 100}%)` }, { transform: 'none' }], {
      duration: 220,
      easing: 'cubic-bezier(.32,.72,0,1)'
    });
}
// after a drawer changes, the page goes where it would have been, less what the drawers take. Closed again, it is back where it was
function makeRoom(change) {
  const x0 = PUSH && PUSH.z === Z && PUSH.at === off[0] ? PUSH.x : off[0],
    o0 = [...off];
  change();
  seatDrawers();
  if (REFV || phone()) return;
  slideTo(x0);
  PUSH = { x: x0, z: Z, at: off[0] };
  fly(Z, o0);
}
// the page slides out from under the drawers as far as there is room. Its size never changes
function slideTo(x0) {
  const [l, , r] = area(),
    b = sBox(page()),
    w = (b[2] - b[0]) * Z;
  let x = x0 + b[0] * Z;
  if (x + w > r) x = Math.max(r - w, Math.min(x, l));
  if (x < l) x = Math.min(l, Math.max(x, r - w));
  off = [x - b[0] * Z, off[1]];
  render();
}
// what was picked in the table comes out from under it
function reveal() {
  const l = picked().filter(o => !isF(o));
  if (!l.length || covers() || onDetail()) return;
  const b = bbox(l.flatMap(box_).reduce((a, n, i, s) => (i % 2 ? a : [...a, [n, s[i + 1]]]), [])),
    [x0, , x1] = area(),
    m = (b[0] + b[2]) / 2;
  if (m > x0 && m < x1) return;
  const o0 = [...off];
  off = [off[0] + (x0 + x1) / 2 - m, off[1]];
  render();
  fly(Z, o0);
}
Object.values(DRE).forEach(e =>
  e.addEventListener('wheel', v => (v.ctrlKey || v.metaKey) && v.preventDefault(), { passive: false })
);
