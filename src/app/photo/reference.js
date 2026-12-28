// A picture's own page. What sets it up is in setup.js
let dropE = null;
const refE = E('div', { id: 'refbar', hidden: true });
lpE.append(refE);
const refBox = () => {
    const o = photoOf();
    return bbox(corners([o.x, o.y, o.x + o.w, o.y + o.h]).map(AS.out));
  },
  fitRef = () => D.field && fitTo(refBox()),
  // on the screen
  refPx = () => {
    // clear of what it is being matched to
    const b = (T.k === 'align' && MATCH) || refBox();
    return [...Sw(b), ...Sw([b[2], b[3]])];
  },
  needRef = () => {
    if (!D.field) {
      pickFile('image/*,.pdf', f => bring(f, 1));
      return false;
    }
    if (!REFV) toRef(D.field.key || 'aerial');
    return true;
  };
/* the one being looked at is kept in front */
const front = k => {
  const l = unders(),
    f = l.find(x => refKey(x) === k) || l[0];
  if (f && f !== D.field) {
    D.more = l.filter(x => x !== f);
    D.field = f;
  }
  return f;
};
function toRef(k) {
  if (ed) ed.blur();
  hideTable();
  if (T.k !== 'select') setTool('select');
  sel.clear();
  lk = LV = null;
  printing = false;
  // over what the sheet you came from shows
  const p =
    (page().kind === 'plan' && scope(page()) === null && page()) ||
    plans().find(p => p.when === 'after' && scope(p) === null) ||
    plans().find(p => scope(p) === null) ||
    page();
  if (p.id !== ap) showPage(p);
  front(k);
  REFV = refKey(D.field);
  HLD = null;
  barSig = '';
  lensed(() => fitRef());
  render();
  strip();
  panel();
}
const outRef = () => {
  if (!REFV) return;
  REFV = '';
  barSig = '';
};

function openAerial() {
  if (D.field) toRef(refKey(D.field));
  else needRef();
}

/* a picture comes in north up, like any map */
const freeName = n =>
  unders().some(f => refName(f) === n) ? freeName(/ \d+$/.test(n) ? n.replace(/\d+$/, d => +d + 1) : n + ' 2') : n;
async function addRef(file, name) {
  const n = freeName(name),
    k = n.toLowerCase(),
    x = (file.name || 'image.png').match(/\.\w+$/) || ['.png'];
  NEWR = { key: k, name: n, sc: 0, at: D.next, lot0: dflt() ? 1 : 0 };
  const f = new File([file], slug(n) + '-' + Date.now().toString(36) + x[0], { type: file.type });
  try {
    await addPhoto(f);
  } catch (e) {
    return say('File not readable. ' + e.message);
  }
  REFV = '';
  toRef(k);
  LT.add(k);
  strip();
  if (canMatch()) return matchPic();
  two('scale', 1);
}
function bring(f, ref) {
  const pdf = /pdf$/i.test(f.type) || /\.pdf$/i.test(f.name || ''),
    nm = pdf ? 'Survey' : 'Aerial';
  if (page().kind !== 'plan' && !ref && !REFV) {
    if (pdf) return say('Open a plan sheet.');
    return addPicture(f).catch(x => say('Picture not readable. ' + x.message));
  }
  if ((ref && !D.field) || !unders().length || pdf) return addRef(f, nm);
  dropE && dropE.remove();
  const go = g => () => {
    dropE.remove();
    dropE = null;
    g();
  };
  dropE = E(
    'div',
    { id: 'bring' },
    E('b', { textContent: 'Insert as' }),
    B(
      'Survey',
      go(() => addRef(f, 'Survey'))
    ),
    B(
      'Aerial',
      go(() => addRef(f, 'Aerial'))
    ),
    ...(REFV
      ? []
      : [
          B(
            'Picture on sheet',
            go(() => addPicture(f).catch(x => say('Picture not readable. ' + x.message)))
          )
        ]),
    B(
      'Cancel',
      go(() => {})
    )
  );
  stE.append(dropE);
}
addEventListener(
  'paste',
  e => {
    if (!AS || !$('#home').hidden || /INPUT|TEXTAREA/.test(e.target.tagName || '')) return;
    const f = [...(e.clipboardData?.items || [])]
      .filter(i => i.kind === 'file')
      .map(i => i.getAsFile())
      .find(f => f && /^image|pdf$/i.test(f.type));
    if (!f) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    clearTimeout(PASTE_);
    bring(f);
  },
  true
);
/* the first outline takes the place of the blank lot a new project starts with */
const dflt = () => D.sites.length === 1 && D.sites[0].dflt === JSON.stringify(D.sites[0].pts);
/* on its own page the picture is at full strength, and everything drawn on it gets a white edge so it reads */
const lines_only = l =>
  l
    .filter(p => (p.k === 'path' || p.k === 'circ') && !(dflt() && p.pts === D.sites[0].pts))
    .map(p => (p.white ? { ...p, white: 0 } : p));
const casing = (l, Tf, z) =>
  svg(
    lines_only(l).map(p => ({ ...p, dot: 0, dash: 0 })),
    Tf,
    z,
    false,
    '#ffffff',
    2.4
  );

let HLD = null;
const refPaint = s => {
  const g = geo(s),
    q = photoOf(),
    pc = g.out([q.x + q.w / 2, q.y + q.h / 2]),
    t_ = +layOf(s).turn || 0;
  /* the paper may resize itself to the drawing. The picture you're tracing stays where it is */
  const fp = JSON.stringify([layOf(s).c, layOf(s).scale, D.scale, win(s)]);
  if (HLD && HLD.f === D.field.img && HLD.t === t_ && HLD.w === q.w && HLD.x === q.x && HLD.fp !== fp) {
    Z = HLD.s / g.k;
    off = [HLD.p[0] - pc[0] * Z, HLD.p[1] - pc[1] * Z];
    rZ = Z;
    rO = [...off];
  }
  HLD = { f: D.field.img, t: t_, w: q.w, x: q.x, fp, s: Z * g.k, p: Sw(pc) };
  const Tp = p => Sw(g.out(p)),
    z = Z * g.k,
    al = T.k === 'align',
    im = (f, op) => {
      const a = f === D.field ? photoOf() : f.adj || f;
      return { k: 'img', name: a.img, x: a.x, y: a.y, w: a.w, h: a.h, op };
    };
  const L = lines_only(plan(layOf(s).scale, { ...s, set: s.id, fills: false }));
  return (
    (al && unders()[1] ? svg([im(unders()[1], 1)], Tp, z) : '') +
    `<g id="pic_">${svg([im(D.field, al ? 0.6 : 0)], Tp, z)}</g>` +
    casing(L, Tp, z) +
    svg(L, Tp, z)
  );
};

/* shown under a sheet only when its box is on */
const lit_ = () => !REFV && page().kind === 'plan' && unders().some(f => LT.has(refKey(f)));
const refLit = s => lit_() && s.id === ap;

function stripRefs() {
  if (REFV) document.querySelectorAll('#pages .pgb.on').forEach(b => b.classList.remove('on'));
  const l = unders()
    .slice()
    .sort((a, b) => (refName(a) < refName(b) ? -1 : 1))
    .map(f => {
      const n = refName(f),
        k = refKey(f);
      return E(
        'div',
        { className: 'pw' },
        E(
          'button',
          {
            type: 'button',
            className: 'pgb ref' + (REFV === k ? ' on' : ''),
            ariaLabel: n + ', for reference',
            title: 'Scale it, straighten it, match it',
            onclick: () => toRef(k)
          },
          E('span', { className: 'nm' }, E('small', { textContent: '\u2013' }), E('span', { textContent: n }))
        ),
        ...(page().kind === 'plan'
          ? [
              seeBtn(LT.has(k), n, v => {
                v ? LT.add(k) : LT.delete(k);
                render();
                strip();
              })
            ]
          : [])
      );
    });
  pagesE.prepend(...l);
  under_();
}
// Shift+A: the pictures off, and the same ones back on
let LTWAS = [];
function airGo() {
  const l = unders().map(refKey);
  if (!l.length) return say('No aerial yet. Add has Aerial or survey.');
  if (page().kind !== 'plan') return say('Open a plan sheet.');
  if (REFV) return drawOn();
  const on = l.filter(k => LT.has(k));
  if (on.length) LTWAS = on;
  LT = new Set(on.length ? [] : LTWAS.some(k => l.includes(k)) ? LTWAS : [l[0]]);
  render();
  strip();
  say(on.length ? 'Aerial off.' : 'Aerial on.');
}
const needRef_ = u => {
  if (needRef() && u) two(u);
};
