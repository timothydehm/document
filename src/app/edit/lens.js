// The magnifier: a circle beside the pointer that shows the lines larger, in wireframe, where they meet
const LENR = 68, // its radius, and how much larger it shows things
  LENK = 5,
  LENAIM = 'draw dim radius measure section split guide move copy mirror straight relocate view fall addon'.split(
    ' '
  ),
  lenE = E('div', { id: 'lens', hidden: true });
stE.append(lenE);
let LENON = true,
  LENP = null; // where the pointer is
try {
  LENON = localStorage.getItem('desk-lens') !== 'off';
} catch (e) {}
const lensGo = () => {
  LENON = !LENON;
  try {
    localStorage.setItem('desk-lens', LENON ? 'on' : 'off');
  } catch (e) {}
  over();
  say(LENON ? 'Magnifier on. It shows where lines meet, while you draw.' : 'Magnifier off.');
};
const lenObs = () =>
    ds ? [...here(), ...gen(byId(ds))].filter(o => o.pts && !unseen(o)) : onDetail() ? [] : wireObs(page()),
  // the point being placed, or the corner being dragged
  lenPt = () => {
    if (drag && drag.k === 'h') {
      const o = drag.moved && drag.h.k === 'v' && one();
      return o && o.pts && o.pts[drag.h.i] ? xy(o.pts[drag.h.i]) : null;
    }
    if (drag && (drag.k === 'pan' || drag.k === 'pinch')) return null;
    return LENAIM.includes(T.k) && !cellOn() ? xy(cur) : null;
  };
// is there a corner, an end or a crossing within r of p
function linesMeet(p, r, l) {
  const S_ = [];
  for (const o of l) {
    if (!o.pts) continue;
    const c = closed(o),
      f = flat(o.pts, c),
      n = f.length,
      b = bbox(f);
    if (p[0] < b[0] - r || p[0] > b[2] + r || p[1] < b[1] - r || p[1] > b[3] + r) continue;
    for (let i = 0; i < n; i++) {
      const a = f[i],
        z = f[i + 1] || (c && f[0]);
      if (z && segD(p, a, z) < r) S_.push([a, z, o]);
      if (dist(p, a) > r) continue;
      if (!c && (i === 0 || i === n - 1)) return true;
      // a curve is many short lines, and has no corners
      const u = V.sub(a, f[(i + n - 1) % n]),
        v = V.sub(f[(i + 1) % n], a);
      if (Math.abs(Math.atan2(u[0] * v[1] - u[1] * v[0], u[0] * v[0] + u[1] * v[1])) > 0.35) return true;
    }
  }
  for (let i = 0; i < S_.length; i++)
    for (let j = i + 1; j < S_.length; j++) {
      if (S_[i][2] === S_[j][2]) continue;
      const x = segX(S_[i][0], S_[i][1], S_[j][0], S_[j][1]);
      if (x && dist(x, p) < r) return true;
    }
  return false;
}
function overLens() {
  const p = LENON && LENP && !REFV && lenPt(),
    l = p ? lenObs().concat(ds || onDetail() ? [] : sites().map(s => ({ ...s, k: 'site' }))) : [],
    was = !lenE.hidden;
  // close up already, or nothing meets where the circle would show it
  if (
    !p ||
    Z > (ds ? 40 : 8) ||
    !(linesMeet(p, (was ? 17 : 13) / Z, l) || (dr.length > 2 && dist(p, dr[0]) * Z < 13))
  ) {
    lenE.hidden = true;
    return;
  }
  const c = S(p),
    G = q => {
      const s = S(q);
      return [(s[0] - c[0]) * LENK + LENR, (s[1] - c[1]) * LENK + LENR];
    },
    w = (LENR / LENK + 4) / Z,
    near_ = l.filter(o => {
      const b = o.pts ? bbox(flat(o.pts, closed(o))) : bounds(o);
      return b[0] < p[0] + w && b[2] > p[0] - w && b[1] < p[1] + w && b[3] > p[1] - w;
    }),
    path_ = (q, on, col, x = '') => `<path d="${dOf(q, on, G, Z * LENK, r1)}" fill="none" stroke="${col}" ${x}/>`;
  let h = near_
    .filter(o => o.k === 'site')
    .map(o => path_(o.pts, true, INK, 'stroke-dasharray="14 4 3 4"'))
    .join('');
  h += wireObj(
    near_.filter(o => o.k !== 'site'),
    G,
    Z * LENK
  );
  gdVis().forEach(g => {
    const q = V.add(p, V.n(g.u), -off_(g, p));
    if (dist(q, p) < w) h += path_([V.add(q, g.u, -w * 2), V.add(q, g.u, w * 2)], false, '#1f5fd0', 'opacity=".6"');
  });
  if (dr.length) {
    const box = T.k === 'view' || (T.k === 'draw' && opt.shape === 'box' && shp()),
      round = T.k === 'draw' && opt.shape === 'circle' && shp();
    h += path_(
      box ? pbox(dr[0], p) : round ? circlePts(dr[0], Math.max(0.1, dist(dr[0], p))) : [...dr, p],
      box || round,
      RED,
      'stroke-width="2"'
    );
  }
  const sn = drag && drag.k === 'h' ? drag.say : snapAt,
    m = [(LENP[0] - c[0]) * LENK + LENR, (LENP[1] - c[1]) * LENK + LENR];
  h += sn
    ? `<rect x="${LENR - 7}" y="${LENR - 7}" width="14" height="14" fill="none" stroke="${RED}" stroke-width="2"/>`
    : `<circle cx="${LENR}" cy="${LENR}" r="5" fill="none" stroke="${RED}" stroke-width="1.5"/>`;
  // where the hand is, against where the point went
  h += `<path d="M${r1(m[0] - 6)} ${r1(m[1])}h12M${r1(m[0])} ${r1(m[1] - 6)}v12" stroke="${INK}"/>`;
  if (sn)
    h += `<text x="${LENR}" y="${LENR * 2 - 13}" font-size="11" text-anchor="middle" fill="${RED}" stroke="#fff" stroke-width="4" paint-order="stroke">${sn}</text>`;
  lenE.innerHTML = `<svg viewBox="0 0 ${LENR * 2} ${LENR * 2}">${h}</svg>`;
  lenE.hidden = false;
  // up and to the left, clear of the length beside the pointer. It changes sides near an edge
  const r = stE.getBoundingClientRect(),
    a = area(),
    d = LENR * 2 + 16;
  let x = LENP[0] - d,
    y = LENP[1] - d;
  if (x < a[0] - 6) x = LENP[0] + 24;
  if (y < BAR + 6) y = LENP[1] + 24;
  lenE.style.transform = `translate(${r1(Math.min(x, r.width - d))}px,${r1(Math.min(y, r.height - d))}px)`;
}
['pointermove', 'pointerdown'].forEach(k => cv.addEventListener(k, e => (LENP = loc(e)), true));
cv.addEventListener('pointerleave', () => {
  LENP = null;
  lenE.hidden = true;
});
