// The bar for what is selected: the shape it has. What it is made of, costs and is called is in the table beside the sheet
// every setting and action, whether or not the bar shows it. Commands find theirs here
let ALLK = false;
const slim = () => !ALLK && !phone() && !ds && !onDetail(),
  // a finger has no keyboard, so there the actions stay in the bar
  thumbs = () => ALLK || COARSE || phone(),
  barAct = (name, else_) => {
    ALLK = true;
    const k = barKit();
    try {
      fillBar(k);
    } finally {
      ALLK = false;
    }
    const a = k.acts.find(e => e.textContent === name);
    a ? a.onclick() : say(else_ || 'Nothing selected for that.');
  };
const runCmd = (n, a = '') => CM.find(c => c.n === n).run(a),
  // the thing a selected label belongs to
  labelOwner = () => {
    const q = curLabels().find(l => l.key === lk),
      o = q && !q.tag && !ds && byId(q.id);
    return o && o.type !== undefined && !isG(o) ? o : null;
  },
  // a text field that suggests, and still takes anything
  withChoices = (i, l) => {
    const d = E('datalist', { id: 'choices' + ++withChoices.n }, ...l.map(x => E('option', { value: x })));
    i.setAttribute('list', d.id);
    return d;
  };
withChoices.n = 0;
// one click takes the whole value, so what is typed replaces it. A second click puts the cursor in it
const wholeIn = i => {
  i.onfocus = () => i.select();
  i.onpointerdown = e => {
    if (document.activeElement === i) return;
    e.preventDefault();
    i.focus({ preventScroll: true });
  };
};
// what a bar is made with: settings, then actions. A setting's name is used once, so the first to claim it stays
function barKit() {
  const fields = [],
    acts = [],
    names = new Set(),
    field = (name, e, ...more) => {
      if (names.has(name)) return;
      names.add(name);
      if (!e.matches('button')) e.ariaLabel = name;
      fields.push(E('label', { className: 'fb' }, E('span', { textContent: name }), e, ...more));
    },
    text = (name, v, set, choices) => {
      const i = E('input', { value: v, size: Math.max(4, Math.min(26, String(v).length + 1)) });
      wholeIn(i);
      i.onchange = () => set(i.value);
      field(name, i, ...(choices ? [withChoices(i, choices)] : []));
    };
  return {
    fields,
    acts,
    field,
    text,
    feet: (name, v, set) => text(name, v ? fmt(v * 12) : '', v => set(r2(Math.max(0, parseLen(v) || 0) / 12))),
    pick: (name, options, v, set) => field(name, pickList(options, v, set)),
    box: (name, on, set) => field(name, boxE(!!on, name, set)),
    act: (textContent, onclick, o = {}) =>
      acts.push(
        E('button', {
          type: 'button',
          className: 'ab' + (o.on ? ' on' : ''),
          textContent,
          onclick,
          title: o.title || (o.key ? 'Key: ' + o.key : '')
        })
      )
  };
}
function fillBar(k) {
  const l = lk ? [] : picked();
  if (gsOn()) guideBar(k);
  else if (ptOn()) pointBar(k);
  else if (edOn()) edgeBar(k);
  else if (lk) k.act(D.hl ? 'Delete label' : 'Hide label', hideLab);
  else if (lvOn()) liveBar(k);
  else if (l.length === 1 && l[0].t) frameBar(k, l[0]);
  else if (l.length === 1 && l[0].k === 'site') siteBar(k, l[0]);
  else thingsBar(k, l);
}
function selectionBar(b) {
  const k = barKit(),
    l = lk ? [] : picked();
  fillBar(k);
  // a shape with no name yet asks for one. A plant that is only a tree or a shrub does too
  const bl = l.length && !gsOn() && !ptOn() && !edOn() && !lvOn() && tellOf().length === l.length && l.every(blank_),
    eg = bl && (l[0].k === 'point' ? 'Japanese maple' : l.every(openL) ? 'fence' : 'brick path');
  if (bl && thumbs()) k.act('Say what it is', () => sayIt());
  b.replaceChildren(
    E('b', { textContent: barTitle(l) }),
    ...(bl && !thumbs() ? [E('span', { className: 'mute', textContent: 'Type what it is, like ' + eg })] : []),
    ...k.fields,
    ...(k.acts.length ? [E('span', { className: 'acts' }, ...k.acts)] : [])
  );
}
function barTitle(l) {
  if (gsOn()) return 'Guide';
  if (ptOn()) return 'Point';
  if (edOn()) return 'Edge';
  if (lk) {
    const o = labelOwner();
    return o ? ty(o.type).name + ' label' : 'Label';
  }
  if (lvOn()) return ty(LV.type).name;
  if (l.length === 1) return nameOf(l[0]);
  const same = l.every(x => x.type !== undefined && !isF(x) && x.type === l[0].type);
  return same ? ty(l[0].type).name + ' × ' + l.length : l.length + ' selected';
}
const backToShape = k =>
  k.act(
    'Back to shape',
    () => {
      PT = EDG = null;
      fresh_();
    },
    { key: 'Esc' }
  );
function pointBar(k) {
  if (roundable(ptOn(), PT.i)) k.act('Round', () => roundPt(), { key: 'A' });
  k.act(cvHandles(ptOn()).length ? 'Corner' : 'Curve', curvePt, { key: 'H' });
  k.act('Delete point', () => cutPt(), { key: 'Delete' });
  backToShape(k);
}
function edgeBar(k) {
  const o = edOn(),
    s = segs(o.pts, closed(o))[EDG.i],
    cv = spanAt(o, EDG.i);
  k.fields.push(
    barIn('Length', fmt(plen(spanPath(o, EDG.i), false)), edgeLen),
    segc(
      [
        [0, 'Straight'],
        [1, 'Curve']
      ],
      cv.on ? 1 : 0,
      v => {
        if (!!v !== cv.on) flipEdge();
      },
      'Edge shape'
    )
  );
  if (s.k && !cv.cv) {
    k.fields.push(barIn('Radius', fmt(arc(s).r), edgeRad));
    k.act('Flip', () => setBend(-s.k));
  }
  if (cornerOf(o.pts, closed(o), EDG.i)) k.act('Sharp corner', sharpen);
  k.act('Add point', addMid);
  backToShape(k);
}
/* a piece picked inside a section or an enlargement: it is the real one, so a change shows on every sheet */
function liveBar(k) {
  const t = ty(LV.type),
    o = LV.id && byId(LV.id);
  if (o && !isG(o))
    k.field(
      'Material',
      typePick(
        o.type,
        v =>
          v &&
          commit(() => {
            retype(o, ty(v));
            LV.type = v;
          }),
        y => y.kind === t.kind && y.plan !== 'detail' && y.plan !== 'grade'
      )
    );
  if (LV.cut) {
    if (o && o.in && o.k === 'area' && !isFoot(o)) heightFields(k, o);
    layerFields(k, t);
  } else {
    if (o && o.k === 'point') k.feet('Width', wide(o), v => commit(() => (o.w = Math.max(0.25, v || 0.25))));
    if (ds && byId(ds).t === 'section')
      k.feet('Height, for all of them', t.height_ft, v => commit(() => (t.height_ft = v)));
  }
  if (o)
    k.act('Go to plan', () => {
      const f = byId(ds);
      LV = null;
      flip(pg(f.set));
      sel = new Set([o.id]);
      over();
      panel();
    });
  k.act('Edit material', () => deskOpen(t.id));
}
// how thick each layer of a material is
const layerFields = (k, t) =>
  layersOf(t.layers).forEach((q, i) =>
    k.text(q.name, fmt(q.d), v => {
      const n = inches(v);
      if (!(n > 0)) return say('Type a depth, like 4".');
      commit(() => {
        const l = layersOf(t.layers);
        l[i].d = r2(n);
        t.layers = l.map(q => q.name + ':' + q.d).join('|');
      });
    })
  );
/* a drawing, a picture or words placed on a sheet */
function frameBar(k, x) {
  const set = (key, v) => commit(() => (x[key] = v));
  if (isP(x)) {
    if (x.t === 'words')
      k.pick(
        'Size',
        Object.keys(WZ).map(k => [k, k]),
        x.size,
        v => set('size', v)
      );
    else k.text('Caption', x.cap, v => set('cap', v.trim()));
    k.text('Width, inches', x.w, v => {
      const n = +v;
      if (n > 0.2)
        commit(() => {
          if (x.h) x.h = r2((x.h * n) / x.w);
          x.w = n;
        });
    });
    return k.act('Delete', del);
  }
  k.text('Title', x.title, v => set('title', v.trim() || x.title));
  k.pick('Scale', scaleList(), x.scale, v => set('scale', +v));
  if (x.t === 'section') return sectionBar(k, x);
  if (isD(x) && !isIns(x)) k.box('Labels', x.labels !== false, v => set('labels', v));
  if (x.t === 'draw' && (x.key || x.typ !== undefined))
    k.box('Marked typical', x.typ !== 0, v => set('typ', v ? 1 : 0));
  if (isD(x) && !x.map && !isIns(x) && (thumbs() || !x.key)) aboutField(k, x);
  if (x.key) {
    const t = x.key[0] === '*' ? null : ty(x.key);
    if (t && layersOf(t.layers).length) layerFields(k, t);
    else if (t && edgeK(t) && t.look !== 'edging')
      k.feet('Height', t.height_ft, v => commit(() => (t.height_ft = v)));
    k.act('Edit its shapes', () => {
      unlock(x);
      goIn(byId(x.id));
    });
  }
  if (x.t === 'view') viewFields(k, x);
  frameActs(k, x);
}
const aboutField = (k, x) =>
  k.pick(
    'Detail of',
    [
      ['', 'None'],
      ...D.types.filter(t => !['detail', 'base', 'grade'].includes(t.plan)).map(t => [t.id, t.name]),
      ['*tree', 'Tree planting'],
      ['*shrub', 'Shrub planting']
    ],
    x.about || '',
    v => commit(() => (x.about = v))
  );
function frameActs(k, x) {
  // with a mouse, a double-click opens it and the keys do the rest
  if (!thumbs()) return;
  if (ds !== x.id) k.act('Edit', () => goIn(x), { on: true });
  k.act('Copy', () => {
    let c;
    commit(() => {
      c = putF({ ...clone(x), title: x.title + ' 2' });
      delete c.px;
      D.items.filter(o => o.only === x.id).forEach(o => D.items.push({ ...clone(o), id: D.next++, only: c.id }));
      memo = new Map();
      place(c);
    });
    goto(page());
    sel = new Set([c.id]);
    over();
    panel();
  });
  k.act('Delete', del);
}
/* part of the plan, drawn again: an inset, an enlargement or a location map */
function viewFields(k, x) {
  const inset = isIns(x);
  if (!x.map)
    k.pick(
      'Sits on',
      sheets()
        .filter(p => p.id === x.set || (p.kind === 'detail' && !p.cover && !p.secs))
        .map(p => [p.id, p.title]),
      x.on,
      v => {
        commit(() => {
          x.on = +v;
          delete x.hand;
          delete x.px;
          memo = new Map();
          if (byId(x.on).kind === 'detail') place(x);
          else x.sp = 1;
        });
        flip(byId(x.on));
        sel = new Set([x.id]);
        over();
        panel();
      }
    );
  if (inset && x.hand)
    k.act('Back in line', () =>
      commit(() => {
        delete x.hand;
      })
    );
  k.box('Patterns', x.fills !== false, v => commit(() => (x.fills = v)));
  if (inset) return;
  k.box('Location map, boxes the others', x.map, v => commit(() => (x.map = v ? 1 : 0)));
  k.pick(
    'Looks like',
    plans().map(p => [p.id, p.title]),
    x.set,
    v => commit(() => (x.set = +v))
  );
}
/* a section, from its line on the plan or from the drawing itself. One that has become shapes no longer follows the plan */
function sectionBar(k, x) {
  const home = onDetail(),
    goSee = s => {
      flip(s);
      sel = new Set([x.id]);
      over();
      panel();
    };
  if (!x.own) {
    if (thumbs()) aboutField(k, x);
    k.pick(
      'Show beyond',
      [['', 'Cut only'], ...[10, 20, 40, 80].map(v => [v, v + "' past the cut"])],
      x.deep || '',
      v => reSec(x, () => (x.deep = +v || 0))
    );
    k.pick(
      'Ground heights',
      [
        [1, 'True to scale'],
        [2, '2x'],
        [4, '4x']
      ],
      x.vx || 1,
      v => reSec(x, () => (x.vx = +v))
    );
    if (thumbs()) k.act('Convert to shapes', () => toShapes(x));
    k.act('Flip view', () => commit(() => flipCut(x)));
  }
  if (!home) {
    k.act('Go to sheet', () => goSee(byId(x.on)));
    return k.act('Delete', del);
  }
  if (thumbs()) k.act('Go to plan', () => goSee(pg(x.set)));
  k.act('Add a person', () => {
    commit(() =>
      D.items.push({ id: D.next++, k: 'point', type: 'dman', in: 1, only: x.id, x: section(x).L * 0.4, y: 0 })
    );
    say('Person added.');
  });
  frameActs(k, x);
}
function siteBar(k, x) {
  k.text('Name', x.name || '', v => commit(() => (x.name = v.trim())));
  // over a picture it is only the outline that is in hand
  if (REFV) return boxFields(k, x, 12);
  k.field(
    'Starts as',
    typePick(
      D.base,
      v => commit(() => (D.base = v)),
      t => t.kind === 'area' && t.plan !== 'detail'
    )
  );
  boxFields(k, x, 12);
  k.act('Bend edges', () => runCmd('Bend'), { on: bend });
  if (D.sites.length < 2) return;
  k.act('Move', () => runCmd('Move'));
  k.act('Rotate', () => runCmd('Rotate'));
  k.act('Delete site', () => commit(() => dropSite(x)));
}
// how wide and how long a box is, whichever way it is turned. The corner it was started from stays where it is
function boxFields(k, x, least = 1) {
  const e = segs(x.pts, true);
  if (x.pts.length !== 4 || !e.every((s, i) => !s.k && Math.abs(V.dot(tan(s, 0), tan(e[(i + 1) % 4], 0))) < 0.01))
    return false;
  const size = [slen(e[0]), slen(e[1])],
    u = AS.R(V.sub(e[0].b, e[0].a)),
    upright = Math.abs(u[1]) > Math.abs(u[0]);
  // across the sheet first
  (upright ? [1, 0] : [0, 1]).forEach((i, n) =>
    k.text(n ? 'Length' : 'Width', fmt(size[i]), v => {
      const d = parseLen(v);
      if (!(d >= least)) return say("Type a size, like 12'6.");
      commit(() => {
        const [w, h] = i ? [size[0], d] : [d, size[1]],
          a = tan(e[0], 0),
          b = tan(e[1], 0),
          p = xy(e[0].a);
        x.pts = [p, V.add(p, a, w), V.add(V.add(p, a, w), b, h), V.add(p, b, h)];
      });
    })
  );
  return true;
}
// a site goes with everything on it and every sheet that shows only it
function dropSite(x) {
  const g = new Set(D.items.filter(o => !o.only && parOf(o) === x.id).map(o => o.id)),
    own = plans()
      .filter(p => scope(p) === x.id)
      .map(p => p.id);
  D.items = D.items.filter(o => !g.has(o.id));
  if (own.length < plans().length) {
    D.frames = D.frames.filter(f => !own.includes(f.id) && !own.includes(f.on));
    D.items = D.items.filter(o => !own.includes(o.set));
  }
  D.sites = D.sites.filter(s => s !== x);
  sel.clear();
}
/* anything drawn: one, or many at once */
function thingsBar(k, l) {
  if (!l.length) return;
  const [x] = l,
    one_ = l.length === 1,
    it = l.filter(o => !o.t && o.k !== 'site'),
    typed = it.filter(o => o.type !== undefined),
    demo = rowFor(x)?.demo && typed.every(o => o.type === x.type);
  joinActs(k, it.length === l.length ? it : []);
  if (!demo) {
    if (one_ && x.k === 'dim') dimBar(k, x);
    if (one_ && x.k === 'text') textBar(k, x);
    if (typed.length) typedBar(k, l, typed);
  }
  changeActs(k, l, it, demo);
}
function joinActs(k, l) {
  if (!thumbs() || !l.length || l.some(o => !o.pts || isG(o))) return;
  k.act('Join', () => runCmd('Join'), { key: 'J' });
  if (l.length === 1) k.act('Split', () => runCmd('Split'), { key: 'SP' });
  else if (l.every(o => o.k === 'area')) k.act('Subtract', () => runCmd('Subtract'), { key: 'SU' });
}
function changeActs(k, l, it, demo) {
  if (!thumbs()) return;
  const go = (t, a) =>
    k.act(t, () => runCmd(t, a), { title: phone() ? '' : CM.find(c => c.n === t).a.toUpperCase() });
  if (!demo && l.length > 1 && it.length === l.length && !l.every(o => o.type !== undefined && o.type === l[0].type))
    k.act('Make a block', makeBlock);
  go('Move');
  go('Copy');
  if (!demo) {
    go('Rotate');
    go('Mirror');
    if (it.some(o => o.pts)) go('Offset', ds ? '2"' : "1'");
  }
  k.act('Delete', del);
}
const showsOn = (k, x) =>
  ds ||
  k.pick('Shows on', [...plans().map(p => [p.id, p.title]), ['all', 'Every plan']], x.set, v =>
    commit(() => (x.set = v === 'all' ? v : +v))
  );
function dimBar(k, x) {
  if (!x.rad) {
    k.text('Length', fmt(dimGeo(x).L), v => {
      const n = parseLen(v);
      if (n > 0) setDim(x, n);
    });
    if (x.nt) k.act('Reset text', () => commit(() => delete x.nt));
  }
  showsOn(k, x);
  k.pick(
    'Round all to',
    [
      ['', '1/2"'],
      ['1', '1"'],
      ['.25', '1/4"']
    ],
    D.tb.rd || '',
    v => commit(() => (D.tb.rd = +v || 0))
  );
}
function textBar(k, x) {
  showsOn(k, x);
  // a long note prints as a tag, with its words in the column
  if (longText(x) && sideOf(page()))
    k.text('Tag', x.tag || '', v =>
      commit(() => {
        v = v.trim().toUpperCase().slice(0, 16);
        if (v) x.tag = v;
        else delete x.tag;
      })
    );
  if (x.to) k.act('Remove arrow', () => commit(() => delete x.to));
  k.pick(
    'Size',
    Object.keys(TXT).map(k => [k, k]),
    x.size,
    v => commit(() => (x.size = v))
  );
}
/* the shape of what is selected, and nothing else */
function shapeBar(k, l, typed) {
  const [x] = typed,
    one_ = l.length === 1,
    same = typed.every(o => o.type === x.type),
    all = (key, v) => commit(() => typed.forEach(o => (o[key] = v)));
  if (one_ && isBlock(x)) blockBar(k, x, ty(x.type));
  if (same && typed.every(isET)) k.feet('Canopy', wide(x), v => all('w', Math.max(1, v)));
  if (one_ && x.k === 'point' && isPlant(x) && !isET(x)) {
    k.feet('Diameter', wide(x), v => all('w', Math.max(1, v)));
    if (!oldTree(x)) k.feet('Mulch ring', ringOf(x), v => all('ring', v));
  }
  if (typed.every(o => o.k === 'line' && ty(o.type).width_ft))
    k.text('Width', fmt(wide(x) * 12), v => {
      const n = parseLen(v);
      if (n > 0) all('w', r2(n / 12));
    });
  if (!one_ || !x.pts) return;
  // a box or a circle, filled or only a line
  if ((x.k === 'area' || (x.closed && !wide(x))) && !boxFields(k, x) && isDisc(x))
    k.text('Diameter', fmt(2 * arc(segs(x.pts, true)[0]).r), v => {
      const n = parseLen(v),
        { c, r } = arc(segs(x.pts, true)[0]);
      if (n >= 1) commit(() => (x.pts = x.pts.map(p => [...V.add(c, V.sub(xy(p), c), n / 2 / r), p[2]])));
    });
  if (x.k === 'line' && !x.closed && x.pts.length === 2 && !x.pts[0][2])
    k.text('Length', fmt(dist(...x.pts.map(xy))), v => {
      const n = parseLen(v),
        [a, b] = x.pts.map(xy);
      if (n >= 1) commit(() => (x.pts = [a, V.add(a, V.sub(b, a), n / dist(a, b))]));
    });
  turnField(k, x);
  if (x.edging) k.box('Edging', x.edging, v => commit(() => (x.edging = v)));
  // one panel or one band of a finish is a part of the drawing. The finish of the whole is in the table
  if (panNow()) finUI(k, typed);
  if (showG(page()) && x.in && !isFoot(x)) {
    if (x.k === 'area') heightFields(k, x);
    drainFields(k, x);
  }
}
const isDisc = o => {
  const l = segs(o.pts, true);
  if (!l.every(s => s.k)) return false;
  const a = l.map(arc);
  return a.every(q => dist(q.c, a[0].c) < 0.1 && Math.abs(q.r - a[0].r) < 0.1);
};
// which way boards, pavers and lines run: 0 is along the long side, 90 is across
function turnField(k, x) {
  const t = ty(x.type);
  if (x.k !== 'area' || !(isJ(t) || t.fill === 'across') || ['flag', 'rock'].includes(t.fill)) return;
  // joints that follow the shape have no angle of their own
  if (t.fill === 'joints' && !x.jt && crossings(flat(x.pts, true).map(xy))) return;
  k.text({ boards: 'Board angle', joints: 'Joint angle' }[t.fill] || 'Pattern angle', r1(turnO(x)) + '\u00b0', v => {
    const n = v.trim() ? parseFloat(v) : 0;
    if (!isFinite(n)) return say('Type an angle: 0 is along the long side, 90 is across.');
    commit(() => {
      const a = r2(((n % 180) + 180) % 180);
      if (a) x.jt = a === 1 ? 1.01 : a;
      else delete x.jt;
    });
  });
}
/* things made of a material */
function typedBar(k, l, typed) {
  if (slim() && !isG(typed[0])) return shapeBar(k, l, typed);
  const [x] = typed,
    t = ty(x.type),
    one_ = l.length === 1,
    grade = isG(x),
    same = typed.every(o => o.type === x.type),
    all = (key, v) =>
      commit(() =>
        typed.forEach(o => {
          if (v === '') delete o[key];
          else o[key] = v;
        })
      );
  if (one_ && isBlock(x)) blockBar(k, x, t);
  if (same && !ds && typed.every(isET)) k.feet('Canopy', wide(x), v => all('w', Math.max(1, v)));
  if (!typed.some(o => isBlock(o) || isET(o))) materialField(k, typed, same);
  if (typed.length === l.length && splitOff()) k.act('Make unique', makeUnique, { title: 'Key: Ctrl+U' });
  if (!ds && same) finUI(k, typed);
  if (typed.length === l.length) shadowFields(k, typed);
  hiddenLabelAct(k, typed);
  if (ds) labelFields(k, x, typed, all);
  else if (grade) {
    const v = typed.every(o => o.note === x.note) && x.note !== '-' ? x.note : '';
    k.text('Label', v || '', v => all('note', v.trim()));
    if (one_ && !isShape(x)) spotField(k, x);
  }
  if (one_ && !ds) {
    if (isShape(x) || (x.k === 'area' && x.in && !isFoot(x))) heightFields(k, x);
    if (x.pts && !grade) drainFields(k, x);
  }
  if (one_ && x.k === 'point' && isPlant(x) && !isET(x)) {
    if (!oldTree(x)) k.feet('Mulch ring', ringOf(x), v => all('ring', v));
    k.feet('Diameter', wide(x), v => all('w', Math.max(1, v)));
  }
  if (!ds && typed.every(o => o.k === 'line' && ty(o.type).width_ft))
    k.text('Width', fmt(wide(x) * 12), v => {
      const n = parseLen(v);
      if (n > 0) all('w', r2(n / 12));
    });
  if (one_ && x.k === 'area' && !grade) areaBar(k, x, t);
  groupActs(k, l);
  if (same && !ds && !grade && !typed.some(isET) && t.plan !== 'detail' && t.plan !== 'base') materialFields(k, t);
}
const materialField = (k, l, same) =>
  k.field(
    isG(l[0]) ? 'Kind' : 'Material',
    typePick(
      same ? l[0].type : '',
      v => v && commit(() => l.forEach(o => retype(o, ty(v)))),
      t =>
        (ds ? fitsT(t) : t.plan !== 'detail') &&
        l.every(
          o =>
            isG(o) === (t.plan === 'grade') &&
            (t.plan !== 'grade' || t.look === ty(o.type).look) &&
            (o.k !== 'point' || t.kind === 'point')
        ),
      same ? null : 'Mixed'
    )
  );
// a hidden label can come back from the thing it named
const hiddenLabs = l =>
  hidOn(page()).filter(q =>
    l.some(
      o =>
        o.id === q.id ||
        (q.ids || []).includes(o.id) ||
        (!q.tag && o.k === 'point' && (byId(q.id) || {}).k === 'point' && byId(q.id).type === o.type)
    )
  );
function hiddenLabelAct(k, l) {
  const h = hiddenLabs(l);
  if (h.length) k.act(h.length > 1 ? 'Show its labels' : 'Show its label', () => showLabs(h));
}
function labelFields(k, x, typed, all) {
  k.text('Label', x.note === '-' ? '' : x.note || '', v => all('note', v.trim()));
  if (x.k === 'area' && !D.hl) k.box('Show label', x.note !== '-', v => all('note', v ? '' : '-'));
  if (x.k === 'point') k.feet('Width', wide(x), v => all('w', Math.max(0.5, v || 1)));
}
const spotField = (k, x) =>
  k.text(x.k === 'point' ? 'Measured height' : 'Height', x.el != null ? fmtE(x.el) : '', v => {
    const h = readH(v),
      z = h && (h.el ?? h.rise);
    commit(() => {
      if (z == null) delete x.el;
      else x.el = z;
    });
  });
function blockBar(k, x, t) {
  if (/^Block \d*$/.test(t.name)) {
    if (ds)
      k.text('Name', '', v =>
        commit(() => {
          if (!t.own) t.shortcut = '';
          t.name = v.trim() || t.name;
        })
      );
    k.pick(
      ds ? 'Side view of' : 'Same as',
      [
        ['', 'None'],
        ...D.types
          .filter(
            q => q.kind === 'point' && q !== t && q.plan !== 'detail' && q.plan !== 'base' && !PLANTS.includes(q.look)
          )
          .sort((a, b) => inProj(b) - inProj(a))
          .map(q => [q.id, q.name])
      ],
      '',
      v => v && sameAs(x, v)
    );
  }
  k.act('Edit block', () => editBlock(x), { on: true });
  k.act('Break apart', breakApart);
}
function areaBar(k, x, t) {
  if (!ds) boxFields(k, x);
  const o = ds
      ? matsOf(byId(ds)).filter(o => o.id > 0)
      : pieces(ph)
          .filter(p => !p.ring && !p.band)
          .map(p => p.o),
    i = o.indexOf(x),
    touches = y => op('ctIntersection', [toC(flat(x.pts, true))], [toC(flat(y.pts, true))]).length,
    above = o.slice(i + 1).find(touches),
    below = o.slice(0, Math.max(0, i)).reverse().find(touches),
    host = !ds && hostOf(x);
  if (above)
    k.act('Bring above', () => commit(() => (x.key = rank(above) + 0.01)), {
      title: 'Bring above ' + ty(above.type).name.toLowerCase()
    });
  if (below)
    k.act('Send below', () => commit(() => (x.key = rank(below) - 0.01)), {
      title: 'Send below ' + ty(below.type).name.toLowerCase()
    });
  if (host)
    k.act(
      'Set as finish',
      () => {
        let n;
        commit(() => {
          n = foldIn(x, host);
          sel = new Set([host.id]);
          memo = new Map();
        });
        say(n + ' set as finish.');
      },
      { title: 'Make it a finish of the ' + tg(host.type).toLowerCase() }
    );
  if (ds) return;
  if (isJ(t))
    k.text(jointName(t), x.pc ? sayJ(jSize(t, x), t.fill) : '', v =>
      commit(() => {
        const l = sizeJ(v, t.fill);
        if (l) x.pc = sayJ(l, t.fill);
        else delete x.pc;
      })
    );
  turnField(k, x);
  // steel edging is a line of its own. One set this way in an older drawing can still be taken off
  if (x.edging) k.box('Edging', x.edging, v => commit(() => (x.edging = v)));
}
const jointName = t => (t.fill === 'joints' ? 'Joints' : JNAME[t.fill]);
// plants close together share a tag, unless they were put on one by hand
function groupActs(k, l) {
  const p = l.filter(o => o.k === 'point' && isPlant(o) && o.in);
  if (ds || !p.length || p.length !== l.length || p.some(o => o.type !== p[0].type)) return;
  const gs = groupsOf().filter(g => g.some(o => sel.has(o.id)));
  if (!D.hl && (gs.length > 1 || (gs[0] && gs[0].length !== p.length)))
    k.act(p.length > 1 ? 'Group tag' : 'Separate tag', () =>
      commit(() => {
        const id = D.next++;
        p.forEach(o => (o.grp = id));
      })
    );
  if (!D.hl && p.some(o => o.grp)) k.act('Auto tag', () => commit(() => gs.flat().forEach(o => delete o.grp)));
  if (gs.length === 1 && gs[0].length > p.length)
    k.act('Select group', () => {
      sel = new Set(gs[0].map(o => o.id));
      over();
      panel();
    });
}
// how the material itself is drawn. A change here changes every one of them; what prints is edited in the table
function materialFields(k, t) {
  if (t.look === 'footprint') k.box('Counted in the bid', counts(t), v => commit(() => (t.count = v ? 'yes' : '')));
  if (thin_(t) || (t.look === 'building' && t.kind === 'area'))
    k.text('Thickness', inch(thickOf(t)), v =>
      commit(() => {
        const n = inches(v);
        t.thick_in = n > 0 ? n : 0;
      })
    );
  if (PLANTS.includes(t.look)) {
    if (t.mulch_ring_ft)
      k.text('Mulch gap', t.clear_in || '', v => commit(() => (t.clear_in = Math.max(0, inches(v) || 0))));
    k.pick(
      'Symbol',
      PLANTS.map(k => [k, cap1(k)]),
      t.look,
      v => commit(() => (t.look = v))
    );
  }
  if (isJ(t))
    k.text(jointName(t), sayJ(jSize(t), t.fill), v =>
      commit(() => {
        const l = sizeJ(v, t.fill);
        t.piece = l ? sayJ(l, t.fill) : '';
      })
    );
  if ((t.kind === 'area' && t.look !== 'building') || (t.kind === 'line' && t.width_ft)) tonedFields(k, t);
}
const patternList = (ok = () => true) => [
  ['none', FILLS.none],
  ...Object.entries(FILLG)
    .map(([g, l]) => [g, ...l.filter(ok).map(f => [f, FILLS[f]])])
    .filter(l => l.length > 1)
];
// anything that stands up can cast a shadow. The sun is the same for the whole project
function shadowFields(k, l) {
  const c = l.filter(canShade);
  if (!c.length || ds) return;
  const on = c.every(o => o.shade),
    [x] = c,
    same = c.every(o => o.type === x.type);
  k.box('Shadow', on, v => setShade(c, v));
  if (!on) return;
  // what grows in a bed has heights of its own
  if (same && !c.some(o => isBed(o) && growsIn(o).length))
    k.feet('Height', c.every(o => shadeH(o) === shadeH(x)) ? shadeH(x) : 0, v => {
      if (!v) return say('Type a height, like 18".');
      commit(() => {
        const t = ty(x.type);
        // paving, beds and old trees differ one by one. Anything else is as tall as the rest of its kind
        if (isET(x) || (x.k === 'area' && t.look !== 'building')) c.forEach(o => (o.h = v));
        else {
          c.forEach(o => delete o.h);
          t.height_ft = v;
        }
      });
    });
  sunFields((name, ...a) => k.pick(name, ...a));
}
const sunFields = pick => {
  const s = sunOf(),
    set = x => commit(() => (D.sun = { ...s, ...x }));
  pick(
    'Sun at',
    HOURS.map(h => [h, hourName(h)]),
    s.hour,
    v => set({ hour: +v })
  );
  pick(
    'Season',
    Object.entries(SEASONS).map(([k, [n]]) => [k, n]),
    s.season,
    v => set({ season: v })
  );
};
// a flat gray, and marks over it if any
function tonedFields(k, t) {
  if (toned(t) && !hatched(t))
    k.field(
      'Tone',
      E(
        'span',
        { className: 'tones', role: 'group' },
        ...TONES.map((c, i) => {
          const on = i === toneN(t),
            name = TONE_NAMES[i];
          const b = E('button', {
            type: 'button',
            className: on ? 'on' : '',
            title: name,
            ariaLabel: name,
            ariaPressed: on
          });
          b.style.background = c;
          b.onclick = () => commit(() => (t.tone = i === usualTone(t) ? '' : String(i)));
          return b;
        })
      )
    );
  k.pick('Pattern', patternList(), patternOf(t), v => commit(() => setPattern(t, v)));
}
const patternOf = t => (Object.values(FILLG).flat().includes(t.fill) || !toned(t) ? t.fill : 'none');
function setPattern(t, v) {
  if (v !== t.fill) delete t.piece;
  // the gray stays as it was
  if (toned(t) && !hatched(t) && !hatched({ ...t, fill: v }) && toneN({ ...t, fill: v }) !== toneN(t))
    t.tone = String(toneN(t));
  t.fill = v;
}
/* keys in the bar */
// Tab walks the settings in the bar and keeps your place while the drawing updates behind it
const barFields = () => [...selE.querySelectorAll('input,select')].filter(e => e.offsetParent),
  toField = e => {
    if (!e) return;
    e.focus({ preventScroll: true });
    e.scrollIntoView({ block: 'nearest' });
    if (e.select) e.select();
  };
selE.addEventListener('focusin', e => (e.target._v = e.target.value));
selE.addEventListener('keydown', e => {
  const t = e.target;
  if (!t.matches('input,select')) return;
  if (e.key === 'Escape') {
    e.preventDefault();
    e.stopPropagation();
    if (t.tagName !== 'SELECT' && t._v !== undefined) t.value = t._v;
    t.blur();
    return;
  }
  if (e.key === 'Enter' && t.tagName === 'INPUT') {
    e.preventDefault();
    t.blur();
    return;
  }
  if (e.key !== 'Tab') return;
  const l = barFields(),
    i = l.indexOf(t),
    n = i + (e.shiftKey ? -1 : 1);
  if (n < 0 || n >= l.length) return;
  e.preventDefault();
  const k = l[n].ariaLabel,
    m = l.slice(0, n).filter(x => x.ariaLabel === k).length;
  t.blur();
  const q = barFields();
  toField(q.filter(x => x.ariaLabel === k)[m] || q[n]);
});

/* the bar for one edge, or one point */
const barIn = (t, v, f) => {
  const i = E('input', { value: v, ariaLabel: t });
  i.size = Math.max(6, v.length + 1);
  wholeIn(i);
  i.onkeydown = e => {
    e.stopPropagation();
    if (e.key === 'Enter') {
      e.preventDefault();
      i.blur();
    }
    if (e.key === 'Escape') {
      i.value = v;
      i.blur();
    }
  };
  i.onchange = () => {
    const n = parseLen(i.value);
    n > 0 ? f(n) : say('Invalid length.');
    panel();
  };
  return E('label', { className: 'fb' }, E('span', { textContent: t }), i);
};
