// Existing trees: one material, each tree with its own species and trunk
// a tree that is already there has a trunk you could walk into. Until it is measured, the trunk is a guess from the spread
const oldTree = o =>
    o.k === 'point' && !o.in && !o.only && o.type !== undefined && ['tree', 'evergreen'].includes(ty(o.type).look),
  trunkOf = o => o.trunk || Math.max(2, Math.round(wide(o) / 1.5));
const isET = o =>
    !!o && o.type !== undefined && /^existing tree$/i.test(ty(o.type).name) && PLANTS.includes(ty(o.type).look),
  trN = o => [o.trunk ? inch(o.trunk) : '', (o.sp || 'tree').toLowerCase()].filter(Boolean).join(' '),
  // the botanical name of a species: from another tree of it, or from the list of common ones
  botOf = n => {
    const x = D.items.find(o => isET(o) && o.bot && sameF(o.sp || '', n)),
      t = [...D.types, ...DEF_].find(t => T_LOOK.includes(t.look) && t.botanical && sameF(t.name, n));
    return x ? x.bot : t ? t.botanical : latinOf(n);
  },
  T_LOOK = ['tree', 'evergreen'],
  treeSum = ids => {
    const m = new Map();
    ids
      .map(byId)
      .filter(isET)
      .forEach(o => m.set(trN(o), (m.get(trN(o)) || 0) + 1));
    return [...m];
  },
  treeSay = ids => {
    const l = treeSum(ids);
    return l.length === 1 && l[0][0] === 'tree' ? '' : l.map(([n, k]) => (k > 1 ? k + ' × ' : '') + n).join(', ');
  };
/* each existing tree is its own thing: its species, trunk, spread and height. Trees that read the same share a row of the table, so a change there is for the ones selected, or for all of the row when none is */
function nameTrees(l, v) {
  v = cap1(v.trim());
  if (!v || !l.length) return;
  const all = new Set(l),
    was = l[0].sp || '',
    split = D.items.some(o => isET(o) && !all.has(o) && sameF(o.sp || '', was)),
    b = botOf(v);
  l.forEach(o => {
    o.sp = v;
    // the name it had was for another species, unless the whole species was renamed
    if (b) o.bot = b;
    else if (split) delete o.bot;
  });
}
// a botanical name goes with the species, so every tree of it gets the same one
function botTrees(l, v) {
  const n = new Set(l.map(o => (o.sp || '').toLowerCase()).filter(Boolean));
  [...l, ...D.items.filter(o => isET(o) && n.has((o.sp || '').toLowerCase()))].forEach(o => {
    if (v) o.bot = v;
    else delete o.bot;
  });
}
function treeFix() {
  const was = new Set(),
    T_ = t => t.plan === 'plant' && ['tree', 'evergreen'].includes(t.look);
  let id = '';
  const et = () => {
    if (id) return id;
    let t = D.types.find(t => /^existing tree$/i.test(t.name) && T_(t));
    if (!t) {
      t = clone(BASIC_.get('ET'));
      if (D.types.some(x => x.id === 'ET')) t.id = codeFor('Existing tree');
      D.types.push(t);
    }
    t.project = 'yes';
    return (id = t.id);
  };
  D.items.forEach(o => {
    if (o.k !== 'point' || o.only || o.type === undefined) return;
    const t = ty(o.type);
    if (!T_(t)) return;
    const old = /^existing tree$/i.test(t.name);
    if (!o.in && !old) {
      was.add(t);
      if (!o.sp && !/^(new )?tree$/i.test(t.name)) o.sp = t.name;
      if (!o.w) o.w = t.width_ft;
      if (!o.h && t.height_ft) o.h = t.height_ft;
      if (!o.bot && t.botanical) o.bot = t.botanical;
      delete o.grp;
      o.type = et();
    } else if (o.in && old && !o.from) {
      const n = o.sp || 'Tree',
        x = D.types.find(x => T_(x) && x !== t && sameF(x.name, n)) || (q => (D.types.push(q), q))(makeT(n, 'tree'));
      x.project = 'yes';
      o.type = x.id;
      delete o.sp;
      delete o.trunk;
      if (o.bot && !x.botanical) x.botanical = o.bot;
      delete o.bot;
    }
  });
  if (was.size) {
    memo = new Map();
    was.forEach(t => {
      if (!D.items.some(o => o.type === t.id)) t.project = 'no';
    });
  }
}
