// The table, in its drawer: a row a thing, a column a fact. It holds what is on this sheet, or everything in the project
let TV = 'sheet',
  RK = '', // a row picked that has nothing on the sheet to select
  HR = null, // the row pointed at, or typed in
  WASK = '',
  TSIG = '',
  TROWS = [];
const tabH = E('div', { className: 'th_' }),
  tabS = E('div', { className: 'ts_' }),
  tabF = E('div', { className: 'tf_' });
tabE.append(tabH, tabS, tabF);
/* which columns a sheet has comes from what the sheet is for, never from what happens to be on it */
const colsOn = p => {
  const f = p.focus || [],
    pl = f.includes('plant'),
    mt = f.some(k => k !== 'plant'),
    all = COLS(),
    no =
      p.when === 'remove'
        ? null
        : p.when === 'before'
          ? ['finish', 'size', 'root', 'price', 'total', 'spacing']
          : !pl
            ? ['botanical', 'size', 'root', 'trunk']
            : !mt
              ? ['material', 'finish', 'piece', 'trunk']
              : ['trunk'];
  return no ? all.filter(c => !c.full && !no.includes(c.k)) : all.filter(c => /^(name|note)$/.test(c.k));
};
// a sheet that prints a list has the same rows. Any other plan, or an enlargement of one, has what can be seen on it
const listed = p => p.kind === 'plan' && !!sideOf(p),
  seenOn = p =>
    p.kind === 'plan'
      ? lensed(() => here().filter(o => o.type !== undefined && !unseen(o) && onPage(o))).map(o => o.id)
      : D.frames
          .filter(f => f.on === p.id && f.t === 'view' && !f.map)
          .flatMap(f => {
            const s = bbox(srcPts(f)),
              v = pg(f.set);
            return D.items
              .filter(o => {
                if (o.type === undefined || o.only || !shownOn(o, v) || (v.when === 'after') !== !!o.in) return false;
                const b = bbox(corners(bounds(o)));
                return b[2] > s[0] && b[0] < s[2] && b[3] > s[1] && b[1] < s[3];
              })
              .map(o => o.id);
          }),
  sheetRows = p => {
    if (!listed(p)) {
      const s = new Set(seenOn(p));
      return s.size ? tabRows().filter(q => q.ids.some(i => s.has(i))) : [];
    }
    const B_ = inPar(scope(p), () => bid());
    return rowsOut()
      .filter(q => q.t)
      .sort((a, b) => a.c - b.c || a.y0 - b.y0)
      .map(q => {
        // not counted, so the sheet lists it under its notes
        if (q.pre || q.k.startsWith('lo:')) return { ...q, sec: q.pre ? '' : 'Notes', q: null, unit: '' };
        const r = B_.find(x => x.key === (q.demo ? q.kn : 'g:' + q.id));
        return { ...q, sec: r ? r.sec : '', q: r ? r.q : null, unit: r ? r.unit : '' };
      });
  };
const rowAt = (q, b) =>
    q.find(
      x =>
        b[1] + 0.02 * D.scale >= x.y0 - 1e-6 &&
        b[1] + 0.02 * D.scale < x.y1 &&
        b[0] >= x.x0 - 0.25 * D.scale &&
        b[0] < x.x1
    ),
  // the row of the sheet's own list that is lit
  activeK = () => {
    if (!sel.size && !lk) return RK;
    const o = heldO();
    if (!o || picked().some(x => x.type !== o.type)) return '';
    const q = rowFor(o);
    return q ? q.k : '';
  },
  onRow = q => {
    if (!sel.size && !lk) return !!RK && q.k === RK;
    const o = heldO();
    return !!o && o.type !== undefined && q.ids.includes(o.id) && picked().every(x => x.type === o.type);
  };
const missOf = q =>
  cks()
    .filter(c => c.ts.includes(q.id) && / has no (botanical|planting size|root type)/.test(c.t))
    .map(c => c.t)
    .join(' ');
const projectCost = () => cached('desk$', () => inPar(null, () => bid()).reduce((t, r) => t + (r.cost || 0), 0));
/* the sheet prints its list too. What is lit in the table is lit there */
function listWash() {
  if (ds || REFV || !listed(page())) return '';
  const A_ = activeK();
  return rowsOut()
    .map(q => {
      const on = q.t && q.k === A_,
        hv = q.t && ((HR && (HR.k === q.k || HR.ids.some(i => q.ids.includes(i)))) || (hov && q.ids.includes(hov)));
      if (!on && !hv) return '';
      const a = Sw([q.x0, q.y0]),
        b = Sw([q.x1, q.y1]);
      return `<rect x="${a[0]}" y="${a[1]}" width="${b[0] - a[0]}" height="${b[1] - a[1]}" fill="${on ? RED : '#161616'}" fill-opacity="${on ? 0.1 : 0.045}"/>`;
    })
    .join('');
}
// what the row pointed at is, faintly, in the drawing
const rowLit = () => {
  if (!HR || drag || onDetail() || HR.ids.length > 300) return '';
  const s = new Set(seenOn(page()));
  return HR.ids
    .filter(i => s.has(i) && !sel.has(i))
    .map(i => litUp(byId(i)))
    .join('');
};
const c0 = q => q.nm || String(q.t.name),
  // what the eye and the lock of a row act on
  rowKeys = q => {
    const l = [...new Set(its(q).map(eyeKey))];
    return l.length || !q.id ? l : [q.id];
  };
const pickRow = q => {
  lk = null;
  const h = new Set(here().map(o => o.id));
  sel = new Set(q.ids.filter(i => h.has(i) && !held_(byId(i))));
  RK = sel.size ? '' : q.k;
  over();
  panel();
};
const setView = v => {
  if (TV === v) return;
  makeRoom(() => {
    TV = v;
    drawTable();
  });
};
function drawTable() {
  if (tabE.hidden || dragging_ || !AS) return;
  const p = page(),
    all = TV === 'all';
  MB = p.when !== 'after' || (p.focus || []).includes('plant');
  const L = all ? tabRows() : sheetRows(p),
    C = all || !listed(p) ? fullC(L) : colsOn(p),
    MS = L.map(missOf),
    old_ = !all && p.when === 'after' && inPar(scope(p), () => real(1)).some(o => !o.in && o.type !== undefined),
    plants_ = !all && (p.focus || []).includes('plant') && !p.focus.some(k => k !== 'plant'),
    more = all || (p.kind === 'plan' && p.when !== 'remove'),
    qty = L.some(q => q.q !== null && q.q !== undefined),
    sig = JSON.stringify([
      TV,
      p.id,
      C.map(c => [c.k, printsC(c, L)]),
      L.map(q => [q.k, q.sec, q.q, q.order, ...C.map(c => (c.on(q) ? c.get(q) : 0))]),
      MS,
      D.eye,
      D.lock,
      old_,
      projectCost(),
      SPO,
      SPO && more && spareOf(plants_).map(([, l]) => l.map(q => q.name + q.t.fill + q.t.tone))
    ]);
  if (sig !== TSIG) {
    TSIG = sig;
    TROWS = L;
    const w = (t, f) => Object.assign(E('button', { type: 'button', textContent: t }), { onclick: f }),
      st = [tabS.scrollLeft, tabS.scrollTop];
    tabE.classList.toggle('all', all);
    tabH.replaceChildren(
      segc(
        [
          ['sheet', 'This sheet'],
          ['all', 'Whole project']
        ],
        TV,
        setView
      ),
      ...(all
        ? [
            w('Copy', copyTab),
            w('Export CSV', () => give(slug(D.name) + '-table.csv', csv(outRows()))),
            w('Paste rows', () => say('Press Ctrl+V to paste.'))
          ]
        : [])
    );
    const T_ = E('table'),
      cols = C.length + (qty ? 1 : 0) + (all ? 1 : 0),
      td = (e, c) => E('td', { className: c || '' }, e || ''),
      hd = c => E('th', { className: c.n ? 'n' : '' }, E('span', {}, ...headC(c, L))),
      line = (t, className) => E('tr', { className }, E('td', { textContent: t, colSpan: cols })),
      need = { botanical: 'botanical', size: 'planting size', root: 'root type' };
    if (L.length)
      T_.append(
        E(
          'tr',
          {},
          hd(C[0]),
          ...(qty ? [E('th', { className: 'n', textContent: 'Qty' })] : []),
          ...C.slice(1).map(hd),
          ...(all ? [E('th', { textContent: 'Order' })] : [])
        )
      );
    let sec = '';
    L.forEach((q, j) => {
      if (q.sec !== sec && (all || q.sec)) T_.append(line(q.sec, 'h'));
      sec = q.sec;
      const keys = q.t ? rowKeys(q) : [],
        n = td(cellE(q, C[0]));
      if (!keys.length) n.className = 'nk';
      else n.prepend(eyeBtns(keys, c0(q)));
      const e = E(
        'tr',
        { className: 'tr_' + (keys.length && keys.some(k => (D.eye || []).includes(k)) ? ' dim' : '') },
        n,
        ...(qty
          ? [
              td(
                q.q === null || q.q === undefined ? '' : rq(q.q, q.unit) + (q.unit === 'EA' ? '' : ' ' + q.unit),
                'n'
              )
            ]
          : []),
        ...C.slice(1).map(c =>
          td(cellE(q, c, c.need && !!need[c.k] && c.on(q) && !c.get(q) && MS[j].includes(need[c.k])), c.n ? 'n' : '')
        ),
        ...(all ? [td(q.order)] : [])
      );
      e.dataset.k = q.k;
      e.onpointerenter = () => pointRow(q);
      e.onpointerleave = () => pointRow(null);
      e.onclick = () => {
        pickRow(q);
        reveal();
      };
      T_.append(e);
    });
    if (old_)
      T_.append(
        E(
          'tr',
          { className: 'tr_ ox' },
          Object.assign(E('td', {}, eyeBtns(['*'], 'Everything existing'), 'Everything existing'), { colSpan: cols })
        )
      );
    if (!L.length) T_.append(line('Nothing to list on this sheet.', 'm'));
    tabS.replaceChildren(T_, more ? spareBox(plants_, new Set(all ? L.filter(q => !q.pre).map(q => q.id) : [])) : '');
    [tabS.scrollLeft, tabS.scrollTop] = st;
    const cost = projectCost();
    tabF.hidden = !cost;
    tabF.replaceChildren(E('span', { textContent: 'Project total' }), E('span', { textContent: usd(cost) }));
  }
  MB = true;
  litRows();
}
function pointRow(q) {
  if (dragging_ || (HR && HR.k) === (q && q.k)) return;
  HR = q;
  over();
}
// the rows of what is selected, and of what the pointer is on in the drawing
function litRows() {
  if (tabE.hidden) return;
  [...tabS.querySelectorAll('tr[data-k]')].forEach((e, i) => {
    const q = TROWS[i];
    if (!q) return;
    e.classList.toggle('at_', onRow(q));
    e.classList.toggle('hv', !!hov && q.ids.includes(hov));
  });
}
/* from a thing to its row, and back again. col: a cell to open there */
let ROWAT = null;
// opens the drawer at the row a thing is in, on the sheet's table if it has one
function showRow(id, row) {
  const find = () => {
    const i = TROWS.findIndex(q => (id === undefined ? q.k === row : q.ids.includes(id)));
    return i < 0 ? null : tabS.querySelectorAll('tr[data-k]')[i];
  };
  drawer('R', 1);
  drawTable();
  let e = find();
  if (!e) {
    setView(TV === 'all' ? 'sheet' : 'all');
    e = find();
  }
  if (e) e.scrollIntoView({ block: 'nearest' });
  return e;
}
function toRow(col) {
  const o = heldO();
  if (!o) return drawer('R');
  if (o.type === undefined || isF(o) || isG(o) || ds) return say('Not in the table.');
  if (!col && ROWAT && ROWAT.id === o.id && !tabE.hidden) {
    const w = ROWAT;
    ROWAT = null;
    setView(w.v);
    return w.shut ? drawer('R', 0) : undefined;
  }
  const w = { id: o.id, shut: tabE.hidden, v: TV };
  if (!showRow(o.id)) return say(ty(o.type).name + ' is not in the table.');
  if (col) return openCell('', o.id, col);
  ROWAT = w;
  say('Enter to type in it. Shift+T goes back.');
}
addEventListener(
  'keydown',
  e => {
    if (e.key === 'Escape' && RK) {
      RK = '';
      panel();
    }
  },
  true
);
cv.addEventListener(
  'pointerdown',
  () => {
    WASK = activeK();
    RK = '';
  },
  true
);
