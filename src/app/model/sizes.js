// How wide and tall things are: the size of the kind, unless one was given its own
// where each size is kept: on the thing itself, and on its kind
const SIZES = { w: 'width_ft', h: 'height_ft' },
  // these are sized one by one. A block is stretched from the size it was made at, and an existing tree is measured
  oneByOne = (t, k) =>
    t.plan === 'grade' ||
    isET({ type: t.id }) ||
    !!(D.blocks || {})[t.id] ||
    (t.kind !== 'point' && !(k === 'w' && t.kind === 'line' && t.width_ft));
// a size for all of a kind, and none left with a size of its own
function sizeAll(t, k, n) {
  const l = D.items.filter(o => o.type === t.id && !o.only);
  if (oneByOne(t, k) && l.length) return l.forEach(o => (o[k] = n));
  tieN(t, () => (t[SIZES[k]] = n));
  l.forEach(o => delete o[k]);
}
// when every one of a kind was given the same size, that is the size of the kind, and the next one is drawn that way
function evenSizes() {
  const m = new Map();
  D.items.forEach(o => {
    if (o.type !== undefined && !o.only) m.set(o.type, [...(m.get(o.type) || []), o]);
  });
  m.forEach((l, id) => {
    const t = ty(id);
    Object.keys(SIZES).forEach(k => {
      if (oneByOne(t, k) || l.some(o => o[k] === undefined || o[k] !== l[0][k])) return;
      t[SIZES[k]] = l[0][k];
      l.forEach(o => delete o[k]);
    });
  });
}
