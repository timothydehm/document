// The whole table, in place of the sheet
const tabE = E('div', { id: 'tabl', hidden: true });
stE.append(tabE);
const hideTable = () => {
    if (tabE.hidden) return;
    TROW = new Set();
    if (ROWAT && ROWAT.ids) ROWAT = null;
    tabE.hidden = true;
    barSig = '';
    deskBar();
  },
  showTable = () => {
    sel.clear();
    lk = null;
    tabE.hidden = false;
    barSig = '';
    over();
    drawTable();
    deskBar();
  };
addEventListener('paste', e => {
  if (!AS || !$('#home').hidden || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName || '')) return;
  const t = e.clipboardData?.getData('text/plain') || '';
  if (!/\t/.test(t) || !/\n/.test(t.trim())) return;
  e.preventDefault();
  const m = pasteTab(t);
  showTable();
  say(m);
});
addEventListener(
  'keydown',
  e => {
    if (tabE.hidden || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName || '')) return;
    if (e.key === 'Escape' || (e.shiftKey && e.key.toLowerCase() === 't')) {
      e.preventDefault();
      e.stopImmediatePropagation();
      ROWAT && ROWAT.ids ? offRow() : hideTable();
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'c' && !String(getSelection())) {
      e.preventDefault();
      e.stopImmediatePropagation();
      copyTab();
    } else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) hideTable();
  },
  true
);
const orderS = r =>
  (r.layers || [])
    .filter(y => y.cy > 0.005)
    .map(y => y.cy.toFixed(1) + ' CY ' + y.name.toLowerCase())
    .join(', ');
// what was there before comes last: nothing to buy, so no price, but the place to write it all down
const oldRows = J =>
  inPar(null, () => tally(0))
    .filter(r => r.plan !== 'base')
    .flatMap(r => {
      const l = r.ids.map(byId).filter(Boolean),
        t = ty(r.id),
        row = (ids, q, tag) =>
          J(
            {
              key: 'ex:' + r.id + '|' + tag,
              sec: 'Existing',
              t,
              ids,
              nm: '',
              q,
              unit: r.unit,
              cost: 0,
              has: false,
              order: '',
              pre: 1
            },
            t
          );
      if (!l.some(isET)) return [row(r.ids, r.q, '')];
      const m = new Map();
      l.forEach(o => m.set(trN(o), [...(m.get(trN(o)) || []), o.id]));
      return [...m].map(([n, ids]) => row(ids, ids.length, n));
    });
/* everything drawn has a row. What isn't counted says why: it has no name yet, it is outside the site, or something covers it */
const looseRows = (J, L) => {
  const had = new Set(L.flatMap(q => q.ids)),
    m = new Map(),
    inS_ = o => inPar(null, () => op('ctIntersection', [toC(flat(o.pts, true))], siteP())).length,
    order_ = ['Not named yet', 'Outside the site', 'Covered, or already there', 'Not in the bid', 'Existing'];
  D.items.forEach(o => {
    if (o.type === undefined || o.only || isG(o) || had.has(o.id)) return;
    const t = ty(o.type);
    if (['detail', 'grade'].includes(t.plan)) return;
    const sk = isSk(t),
      sec = sk
        ? order_[0]
        : !o.in
          ? order_[4]
          : o.k !== 'area' || t.plan === 'base'
            ? order_[3]
            : inS_(o)
              ? order_[2]
              : order_[1],
      k = sec + '|' + o.type + '|' + (sk ? (closed(o) ? o.id : '') : isET(o) ? trN(o) : ''),
      [q, unit] = sk && closed(o) ? [sf([toC(flat(o.pts, true))]), 'SF'] : amount(o);
    if (!m.has(k))
      m.set(k, {
        key: 'lo:' + k,
        sec,
        t,
        ids: [],
        nm: sk && !closed(o) ? 'Sketch lines' : '',
        q: 0,
        unit,
        cost: 0,
        has: false,
        order: '',
        ...(o.in || sk ? {} : { pre: 1 })
      });
    const x = m.get(k);
    x.ids.push(o.id);
    x.q += q;
  });
  return [...m.values()].sort((a, b) => order_.indexOf(a.sec) - order_.indexOf(b.sec)).map(x => J(x, x.t));
};
// a row holds every one of its kind, also a piece that adds nothing to the count
const wholeRows = L => {
  L.forEach(q => {
    const k = q.key.slice(0, 3);
    if (k === 'mv:')
      q.ids = [
        ...q.ids,
        ...q.ids
          .map(byId)
          .map(o => o && moveOf(o))
          .filter(Boolean)
          .map(o => o.id)
      ];
    else if (q.t && !isET({ type: q.id }) && (q.pre || k.startsWith('g:')))
      q.ids = D.items.filter(o => o.type === q.id && !o.only && (q.pre ? !o.in : o.in && !o.from)).map(o => o.id);
  });
  return L;
};
const tabRows = () => {
  const B_ = inPar(null, () => bid()),
    on = new Set(B_.map(r => r.key)),
    J = (o, t) => ({ k: o.key, kn: o.key, id: t && t.id, ...o }),
    OLD = wholeRows(oldRows(J)),
    NEW_ = wholeRows(
      B_.map(r => {
        const t = r.key.startsWith('g:') ? ty(r.key.slice(2)) : null;
        return J(
          {
            key: r.key,
            sec: r.sec,
            t,
            ids: r.ids || [],
            nm: t ? '' : r.name,
            q: r.q,
            unit: r.unit,
            cost: r.cost || 0,
            has: !!t,
            order: orderS(r)
          },
          t
        );
      })
    ),
    LO_ = looseRows(J, [...NEW_, ...OLD]);
  return [
    ...NEW_,
    ...LO_.filter(q => !q.pre),
    ...D.types
      .filter(
        t =>
          t.project === 'yes' &&
          !on.has('g:' + t.id) &&
          !['detail', 'base', 'grade'].includes(t.plan) &&
          !isET({ type: t.id }) &&
          !D.items.some(o => o.type === t.id)
      )
      .map(t =>
        J(
          {
            key: 'g:' + t.id,
            sec: 'Not drawn',
            t,
            ids: [],
            nm: '',
            q: null,
            unit: t.kind === 'area' ? 'SF' : t.kind === 'line' ? 'LF' : 'EA',
            cost: 0,
            has: true,
            order: ''
          },
          t
        )
      ),
    ...OLD,
    ...LO_.filter(q => q.pre)
  ];
};
const fullC = L => {
    MB = L.some(q => isPL(q.t));
    return COLS().filter(c => c.k === 'name' || L.some(q => c.on(q) && (c.get(q) || !/^c:/.test(c.k))));
  },
  norm_ = t => String(t).replace(/\s+/g, ' ').trim();
const outRows = () => {
  const L = tabRows(),
    C = fullC(L),
    i = C.findIndex(c => c.k === 'total');
  return [
    ['Section', C[0].h, 'Qty', 'Unit', ...C.slice(1).map(c => c.h), 'Order'],
    ...L.map(q => [
      q.sec,
      C[0].get(q),
      q.q === null ? '' : String(rq(q.q, q.unit)).replace(/,/g, ''),
      q.unit,
      ...C.slice(1).map(c => (c.on(q) ? (c.raw ? c.raw(q) : c.get(q)) : '')),
      q.order
    ]),
    ...(i > 0
      ? [
          [
            '',
            'Total',
            '',
            '',
            ...C.slice(1).map(c => (c.k === 'total' ? Math.round(L.reduce((s, q) => s + q.cost, 0)) : '')),
            ''
          ]
        ]
      : [])
  ];
};
const defs = () => {
  const m = D.types.filter(
      t => inProj(t) && !plainT(t) && !['detail', 'base', 'grade'].includes(t.plan) && !isET({ type: t.id })
    ),
    K = [...TC, ...(D.cols || [])].filter(k => !['project', 'regular', 'shortcut'].includes(k));
  return [K, ...m.map(t => K.map(k => String(t[k] ?? '').replace(/[\t\n]+/g, ' ')))]
    .map(r => r.join('\t'))
    .join('\n');
};
const copyTab = () => {
  const t = outRows()
    .map(r => r.map(c => String(c).replace(/[\t\n]+/g, ' ')).join('\t'))
    .join('\n');
  try {
    localStorage.setItem('desk-table', JSON.stringify({ k: norm_(t), d: defs() }));
  } catch (e) {}
  copyT(t);
  say('Table copied.');
};
/* a table copied from here comes back whole. Any other table comes in by its column names */
function pasteTab(txt) {
  let st = null;
  try {
    st = JSON.parse(localStorage.getItem('desk-table') || 'null');
  } catch (e) {}
  if (st && norm_(txt) === st.k) return addRows(st.d);
  const R = readRows(txt),
    hs = R.length ? Object.keys(R[0]).map(k => k.trim().toLowerCase()) : [];
  if (!hs.includes('thing') && !(hs.includes('name') && hs.includes('section'))) return addRows(txt);
  let a = 0,
    u = 0;
  commit(() =>
    R.forEach(q => {
      const r = Object.fromEntries(
          Object.entries(q).map(([k, v]) => [k.trim().toLowerCase(), String(v || '').trim()])
        ),
        n = r.name || r.thing;
      if (
        !n ||
        n === 'Total' ||
        /^(demolition|removals?|grading|earthwork|existing|not named)/i.test(r.section || '') ||
        / finish$/i.test(n)
      )
        return;
      let t = D.types.find(t => t.name.toLowerCase() === n.toLowerCase() && t.plan !== 'detail');
      if (t) u++;
      else {
        const pl = /^plant/i.test(r.section || '') && /^ea/i.test(r.unit || '');
        t = makeT(n, pl ? 'tree' : { sf: 'area', lf: 'line', ea: 'point' }[(r.unit || '').toLowerCase()]);
        if (!D.types.includes(t)) D.types.push(t);
        const m = r['made of'] || '';
        if (pl && m) {
          const p = m.split(/,\s*/);
          if (p[0]) t.botanical = p[0];
          if (p[1]) t.size = p[1];
          if (p[2]) t.root = p.slice(2).join(', ');
        } else if (!pl) {
          const w =
            m ||
            r.material ||
            (/^(plants|structures?|other|site|furnishings?|)$/i.test(r.section || '') ? '' : r.section);
          if (w) builtOf(t, w);
        }
        a++;
      }
      const x = { t, ids: [], has: true, cost: 0, kn: '' };
      COLS().forEach(c => {
        const v = r[c.h.toLowerCase()];
        if (v && !['name', 'total', 'detail'].includes(c.k) && c.put && c.on(x) && String(c.get(x)) !== v)
          c.put(x, v);
      });
      t.project = 'yes';
    })
  );
  return a || u ? [a && a + ' added', u && u + ' updated'].filter(Boolean).join(', ') + '.' : 'No new rows.';
}
function drawTable() {
  if (tabE.hidden) return;
  const L = tabRows(),
    C = fullC(L),
    st = [tabE.scrollLeft, tabE.scrollTop],
    sum = L.reduce((s, q) => s + q.cost, 0),
    w = (t, f) => {
      const b = E('button', { type: 'button', textContent: t });
      b.onclick = f;
      return b;
    },
    H = E(
      'div',
      { className: 'th_' },
      E('b', { textContent: 'Table' }),
      w('Copy', copyTab),
      w('Export CSV', () => give(slug(D.name) + '-table.csv', csv(outRows()))),
      w('Paste rows', () => say('Press Ctrl+V to paste.')),
      E('i'),
      w('Close', hideTable)
    );
  const T_ = E('table'),
    td = (e, c) => E('td', { className: c || '' }, e || ''),
    hd = c => E('th', { className: c.n ? 'n' : '' }, E('span', {}, ...headC(c, L)));
  T_.append(
    E(
      'tr',
      {},
      hd(C[0]),
      E('th', { className: 'n', textContent: 'Qty' }),
      ...C.slice(1).map(hd),
      E('th', { textContent: 'Order' })
    )
  );
  // the total is for what is new, so it comes before what was there
  let told = false;
  const total = () => {
    if (!sum || told) return;
    told = true;
    T_.append(
      E(
        'tr',
        { className: 'sum' },
        td('Total'),
        td(''),
        ...C.slice(1).map(c => td(c.k === 'total' ? usd(sum) : '', 'n')),
        td('')
      )
    );
  };
  let sec = '';
  L.forEach(q => {
    if (q.pre) total();
    if (q.sec !== sec) {
      sec = q.sec;
      const h = E('td', { textContent: sec });
      h.colSpan = C.length + 2;
      T_.append(E('tr', { className: 'h' }, h));
    }
    T_.append(
      E(
        'tr',
        {},
        td(cellE(q, C[0], tabE)),
        td(q.q === null ? '' : rq(q.q, q.unit) + (q.unit === 'EA' ? '' : ' ' + q.unit), 'n'),
        ...C.slice(1).map(c => td(cellE(q, c, tabE), c.n ? 'n' : '')),
        td(q.order)
      )
    );
  });
  if (!L.length) {
    const h = E('td', { className: 'm', textContent: 'Empty.' });
    h.colSpan = C.length + 2;
    T_.append(E('tr', {}, h));
  }
  total();
  tabE.replaceChildren(H, T_, spareBox(false, 0, new Set(L.filter(q => !q.pre).map(q => q.id))));
  tabE.scrollLeft = st[0];
  tabE.scrollTop = st[1];
}
