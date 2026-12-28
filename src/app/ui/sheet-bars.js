// The bar for what sits on a sheet: a drawing, an inset, a section, a picture, words, or the site itself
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
