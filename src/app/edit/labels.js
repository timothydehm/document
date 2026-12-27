// Placing labels by hand. What a label says still comes from the table
let RAW_ = [];
const rot_ = s => rad(layOf(s).turn);
const tipIn = (o, q) =>
  o.k === 'area' || o.k === 'fill'
    ? inside(q, flat(o.pts, true)) || near(o.pts, q, o.k === 'area').d <= (o.k === 'fill' ? wide(o) * 6 + 12 : 3)
    : o.pts
      ? near(o.pts, q, closed(o)).d <= Math.max(6, wide(o) * 6 + 2)
      : dist([o.x, o.y], q) <= Math.max(12, wide(o) * 6 + 1);
const hlFix = (L, set, A, t_) => {
  if (RAWL) {
    RAW_ = L.slice();
    L.length = 0;
    return;
  }
  const had = new Set();
  for (let i = 0; i < L.length; i++) {
    const l = L[i],
      q = D.labs[l.key];
    if (l.key.startsWith(set + ':v')) continue;
    if (
      !q ||
      q.dx === undefined ||
      had.has(l.key) ||
      L.some((m, j) => j > i && m.key === l.key && m.l.length > l.l.length)
    ) {
      L.splice(i--, 1);
      continue;
    }
    had.add(l.key);
    const o = byId(l.id);
    if (q.p) {
      l.a = q.p;
      l.u = V.rot(q.p, t_);
      l.tipH = l.u;
    } else if (o && o.type !== undefined) {
      l.a = tb_(o);
      l.u = V.rot(l.a, t_);
      const k = q.t && V.add(l.a, q.t);
      if (k && tipIn(o, k)) l.tipH = V.rot(k, t_);
    }
  }
};

const hlFixD = (L, f) => {
  if (RAWL) {
    RAW_ = L.slice();
    L.length = 0;
    return;
  }
  for (let i = 0; i < L.length; i++) {
    const l = L[i],
      q = D.labs[l.key],
      o = byId(l.id);
    if (!q || q.dx === undefined || !o) {
      L.splice(i--, 1);
      continue;
    }
    l.a = l.u = tb_(o);
    const k = q.t && V.add(l.a, q.t);
    if (k && tipIn(o, k)) l.tipH = k;
  }
};

/* labels that wrote themselves are kept exactly where they stand, and are ordinary labels from then on */
function holdS(s, out) {
  const A = layOf(s).scale,
    t_ = rot_(s);
  on_(s, () => labels(s.id, A)).forEach(l => {
    if (l.key.startsWith(s.id + ':v')) {
      if (D.labs[l.key]) out[l.key] = D.labs[l.key];
      return;
    }
    if (l.tag) {
      const w = win(s),
        cc = V.rot(layOf(s).c, t_),
        hx = ((w[2] - w[0]) / 2) * A,
        hy = ((w[3] - w[1]) / 2) * A;
      if (Math.abs(l.x - cc[0]) > hx || Math.abs(l.y - cc[1]) > hy) return;
      const m = l.ids.map(byId).filter(Boolean);
      let k = l.key;
      if (m.length && m[0].k === 'point') {
        const g = m[0].grp || (m[0].grp = D.next++);
        m.forEach(o => (o.grp = g));
        k = s.id + ':tg' + g;
      }
      out[k] = { dx: (l.x - l.u[0]) / A, dy: (l.y - l.u[1]) / A };
      return;
    }
    const tp = l.tip || l.u,
      p = V.rot(tp, -t_);
    let o = byId(l.id);
    if (!o || o.type === undefined) {
      out[l.key] =
        l.id === 'base'
          ? { p, dx: (l.x - tp[0]) / A, dy: (l.y - tp[1]) / A }
          : { dx: (l.x - l.u[0]) / A, dy: (l.y - l.u[1]) / A };
      return;
    }
    if (o.k === 'point') {
      const c = items()
        .filter(x => x.k === 'point' && x.type === o.type && !x.only && !x.from === !o.from)
        .sort((a, b) => dist([a.x, a.y], p) - dist([b.x, b.y], p))[0];
      if (c && dist([c.x, c.y], p) < 2) o = c;
    }
    const b = V.rot(tb_(o), t_);
    out[s.id + ':' + o.id] = { dx: (l.x - b[0]) / A, dy: (l.y - b[1]) / A, t: V.sub(p, tb_(o)) };
  });
}
const holdD = (f, out) =>
  on_(byId(f.on), () => dLabels(f)).forEach(l => {
    const o = byId(l.id);
    if (!o) return;
    const b = tb_(o);
    out[l.key] = { dx: (l.x - b[0]) / f.scale, dy: (l.y - b[1]) / f.scale, t: V.sub(l.tip || l.u, b) };
  });
function byHand() {
  if (D.hl) return;
  const out = {};
  memo = new Map();
  plans()
    .filter(s => s.labels)
    .forEach(s => {
      try {
        holdS(s, out);
      } catch (e) {}
    });
  D.frames
    .filter(f => isD(f) && !f.key && f.labels !== false && byId(f.on))
    .forEach(f => {
      try {
        holdD(f, out);
      } catch (e) {}
    });
  Object.keys(D.labs).forEach(k => {
    if (!(k in out) && D.frames.some(f => f.key && k.startsWith('d' + f.id + ':'))) out[k] = D.labs[k];
  });
  D.labs = out;
  D.hl = 1;
  memo = new Map();
}

/* label everything on this sheet once: a start, to move and delete from */
function labAll() {
  const s = page();
  if (s.kind !== 'plan' && !ds) return say('Pick a plan, or open a drawing.');
  const was = D.labs,
    out = {};
  commit(() => {
    D.labs = {};
    D.hl = 0;
    memo = new Map();
    try {
      ds ? holdD(byId(ds), out) : holdS(s, out);
    } finally {
      D.hl = 1;
      D.labs = { ...out, ...was };
      memo = new Map();
      if (!ds) s.labels = true;
    }
  });
  setTool('select');
  say('Labels added.');
}
/* pick a thing, then where its label goes. Pick plant after plant to put them on one tag */
const rawL = () => {
  RAWL = 1;
  RAW_ = [];
  try {
    if (ds) on_(byId(byId(ds).on), () => dLabels(byId(ds)));
    else on_(page(), () => labels(page().id, D.scale));
  } finally {
    RAWL = 0;
  }
  return RAW_;
};
const lined = q => {
  const e = 7 / Z,
    l = curLabels().filter(x => x.key !== (T.l && T.l.key)),
    t = T.l && T.l.u,
    x = l
      .map(o => o.x)
      .filter(v => Math.abs(v - q[0]) < e)
      .sort((a, b) => Math.abs(a - q[0]) - Math.abs(b - q[0]))[0],
    y = [...l.map(o => o.y), ...(t ? [t[1]] : [])]
      .filter(v => Math.abs(v - q[1]) < e)
      .sort((a, b) => Math.abs(a - q[1]) - Math.abs(b - q[1]))[0];
  return [x ?? q[0], y ?? q[1]];
};
const plantAt = p => {
  const l = here()
    .filter(
      o => o.in && !unseen(o) && isPlant(o) && o.k === 'point' && dist([o.x, o.y], p) < Math.max(wide(o) * 6, 8 / Z)
    )
    .sort((a, b) => dist([a.x, a.y], p) - dist([b.x, b.y], p));
  return l[0];
};
function labClick(p) {
  const A = ds ? byId(ds).scale : D.scale,
    R = q => (ds ? q : V.rot(q, rot_(page())));
  if (p === 'all') return labAll();
  if (p === null) {
    if (!dr.length || !T.l) return '';
    const c = lined(R(M_cur())),
      q = V.rot(c, ds ? 0 : -rot_(page()));
    if (T.ids) {
      const l = chain(
          T.ids
            .map(byId)
            .filter(Boolean)
            .map(o => [o.x, o.y])
        ).map(S),
        e = S(q),
        n = l.reduce((a, b) => (dist(a, e) < dist(b, e) ? a : b));
      return (
        `<path d="M${l.join('L')}M${n}L${e}" fill="none" stroke="${RED}"/>` +
        l.map(a => `<circle cx="${a[0]}" cy="${a[1]}" r="3.5" fill="${RED}"/>`).join('') +
        `<text x="${e[0]}" y="${e[1] - 6}" font-size="12" text-anchor="middle" fill="${RED}" stroke="#fff" stroke-width="3" paint-order="stroke">${T.ids.length} ${T.l.code}</text>`
      );
    }
    const b = boxOf({ ...T.l, x: c[0], y: c[1], tip: T.l.u, side: c[0] >= T.l.u[0] ? 1 : -1 }, A);
    return svg(labelPrims(b, A, RED), u => Sw(AS.u(u)), Z, false, RED, 0.5);
  }
  p = M_cur();
  const s = page(),
    done = () => {
      dr = [];
      T.l = T.ids = null;
      opts();
      over();
    };
  if (!dr.length) {
    if (!ds && s.kind !== 'plan') return say('Pick a drawing.');
    if (!ds && !s.labels) commit(() => (s.labels = true));
    const pl = !ds && tagsOn(s) && plantAt(p);
    if (pl) {
      const g =
        pl.grp && D.labs[s.id + ':tg' + pl.grp]
          ? here()
              .filter(o => o.grp === pl.grp)
              .map(o => o.id)
          : [pl.id];
      T.ids = g;
      T.l = { code: pl.type, key: s.id + ':tg' + pl.grp, u: R([pl.x, pl.y]) };
      dr = [p];
      over();
      return say('Pick more plants, or the tag location.');
    }
    let o = pick(p);
    if (o && o.type === undefined) o = null;
    const L = rawL();
    let l = o && L.find(x => x.id === o.id);
    if (!o && !ds && D.sites.some(x => inside(p, flat(x.pts, true)))) l = L.find(x => x.id === 'base');
    if (!l && ds) {
      const q = matsOf(byId(ds))
        .reverse()
        .find(x => x.id > 0 && inside(p, flat(x.pts, true)));
      l = q && L.find(x => x.id === q.id);
    }
    if (!l) return say(o ? 'No label for this here.' : 'Pick an object.');
    let t = p;
    const lo = byId(l.id);
    if (lo && lo.k === 'line') t = near(lo.pts, p, closed(lo)).p;
    T.l = { ...l, at: t, u: R(t) };
    dr = [p];
    over();
    return say('Pick label location.');
  }
  if (T.ids) {
    const pl = plantAt(p);
    if (pl && pl.type === T.l.code) {
      T.ids = T.ids.includes(pl.id) ? (T.ids.length > 1 ? T.ids.filter(i => i !== pl.id) : T.ids) : [...T.ids, pl.id];
      return over();
    }
    const c = lined(R(p)),
      m = T.ids.map(byId),
      u = [0, 1].map(i => m.reduce((a, o) => a + R([o.x, o.y])[i], 0) / m.length);
    commit(() => {
      const g = D.next++;
      m.forEach(o => (o.grp = g));
      const live = new Set(D.items.map(o => o.grp).filter(Boolean));
      Object.keys(D.labs).forEach(k => {
        const q = /:tg(\d+)$/.exec(k);
        if (q && !live.has(+q[1])) delete D.labs[k];
      });
      D.labs[s.id + ':tg' + g] = { dx: (c[0] - u[0]) / A, dy: (c[1] - u[1]) / A };
    });
    done();
    return say(HINT.label);
  }
  {
    const l = T.l,
      c = lined(R(p)),
      o = byId(l.id);
    commit(() => {
      D.labs[l.key] =
        o && o.type !== undefined
          ? (b => ({ dx: (c[0] - R(b)[0]) / A, dy: (c[1] - R(b)[1]) / A, t: V.sub(l.at, b) }))(tb_(o))
          : { p: xy(l.at), dx: (c[0] - l.u[0]) / A, dy: (c[1] - l.u[1]) / A };
    });
    done();
    return say(HINT.label);
  }
}

/* the arrow end moves too */
{
  let g = null;
  const ps = e => {
    const r = cv.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };
  cv.addEventListener(
    'pointerdown',
    e => {
      if (T.k !== 'select' || e.button || !lk) return;
      const l = curLabels().find(x => x.key === lk),
        o = l && !l.tag && byId(l.id);
      if (!o || o.type === undefined || dist(S(V.rot(l.tip || l.u, ds ? 0 : -rot_(page()))), ps(e)) > 9) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      g = { o, k: lk, was: JSON.stringify(D), l, mv: 0 };
      cv.setPointerCapture(e.pointerId);
    },
    true
  );
  cv.addEventListener(
    'pointermove',
    e => {
      if (!g) return;
      e.stopImmediatePropagation();
      let p = M(ps(e));
      const o = byId(g.o.id);
      if (o.k === 'line') p = near(o.pts, p, closed(o)).p;
      if (!tipIn(o, p)) return;
      g.mv = 1;
      D.labs[g.k] = { ...D.labs[g.k], t: V.sub(p, tb_(o)) };
      memo = new Map();
      render();
    },
    true
  );
  cv.addEventListener(
    'pointerup',
    e => {
      if (!g) return;
      e.stopImmediatePropagation();
      const d = g;
      g = null;
      if (d.mv) {
        undoStep(d.was);
        changed();
      }
    },
    true
  );
}
