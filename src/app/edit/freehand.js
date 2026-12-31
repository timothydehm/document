// Drawing by hand
/* drawing by hand: the line is followed, then settled into a few true arcs */
let FR = null;
const freeOn = () =>
  T.k === 'draw' && opt.shape === 'free' && ['area', 'line'].includes(kindNow()) && !rowNow() && (!onDetail() || ds);
const freeEnd = () => {
  const g = FR,
    c = kindNow() !== 'line',
    p = g.p,
    L = p.slice(1).reduce((t, q, i) => t + dist(p[i], q), 0),
    shut_ = c || (p.length > 8 && dist(p[0], p[p.length - 1]) < 18 / Z && L > 80 / Z);
  if (L < 16 / Z) return null;
  const avg = (l, c) =>
      l.map((x, i) => {
        if (!c && (i < 2 || i > l.length - 3)) return x;
        const w = [-2, -1, 0, 1, 2].map(j => l[(i + j + l.length) % l.length]);
        return [0, 1].map(a => w.reduce((t, v) => t + v[a], 0) / 5);
      }),
    ev = [p[0]];
  {
    const g = Math.max(5 / Z, L / 160);
    let need_ = g;
    for (let i = 1; i < p.length; i++) {
      let a = p[i - 1],
        d = dist(a, p[i]);
      while (d >= need_) {
        a = V.add(a, V.sub(p[i], a), need_ / d);
        ev.push(a);
        d = dist(a, p[i]);
        need_ = g;
      }
      need_ -= d;
    }
    ev.push(p[p.length - 1]);
  }
  let q = simp(ev.length > 6 ? avg(avg(ev, false), false) : ev, 6 / Z);
  if (shut_) {
    if (q.length > 3 && dist(q[0], q[q.length - 1]) < Math.max(18 / Z, L * 0.08)) q = q.slice(0, -1);
    if (q.length < 3) return null;
  }
  return { pts: q.length > 2 ? smoothPath(q, shut_) : q, shut: shut_ };
};
cv.addEventListener(
  'pointerdown',
  e => {
    if (!freeOn() || e.button || ptr.size) return;
    const s = loc(e);
    e.preventDefault();
    e.stopImmediatePropagation();
    document.activeElement?.blur?.();
    if (!ds) enter(s);
    cv.setPointerCapture(e.pointerId);
    FR = { id: e.pointerId, p: [xy(M(s))] };
  },
  true
);
cv.addEventListener(
  'pointermove',
  e => {
    if (!FR || e.pointerId !== FR.id) return;
    e.stopImmediatePropagation();
    (e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]).forEach(x => {
      const q = xy(M(loc(x)));
      if (dist(q, FR.p[FR.p.length - 1]) * Z > 2) FR.p.push(q);
    });
    over();
    const r = freeEnd();
    $('#over').innerHTML +=
      `<path d="M${FR.p
        .map(S)
        .map(q => q.map(r1))
        .join('L')}" fill="none" stroke="${RED}" opacity=".35"/>` + (r ? line_(r.pts, r.shut, 2) : '');
  },
  true
);
const frUp = e => {
  if (!FR || e.pointerId !== FR.id) return;
  e.stopImmediatePropagation();
  const r = e.type === 'pointerup' && freeEnd(),
    n = edits;
  FR = null;
  if (r) {
    const s = kindNow();
    commit(() =>
      put({
        k: s,
        type: opt.type,
        ...(s === 'line' ? SZ() : {}),
        pts: r.pts,
        ...(s === 'line' && r.shut ? { closed: true } : {})
      })
    );
    over1(n);
  } else say('Press and drag to draw.');
  over();
};
cv.addEventListener('pointerup', frUp, true);
cv.addEventListener('pointercancel', frUp, true);
/* keys that belong to what's in hand come before commands */
addEventListener(
  'keydown',
  e => {
    if (!$('#home').hidden || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName) || $('#keys, #adds')) return;
    const k = e.key.toLowerCase(),
      eat = () => {
        e.preventDefault();
        e.stopImmediatePropagation();
      },
      m = e.ctrlKey || e.metaKey;
    if (T.k === 'draw' && dr.length && (k === 'backspace' || (m && k === 'z' && !e.shiftKey))) {
      eat();
      BOW = null;
      T.dir = null;
      dr.pop();
      if (dr.length) dr[dr.length - 1] = xy(dr[dr.length - 1]);
      opts();
      return over();
    }
    if (T.k !== 'select' || m || e.altKey || buf) return;
    const p = ptOn(),
      d = !p && edOn();
    if (!p && !d) return;
    if (k === 'escape') {
      eat();
      PT = EDG = null;
      return fresh_();
    }
    const mv = { arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], arrowdown: [0, 1] }[k];
    if (mv) {
      eat();
      const o = p || d,
        i = p ? PT.i : EDG.i,
        g = ds ? 0.25 : e.shiftKey ? 12 : 1,
        v = AX.I(mv.map(x => x * g));
      let was = null;
      const u = edits;
      if (NUD && NUD.o === o.id + (p ? 'p' : 'e') + i && NUD.u === u && performance.now() - NUD.t < 800) was = 1;
      const f = () =>
        link5(p ? 'point' : 'edge', [o.id], i, () => {
          const l = p ? [i] : [i, (spanAt(o, i).i + spanAt(o, i).n) % o.pts.length];
          setPath(
            o,
            movePts(
              o.pts,
              closed(o),
              l.map(j => [j, V.add(xy(o.pts[j]), v)])
            )
          );
        });
      if (was) {
        f();
        changed();
      } else commit(f);
      NUD = { o: o.id + (p ? 'p' : 'e') + i, u: edits, t: performance.now() };
      return;
    }
    if (k === 'a' && !e.shiftKey) {
      eat();
      return p ? roundPt() : flipEdge();
    }
    if (k === 'h' && p && !e.shiftKey) {
      eat();
      return curvePt();
    }
    if (d && /^[\d.]$/.test(k)) {
      e.stopImmediatePropagation();
      bar.value = '';
      bar.focus();
    }
  },
  true
);
