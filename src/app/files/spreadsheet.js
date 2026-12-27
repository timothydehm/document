// Rows pasted or read from a spreadsheet. Any extra column comes along
const HEAD = {
  code: 'id',
  key: 'id',
  'plant key': 'id',
  'plant code': 'id',
  symbol: 'id',
  abbreviation: 'id',
  abbr: 'id',
  id: 'id',
  'botanical name': 'botanical',
  'botanical name / cultivar': 'botanical',
  'scientific name': 'botanical',
  'latin name': 'botanical',
  species: 'botanical',
  common: 'name',
  'common name': 'name',
  plant: 'name',
  'size at planting': 'size',
  'planting size': 'size',
  'container size': 'size',
  caliper: 'size',
  'root type': 'root',
  rootball: 'root',
  'root ball': 'root',
  container: 'root',
  spacing: 'spacing_ft',
  'on center': 'spacing_ft',
  'mature width': 'width_ft',
  'mature spread': 'width_ft',
  spread: 'width_ft',
  width: 'width_ft',
  'mature height': 'height_ft',
  height: 'height_ft',
  price: 'unit_cost',
  'unit price': 'unit_cost',
  cost: 'unit_cost',
  note: 'notes',
  comments: 'notes',
  type: 'sort',
  category: 'sort',
  'plant type': 'sort',
  color: 'skip',
  quantity: 'skip',
  qty: 'skip',
  count: 'skip',
  total: 'skip'
};
const headKey = h => {
    const k = String(h)
      .trim()
      .toLowerCase()
      .replace(/\s*\((ft|feet|in|inches|')\)/, '')
      .replace(/\s*\/\s*/g, ' / ')
      .replace(/\s+/g, ' ');
    return TC.includes(k.replace(/ /g, '_')) ? k.replace(/ /g, '_') : HEAD[k] || k;
  },
  readRows = t => {
    const f = t.replace(/^\s*\n/, '').split('\n')[0] || '';
    if (!f.includes('\t')) return uncsv(t);
    const q = t
      .replace(/\r/g, '')
      .split('\n')
      .map(l =>
        l
          .split('\t')
          .map(c =>
            /[",\n]/.test(c) && !(c[0] === '"' && c.endsWith('"') && c.length > 1)
              ? '"' + c.replace(/"/g, '""') + '"'
              : c
          )
          .join(',')
      )
      .join('\n');
    return uncsv(q);
  };
function codeFor(n) {
  const w = String(n)
      .replace(/['"‘’“”].*$/, '')
      .replace(/[^\p{L} ]/gu, ' ')
      .trim()
      .split(/\s+/)
      .filter(x => x.toLowerCase() !== 'x')
      .map(x => x.toUpperCase()),
    used = c => D.types.some(t => t.id.toUpperCase() === c),
    a = w[0] || 'P',
    b = w[1] || a.slice(1) || 'X',
    L = [a[0] + b[0], a[0] + b.slice(0, 2), a.slice(0, 2) + b[0], a.slice(0, 2) + b.slice(0, 2)];
  const c = L.find(c => !used(c));
  if (c) return c;
  let i = 2;
  while (used(L[0] + i)) i++;
  return L[0] + i;
}
function plantType(r) {
  const s = ((r.sort || '') + ' ' + (r.group || '') + ' ' + (r.botanical || '') + ' ' + (r.name || '')).toLowerCase(),
    n = k => parseFloat(String(r[k] || '').replace(/[$,]/g, '')) || 0,
    sz = String(r.size || '').toLowerCase(),
    look = /evergreen tree|conifer|\bpin(e|us)\b|picea|spruce|juniperus virg|thuja|tsuga|abies|cedar/.test(s)
      ? 'evergreen'
      : /shrub|bush/.test(s)
        ? 'shrub'
        : /perennial|grass|forb|fern|groundcover|sedge|plug/.test(s + sz)
          ? 'perennial'
          : /tree/.test(s) || /cal/.test(sz) || n('width_ft') >= 12
            ? 'tree'
            : 'shrub',
    w = { tree: 25, evergreen: 20, shrub: 5, perennial: 2 }[look],
    W = n('width_ft') || w;
  return {
    id: '',
    name: '',
    plan: 'plant',
    group: { tree: 'Trees', evergreen: 'Trees', shrub: 'Shrubs', perennial: 'Perennials' }[look],
    kind: 'point',
    look,
    weight: look === 'perennial' ? 'fine' : 'light',
    order: 0,
    fill: 'none',
    layers: '',
    base_past_edge_in: 0,
    width_ft: W,
    height_ft: n('height_ft') || W,
    spacing_ft: n('spacing_ft') || r2(W * 0.8),
    mulch_ring_ft: look === 'tree' || look === 'evergreen' ? 6 : 0,
    clear_in: look === 'perennial' ? 3 : 6,
    unit_cost: 0,
    botanical: '',
    size: '',
    root: '',
    notes: ''
  };
}
// bring rows in: match by key or botanical name, change only what the sheet has, keep columns Trace has never seen
function addRows(txt) {
  const rows = readRows(txt)
    .map(r =>
      Object.fromEntries(
        Object.entries(r)
          .map(([k, v]) => [headKey(k), String(v).trim()])
          .filter(([k]) => k && k !== 'skip')
      )
    )
    .filter(r => r.id || r.botanical || r.name);
  if (!rows.length) return 'No rows found. First row must be column names.';
  let a = 0,
    u = 0;
  const was = (D.cols || []).length;
  commit(() => {
    D.cols = D.cols || [];
    rows.forEach(r => {
      const low = s => String(s || '').toLowerCase();
      let t =
        r.plan && r.plan !== 'plant' && r.name
          ? D.types.find(t => low(t.name) === low(r.name) && (t.plan === 'detail') === (r.plan === 'detail')) ||
            D.types.find(t => low(t.id) === low(r.id) && plainT(t) && !usedT().has(t.id))
          : r.id
            ? D.types.find(t => low(t.id) === low(r.id))
            : D.types.find(
                t =>
                  (r.botanical && low(t.botanical) === low(r.botanical)) ||
                  (!r.botanical && low(t.name) === low(r.name))
              );
      if (t) plainT(t) && !usedT().has(t.id) ? a++ : u++;
      else {
        t = {
          ...plantType(r),
          id:
            r.id && !D.types.some(x => x.id === r.id)
              ? r.id.replace(/[|:"<>]/g, '')
              : r.plan && r.plan !== 'plant'
                ? tidFor(r.name || r.id)
                : codeFor(r.botanical || r.name)
        };
        if (r.plan && PLANS[r.plan] && ['area', 'line', 'point'].includes(r.kind)) {
          t.plan = r.plan;
          t.kind = r.kind;
          t.look = LOOK[r.look] ? r.look : { area: 'lawn', line: 'edging', point: 'shrub' }[r.kind];
        }
        t.name = r.name || r.botanical || t.id;
        const i = D.types.map(x => x.plan).lastIndexOf('plant');
        D.types.splice(t.plan === 'plant' && i >= 0 ? i + 1 : D.types.length, 0, t);
        a++;
      }
      if (t.plan !== 'detail') t.project = t.regular = 'yes';
      Object.entries(r).forEach(([k, v]) => {
        if (!v || ['id', 'sort', 'plan', 'kind', 'look'].includes(k)) return;
        if (TN.has(k)) {
          const n = parseFloat(v.replace(/[$,]/g, ''));
          if (isFinite(n)) t[k] = n;
        } else if (k === 'fill') {
          if (FILLS[v]) t.fill = v;
        } else if (k === 'weight') {
          if (PEN[v]) t.weight = v;
        } else {
          if (!TC.includes(k) && !D.cols.includes(k)) D.cols.push(k);
          t[k] = v;
        }
      });
    });
  });
  const c = D.cols.length - was;
  return (
    [a && a + ' added', u && u + ' updated', c && c + ' new column' + (c > 1 ? 's' : '')].filter(Boolean).join(', ') +
    '.'
  );
}
// a new key follows the plant everywhere it is used
const codesOf = n => {
  const w = String(n || '')
      .replace(/['"‘’“”].*$/, '')
      .replace(/[^\p{L} ]/gu, ' ')
      .trim()
      .split(/\s+/)
      .filter(x => x.toLowerCase() !== 'x')
      .map(x => x.toUpperCase()),
    a = w[0] || 'P',
    b = w[1] || a.slice(1) || 'X';
  return [a[0] + b[0], a[0] + b.slice(0, 2), a.slice(0, 2) + b[0], a.slice(0, 2) + b.slice(0, 2)];
};
/* a plant's tag comes from its botanical name, or its common name until it has one. A project issued from an older version keeps the tags it went out with */
function reCode(t, n0) {
  if (!PLANTS.includes(t.look) || t.ownkey || D.issues?.length || isET({ type: t.id })) return;
  const id = t.id.replace(/\d+$/, ''),
    want = t.botanical || t.name;
  if (codesOf(want).includes(id)) return;
  if (
    !codesOf(n0).includes(id) &&
    !codesOf(t.name).includes(id) &&
    !t.auto_ &&
    ![...defTypes(), ...BASIC()].some(d => d.id === t.id && !sameF(d.name, t.name))
  )
    return;
  const o = t.id;
  t.id = '\u0000';
  const v = codeFor(want);
  t.auto_ = 1;
  reId(t, o, v);
}
const eyeIds = (o, v) =>
  ['eye', 'lock'].forEach(w => {
    if (D[w]) D[w] = D[w].map(k => (k === o ? v : k === 'x:' + o ? 'x:' + v : k));
  });
function reId(t, o, v) {
  t.id = v;
  D.items.forEach(x => {
    if (x.type === o) x.type = v;
  });
  D.frames.forEach(f => {
    if (f.key === o && isD(f)) f.key = v;
    if (f.about === o) f.about = v;
  });
  if (D.blocks && D.blocks[o]) {
    D.blocks[v] = D.blocks[o];
    delete D.blocks[o];
  }
  eyeIds(o, v);
  for (const k of Object.keys(D.kn || {})) {
    const n = k
      .split(':')
      .map(x => (x === o ? v : x))
      .join(':');
    if (n !== k) {
      D.kn[n] = D.kn[k];
      delete D.kn[k];
    }
  }
  if (D.base === o) D.base = v;
  if (opt.type === o) opt.type = v;
  if (NEWT === o) NEWT = v;
  memo = new Map();
}
function rekey(t, v) {
  v = v.trim();
  if (v === t.id) return;
  if (!/^[\w.-]{1,8}$/.test(v) || D.types.some(x => x.id.toLowerCase() === v.toLowerCase() && x !== t)) {
    panel();
    return say('Tag must be 1 to 8 characters and unique.');
  }
  const o = t.id;
  commit(() => {
    t.id = v;
    D.items.forEach(x => {
      if (x.type === o) x.type = v;
    });
    D.frames.forEach(f => {
      if (f.key === o && isD(f)) f.key = v;
      if (f.about === o) f.about = v;
    });
    eyeIds(o, v);
    if (D.base === o) D.base = v;
    if (opt.type === o) opt.type = v;
  });
  say('Now ' + v + '.');
}
