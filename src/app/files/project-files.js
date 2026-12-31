// A project as plain files: drawings as SVG, the table as CSV, the rest as JSON
const FILES = [
    ['plan/1-ground.svg', 'ground'],
    ['plan/2-furnishings.svg', 'furnish'],
    ['plan/3-planting.svg', 'plant'],
    ['plan/4-base-and-notes.svg', 'base'],
    ['plan/5-grading.svg', 'grade']
  ],
  planOf = o => (o.type === undefined ? 'base' : ty(o.type).plan);
const pd = (p, c) =>
  `d="${dOf(p, c, q => q, 1, r2)}"${p.some(q => q[2]) ? ` data-bulge="${p.map(q => +(q[2] || 0).toFixed(6)).join(',')}"` : ''}${p.some(q => q.length > 3) ? ` data-handles="${p.map(q => q.slice(3).join(' ')).join(',')}"` : ''}`;
function tagOf(o) {
  const A = 240,
    a = [`data-id="${o.id}"`, `data-kind="${o.k}"`];
  if (o.type !== undefined)
    a.push(
      `data-type="${esc(o.type)}"`,
      `data-status="${o.in ? 'new' : o.out ? (moveOf(o) ? 'relocate' : 'remove') : 'existing'}"`
    );
  [
    'from',
    'grp',
    'set',
    'ax',
    'key',
    'w',
    'h',
    'rise',
    'run',
    'el',
    'ring',
    'rot',
    'fl',
    'fall',
    'fa',
    'jt',
    'trunk',
    'pc',
    'fin',
    'pen',
    'tag',
    'note',
    'say',
    'sp',
    'bot',
    'ks',
    'name'
  ].forEach(k => {
    if (o[k] != null && o[k] !== '') a.push(`data-${k}="${esc(o[k])}"`);
  });
  ['ra', 'rb', 'to', 'nt', 'fins'].forEach(k => o[k] && a.push(`data-${k}="${esc(JSON.stringify(o[k]))}"`));
  if (o.edging) a.push('data-edging="yes"');
  if (o.closed) a.push('data-closed="yes"');
  if (o.cloud) a.push('data-cloud="yes"');
  if (o.rad) a.push('data-rad="yes"');
  if (o.row) a.push('data-row="yes"');
  const at = a.join(' '),
    t = o.type !== undefined ? ty(o.type) : null,
    pr = l => svg(l, q => q, 1, true),
    sw = t
      ? `stroke="${INK}" stroke-width="${r2(PN(penOf(t, A, o))[0] * A)}"`
      : `stroke="${INK}" stroke-width="${r2(0.02 * A)}"`;
  if (o.k === 'area' || o.k === 'site')
    return `<path ${at} ${pd(o.pts, true)} fill="${(t && toneOf(t)) || 'none'}" ${sw}/>`;
  if (o.k === 'line') return `<path ${at} ${pd(o.pts, o.closed)} fill="none" ${sw}/>`;
  if (o.k === 'fill')
    return `<g ${at}><path data-edge="1" ${pd(o.pts, closed(o))} fill="none" stroke="${INK}" stroke-width="1"/>${pr(itemPrims(o, A, INK).slice(1))}</g>`;
  if (o.k === 'point') return `<g ${at} data-x="${r2(o.x)}" data-y="${r2(o.y)}">${pr(itemPrims(o, A, INK))}</g>`;
  if (o.k === 'text')
    return `<text ${at} data-size="${o.size}" x="${r2(o.x)}" y="${r2(o.y)}" font-size="${r2(TXT[o.size] * A * 1.35)}">${esc(o.str)}</text>`;
  return `<g ${at} data-a="${o.a.map(r2)}" data-b="${o.b.map(r2)}" data-off="${r2(o.off || 0)}">${pr(itemPrims(o, A, INK))}</g>`;
}
const wrap = (b, s) =>
  `<svg xmlns="http://www.w3.org/2000/svg" data-app="Document" data-units="inch" viewBox="${[b[0], b[1], b[2] - b[0], b[3] - b[1]].map(r2).join(' ')}" font-family="JetBrains Mono, Menlo, Consolas, monospace">\n${s}\n</svg>\n`;
function files() {
  if (D.edit) {
    const k = D,
      q = sel;
    D = clone(D);
    endEdit();
    memo = new Map();
    const f = files();
    D = k;
    sel = q;
    memo = new Map();
    return f;
  }
  const f = new Map(),
    b = siteB(),
    B_ = [b[0] - 120, b[1] - 120, b[2] + 120, b[3] + 120];
  FILES.forEach(([p, k]) => {
    const l = D.items.filter(o => planOf(o) === k && !o.only),
      s =
        k === 'ground'
          ? [
              ...D.sites,
              ...l
                .map((o, i) => [o, i])
                .sort((a, b) => rank(a[0]) - rank(b[0]) || a[1] - b[1])
                .map(x => x[0])
            ]
          : l;
    f.set(p, wrap(B_, [...s.map(tagOf), ...((D.extra || {})[p] || [])].join('\n')));
  });
  f.set(
    'types.csv',
    csv([[...TC, ...(D.cols || [])], ...lean(D).types.map(t => [...TC, ...(D.cols || [])].map(k => t[k] ?? ''))])
  );
  f.set('exports/bid-form.csv', csv(bidRows()));
  f.set('exports/plant-schedule.csv', csv(schedRows()));
  f.set('exports/estimate.csv', csv(estRows()));
  const F_ = D.field;
  f.set(
    'project.json',
    JSON.stringify(
      {
        app: 'Document',
        version: 11,
        ...(PID ? { id: PID } : {}),
        name: D.name,
        titleblock: D.tb,
        units: '1 SVG unit = 1 inch',
        base: D.base,
        location: D.loc,
        plan: FILES.map(x => x[0]),
        sheets: sheets().map(s => sheetNo(s) + ' ' + s.title),
        layouts: D.lays,
        ...((D.guides || []).length ? { guides: D.guides } : {}),
        ...((D.axes || []).length ? { axes: D.axes } : {}),
        paper: D.frames.map(({ x, y, ...v }) => ({
          ...v,
          ...(v.t === 'sheet' ? { scale: undefined } : {}),
          ...(isD(v) ? { drawn: D.items.filter(o => o.only === v.id) } : {})
        })),
        labels: D.labs,
        field: F_ && { ...F_, pts: F_.pts.map(p => ({ id: p.id, at: [p[0], p[1]] })) },
        ...((D.more || []).length
          ? { underneath: D.more.map(F_ => ({ ...F_, pts: F_.pts.map(p => ({ id: p.id, at: [p[0], p[1]] })) })) }
          : {}),
        hidden: D.hide,
        ...(D.eye ? { eye_off: D.eye } : {}),
        ...(D.lock ? { locked: D.lock } : {}),
        ...(D.prt ? { prints: D.prt } : {}),
        ...(D.hl ? { hand: 1 } : {}),
        notes: D.kn,
        issues: D.issues,
        blocks: lean(D).blocks,
        ...(D.shade ? { shadows: 1 } : {}),
        ...(D.sun ? { sun: D.sun } : {}),
        ...(D.nat ? { patterns: D.nat } : {}),
        ...(D.iv ? { contours_every_ft: D.iv } : {}),
        ...(D.grid ? { grid: 1 } : {})
      },
      null,
      1
    ) + '\n'
  );
  D.frames.forEach(p => p.t === 'pic' && IMG[p.name] && f.set('refs/' + p.name, IMG[p.name]));
  unders()
    .flatMap(F_ => [F_.img, F_.adj && F_.adj.img])
    .filter(Boolean)
    .forEach(n => IMG[n] && f.set('refs/' + n, IMG[n]));
  return f;
}
function fromD(e) {
  const n = (e.getAttribute('d') || '').match(/[MLAZ][^MLAZ]*/gi) || [],
    p = [];
  let c = false;
  for (const s of n) {
    const v = (s.slice(1).match(/-?\d*\.?\d+(?:e-?\d+)?/gi) || []).map(Number);
    if (/z/i.test(s[0])) c = true;
    else if (s[0] === 'A') {
      const a = p[p.length - 1],
        q = [v[5], v[6]],
        ch = dist(a, q);
      let t = 2 * Math.asin(Math.min(1, ch / 2 / v[0]));
      if (v[3]) t = 2 * Math.PI - t;
      a[2] = Math.tan(t / 4) * (v[4] ? 1 : -1);
      p.push(q);
    } else if (s[0] === 'M' || s[0] === 'L') for (let i = 0; i + 1 < v.length; i += 2) p.push([v[i], v[i + 1]]);
    else return null;
  }
  if (c && p.length > 2 && dist(p[0], p[p.length - 1]) < 0.002) p.pop();
  const b = e.getAttribute('data-bulge');
  if (b) {
    const l = b.split(',').map(Number);
    if (l.length === p.length)
      p.forEach((q, i) => {
        q.length = 2;
        if (l[i]) q[2] = l[i];
      });
  }
  const h = e.getAttribute('data-handles');
  if (h) {
    const l = h.split(',');
    if (l.length === p.length)
      p.forEach((q, i) => {
        if (!l[i]) return;
        q[2] = q[2] || 0;
        q.push(...l[i].split(' ').map(Number));
      });
  }
  return p.length > 1 ? p : null;
}
function untag(e) {
  const a = k => e.getAttribute('data-' + k),
    k = a('kind'),
    o = { k };
  if (!k) return null;
  if (a('type') != null) o.type = a('type');
  if (a('id') != null) o.id = +a('id');
  [
    'from',
    'grp',
    'key',
    'w',
    'h',
    'rise',
    'run',
    'el',
    'ring',
    'rot',
    'fl',
    'fall',
    'fa',
    'jt',
    'trunk',
    'shade'
  ].forEach(x => {
    if (a(x) != null) o[x] = +a(x);
  });
  ['pen', 'tag', 'note', 'say', 'sp', 'bot', 'ks', 'name', 'set', 'ax', 'pc', 'fin'].forEach(x => {
    if (a(x)) o[x] = x === 'ax' && isFinite(+a(x)) ? +a(x) : a(x);
  });
  if (o.set && /^\d+$/.test(o.set)) o.set = +o.set;
  if (a('rad')) o.rad = 1;
  if (a('cloud')) o.cloud = 1;
  ['ra', 'rb', 'to', 'nt', 'fins'].forEach(x => {
    if (a(x))
      try {
        o[x] = JSON.parse(a(x));
      } catch (e) {}
  });
  const st = a('status');
  o.in = st === 'existing' || st === 'remove' || st === 'relocate' ? 0 : 1;
  if (st === 'remove' || st === 'relocate') o.out = 1;
  if (a('edging')) o.edging = true;
  if (a('closed')) o.closed = true;
  if (a('row')) o.row = 1;
  if (k === 'site') delete o.in;
  if (['area', 'site', 'line'].includes(k)) {
    o.pts = fromD(e);
    return o.pts && o;
  }
  if (k === 'fill') {
    const q = e.querySelector('[data-edge]');
    o.pts = q && fromD(q);
    return o.pts && o;
  }
  if (k === 'point') {
    o.x = +a('x');
    o.y = +a('y');
    return o;
  }
  if (k === 'text')
    return {
      ...o,
      x: +e.getAttribute('x'),
      y: +e.getAttribute('y'),
      str: e.textContent,
      size: TXT[a('size')] ? a('size') : 'Note'
    };
  if (k === 'dim')
    return { ...o, a: a('a').split(',').map(Number), b: a('b').split(',').map(Number), off: +a('off') || 0 };
  return null;
}
const newCols = t => {
    const l = [...new Set(uncsv(t).flatMap(r => Object.keys(r)))].filter(k => k && k !== 'color' && !TC.includes(k));
    return l;
  },
  readTypes = t =>
    uncsv(t)
      .filter(r => r.id)
      .map(r => {
        const o = {};
        Object.keys(r).forEach(k => {
          if (k && k !== 'color' && !TC.includes(k)) o[k] = r[k];
        });
        TC.forEach(k => (o[k] = TN.has(k) ? +String(r[k] || 0).replace(/[$,]/g, '') || 0 : r[k] || ''));
        if (!PLANS[o.plan]) o.plan = 'plant';
        if (!['area', 'line', 'point'].includes(o.kind)) o.kind = 'point';
        if (!LOOK[o.look]) o.look = { area: 'lawn', line: 'edging', point: 'shrub' }[o.kind];
        if (!PEN[o.weight]) o.weight = 'light';
        if (!FILLS[o.fill]) o.fill = FILL[o.id] || 'none';
        o.name = o.name || o.id;
        o.group = o.group || 'Other';
        if (o.kind === 'point') {
          o.width_ft = o.width_ft || 3;
          o.spacing_ft = o.spacing_ft || o.width_ft;
        }
        return o;
      });
function load(f) {
  const get = p => {
      if (!f.has(p)) throw Error('Missing ' + p);
      return f.get(p);
    },
    J = JSON.parse(get('project.json'));
  if (!['Trace', 'Document'].includes(J.app)) throw Error('Not a Document project');
  LIMG = {};
  if (![6, 7, 8, 10, 11].includes(J.version)) throw Error('That project is from an earlier prototype');
  const sites_ = [];
  let n = 1;
  const items = [],
    extra = {},
    seen = new Set(),
    late = [],
    add = o => {
      if (!(o.id > 0) || seen.has(o.id)) {
        late.push(o);
      } else seen.add(o.id);
      items.push(o);
    };
  const paper = (J.paper || []).map(({ notes_on, drawn, ...v }) => {
    seen.add(v.id);
    (drawn || notes_on || []).forEach(o => items.push(o));
    return v;
  });
  J.plan.forEach(p => {
    const d = new DOMParser().parseFromString(get(p), 'image/svg+xml');
    if (d.querySelector('parsererror')) throw Error('Could not read ' + p);
    [...d.documentElement.children].forEach(e => {
      const o = untag(e);
      if (o && o.k === 'site') {
        sites_.push({ ...o, id: o.id || 0 });
        n = Math.max(n, (o.id || 0) + 1);
      } else if (o) add(o);
      else (extra[p] = extra[p] || []).push(new XMLSerializer().serializeToString(e));
    });
  });
  if (!sites_.length) throw Error('No site outline in 1-ground.svg');
  items.forEach(o => (n = Math.max(n, (o.id || 0) + 1)));
  paper.forEach(o => (n = Math.max(n, o.id + 1)));
  (J.layouts || []).forEach(o => (n = Math.max(n, o.id + 1)));
  const AX_ = (Array.isArray(J.axes) ? J.axes : [])
    .filter(x => x && isFinite(x.a) && x.id)
    .map(x => ({ id: String(x.id), n: String(x.n || ''), a: +x.a }));
  const GD_ = (Array.isArray(J.guides) ? J.guides : []).filter(
    g =>
      g &&
      g.id > 0 &&
      [g.a, g.u].every(q => Array.isArray(q) && q.length === 2 && q.every(Number.isFinite)) &&
      Math.hypot(...g.u) > 0.5
  );
  GD_.forEach(g => (n = Math.max(n, g.id + 1)));
  late.forEach(o => (o.id = n++));
  const types = readTypes(get('types.csv'));
  if (!paper.some(f => f.t === 'sheet' && f.kind === 'plan')) throw Error('That project has no plan sheets');
  if (!types.length) throw Error('types.csv has no rows');
  for (const [p, v] of f) if (p.startsWith('refs/')) LIMG[p.slice(5)] = v;
  return {
    ...(J.id ? { pid: J.id } : {}),
    name: J.name || 'Project',
    scale: 240,
    base: J.base || 'lawn',
    tb: { address: '', date: today(), paper: '11x17', num: 'std', ...J.titleblock },
    labs: J.labels || {},
    loc: J.location || { lat: '', lon: '', north: 0 },
    sites: sites_,
    items,
    frames: paper,
    ...(J.layouts ? { lays: J.layouts } : {}),
    ...(GD_.length ? { guides: GD_ } : {}),
    ...(AX_.length ? { axes: AX_ } : {}),
    types,
    field: J.field ? { ...J.field, pts: J.field.pts.map(p => ({ id: p.id, 0: p.at[0], 1: p.at[1] })) } : null,
    ...(Array.isArray(J.underneath)
      ? { more: J.underneath.map(f => ({ ...f, pts: f.pts.map(p => ({ id: p.id, 0: p.at[0], 1: p.at[1] })) })) }
      : {}),
    ...(J.prints ? { prt: J.prints } : {}),
    ...(J.hand ? { hl: 1 } : {}),
    v: J.version,
    cols: newCols(get('types.csv')),
    blocks: J.blocks || {},
    ...(Array.isArray(J.issues) ? { issues: J.issues } : {}),
    ...(J.notes && !Array.isArray(J.notes) ? { kn: J.notes } : {}),
    ...(+J.patterns ? { nat: +J.patterns } : {}),
    ...(J.shadows ? { shade: 1 } : {}),
    ...(J.sun && SEASONS[J.sun.season] && HOURS.includes(+J.sun.hour)
      ? { sun: { hour: +J.sun.hour, season: J.sun.season } }
      : {}),
    ...(J.contours_every_ft ? { iv: J.contours_every_ft } : {}),
    ...(J.grid ? { grid: 1 } : {}),
    hide: (J.hidden || []).filter(x => typeof x === 'string'),
    ...keysIn('eye', J.eye_off),
    ...keysIn('lock', J.locked),
    extra,
    next: n
  };
}
function keysIn(k, l) {
  l = Array.isArray(l) ? l.filter(x => typeof x === 'string') : [];
  return l.length ? { [k]: l } : {};
}
function adopt(d) {
  undoStep(JSON.stringify(D));
  D = d;
  delete D.pid;
  Object.assign(IMG, LIMG);
  IME.clear();
  sel.clear();
  lk = null;
  cs = 0;
  cs = ap = pg(0).id;
  ds = null;
  ph = phOf(cs);
  T = { k: 'select' };
  ready();
  shelve();
  opt.type = D.types.some(t => t.id === 'paving') ? 'paving' : D.types[0].id;
  opts();
  changed();
  jump();
}
const bidRows = () => [
  ['Tag', 'Section', 'Work', 'Description', 'Notes', 'Quantity', 'Unit', 'Unit price', 'Total'],
  ...bid().map(r => [
    r.n,
    r.sec,
    r.name,
    r.desc,
    [rowNote(r), ...spoken(r).map(o => sayTag(o, r.key) + ': ' + o.say)]
      .filter(Boolean)
      .join(' / ')
      .replace(/\s*\n\s*/g, ' / '),
    rq(r.q, r.unit).replace(/,/g, ''),
    r.unit,
    '',
    ''
  ])
];
const schedRows = () => {
  const C = schedCols();
  return [C.map(colName), ...plantRows().map(r => C.map(k => cell(r, k)))];
};
const estRows = () => [
  ['Tag', 'Work', 'Quantity', 'Unit', 'Unit cost', 'Cost', 'Layer', 'Depth in', 'CY'],
  ...bid().flatMap(r => [
    [r.n, r.name, r.q.toFixed(1), r.unit, r.rate ?? '', r.cost != null ? r.cost.toFixed(2) : '', '', '', ''],
    ...(r.layers || []).map(l => [r.n, '', '', '', '', '', l.name, l.d, l.cy.toFixed(2)])
  ])
];
