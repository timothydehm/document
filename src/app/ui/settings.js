// Left: this sheet's settings, and what can be added to it
const lpE = E('div', { id: 'lp' }),
  hidE = E('div', { id: 'hid' }),
  setE = E('div', { id: 'sets' });
const lwE = E('div', { id: 'lw' });
lwE.append(lpE);
stE.append(lwE);
lpE.append(pagesE, hidE, setE);
/* the list is fixed to the left edge of the sheet, in inches of paper, like the table on the right. On the aerial's own page, which has no sheet, and on a phone it stays at the edge of the window */
const LT_ = 0.13,
  LG = 0.16,
  LK = LT_ / 11.5,
  LPIN = () => phone() || REFV,
  LIN = () => NW * LK + LG;
thru(lwE, LPIN);
const LW_ = () => (REFV && !phone() ? NW : 0);
let MSET = false;
try {
  MSET = !!localStorage.getItem('desk-more');
} catch (e) {}
let LT = new Set();
const LTH = f => LT.has(refKey(f));

const FOC = [
  ['ground', 'Surfaces'],
  ['furnish', 'Furnishings'],
  ['plant', 'Planting'],
  ['grade', 'Grading']
];
const lineB = (t, on, f) =>
    E(
      'div',
      { className: 'ln_' },
      boxE(on, t, f),
      Object.assign(E('button', { type: 'button', textContent: t }), { onclick: () => f(!on) })
    ),
  lineS = (l, e) => {
    e.ariaLabel = l;
    return E('label', { className: 'ln_' }, E('span', { textContent: l }), e);
  },
  headL = (t, on, f) =>
    Object.assign(
      E('button', { type: 'button', className: 'hd_', textContent: t }),
      f ? { onclick: f, ariaExpanded: !!on } : {}
    );
let ADDS = null;
function under() {
  const p = page();
  if (!AS) return;
  const hd = [
    ...D.hide.map((h, k) => [h, () => commit(() => D.hide.splice(k, 1))]),
    ...(p.labels === false || REFV ? [] : hidOn(p)).map(l => [hidName(l) + ' label', () => showLabs([l])])
  ];
  hidE.replaceChildren(
    ...(hd.length ? [headL('Hidden'), ...hd.map(([n, g]) => lineB(cap1(n.toLowerCase()), false, g))] : [])
  );
  const f = sheetFacts();
  ADDS = f.add;
  setE.hidden = !!REFV;
  if (REFV) return;
  setE.replaceChildren(
    headL(LPIN() ? (MSET ? '\u2212' : '+') + ' Settings' : 'Settings   ' + (MSET ? '\u2212' : '+'), MSET, () => {
      MSET = !MSET;
      try {
        localStorage.setItem('desk-more', MSET ? 1 : '');
      } catch (e) {}
      under();
    }),
    ...(MSET ? f.rows : [])
  );
}
function openSet() {
  if (offPage()) jump(ap);
  if (phone()) lpE.classList.add('open');
  if (!MSET) setE.querySelector('.hd_').click();
}
function sheetFacts() {
  const x = page(),
    rows = x.kind === 'plan' ? planSettings(x) : [];
  rows.unshift(lineS('Paper', paperPick(x)));
  rows.push(...sheetActs(x));
  return { add: addMenu(x), rows };
}
// the size of this sheet, or of all of them
function paperPick(p) {
  const s = E('select'),
    group = (label, k) => s.append(E('optgroup', { label }, ...paperList().map(([v, t]) => new Option(t, k + v))));
  group('This sheet', '1');
  group('Every sheet', '*');
  s.value = '1' + (p.paper || D.tb.paper);
  s.onchange = () => {
    const v = s.value.slice(1),
      one_ = s.value[0] === '1';
    s.blur();
    if (one_) return setPaper(p, v);
    commit(() =>
      onPaperOf(sheets(), () => {
        D.tb.paper = v;
        sheets().forEach(q => delete q.paper);
      })
    );
    jump(ap);
    say(PNAME[v] + ' on all sheets.');
  };
  return s;
}
function planSettings(x) {
  const l = layOf(x),
    shared = mates(x).length > 0,
    set = (k, v) => commit(() => (x[k] = v)),
    focus = (k, on) => set('focus', on ? [...x.focus, k] : x.focus.filter(f => f !== k)),
    rows = [],
    pick = (name, options, v, f) => rows.push(lineS(name, pickList(options, v, f))),
    box = (name, on, f) => rows.push(lineB(name, !!on, f));
  if (x.when === 'after') {
    rows.push(headL('Bold'));
    FOC.forEach(([k, n]) => box(n, x.focus.includes(k), v => focus(k, v)));
    rows.push(headL('Show'));
  }
  pick(
    'Linked to',
    [
      ['', 'None'],
      ...D.lays
        .filter(y => y !== l || shared)
        .map(y => [
          y.id,
          plans()
            .filter(p => p.lay === y.id && p !== x)
            .map(p => p.title)
            .join(', ')
        ])
    ],
    shared ? l.id : '',
    v => {
      commit(() => {
        if (v) x.lay = +v;
        else {
          const c = { ...clone(l), id: D.next++ };
          D.lays.push(c);
          x.lay = c.id;
        }
      });
      jump(ap);
      say(v ? 'Layouts linked.' : 'Layout unlinked.');
    }
  );
  if (D.sites.length > 1)
    pick('Site', [['', 'All'], ...D.sites.map(s => [s.id, s.name || 'Site'])], l.par ?? '', v => {
      setLay(l => cover(l, v === '' ? null : +v));
      jump(ap);
    });
  pick(
    'Schedule',
    [
      ['', 'Off'],
      ['1', 'Auto'],
      ['beside', 'Right'],
      ['under', 'Below']
    ],
    x.side ? String(x.side) : '',
    v => setSide(x, v === '1' ? true : v)
  );
  box('Labels', x.labels, v => set('labels', v));
  if (x.when === 'after') box('Demolition', x.rem, v => set('rem', v));
  if (x.when === 'before') box('Contours', showG(x), v => focus('grade', v));
  if (showG(x))
    pick(
      'Contours',
      [['', 'Automatic, ' + ivT(l.scale)], ...IVS.map(v => [v, v < 1 ? v * 12 + '"' : v + "'"])],
      D.iv || '',
      v =>
        commit(() => {
          if (v) D.iv = +v;
          else delete D.iv;
        })
    );
  if (x.when !== 'remove') {
    if (shaded()) {
      box('Shadows', x.shade !== false, v => set('shade', v));
      sunFields(pick);
    }
    rows.push(
      E('button', {
        type: 'button',
        className: 'ac_',
        textContent: shaded() ? 'Clear every shadow' : 'Shadow everything',
        onclick: shadeAll
      })
    );
  }
  if (x.when !== 'remove') box('Patterns', x.fills !== false, v => set('fills', v));
  unders().forEach(f =>
    pick(
      'Print ' + refName(f).toLowerCase(),
      [
        ['', 'Off'],
        ['all', 'Full'],
        ['around', 'Around site']
      ],
      airOf(x, f),
      v =>
        commit(() =>
          setAir(
            page(),
            unders().find(u => refKey(u) === refKey(f)),
            v
          )
        )
    )
  );
  return rows;
}
// what one sheet can hand to the others like it
const SHARED = ['side', 'labels', 'rem', 'fills', 'shade', 'air'];
function sheetActs(x) {
  const plan_ = x.kind === 'plan',
    act = (textContent, onclick) => E('button', { type: 'button', className: 'ac_', textContent, onclick }),
    focus = p => p.focus.slice().sort().join(),
    like = plan_
      ? plans().filter(
          p =>
            p !== x &&
            p.when === x.when &&
            focus(p) === focus(x) &&
            SHARED.some(k => JSON.stringify(p[k] ?? null) !== JSON.stringify(x[k] ?? null))
        )
      : [],
    out = [];
  if (messy(x).length)
    out.push(
      act('Line up', () => {
        commit(() => lineUpSheet(x));
        say('Aligned to grid.');
      })
    );
  if (like.length)
    out.push(
      act('Match ' + (like.length === 1 ? like[0].title : 'the ' + like.length + ' sheets like this'), () => {
        commit(() =>
          like.forEach(p =>
            SHARED.forEach(k => {
              if (x[k] === undefined) delete p[k];
              else p[k] = x[k];
            })
          )
        );
        say('Settings copied to ' + like.map(p => p.title).join(', ') + '.');
      })
    );
  if (plan_)
    out.push(
      act('Set view', () => setTool('frame')),
      act('Copy sheet', () => copySheet(x))
    );
  if (!plan_ || plans().length > 1) out.push(act('Delete sheet', () => dropSheet(x)));
  return out;
}
function copySheet(x) {
  let c;
  commit(() => {
    c = { ...clone(x), id: D.next++, title: x.title + ' 2' };
    D.frames.splice(D.frames.indexOf(x) + 1, 0, c);
    if (D.hl)
      Object.keys(D.labs)
        .filter(k => k.startsWith(x.id + ':'))
        .forEach(k => (D.labs[c.id + k.slice(String(x.id).length)] = { ...D.labs[k] }));
    D.items.filter(o => o.set === x.id).forEach(o => D.items.push({ ...clone(o), id: D.next++, set: c.id }));
  });
  goPage(c);
}
function dropSheet(x) {
  if (x.kind !== 'plan') goto(pg(cs));
  commit(() => {
    D.frames = D.frames.filter(f => f !== x && f.on !== x.id);
    D.items = D.items.filter(o => o.set !== x.id);
    sel.clear();
  });
  jump(ap);
}
function addMenu(x) {
  const plan_ = x.kind === 'plan',
    needed = plan_ || x.cover || x.secs ? [] : wants().filter(k => !aboutOf(k)),
    s = E('select', { ariaLabel: 'Add to this sheet' }),
    group = (label, l) => {
      if (l.length) s.append(E('optgroup', { label }, ...l.map(([v, t]) => new Option(t, v))));
    },
    DO = {
      '~p': drawParcel,
      '~a': () => pickFile('image/*,.pdf', f => bring(f, 1)),
      '~s': parPages,
      '>note': () => sheetNote(x),
      '>pic': () => pickFile('image/*', f => addPicture(f).catch(e => say('Picture not readable. ' + e.message))),
      '>words': addWords,
      '>map': addMap,
      '>view': () => {
        toPg = x.id;
        needPlan('view');
      }
    };
  s.add(new Option('Add', '?'));
  if (plan_)
    group('Site', [
      ['~p', 'Site boundary'],
      ['~a', 'Aerial or survey'],
      ...(D.sites.length > 1 ? [['~s', 'Sheet per site']] : [])
    ]);
  group(
    'Details needed',
    needed.map(k => [k, keyName(k)])
  );
  if (!plan_)
    group('Drawings', [
      ['', 'Blank detail'],
      ['>view', 'Enlarged plan'],
      ['>map', 'Location map'],
      ...[
        ['*tree', 'Tree planting'],
        ['*shrub', 'Shrub planting'],
        ...D.types
          .filter(t => t.plan !== 'detail' && (t.layers || edgeK(t)))
          .map(t => [t.id, t.layers ? t.name + ' layers' : t.name])
      ].filter(([k]) => !needed.includes(k))
    ]);
  group('Sheet', [
    ...(plan_ && sideOf(x) && !x.notes ? [['>note', 'General note']] : []),
    ['>pic', 'Picture'],
    ['>words', 'Text block']
  ]);
  s.onchange = () => {
    const v = s.value;
    s.value = '?';
    if (v !== '?') (DO[v] || (() => addDrawing(v)))();
  };
  return s;
}
