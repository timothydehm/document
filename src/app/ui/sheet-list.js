// Left: the list of sheets
// the small picture on the Projects page: the first plan of the finished work
let COVER = '';
const coverOf = () => plans().find(p => p.when === 'after') || sheets()[0];
let coverTimer = 0,
  dragP = 0;
let LSIG = '';
const listSig = l =>
  JSON.stringify([
    [ap, REFV, phone(), D.name, D.tb, D.sites.map(s => [s.id, s.name]), [...SEEN]],
    l.map(s => [
      s.id,
      s.title,
      s.paper,
      s.kind === 'plan'
        ? [layOf(s).auto, layOf(s).scale, layOf(s).par]
        : [scalesOf(s), s.cover, drawingsOn(s).map(f => f.title)]
    ])
  ]);
function strip() {
  const l = sheets(),
    list = $('#pages');
  document.title = D.name + ' · Document';
  const sg = listSig(l);
  // it is drawn again only when something in it is different
  if (sg !== LSIG) {
    LSIG = sg;
    const at = list.scrollTop;
    list.replaceChildren(...(phone() ? [] : [projectFacts()]), ...l.map(pageRow), addPageRow());
    list.scrollTop = at;
  }
  if (STAT !== ap) seeSheet();
  drawTable();
  deskBar();
  under();
  axChip();
  stripRefs();
  later();
}
// the sheet you are on is always in sight in the list
let STAT = 0;
function seeSheet() {
  const list = $('#pages'),
    e = $('#pages .on');
  if (!e || lpE.hidden || !list.clientHeight) return;
  STAT = ap;
  const a = list.getBoundingClientRect(),
    b = e.getBoundingClientRect(),
    // the line that adds a sheet stays at the foot of the list
    low = a.bottom - 34;
  if (b.top < a.top + 6) list.scrollTop += b.top - a.top - 10;
  else if (b.bottom > low) list.scrollTop += b.bottom - low;
}
function pageRow(s) {
  // not a button, so that the name inside it can be typed over
  const name = E('div', {
      className: 'pgb' + (s.id === ap ? ' on' : ''),
      role: 'button',
      tabIndex: 0,
      ariaLabel: s.title,
      draggable: !phone(),
      onclick: e => (s.id === ap && !REFV && !phone() && e.target.closest('.nm') ? nameSheet(name, s) : goPage(s))
    }),
    row = E('div', { className: 'pw' }, name);
  name.append(
    ...(phone() ? [] : [thumbOf(s)]),
    E(
      'span',
      { className: 'nm' },
      E('small', { textContent: sheetNo(s) }),
      E('span', { textContent: phone() ? chip(s) : s.title })
    )
  );
  name.onkeydown = e => {
    if (e.key !== 'Enter' || e.target !== name) return;
    e.stopPropagation();
    goPage(s);
  };
  // drag a sheet to move it in the order
  name.ondragstart = e => {
    dragP = s.id;
    e.dataTransfer.effectAllowed = 'move';
  };
  name.ondragover = e => {
    if (!dragP) return;
    e.preventDefault();
    name.classList.add('over');
  };
  name.ondragleave = () => name.classList.remove('over');
  name.ondrop = e => {
    e.preventDefault();
    const d = dragP;
    dragP = 0;
    pageTo(d, s.id);
  };
  // any plan can show through any other
  if (s.kind === 'plan' && page().kind === 'plan' && s.id !== ap && !REFV)
    row.append(
      seeBtn(SEEN.has(s.id), s.title, v => {
        v ? SEEN.add(s.id) : SEEN.delete(s.id);
        render();
        strip();
      })
    );
  if (!phone()) row.append(sheetFactsE(s));
  return row;
}
const nameSheet = (b, s) =>
  scrib(
    b.querySelector('.nm span'),
    s.title,
    v => (v.trim() ? commit(() => (s.title = v.trim())) : seat()),
    false,
    'Sheet name'
  );
// what every title block says, once, at the head of the list
function projectFacts() {
  const line = (l, v, say_, f, type) => {
    const b = E('button', { type: 'button', textContent: say_, className: v || type ? '' : 'mute' });
    b.onclick = () => scrib(b, String(v), f, type, l);
    return lineS(l, b);
  };
  return E(
    'div',
    { className: 'pf' },
    line('Project', D.name, D.name, v => commit(() => (D.name = v.trim() || 'Project'))),
    line('Address', D.tb.address, D.tb.address || 'None', v => commit(() => (D.tb.address = v.trim()))),
    line('Date', D.tb.date, niceDate(D.tb.date), v => v && commit(() => (D.tb.date = v)), 'date'),
    lineS(
      'Numbers',
      pickList(
        [
          ['n', '1, 2, 3'],
          ['L', 'L1, L2, L3'],
          ['std', 'L-101, L-102']
        ],
        D.tb.num,
        v => commit(() => (D.tb.num = v))
      )
    )
  );
}
/* a sheet's own facts, under its name: scale, paper and what it shows. Pick one to change it */
function sheetFactsE(s) {
  const here_ = (l, v, f, n) => {
      const e = pickList(
        l,
        v,
        x => {
          if (s.id !== ap || REFV) goPage(s);
          f(x);
        },
        n + ' of ' + s.title
      );
      return e;
    },
    say_ = t => E('span', { textContent: t, title: t }),
    out = [];
  if (s.kind === 'plan') {
    const l = layOf(s);
    out.push(
      here_(
        [['auto', l.auto ? scaleName(l.scale) + ', fitted' : 'Fit to sheet'], ...scaleList()],
        l.auto ? 'auto' : l.scale,
        setScale,
        'Scale'
      )
    );
  } else {
    const z = scalesOf(s);
    if (z.length) out.push(say_(z.length === 1 ? scaleName(z[0]) : z.length + ' scales'));
  }
  out.push(paperPick(s));
  if (s.kind === 'plan') {
    if (D.sites.length > 1)
      out.push(
        here_(
          [['', 'All sites'], ...D.sites.map(q => [q.id, q.name || 'Site'])],
          layOf(s).par ?? '',
          v => {
            setLay(l => cover(l, v === '' ? null : +v));
            jump(ap);
          },
          'Site'
        )
      );
  } else {
    const l = drawingsOn(s)
      .map(f => f.title)
      .filter(Boolean);
    out.push(say_(l.length ? l.join(', ') : s.cover ? 'Cover' : 'Empty'));
  }
  return E('div', { className: 'sf' }, ...out);
}
// the eye at the end of a row. The same one as beside the table
function seeBtn(on, name, f) {
  const b = E('button', {
    type: 'button',
    className: 'see' + (on ? ' on' : ''),
    ariaPressed: on,
    ariaLabel: 'Show ' + name + ' under the sheet',
    title: on ? 'Showing under the sheet. It never prints this way' : 'Show under the sheet'
  });
  b.innerHTML = `<svg viewBox="0 0 16 16"><path d="${EYE_[on ? 'eye' : 'eyeOff']}"/></svg>`;
  b.onclick = () => f(!on);
  return b;
}
const addPageRow = () =>
  E(
    'label',
    { className: 'addp' },
    pickList(
      [
        ['', 'Add a sheet'],
        ...['Cover Sheet', ...PRESET.map(p => p[0]), 'Sections', 'Details'].map(n => [n, n]),
        ['+', 'Enlarged Plan']
      ],
      '',
      v => (v === '+' ? enlargeNew() : v && newPage(v)),
      'Add a sheet'
    )
  );
// what can wait until the work pauses
function later() {
  clearTimeout(coverTimer);
  coverTimer = setTimeout(
    () => {
      if (drag) return later();
      nCk = checks().length;
      deskBar();
      if (phone()) return;
      const s = coverOf(),
        [W, H] = paperOf(s);
      COVER = `<svg viewBox="0 0 150 ${r1((150 * H) / W)}">${sheetSvg(s, 150)}</svg>`;
      thumbsSoon();
    },
    rT > 120 ? 900 : 350
  );
}
// a sheet as a small picture, w wide
function sheetSvg(s, w) {
  LW = 0.42;
  try {
    const k = w / (paperOf(s)[0] * D.scale);
    let h = '';
    onSheet(s, (kd, l, Tf, z, box) => {
      const T_ = p => {
          const q = Tf(p);
          return [(q[0] - s.x) * k, (q[1] - s.y) * k];
        },
        c = svg(l, T_, z * k);
      if (box) {
        const a = [(box[0] - s.x) * k, (box[1] - s.y) * k],
          w = (box[2] - box[0]) * k,
          g = (box[3] - box[1]) * k;
        h += `<svg x="${a[0]}" y="${a[1]}" width="${w}" height="${g}" viewBox="${a[0]} ${a[1]} ${w} ${g}">${c}</svg>`;
      } else h += c;
    });
    return h;
  } finally {
    LW = 1;
  }
}
/* the pictures in the list. The sheet in hand is redrawn soon after a change, the others one by one once the hands are still */
const THUMB = new Map(),
  TW_ = 120;
let thT = 0,
  thQ = [],
  thAt = 0;
['pointermove', 'pointerdown', 'keydown', 'wheel'].forEach(k =>
  addEventListener(k, () => (thAt = performance.now()), { capture: true, passive: true })
);
function thumbOf(s) {
  const [W, H] = paperOf(s);
  let t = THUMB.get(s.id);
  if (!t) THUMB.set(s.id, (t = { c: E('canvas', { className: 'thumb' }), h: '' }));
  t.c.style.aspectRatio = W + '/' + H;
  return t.c;
}
function thumbsSoon(ms = 250) {
  clearTimeout(thT);
  if (lpE.hidden || phone()) return;
  const l = sheets().map(s => s.id);
  // this one, then any with no picture yet, then the rest
  const none = i => !(THUMB.get(i) || {}).h,
    rest = l.filter(i => i !== ap);
  thQ = [...l.filter(i => i === ap), ...rest.filter(none), ...rest.filter(i => !none(i))];
  [...THUMB.keys()].forEach(i => l.includes(i) || THUMB.delete(i));
  thT = setTimeout(thumbNext, ms);
}
function thumbNext() {
  const s = byId(thQ[0]);
  if (!s || lpE.hidden) return;
  const old = THUMB.get(s.id);
  if (drag || (s.id !== ap && old && old.h && performance.now() - thAt < 900)) {
    thT = setTimeout(thumbNext, 300);
    return;
  }
  thQ.shift();
  drawThumb(s);
  thT = setTimeout(thumbNext, 30);
}
function drawThumb(s) {
  const [W, H] = paperOf(s),
    w = TW_ * 2,
    h = Math.round((w * H) / W),
    c = thumbOf(s),
    t = THUMB.get(s.id),
    g = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${TW_} ${r1((TW_ * H) / W)}">${sheetSvg(s, TW_)}</svg>`;
  if (g === t.h) return;
  t.h = g;
  const u = URL.createObjectURL(new Blob([g], { type: 'image/svg+xml' })),
    i = new Image(),
    done = () => URL.revokeObjectURL(u);
  i.onload = () => {
    done();
    if (t.h !== g) return;
    c.width = w;
    c.height = h;
    c.getContext('2d').drawImage(i, 0, 0, w, h);
  };
  i.onerror = done;
  i.src = u;
}
