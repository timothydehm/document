// Saying what a thing is, by typing with it selected. What is typed is read, and put where it belongs: brick path is what it is, 6' high is its height
let SAYING = false, // "/" was pressed: every word is about what is selected, none is a command
  JUST = null; // what the drawing tool placed last, while nothing else has happened
// what the words are about: what is selected, or what was just placed
const tellOf = () => {
    if (REFV || ds || onDetail() || !tabE.hidden) return [];
    if (T.k === 'draw') {
      const o = !dr.length && !T.par && JUST && JUST.n === edits && byId(JUST.id);
      return o && o.type === opt.type && !isG(o) ? [o] : [];
    }
    if (T.k !== 'select') return [];
    const o = lk && labelOwner();
    return o ? [o] : picked().filter(o => o.type !== undefined && !isF(o) && !isG(o) && o.id >= 0);
  },
  isSk = t => !!t && t.look === 'sketch',
  // nothing says yet what it is, so a name is the first thing it needs
  blank_ = o => isSk(ty(o.type)) || (isET(o) ? !o.sp : PLANTS.includes(ty(o.type).look) && plainT(ty(o.type))),
  openL = o => !!o.pts && !closed(o),
  PATHW = /\b(path|walk|walkway|sidewalk|drive|driveway|road|lane|trail|alley|strip)$/i,
  sorted_ = v => SORTS.some(s => s[2].test(v.trim())),
  // a type that goes by this name already, if these can be one
  typeNamed = (v, l) =>
    D.types.find(
      t =>
        sameF(t.name, v) &&
        !['detail', 'grade'].includes(t.plan) &&
        !isET({ type: t.id }) &&
        l.every(o => (o.k === 'point' ? t.kind === 'point' : t.kind !== 'point' || PLANTS.includes(t.look)))
    ),
  // a new one of that name, of the kind these shapes can be
  typeFor = (v, l) => {
    const n = makeT(v),
      pl = PLANTS.includes(n.look);
    if (l[0].k === 'point') return n.kind === 'point' ? n : makeT(v, 'point');
    if (n.kind === 'point') return pl ? n : makeT(v, l.every(openL) ? 'line' : 'area');
    // a word that says nothing about its kind is what was drawn: a line, or an area
    return l.every(openL) && n.kind === 'area' && !sorted_(v) && !madeOf(n) && !PATHW.test(v) ? makeT(v, 'line') : n;
  };
// a line given a width: its two sides, and square ends or round ones
function bandPts(p, d, rd) {
  const a = offsetPath(p, false, d / 2),
    b = offsetPath(p, false, -d / 2);
  if (!a || !b) return null;
  const c = revPath(b),
    k = [1, -1]
      .map(k => [
        k,
        V.dot(V.sub(at({ a: xy(a[a.length - 1]), b: xy(c[0]), k }, 0.5), a[a.length - 1]), tan(segs(p).pop(), 1))
      ])
      .sort((x, y) => y[1] - x[1])[0][0],
    e = p => (rd ? [...xy(p), k] : xy(p));
  return [...a.slice(0, -1), e(a[a.length - 1]), ...c.slice(0, -1), e(c[c.length - 1])];
}
const bandW = v => (/\b(drive|driveway|road|lane|alley)$/i.test(v) ? 120 : 60);
// one shape becomes one of these, and changes its kind if it has to
function become(o, t, w) {
  if (o.k === 'point') return void (o.type = t.id);
  if (openL(o) && t.kind === 'area') {
    const p = bandPts(o.pts, w || bandW(t.name));
    if (!p) return false;
    o.pts = p;
    o.closed = true;
  }
  if (openL(o) && t.kind === 'point') Object.assign(o, { k: 'fill', row: 1, type: t.id });
  else {
    if (t.kind !== 'line' && o.pts.length < 3 && !o.pts.some(p => p[2])) return false;
    delete o.row;
    if (!openL(o) || t.kind === 'line') retype(o, t);
  }
  if (t.kind !== 'line') delete o.w;
  delete o.pen;
}
/* these are now one of those. A name that is known is joined. A new one is made, and what they were before stays as it was for the rest */
function beIt(l, v, w) {
  v = cap1(v.trim());
  if (!v || !l.length) return;
  if (l.every(isET)) return nameTrees(l, v);
  const t0 = ty(l[0].type),
    all = new Set(l),
    pl = PLANTS.includes(t0.look),
    s = sortOf(v)[0],
    m = MADE_W(v);
  let t = typeNamed(v, l);
  if (t === t0) return void (t.name = v);
  if (!t) {
    const rest = D.items.some(x => x.type === t0.id && !all.has(x)),
      n = typeFor(v, l),
      // a tree stays a tree whatever it is called, unless the name is a kind of thing that it is not
      kin = pl
        ? PLANTS.includes(n.look)
          ? T_LOOK.includes(t0.look) || !T_LOOK.includes(n.look)
          : !sorted_(v)
        : !isSk(t0) &&
          t0.plan !== 'base' &&
          !plainT(t0) &&
          (n.look === t0.look || !sorted_(v)) &&
          !(m && catOf(m) !== catOf(madeOf(t0))) &&
          l.every(o => (t0.kind === 'line') === (o.k === 'line'));
    if (kin && !rest && !plainT(t0) && l.every(o => o.type === t0.id)) {
      t0.tag = '';
      nameT(t0, v);
      if (pl && !t0.botanical) t0.botanical = latinOf(v);
      return;
    }
    t = kin
      ? {
          ...clone(t0),
          id: pl ? codeFor(v) : tidFor(v),
          name: v,
          tag: '',
          shortcut: '',
          ...(pl ? PLAIN_ : { notes: '' }),
          project: 'yes',
          regular: 'yes'
        }
      : n;
    if (kin && pl) {
      if (s === 'evergreen' && t0.look === 'tree') t.look = s;
      if (DEF_.some(d => SPECIES.has(d.id) && sameF(d.name, v)))
        ['width_ft', 'height_ft'].forEach(k => (t[k] = n[k]));
      t.botanical = botOf(v);
    }
    D.types.splice(D.types.indexOf(t0) + 1, 0, t);
    memo = new Map();
    ownTone(t);
  }
  joinT(t);
  const was = new Set(l.map(o => o.type));
  let no = 0;
  l.forEach(o => {
    if (become(o, t, w) === false) return no++;
    if (o.note !== '-') delete o.note;
  });
  memo = new Map();
  was.forEach(id => {
    const x = ty(id);
    if (!isSk(x) && x.plan !== 'base' && !D.items.some(o => o.type === id)) x.project = 'no';
  });
  if (no) queueMicrotask(() => say((no > 1 ? no + ' of them have' : 'It has') + ' no room to be that.'));
}
/* what can be said about these, as a row of the table that holds only them */
const rowOf = (l, t = ty(l[0].type)) => ({
    k: '',
    id: t.id,
    t,
    ids: l.map(o => o.id),
    has: !t.plan || t.plan !== 'base'
  }),
  FACTW = {
    name: 'name|called|call it',
    botanical: 'botanical name|botanical|latin',
    material: 'material|made of',
    finish: 'finish|color',
    pattern: 'pattern|texture|hatch',
    piece: 'piece size|piece|pieces|boards',
    size: 'planting size|size|caliper',
    trunk: 'trunk|dbh',
    root: 'root|roots',
    price: 'price|cost|unit cost',
    note: 'note|notes',
    width: 'width|wide|spread|diameter|canopy',
    height: 'height|tall|high',
    spacing: 'spacing|apart|on center',
    gap: 'mulch gap',
    tone: 'tone'
  },
  TAILW = [
    [/^(wide|across|spread|canopy|diameter)$/, 'width'],
    [/^(high|tall)$/, 'height'],
    [/^(trunk|dbh)$/, 'trunk'],
    [/^(apart|on center|o\.?c\.?)$/, 'spacing'],
    [/^(cal|caliper|container|cont|gallon|gal|ht)\.?$/, 'size']
  ],
  MEAS = /^(\d[\d.'"’”\s\/-]*(?:ft|feet|foot|in|inch(?:es)?)?\.?)\s*([a-z. ]+)$/i,
  // 6' high and $12 say something about a thing, and are never its name
  factish = v => {
    const m = MEAS.exec(v.trim());
    return /^\s*\$/.test(v) || !!(m && TAILW.some(([r]) => r.test(m[2].trim().toLowerCase())));
  },
  colsFor = q =>
    isSk(q.t) ? COLS().slice(0, 1) : q.t ? COLS().filter(c => c.on(q) && !(c.ro && c.ro(q)) && c.put) : [];
// one phrase read as a fact: which column, and what goes in it. sure: it can be nothing else
function readFact(p, q) {
  const C = colsFor(q),
    c = k => C.find(c => c.k === k),
    l = p.toLowerCase(),
    out = [],
    add = (k, v, sure, own) => {
      const x = c(k);
      if (x && v && !out.some(o => o.c.k === k && o.v === v)) out.push({ c: x, v, sure, own });
    };
  // material brick
  C.forEach(x => {
    if (x.k === 'name') return;
    const w = (FACTW[x.k] || '')
      .split('|')
      .concat(x.h.toLowerCase())
      .filter(Boolean)
      .find(w => l === w || l.startsWith(w + ' ') || l.startsWith(w + ':'));
    if (!w) return;
    const v = p
      .slice(w.length)
      .replace(/^[\s:]+/, '')
      .trim();
    // the choices it has, once there are a few letters to go by
    const opts_ = x.list && v ? x.list(q).filter(o => hits(o.toLowerCase().split(/\s+/), v.toLowerCase())) : [];
    if (opts_.length && !opts_.some(o => sameF(o, v))) {
      opts_.slice(0, 5).forEach(o => add(x.k, o, 1));
      if (!['pattern', 'tone', 'count'].includes(x.k)) add(x.k, v, 1);
    } else if (v) add(x.k, opts_.find(o => sameF(o, v)) || v, 1);
    else if (!out.length) out.push({ c: x, v: '', sure: 1 });
  });
  if (out.length) return out;
  // $12, or 12/SF
  let m =
    /^\$\s*([\d.,]+)\s*(?:\/|per |each|a )?.*$/.exec(l) || /^([\d.,]+)\s*(?:\/|per )\s*(?:sf|lf|ea|each)$/.exec(l);
  if (m) add('price', m[1], 1);
  // 6' high
  m = MEAS.exec(p.trim());
  if (m) {
    const k = (TAILW.find(([r]) => r.test(m[2].trim().toLowerCase())) || [])[1];
    if (k) add(k, k === 'size' ? p.trim() : m[1].trim(), 1);
  }
  // only a measurement: any of the ones it could be
  if (/^\d[\d.'"’”\s\/-]*$/.test(l) && /['"’”]/.test(l)) {
    const small = /["”]\s*$/.test(l) && !/['’]/.test(l);
    (small ? ['trunk', 'width', 'height'] : ['height', 'width', 'spacing']).forEach(k => add(k, p.trim(), 1));
  }
  if (out.length) return out;
  // 4" concrete over 4" base
  if (/\sover\s/i.test(p) || (/^\d[\d./ ]*["”]\s*\p{L}/u.test(p) && MADE_W(p))) add('material', p.trim(), 1);
  // one word that is on one of its lists
  if (l.length > 2)
    ['root', 'finish', 'material', 'pattern'].forEach(k => {
      const x = c(k);
      if (!x) return;
      const L = x.list(q).concat(k === 'finish' ? FSUG.flatMap(f => f[1]) : []),
        o =
          L.find(o => sameF(o, l)) ||
          (k === 'pattern'
            ? l.length > 6 && L.find(o => o.toLowerCase().split(', ').includes(l))
            : L.find(o => o.toLowerCase().startsWith(l)));
      // honed is a finish and nothing else. Gravel is a pattern, and a thing too
      if (o)
        add(
          k,
          o,
          0,
          k !== 'material' &&
            o.toLowerCase().split(', ').includes(l) &&
            !typeNamed(l, []) &&
            !STOCK.some(s => sameF(s.n || '', l))
        );
    });
  return out;
}
// a change for some of a kind, when a kind holds the fact: they are split off first, so the others stay as they were
function setFact(l, c, v, every) {
  const t = ty(l[0].type),
    q = rowOf(l),
    set = new Set(l),
    rest = D.items.filter(o => o.type === t.id && !o.only && !set.has(o));
  if (isET(l[0]) || (c.k === 'height' && t.kind === 'area')) return c.put(q, v);
  if (every || !rest.length) return c.put({ ...q, ids: [...q.ids, ...rest.map(o => o.id)] }, v);
  if (c.k === 'finish') {
    const n = cap1(v.replace(/\s+finish$/i, ''));
    learnF(t, n);
    return l.forEach(o => (o.fin = getF(t, n).n));
  }
  if (c.k === 'width' && !thin_(t)) return toFt(v) ? l.forEach(o => (o.w = toFt(v))) : undefined;
  if (c.k === 'note' && l.length === 1) return setSay(l[0], v);
  const n = splitT(l, t, c.k === 'material' ? MADE_W(v) : '');
  c.put(rowOf(l, n), v);
}
const restOf = l => {
  const s = new Set(l.map(o => o.id));
  return D.items.filter(o => o.type === l[0].type && !o.only && !s.has(o.id)).length;
};
/* what the words would do, best first. Each says where it will go before it goes there */
function describe(l, q) {
  q = q.trim();
  if (!l.length) return [];
  const same = l.every(o => o.type === l[0].type),
    q0 = same ? rowOf(l) : null,
    many = l.length > 1 ? 'all ' + l.length + ' selected' : '',
    out = [],
    go = (acts, m) => () => {
      const ids = l.map(o => o.id),
        tool = T.k === 'draw',
        n = edits;
      commit(() => acts.forEach(a => a(ids.map(byId).filter(Boolean))));
      const o = byId(ids[0]);
      if (!o || edits === n) return;
      if (tool) {
        if (o.type !== opt.type && ty(o.type).kind === 'point') drawT(ty(o.type));
        JUST = { id: o.id, n: edits };
      } else {
        sel = new Set(ids.filter(byId));
        lk = null;
        opts();
        over();
        panel();
      }
      say(m);
    },
    fact = (f, every) => a => setFact(a, f.c, f.v, every),
    words = f => f.c.h + ': ' + (f.c.k === 'price' ? '$' : '') + f.v,
    done = f => cap1(words(f)) + '.';
  if (!q) {
    // everything there is to say about it, and what it says now
    return (q0 ? colsFor(q0) : []).map(c => ({
      s: 1,
      t: c.k === 'name' ? 'What it is' : c.h,
      h: String((c.k === 'name' && isSk(q0.t) ? '' : c.get(q0)) || '\u2014'),
      c: '',
      go: () => (c.k === 'name' ? sayIt(isSk(q0.t) ? '' : q0.t.name) : sayIt(c.h.toLowerCase() + ' '))
    }));
  }
  // a note is all one, commas and all
  const parts = (/^notes?\b/i.test(q) ? [q] : q.split(/\s*,\s+|,(?=[^\d\s])/)).map(x => x.trim()).filter(Boolean),
    f0 = q0 ? readFact(parts[0], q0) : [],
    sure = f0.some(f => f.sure),
    // facts after the first comma are about what it is by then
    tail = t => parts.slice(1).map(p => readFact(p, rowOf(l, t)).find(f => f.v)),
    ok = r => r.every(Boolean);
  f0.forEach((f, i) => {
    if (!f.v) {
      out.push({
        s: 140,
        t: f.c.h,
        h: String(f.c.get(q0) || '\u2014'),
        c: '',
        go: () => sayIt(f.c.h.toLowerCase() + ' ')
      });
      return;
    }
    const r = i ? [] : tail(q0.t);
    if (!ok(r)) return;
    const n = isET(l[0]) || (f.c.k === 'height' && q0.t.kind === 'area') ? 0 : restOf(l),
      L_ = [f, ...r],
      e = (every, h, s) =>
        out.push({
          s,
          t: L_.map((x, i) => (i ? words(x).toLowerCase() : words(x))).join(', '),
          h,
          c: '',
          fact: 1,
          sure: f.sure,
          go: go(
            L_.map(x => fact(x, every)),
            L_.map(done).join(' ')
          )
        });
    // the same as typing in its row: it goes for all of them. How wide a plant is, each has its own
    const s = (f.sure ? 135 : f.own ? 130 : 112) - i,
      own = f.c.k === 'width' && !thin_(q0.t) ? 0.5 : 0;
    e(false, n ? (l.length > 1 ? 'only these ' + l.length : 'only this one') : many, s - (n ? 0.4 : 0) + own);
    if (n) e(true, 'all ' + (n + l.length) + ', ' + q0.t.name.toLowerCase(), s);
  });
  // a name. The size after it is how wide it is
  if (!sure && !factish(parts[0]) && /\p{L}{2}/u.test(parts[0])) {
    const nm = /^(?:(?:change |turn |make )?(?:it |this )?(?:in)?to |make it |it is |it's )(?:an? )?(.+)$/i.exec(
        parts[0]
      ),
      p0 = nm ? nm[1] : parts[0],
      m = /^(.*\p{L}\S*)\s+(\d[\d.]*\s*(?:'|’|ft\b|feet\b)[\d\s."”-]*)$/iu.exec(p0),
      say0 = m && (l.every(openL) || l[0].k === 'point') ? m[1] : p0,
      w = say0 !== p0 ? parseLen(m[2]) : 0,
      low = say0.toLowerCase(),
      had = new Set(),
      name = (v, s, latin) => {
        if (had.has(v.toLowerCase())) return;
        const t = l.every(isET) ? ty(l[0].type) : typeNamed(v, l) || typeFor(v, l);
        if (l.some(o => o.k === 'point') && (t.kind !== 'point' || l.some(o => o.k !== 'point'))) return;
        if (t.id === l[0].type && same && !isET(l[0]) && sameF(t.name, v)) return;
        had.add(v.toLowerCase());
        const r = tail(t);
        if (!ok(r)) return;
        const band = l.every(openL) && t.kind === 'area',
          h = [
            latin || (PLANTS.includes(t.look) ? latinOf(v) : ''),
            band ? fmt(w || bandW(v)) + ' wide' : w ? fmt(w) + ' across' : '',
            ...r.map(f => words(f).toLowerCase()),
            many
          ].filter(Boolean);
        out.push({
          s,
          t: 'Make it ' + v,
          h: h[0] ? h.join(', ') : { area: 'area', line: 'line' }[t.kind] || '',
          c: '',
          go: go(
            [
              a => beIt(a, v, w),
              ...(w && !band ? [a => a.forEach(o => (o.w = r2(w / 12)))] : []),
              ...r.map(f => fact(f, false))
            ],
            cap1(v) + (r.length ? '. ' + r.map(done).join(' ') : '.')
          )
        });
      };
    // what is already here, then what it knows, by how they start or by a word in them
    // oak and brick are names by themselves. Japanese is the start of one
    let whole = !!MADE_W(say0);
    const starts = [],
      holds = [],
      see = (n, latin, here_) => {
        const x = n.toLowerCase();
        // one that is in the drawing already: mulch is the mulch bed, not a second row like it
        if (here_ && x.startsWith(low + ' ')) return name(n, 128, latin);
        whole = whole || x.endsWith(' ' + low);
        if (x === low) starts.unshift([n, latin]);
        else if (x.startsWith(low)) starts.push([n, latin]);
        else if (hits(x.split(/\s+/), low)) holds.push([n, latin]);
      };
    if (low.length > 2) {
      D.types
        .filter(t => inProj(t) && !['detail', 'grade'].includes(t.plan) && !isSk(t) && !isET({ type: t.id }))
        .forEach(t =>
          see(
            t.name,
            '',
            D.items.some(o => o.type === t.id)
          )
        );
      if (l[0].k !== 'point' || !PLANTS.includes(ty(l[0].type).look)) STOCK.forEach(s => s.n && see(s.n));
      LATIN.forEach(([c, b]) => {
        if (b.toLowerCase().startsWith(low)) starts.push([cap1(c), b]);
        else see(cap1(c), b);
      });
      starts.slice(0, 4).forEach(([n, b], i) => name(n, 125 - i, b));
      name(cap1(say0), starts.length && !whole ? 115 : 126);
      holds.slice(0, 3).forEach(([n, b], i) => name(n, 110 - i, b));
    }
  }
  return out.sort((a, b) => b.s - a.s).slice(0, 8);
}
// open the box to say something about what is selected
function sayIt(v = '') {
  if (!tellOf().length) return say('Select something first.');
  SAYING = true;
  toBar(v);
}
