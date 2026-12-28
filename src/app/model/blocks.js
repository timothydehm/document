// Blocks: one drawing used in many places
// a block is a small drawing kept with its material: one from above for plans, one from the side for details
const artOf = o => {
    if (o.k !== 'point' && o.k !== 'fill') return null;
    const b = (D.blocks || {})[o.type];
    return b ? (o.only ? b.side : b.top) || null : null;
  },
  artK = o => (o.w ? o.w / (ty(o.type).width_ft || o.w) : 1),
  artAt = (o, c = [o.x, o.y]) => {
    const k = artK(o),
      t = rad(o.rot);
    return p => V.add(c, V.rot([(o.fl ? -p[0] : p[0]) * k, p[1] * k], t));
  };
const pieces_ = (o, c) =>
  (artOf(o) || []).map(i => mapItem({ ...clone(i), only: o.only }, artAt(o, c), !!o.fl, o.rot || 0));
const blockPts = o => cached('bp' + o.id, () => pieces_(o).flatMap(i => (i.pts ? i.pts.map(xy) : []))),
  blockBox = o => {
    const p = pieces_(o).flatMap(i => (i.pts ? flat(i.pts, closed(i)) : i.x !== undefined ? corners(bounds(i)) : []));
    return p.length ? bbox(p) : null;
  };
function blockPrims(out, o, A, col, c) {
  if ((blockPrims.d = (blockPrims.d || 0) + 1) < 5)
    pieces_(o, c).forEach(i => {
      const t = i.type !== undefined ? ty(i.type) : null;
      if (i.k === 'area') {
        const R_ = [flat(i.pts, true)];
        out.push({ k: 'poly', R: R_, fill: '#ffffff' });
        if (col !== RED) paint(out, R_, t, A, i.pts);
        out.push(path(i.pts, i.pen || t.weight, A, { closed: true, col }));
      } else if (i.k === 'line' && !isBand(i) && t.look === 'sketch')
        out.push(
          path(i.pts, i.pen || t.weight, A, {
            closed: i.closed,
            col,
            ...(i.closed && col !== RED ? { white: 1 } : {})
          })
        );
      else itemPrims({ ...i, quiet: 1 }, A, col, out);
    });
  blockPrims.d--;
}
const isBlock = o => o && o.k === 'point' && !!artOf(o),
  newT = x => {
    let id = 'block',
      i = 2;
    while (D.types.some(t => t.id === id)) id = 'block-' + i++;
    const t = {
      ...clone(D.types.find(t => t.look === 'bench') || D.types.find(t => t.kind === 'point')),
      id,
      mulch_ring_ft: 0,
      clear_in: 0,
      unit_cost: 0,
      notes: '',
      botanical: '',
      size: '',
      root: '',
      order: 0,
      look: 'block',
      kind: 'point',
      weight: 'light',
      fill: 'none',
      layers: '',
      shortcut: '',
      project: 'yes',
      regular: 'yes',
      ...x
    };
    delete t.own;
    D.types.splice(Math.max(0, D.types.map(t => t.group).lastIndexOf(t.group) + 1 || D.types.length), 0, t);
    return t;
  };
const artFrom = (l, o0, f) =>
  l
    .slice()
    .sort((a, b) => (a.k === 'area' ? rank(a) : 1e6) - (b.k === 'area' ? rank(b) : 1e6))
    .map(o => {
      const c = mapItem(clone(o), f, o0.fl, -(o0.rot || 0));
      ['id', 'in', 'out', 'from', 'grp', 'only', 'set', 'ra', 'rb', 'edging'].forEach(k => delete c[k]);
      const n = x => Math.round(x * 1000) / 1000;
      if (c.pts) c.pts = c.pts.map(p => [n(p[0]), n(p[1]), ...p.slice(2)]);
      if (c.x !== undefined) {
        c.x = n(c.x);
        c.y = n(c.y);
      }
      return c;
    });
function makeBlock() {
  const l = need().filter(o => o.type !== undefined && o.k !== 'dim');
  if (!l.length) return;
  if (l.length === 1 && isBlock(l[0])) return say('Already a block.');
  const b = bbox(l.flatMap(o => (o.pts ? flat(o.pts, closed(o)) : corners(bounds(o))))),
    c = [(b[0] + b[2]) / 2, ds ? b[3] : (b[1] + b[3]) / 2],
    w = r2((b[2] - b[0]) / 12),
    h = r2((b[3] - b[1]) / 12);
  let x;
  commit(() => {
    const nm = D.types.filter(t => t.look === 'block').length + 1,
      t = newT({
        name: 'Block ' + nm,
        plan: ds ? 'detail' : 'furnish',
        group: ds ? 'Detail blocks' : 'Blocks',
        width_ft: w,
        spacing_ft: w,
        height_ft: ds ? h : 1.5
      }),
      ids = new Set(l.map(o => o.id));
    D.blocks[t.id] = { [ds ? 'side' : 'top']: artFrom(l, {}, p => V.sub(p, c)) };
    D.items = D.items.filter(o => !ids.has(o.id));
    x = put({ k: 'point', type: t.id, x: c[0], y: c[1], in: l[0].in });
  });
  sel = new Set([x.id]);
  over();
  panel();
  say('Block created.');
}
function sameAs(o, id) {
  const t = ty(o.type),
    q = ty(id),
    b = D.blocks[t.id],
    side = !!o.only;
  commit(() => {
    D.blocks[id] = { ...(D.blocks[id] || {}), ...b };
    if (side) q.height_ft = t.height_ft;
    else q.width_ft = t.width_ft;
    D.items.forEach(i => {
      if (i.type === t.id) i.type = id;
    });
    delete D.blocks[t.id];
    D.types = D.types.filter(x => x !== t);
    joinT(q);
  });
  say(side ? 'Side view set: ' + q.name.toLowerCase() + '.' : 'Every ' + q.name.toLowerCase() + ' updated.');
}
function breakApart() {
  const l = picked().filter(isBlock);
  if (!l.length) return say('Select a block.');
  commit(() => {
    const ids = [];
    l.forEach(o => {
      pieces_(o).forEach(i => {
        const x = { ...i, id: D.next++, in: o.in };
        if (o.only) x.only = o.only;
        else delete x.only;
        D.items.push(x);
        ids.push(x.id);
      });
      D.items = D.items.filter(x => x !== o);
    });
    sel = new Set(ids);
  });
  say('Block exploded.');
}
// what is selected, when it is some and not all of one thing that can be split off
const splitOff = () => {
  const l = picked(),
    t = l.length && l[0].type !== undefined && ty(l[0].type);
  if (!t || l.some(o => o.type !== t.id || isET(o))) return null;
  if (!isBlock(l[0]) && (!hasM(t) || PLANTS.includes(t.look) || t.plan === 'grade')) return null;
  return D.items.some(o => o.type === t.id && !l.includes(o)) ? { l, t } : null;
};
// some of a kind become a kind of their own, called after what sets them apart, or numbered. Give back the new one
function splitT(l, t, m) {
  const root = t.name.replace(/ \d+$/, ''),
    taken = v => D.types.some(x => sameF(x.name, v)),
    own = m && !root.toLowerCase().includes(m.toLowerCase()) ? m + ' ' + root.toLowerCase() : '',
    n = { ...clone(t), id: tidFor(root), tag: '', shortcut: '', tone: '', regular: 'yes', project: 'yes' };
  if (PLANTS.includes(t.look)) n.id = codeFor(root);
  let i = 2;
  while (taken(root + ' ' + i)) i++;
  n.name = own && !taken(own) ? own : root + ' ' + i;
  D.types.splice(D.types.indexOf(t) + 1, 0, n);
  if (D.blocks[t.id]) D.blocks[n.id] = clone(D.blocks[t.id]);
  l.forEach(o => (o.type = n.id));
  memo = new Map();
  if (toned(t)) ownTone(n, toneN(t));
  return n;
}
// these become a thing of their own, so changing them leaves the others alone
function makeUnique() {
  const e = picked();
  // an existing tree is its own already. All it needs is a name
  if (e.length && e.every(isET) && !phone()) return toRow('name');
  const s = splitOff();
  if (!s) return say(picked().length ? 'Already the only one.' : 'Select something first.');
  const { l, t } = s;
  let n;
  commit(() => (n = splitT(l, t)));
  say(n.name + ' is its own now. Type a name for it.');
  if (!phone() && !ds) openCell(otE, '', l[0].id, 'name');
}
// change a block right where it stands; every copy follows when you're done
function editBlock(o) {
  if (D.edit) endEdit();
  commit(() => {
    const ids = [];
    D.edit = { type: o.type, only: o.only || 0, inst: clone(o), from: D.next };
    pieces_(o).forEach(i => {
      const x = { ...i, id: D.next++, in: o.in };
      if (!o.only) delete x.only;
      D.items.push(x);
      ids.push(x.id);
    });
    D.items = D.items.filter(x => x.id !== o.id);
  });
  sel.clear();
  lk = null;
  setTool('select');
  say('Editing block.');
}
const editing = () =>
  D.edit ? D.items.filter(o => o.id >= D.edit.from && (o.only || 0) === D.edit.only && o.type !== undefined) : [];
function endEdit(drop) {
  const e = D.edit;
  if (!e) return;
  const l = editing(),
    o = e.inst;
  delete D.edit;
  if (l.length && !drop) {
    const k = artK(o),
      t = rad(o.rot),
      f = p => {
        const q = V.rot(V.sub(xy(p), [o.x, o.y]), -t);
        return [(o.fl ? -q[0] : q[0]) / k, q[1] / k];
      };
    D.blocks[e.type][e.only ? 'side' : 'top'] = artFrom(l, o, f);
    const p = D.blocks[e.type][e.only ? 'side' : 'top'].filter(i => i.pts).flatMap(i => flat(i.pts, closed(i)));
    if (p.length && !e.only) ty(e.type).width_ft = r2((bbox(p)[2] - bbox(p)[0]) / 12);
  }
  const ids = new Set(l.map(x => x.id));
  D.items = D.items.filter(x => !ids.has(x.id));
  D.items.push(o);
  sel = new Set([o.id]);
}
const doneEdit = d => {
  commit(() => endEdit(d));
  opts();
  over();
  panel();
  if (!d) say('Block updated.');
};
