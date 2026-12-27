// A photo's own page: scale it, level it, line it up. It never prints
let dropE = null;
const refE = E('div', { id: 'refbar', hidden: true });
lpE.append(refE);
const refBox = () => {
    const o = photoOf();
    return bbox(corners([o.x, o.y, o.x + o.w, o.y + o.h]).map(AS.out));
  },
  fitRef = () => {
    if (!D.field) return;
    const b = refBox();
    fitTo(b);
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
  hideTable();
  if (T.k !== 'select') setTool('select');
  sel.clear();
  lk = LV = null;
  printing = false;
  const p =
    plans().find(p => p.when === 'before' && scope(p) === null) || plans().find(p => scope(p) === null) || page();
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
  NEWR = { key: k, name: n, sc: 0 };
  const f = new File([file], slug(n) + '-' + Date.now().toString(36) + x[0], { type: file.type });
  try {
    await addPhoto(f);
  } catch (e) {
    return say('File not readable. ' + e.message);
  }
  REFV = '';
  toRef(k);
  if (unders().length > 1 || !dflt()) return lineUpPts();
  two('scale');
}
/* two matching pairs set the size, the angle and the place in one go */
const lineUpPts = () => {
  const B_ = [
    refBox(),
    ...(unders()[1]
      ? [(f => bbox(corners([f.x, f.y, f.x + f.w, f.y + f.h]).map(AS.out)))(unders()[1].adj || unders()[1])]
      : [siteB(AS.out)])
  ];
  fitTo([
    Math.min(...B_.map(b => b[0])),
    Math.min(...B_.map(b => b[1])),
    Math.max(...B_.map(b => b[2])),
    Math.max(...B_.map(b => b[3]))
  ]);
  setTool('align');
  say('Pick a point on the picture, then the matching point on the drawing. Repeat once.');
};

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
/* two clicks set a length, a level line or north */
const two = (u, a) => {
  setTool('two', { u });
  say(
    {
      scale: 'Pick both ends of a known length.',
      level: 'Pick two points along the street.',
      north: 'Pick two points, south to north.'
    }[u]
  );
};
const twoPt = p => {
  dr.push(xy(p));
  over();
  if (dr.length < 2)
    return say({ scale: 'Pick second point.', level: 'Pick second point.', north: 'Pick second point.' }[T.u]);
  const [a, b] = dr,
    u = T.u;
  if (dist(a, b) * Z < 6) {
    dr.pop();
    return;
  }
  setTool('select');
  if (u === 'scale') {
    const q = AS.out([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]),
      h = 16 / Z;
    TWO = [a, b];
    over();
    return editAt(
      [q[0] - 60 / Z, q[1] - h, q[0] + 60 / Z, q[1] + h],
      '',
      v => {
        const n = parseLen(v);
        TWO = null;
        over();
        if (!(n > 0)) return;
        alignPhoto([a, b], [a, V.add(a, V.unit(V.sub(b, a)), n)]).then(() => {
          D.field.sc = 1;
          fitRef();
          render();
          under_();
          say('Scale set.');
        });
      },
      { pt: 1, w: 120, name: 'Length', say: "Length, like 42'6" }
    );
  }
  if (u === 'north') {
    const v = V.sub(b, a);
    commit(() => {
      D.loc.north = r1((((Math.atan2(v[1], v[0]) * 180) / Math.PI + 90 + 540) % 360) - 180);
      markOk('north');
    });
    under_();
    return say('North set.');
  }
  const v = AS.R(V.sub(b, a)),
    o = photoOf(),
    s = D.sites.length && !dflt() ? siteB() : [o.x, o.y, o.x + o.w, o.y + o.h],
    c = [(s[0] + s[2]) / 2, (s[1] + s[3]) / 2];
  let d = (-Math.atan2(v[1], v[0]) * 180) / Math.PI;
  if (V.rot(AS.R(V.sub(c, a)), rad(d))[1] < 0) d += 180;
  turnAll(d);
  say('View rotated.');
};

/* turning is for the whole job: the sheets turn together, and nothing drawn moves on the ground */
function turnAll(d) {
  const N_ = n => r1_((((+n || 0) + d + 540) % 360) - 180),
    r1_ = n => Math.round(n * 100) / 100;
  commit(() => {
    markOk('level');
    const was = new Map(D.lays.map(l => [l.id, +l.turn || 0]));
    D.lays.forEach(l => {
      if (l.par == null) l.turn = N_(l.turn);
    });
    D.frames
      .filter(f => f.t === 'view' && !f.map && f.src)
      .forEach(f => {
        const p = byId(+f.set),
          l = p && layOf(p);
        if (!l || l.par != null || Math.abs((was.get(l.id) || 0) - (+f.turn || 0)) > 0.01) return;
        const c = [(f.src[0] + f.src[2]) / 2, (f.src[1] + f.src[3]) / 2],
          q = V.rot(c, rad(d)),
          w = (f.src[2] - f.src[0]) / 2,
          h = (f.src[3] - f.src[1]) / 2;
        f.src = [q[0] - w, q[1] - h, q[0] + w, q[1] + h].map(r2);
        f.turn = N_(f.turn);
      });
  });
  if (REFV) fitRef();
  else jump(ap);
  render();
  under_();
}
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
    svg([...(al && unders()[1] ? [im(unders()[1], 1)] : []), im(D.field, al && unders()[1] ? 0.6 : 0)], Tp, z) +
    casing(L, Tp, z) +
    svg(L, Tp, z)
  );
};

/* shown under a sheet only when its box is on */
const lit_ = () => !REFV && page().kind === 'plan' && unders().some(f => LT.has(refKey(f)));
const refLit = s => lit_() && s.id === ap;

const northNow = () => {
  const n = ((Math.round((+D.loc.north || 0) + (+layOf(page()).turn || 0)) % 360) + 360) % 360;
  const q = Math.round(n / 90) % 4,
    d = Math.abs(((n - q * 90 + 540) % 360) - 180);
  return d <= 15 ? (d > 1 ? 'about ' : '') + ['up', 'right', 'down', 'left'][q] : n + '\u00b0 from up';
};
/* setting it up is a short list down the side. A step is checked off when it's done, or when you say it is */
const okS = () => D.loc.ok || {},
  markOk = (k, v = 1) => {
    D.loc.ok = { ...okS(), [k]: v };
  };
function under_() {
  refE.hidden = !REFV || T.k !== 'select' || !D.field;
  if (!REFV || !D.field) return;
  const f = D.field,
    K_ = refKey(f),
    w = (t, g, c = '') => {
      const b = E('button', { type: 'button', className: c, textContent: t });
      b.onclick = () => g(b);
      return b;
    },
    N = E('select', { ariaLabel: 'North' });
  N.append(new Option('North is ' + northNow(), ''));
  [
    ['up', 0],
    ['right', 90],
    ['down', 180],
    ['left', 270]
  ].forEach(([t, v]) => N.append(new Option('North is ' + t, v)));
  N.append(new Option('Pick on picture', 'p'));
  N.onchange = () => {
    const v = N.value;
    N.blur();
    if (v === 'p') return two('north');
    commit(() => {
      D.loc.north = ((+v - (+layOf(page()).turn || 0) + 540) % 360) - 180;
      markOk('north');
    });
    under_();
  };
  const o = okS(),
    was = {
      scale: !!(f.sc || f.adj || (D.items.some(o => !o.only) && !dflt())),
      level: !!+layOf(page()).turn,
      north: !!+D.loc.north,
      site: !dflt()
    },
    kk = { scale: 'scale:' + K_ },
    done = k => {
      const v = o[kk[k] || k];
      return v === undefined ? was[k] : !!v;
    },
    L = [
      ['scale', w('Scale', () => two('scale'))],
      ['level', w('Level to street', () => two('level')), w('90°', () => turnAll(90), 'q_')],
      ['north', N],
      ['site', w('Site boundary', () => drawParcel())]
    ],
    next = L.find(([k]) => !done(k)),
    has = f.pts.length,
    ms = f.d.some(d => d.len > 0);
  const nm = w(
    refName(f),
    b =>
      scrib(b, refName(f), v => {
        if (v.trim()) commit(() => (f.name = v.trim()));
        strip();
        under_();
      }),
    'nm_'
  );
  refE.replaceChildren(
    nm,
    ...L.map(([k, ...e]) => {
      const d = done(k),
        c = E('button', {
          type: 'button',
          className: 'bx' + (d ? ' on' : ''),
          role: 'checkbox',
          ariaChecked: d,
          ariaLabel:
            (k === 'site' ? 'Site boundary' : k === 'north' ? 'North' : k === 'level' ? 'Level to street' : 'Scale') +
            (d ? ', done' : ', not done yet'),
          title: d ? 'Done' : 'Mark done'
        });
      c.onclick = () => {
        commit(() => markOk(kk[k] || k, d ? 0 : 1));
        under_();
      };
      return E('div', { className: 'st_' + (d ? ' done' : '') + (next && next[0] === k ? ' next' : '') }, c, ...e);
    }),
    E(
      'div',
      { className: 'more_' },
      w('Move', () => {
        setTool('move', { w: 'photo' });
        say('Pick base point, then destination.');
      }),
      w('Align to drawing', lineUpPts),
      w(has ? 'Add field points' : 'Fit to field points', () => {
        seeOrig = true;
        setTool('pin');
        say('Pick field points. Enter to finish, then type each distance.');
      }),
      ...(ms && !f.adj
        ? [
            w('Fit', () =>
              adjust().then(() => {
                render();
                under_();
              })
            )
          ]
        : []),
      ...(f.adj
        ? [
            w(seeOrig ? 'Show fitted' : 'Show original', () => {
              seeOrig = !seeOrig;
              render();
              under_();
            })
          ]
        : []),
      w('Add picture', () => pickFile('image/*,.pdf', g => bring(g))),
      w('Remove', () => {
        const n = refName(f);
        commit(() => {
          const l = unders().filter(x => x !== f);
          D.field = l[0] || null;
          D.more = l.slice(1);
        });
        goPage(page());
        say(n + ' removed.');
      })
    )
  );
}

let TWO = null;

function stripRefs() {
  if (REFV) document.querySelectorAll('#pages .pgb.on').forEach(b => b.classList.remove('on'));
  const l = unders()
    .slice()
    .sort((a, b) => (refName(a) < refName(b) ? -1 : 1))
    .map(f => {
      const n = refName(f),
        b = E(
          'button',
          {
            type: 'button',
            className: 'pgb ref' + (REFV === refKey(f) ? ' on' : ''),
            ariaLabel: n + ', for reference',
            title: 'Reference',
            onclick: () => toRef(refKey(f))
          },
          E('span', { className: 'nm' }, E('small', { textContent: '\u2013' }), E('span', { textContent: n }))
        );
      return E(
        'div',
        { className: 'pw' },
        b,
        ...(page().kind === 'plan' && !REFV
          ? [
              boxE(LT.has(refKey(f)), 'Show ' + n + ' under this sheet', v => {
                v ? LT.add(refKey(f)) : LT.delete(refKey(f));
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
const needRef_ = u => {
  if (needRef() && u) two(u);
};
