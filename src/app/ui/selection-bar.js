// The bar for what is selected: the shape it has. What it is made of, costs and is called is in the table beside the sheet
withChoices.n = 0;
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
    if (ds) k.text('Name', '', v => commit(() => (t.name = v.trim() || t.name)));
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
