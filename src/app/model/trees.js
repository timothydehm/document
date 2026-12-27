// Existing trees: one material, each tree with its own species and trunk
// a tree that is already there has a trunk you could walk into. Until it is measured, the trunk is a guess from the spread
const oldTree = o =>
    o.k === 'point' && !o.in && !o.only && o.type !== undefined && ['tree', 'evergreen'].includes(ty(o.type).look),
  trunkOf = o => o.trunk || Math.max(2, Math.round(wide(o) / 1.5));
const isET = o =>
    !!o && o.type !== undefined && /^existing tree$/i.test(ty(o.type).name) && PLANTS.includes(ty(o.type).look),
  trN = o => [o.trunk ? inch(o.trunk) : '', (o.sp || 'tree').toLowerCase()].filter(Boolean).join(' '),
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
      delete o.grp;
      o.type = et();
    } else if (o.in && old && !o.from) {
      const n = o.sp || 'Tree',
        x = D.types.find(x => T_(x) && x !== t && sameF(x.name, n)) || (q => (D.types.push(q), q))(makeT(n, 'tree'));
      x.project = 'yes';
      o.type = x.id;
      delete o.sp;
      delete o.trunk;
    }
  });
  if (was.size) {
    memo = new Map();
    was.forEach(t => {
      if (!D.items.some(o => o.type === t.id)) t.project = 'no';
    });
  }
}
