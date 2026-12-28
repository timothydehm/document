// What a thing is, by its name: giving it one, joining others of that name, and changing its shape to suit
const isSk = t => !!t && t.look === 'sketch',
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
// the same shape, made of something else. An area opens to a line, and a line with room in it closes to an area
function retype(o, t) {
  if (o.k === 'point') {
    if (t.kind === 'point') o.type = t.id;
    return;
  }
  if (t.kind !== 'line' && o.pts.length < 3 && !o.pts.some(p => p[2])) return;
  const c = closed(o);
  o.k = { area: 'area', line: 'line', point: 'fill' }[t.kind];
  if (o.k === 'line') {
    if (c) o.closed = true;
  } else delete o.closed;
  o.type = t.id;
  delete o.key;
  delete o.pen;
  if (!t.finish) {
    delete o.fin;
    delete o.fins;
  }
}
// some of a kind become a kind of their own, called after what sets them apart, or numbered. Give back the new one
function splitT(l, t, m) {
  const root = t.name.replace(/ \d+$/, ''),
    taken = v => D.types.some(x => sameF(x.name, v)),
    own = m && !root.toLowerCase().includes(m.toLowerCase()) ? m + ' ' + root.toLowerCase() : '',
    n = { ...clone(t), id: tidFor(root), tag: '', tone: '', regular: 'yes', project: 'yes' };
  if (PLANTS.includes(t.look)) n.id = codeFor(root);
  let i = 2;
  while (taken(root + ' ' + i)) i++;
  n.name = own && !taken(own) ? own : root + ' ' + i;
  D.types.splice(D.types.indexOf(t) + 1, 0, n);
  if (D.blocks[t.id]) D.blocks[n.id] = clone(D.blocks[t.id]);
  l.forEach(o => (o.type = n.id));
  memo = new Map();
  if (toned(t)) ownTone(n, toneN(t));
  return n;
}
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
// kinds with nothing left in the drawing go back on the shelf
const putAway = was =>
  was.forEach(id => {
    const x = ty(id);
    if (!isSk(x) && x.plan !== 'base' && !D.items.some(o => o.type === id)) x.project = 'no';
  });
/* these are now one of those. A name that is known is joined. The only ones of their kind are renamed. The rest of a kind
   stays what it was, and these become their own. w: how wide a line becomes. keep: only the name was meant, so what it is made of stays */
function beIt(l, v, { w, keep } = {}) {
  v = cap1(v.trim());
  if (!v || !l.length) return;
  if (l.every(isET)) return nameTrees(l, v);
  const t0 = ty(l[0].type),
    all = new Set(l),
    rest = D.items.some(x => x.type === t0.id && !all.has(x));
  let t = typeNamed(v, l);
  if (t === t0) return void (t.name = v);
  const had = t,
    n = !had && typeFor(v, l),
    kin = !had && kinOf(t0, n, v, l, keep);
  if (kin && !rest && !plainT(t0) && l.every(o => o.type === t0.id)) {
    t0.tag = '';
    return nameT(t0, v);
  }
  if (!had) {
    t = kin ? likeIt(t0, v) : n;
    D.types.splice(D.types.indexOf(t0) + 1, 0, t);
    memo = new Map();
    if (rest || !kin) ownTone(t);
    if (kin && D.blocks[t0.id]) D.blocks[t.id] = clone(D.blocks[t0.id]);
  }
  joinT(t);
  const was = new Set(l.map(o => o.type));
  let no = 0;
  l.forEach(o => {
    if (kin) o.type = t.id;
    else if (become(o, t, w) === false) return no++;
    if (o.note !== '-') delete o.note;
  });
  memo = new Map();
  putAway(was);
  if (no) queueMicrotask(() => say((no > 1 ? no + ' of them have' : 'It has') + ' no room to be that.'));
}
// whether a new name leaves it the same kind of thing. A tree stays a tree whatever it is called, unless the name is a kind of thing that it is not
function kinOf(t0, n, v, l, keep) {
  if (isSk(t0) || t0.plan === 'base') return false;
  if (keep) return t0.look !== 'lawn' || l[0].k !== 'area';
  if (PLANTS.includes(t0.look))
    return PLANTS.includes(n.look) ? T_LOOK.includes(t0.look) || !T_LOOK.includes(n.look) : !sorted_(v);
  const m = MADE_W(v);
  return (
    !plainT(t0) &&
    (n.look === t0.look || !sorted_(v)) &&
    !(m && catOf(m) !== catOf(madeOf(t0))) &&
    l.every(o => (t0.kind === 'line') === (o.k === 'line'))
  );
}
// a new kind that starts as this one. A plant takes the size and the botanical name of its new name
function likeIt(t0, v) {
  const pl = PLANTS.includes(t0.look),
    t = {
      ...clone(t0),
      id: pl ? codeFor(v) : tidFor(v),
      name: v,
      tag: '',
      ...(pl ? PLAIN_ : { notes: '' }),
      project: 'yes',
      regular: 'yes'
    };
  if (!pl) return t;
  if (sortOf(v)[0] === 'evergreen' && t0.look === 'tree') t.look = 'evergreen';
  Object.assign(t, sizeFor(v));
  t.botanical = botOf(v);
  return t;
}
// a new name typed on a label or in the table
function nameO(l, v) {
  const t = ty(l[0].type),
    had = typeNamed(v, l);
  if (!v.trim() || v.trim() === t.name) return;
  commit(() => beIt(l, v, { keep: true }));
  const n = ty(l[0].type),
    rest = D.items.filter(x => x.type === t.id).length;
  if (n === t) return;
  if (had) say('One of the ' + n.name.toLowerCase() + ' now.');
  else if (rest)
    say(
      n.name +
        ' is its own thing now. ' +
        (rest > 1 ? 'The other ' + rest + ' are' : 'The other one is') +
        ' still ' +
        t.name.toLowerCase() +
        '.'
    );
}
