// A command from an add-on: two clicks say where and which way, and what it answers is put on the plan
const askFrom = (s, length, selected) => {
    const lens = [],
      rest = s.replace(/-?[\d.]+\s*['’](?:\s*-?\s*[\d.]+\s*["”]?)?|-?[\d.]+\s*["”]/g, m => {
        lens.push(r2(parseLen(m.replace(/\s+/g, '')) / 12));
        return ' ';
      });
    return {
      text: s.trim(),
      numbers: (rest.match(/-?\d+(?:\.\d+)?/g) || []).map(Number),
      lengths: lens,
      length,
      selected
    };
  },
  // the answer, checked: where each thing is, in feet
  readShapes = l => {
    if (!Array.isArray(l)) throw Error('draw() has to return a list of shapes.');
    if (l.length > 2000) throw Error('That is ' + l.length + ' shapes. The most is 2,000.');
    return l.map(s => {
      const what = word_(s && s.what, 60);
      if (!what) throw Error('A shape doesn’t say what it is.');
      if (s.at) return { what, at: pair_(s.at), turn: isFinite(+s.turn) ? +s.turn || 0 : 0 };
      return { what, ...shapeLines(s) };
    });
  },
  typeCalled = n => D.types.find(t => t.plan !== 'detail' && sameF(t.name, n));
// from the add-on's feet to the plan: x runs from a toward b
const facing = (a, b) => {
  const d = V.sub(b, a),
    n = Math.hypot(d[0], d[1]),
    u = n > 1e-6 ? [d[0] / n, d[1] / n] : [1, 0];
  return {
    turn: (Math.atan2(u[1], u[0]) * 180) / Math.PI,
    p: q => [a[0] + (u[0] * q[0] - u[1] * q[1]) * 12, a[1] + (u[1] * q[0] + u[0] * q[1]) * 12]
  };
};
function runAddon(a, c, s) {
  if (onDetail() || REFV) return say(c.name + ' draws on a plan.');
  if (c.uses === 'selected') {
    const l = picked().filter(o => o.type !== undefined);
    if (!l.length) return say('Select something first.');
    const f = p => [r2(p[0] / 12), r2(p[1] / 12)],
      sel_ = l
        .slice(0, 500)
        .map(o => ({
          what: ty(o.type).name,
          ...(o.pts ? { points: flat(o.pts, closed(o)).map(f), closed: closed(o) } : { at: f([o.x, o.y]) }),
          width: wide(o) || 0
        }));
    return askAddon(a.key, 'draw', c.i, askFrom(s, 0, sel_))
      .then(r => putShapes(readShapes(r), { turn: 0, p: q => [q[0] * 12, q[1] * 12] }, c))
      .catch(e => addonBad(a, c, e));
  }
  setTool('addon', { a, c, s });
  say('Click where it starts.');
}
const addonBad = (a, c, e) => {
  if (T.k === 'addon') setTool('select');
  say(c.name + ': ' + e.message);
  // one that was stopped is started again, ready for the next try
  if (e.slow) openAddon(a).then(wireAddons);
};
const lenNow = p => r2(dist(xy(dr[0]), xy(p)) / 12);
function addonClick(p) {
  if (!dr.length) {
    dr = [p];
    over();
    return say('Click which way it runs, or type a length.');
  }
  const t = T,
    a = xy(dr[0]),
    b = xy(p);
  if (t.busy || dist(a, b) < 1) return;
  t.busy = true;
  return askAddon(t.a.key, 'draw', t.c.i, askFrom(t.s, lenNow(p)))
    .then(r => {
      // Esc was pressed while it was thinking
      if (T !== t) return;
      putShapes(readShapes(r), facing(a, b), t.c);
    })
    .catch(e => addonBad(t.a, t.c, e));
}
// where it would go, while the pointer moves. One question at a time
function addonGhost() {
  if (!dr.length) return '';
  const t = T,
    n = lenNow(cur);
  if (t.at !== n && !t.asking && !t.busy) {
    t.asking = true;
    askAddon(t.a.key, 'draw', t.c.i, askFrom(t.s, n))
      .then(r => {
        t.got = readShapes(r);
        t.at = n;
        t.asking = false;
        if (T === t) over();
      })
      .catch(e => T === t && addonBad(t.a, t.c, e));
  }
  const G = facing(xy(dr[0]), xy(cur)),
    a = S(xy(dr[0])),
    b = S(xy(cur));
  let d = '';
  (t.got || []).slice(0, 400).forEach(s => {
    const m =
        s.at &&
        ((addedM(s.what) || {}).art || [
          { pts: round_([0, 0], ((typeCalled(s.what) || {}).width_ft || 2) / 2), closed: 1 }
        ]),
      put5 = q => V.add(s.at, V.rot(q, rad(s.turn)));
    (m || [s]).forEach(x => (d += dOf(s.at ? x.pts.map(put5).map(G.p) : x.pts.map(G.p), !!x.closed, S, Z, r1)));
  });
  return `<path d="${d}" fill="none" stroke="${RED}" stroke-width="1.5"/><path d="M${a}L${b}" fill="none" stroke="${RED}" stroke-dasharray="4 3"/>`;
}
function putShapes(l, G, c) {
  if (!l.length) throw Error('It drew nothing.');
  // everything is looked up before anything is drawn, so a mistake leaves the plan as it was
  const K = new Map();
  l.forEach(s => {
    if (!K.has(s.what)) K.set(s.what, typeCalled(s.what) || makeT(s.what));
    const t = K.get(s.what);
    if ((t.kind === 'point') !== !!s.at)
      throw Error(
        t.name +
          (s.at
            ? ' is a ' + (t.kind === 'line' ? 'line' : 'surface') + '. It needs points.'
            : ' is an object. It needs "at".')
      );
    if (t.kind === 'area' && s.pts.length < 3) throw Error(t.name + ' is a surface. It needs three points or more.');
  });
  T = { k: 'select' };
  dr = [];
  let ids;
  commit(() => {
    K.forEach((t, n) => {
      if (D.types.includes(t)) return;
      // two names can make the same new material, one letter apart
      if (D.types.some(x => x.id === t.id)) t.id = tidFor(t.name);
      D.types.push(t);
      addedArt(t, n);
      ownTone(t);
    });
    memo = new Map();
    ids = l.map(s => {
      const t = K.get(s.what);
      if (s.at) {
        const [x, y] = G.p(s.at);
        return put({ k: 'point', type: t.id, x, y, rot: r2(G.turn + s.turn) }).id;
      }
      return put({
        k: t.kind,
        type: t.id,
        pts: s.pts.map(G.p),
        ...(t.kind === 'line' && s.closed ? { closed: true } : {})
      }).id;
    });
  });
  sel = new Set(ids);
  opts();
  over();
  panel();
  say(c.name + ': ' + ids.length + ' drawn.');
}
