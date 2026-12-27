// Areas, lengths, counts and costs, and the one list the labels, schedules and bid form all read
function scanR(R_, deg, gap, fn) {
  const r = (deg * Math.PI) / 180,
    c = Math.cos(r),
    s = Math.sin(r),
    Q = R_.map(p => p.map(([x, y]) => [x * c + y * s, -x * s + y * c])),
    back = ([x, y]) => [x * c - y * s, x * s + y * c];
  let lo = 1 / 0,
    hi = -1 / 0;
  Q.forEach(p =>
    p.forEach(q => {
      lo = Math.min(lo, q[1]);
      hi = Math.max(hi, q[1]);
    })
  );
  if (!((hi - lo) / gap < 1500)) return;
  for (let k = Math.ceil(lo / gap), y; (y = k * gap + 1e-3) < hi; k++) {
    const xs = [];
    Q.forEach(q =>
      q.forEach((a, i) => {
        const d = q[(i + 1) % q.length];
        if (a[1] > y !== d[1] > y) xs.push(a[0] + ((y - a[1]) * (d[0] - a[0])) / (d[1] - a[1]));
      })
    );
    xs.sort((a, b) => a - b);
    for (let i = 0; i + 1 < xs.length; i += 2) fn(xs[i], xs[i + 1], y, back, k);
  }
}
const spots = o =>
  cached('m' + o.id + o.type, () => {
    if (o.row) {
      const g = Math.max(ty(o.type).spacing_ft * 12, 6),
        S_ = segs(o.pts, o.closed),
        L = S_.reduce((t, s) => t + slen(s), 0),
        n = Math.max(1, Math.round(L / g)),
        out = [];
      for (let k = 0; k < n + (o.closed ? 0 : 1); k++) {
        let d = (L * k) / n;
        const s = S_.find((s, i) => i === S_.length - 1 || d <= slen(s) + 1e-6 || ((d -= slen(s)), false));
        out.push(at(s, Math.min(1, d / slen(s))));
      }
      return out;
    }
    const g = Math.max(ty(o.type).spacing_ft * 12, 6),
      out = [];
    scanR([flat(o.pts, true)], 0, g * 0.866, (a, b, y, _, k) => {
      const h = k & 1 ? g / 2 : 0;
      for (let x = Math.ceil((a - h) / g) * g + h; x < b && out.length < 4000; x += g) out.push([x, y]);
    });
    return out;
  });
const at_ = o => (o.k === 'fill' ? spots(o) : [[o.x, o.y]]);
function amount(o) {
  if (o.k === 'point') return [1, 'EA'];
  if (o.k === 'fill') return [spots(o).length, 'EA'];
  if (o.k === 'line') return [plen(o.pts, o.closed) / 12, 'LF'];
  return [sf([toC(flat(o.pts, true))]), 'SF'];
}
const edgeLF = (p, only) =>
  resolve(p)
    .filter(r => r.o && r.o.edging && !r.ring && (!only || (r.o.in === p && !r.o.from)))
    .reduce((s, r) => s + edges(r, resolve(p), true).reduce((t, l) => t + plen(l, false), 0), 0) / 12;
// stems, boulders and footings take a little out of the layers they stand in
function stems(p, ps, just) {
  let a = 0;
  real(p)
    .filter(o => (o.k === 'point' || o.k === 'fill') && ty(o.type).clear_in > 0 && (!just || o.in === p))
    .forEach(o => {
      const c = Math.PI * (ty(o.type).clear_in / 24) ** 2;
      at_(o).forEach(q => {
        if (inRings(q, ps)) a += c;
      });
    });
  return a;
}
function layerCY(type, ps, p, just) {
  const t = ty(type),
    past = t.base_past_edge_in,
    s = sf(ps),
    hole = stems(p, ps, just);
  return layersOf(t.layers).map((l, i) => ({
    name: l.name,
    d: l.d,
    cy: (Math.max(0, (i && past ? sf(grown(ps, past)) : s) - hole) * l.d) / 324,
    hole
  }));
}
function tally(p, just) {
  const m = {},
    put = (t, q, u, id, ps) => {
      const r =
        m[t.id] ||
        (m[t.id] = { id: t.id, name: t.name, plan: t.plan, group: t.group, unit: u, q: 0, ids: [], ps: [] });
      r.q += q;
      if (id != null) r.ids.push(id);
      if (ps) r.ps.push(...ps);
    };
  if (just) changes(p).forEach(c => !c.placed && ty(c.to).kind !== 'line' && put(ty(c.to), c.q, 'SF', null, c.ps));
  else
    resolve(p).forEach(r => {
      if (r.band) return;
      const q = sf(r.ps);
      if (q > 0.05) put(ty(r.type), q, 'SF', r.o ? r.o.id : 0, r.ps);
    });
  real(p)
    .filter(
      o =>
        o.type !== undefined &&
        o.k !== 'area' &&
        !isG(o) &&
        !['Sketch', 'Reference'].includes(ty(o.type).group) &&
        (!just || (o.in === p && !o.from))
    )
    .forEach(o => put(ty(o.type), ...amount(o), o.id));
  const e = edgeLF(p, just);
  if (e > 0.05) put(ty('edging'), e, 'LF');
  const ix = id => D.types.findIndex(t => t.id === id);
  return Object.values(m)
    .map(r => ({
      ...r,
      cost: r.q * ty(r.id).unit_cost,
      layers: r.ps.length ? layerCY(r.id, op('ctUnion', r.ps, []), p, just) : []
    }))
    .sort((a, b) => ix(a.id) - ix(b.id));
}
const layText = t => {
  const l = layersOf(t.layers);
  return l.map(x => x.d + '" ' + x.name.toLowerCase()).join(' over ');
};
/* one list for the whole job */
const kindOf = r =>
  r.set === 'demo' || r.set === 'grade' ? r.set : r.plan === 'furnish' || r.plan === 'plant' ? r.plan : 'ground';
// a note belongs to a row, or to one object. An object with its own note gets a letter after its tag.
const rowNote = r => (r.key.startsWith('g:') ? ty(r.key.slice(2)).notes || '' : (D.kn || {})[r.key] || ''),
  spoken = r =>
    [...new Set(r.ids)]
      .map(byId)
      .filter(o => o && o.say)
      .sort((a, b) => ((a.ks || '') < (b.ks || '') ? -1 : 1));
function setSay(o, v) {
  v = v.trim();
  if (!v) {
    delete o.say;
    delete o.ks;
    return;
  }
  o.say = v;
  if (!o.ks) {
    const u = new Set(D.items.filter(x => x !== o && x.type === o.type && x.ks).map(x => x.ks));
    o.ks = [...'abcdefghijklmnopqrstuvwxyz'].find(c => !u.has(c)) || 'z';
  }
}
// one numbered list for the whole job: the plan labels, the sheet tables and the bid form all read it
const remOn = p =>
  !!p && p.kind === 'plan' && p.when === 'after' && !!p.rem && !plans().some(q => q.when === 'remove');
const bid = () =>
  cached('bid', () => {
    const out = [],
      add = (set, key, name, desc, q, unit, ids = [], o = {}) =>
        out.push({ set, key, name, desc, q, unit, ids, ...o }),
      g = {};
    changes(1).forEach(c => {
      if (c.lifted) return;
      const r = g[c.from] || (g[c.from] = { q: 0, cy: 0 });
      r.q += c.q;
    });
    Object.entries(g).forEach(([id, x]) => {
      const t = ty(id),
        l = layersOf(t.layers),
        d = l.reduce((s, y) => s + y.d, 0);
      if (x.q > 0.5 && t.kind !== 'line')
        add(
          'demo',
          'x:' + id,
          (l.length ? 'Remove ' : 'Strip ') + t.name.toLowerCase(),
          l.length ? layText(t) : '',
          x.q,
          'SF',
          items()
            .filter(o => o.out && o.type === id && !moved(o))
            .map(o => o.id),
          { cy: (x.q * d) / 324 }
        );
    });
    const pl = {};
    items()
      .filter(o => o.out === 1 && o.type !== undefined && (o.k !== 'area' || moved(o)))
      .forEach(o => {
        const m = moveOf(o),
          k = (m ? 'mv:' : 'rm:') + o.type,
          [q, u] = amount(o),
          r =
            pl[k] || (pl[k] = { n: (m ? 'Relocate ' : 'Remove ') + ty(o.type).name.toLowerCase(), q: 0, u, ids: [] });
        r.q += q;
        r.ids.push(o.id);
      });
    Object.entries(pl).forEach(([k, r]) =>
      add('demo', k, r.n, r.u === 'SF' && r.ids.length > 1 ? r.ids.length + ' pieces' : '', r.q, r.u, r.ids)
    );
    const dig = changes(1).reduce((s, c) => {
      const f = layersOf(ty(c.from).layers).reduce((a, x) => a + x.d, 0),
        t = layersOf(ty(c.to).layers).reduce((a, x) => a + x.d, 0);
      return s + (c.q * Math.max(0, t - f)) / 324;
    }, 0);
    if (dig > 0.05) add('demo', 'dig', 'Dig out soil', 'for beds and paving', dig, 'CY');
    {
      const e = earth(),
        ids = ground().shapes.map(x => x.o.id),
        n = e.fill - e.cut,
        sq = Math.round(e.area).toLocaleString() + ' SF';
      if (e.cut > 0.05) add('grade', 'gr:cut', 'Cut and shape', '', e.cut, 'CY', ids, { plan: 'grade' });
      if (e.fill > 0.05) add('grade', 'gr:fill', 'Fill and shape', '', e.fill, 'CY', ids, { plan: 'grade' });
      const l = out.filter(r => r.set === 'grade');
      if (l.length)
        l[l.length - 1].desc =
          'to finished grade, over ' +
          sq +
          (Math.abs(n) < 0.5
            ? ', cut and fill balance'
            : n > 0
              ? ', ' + n.toFixed(1) + ' CY to bring in'
              : ', ' + (-n).toFixed(1) + ' CY left over');
    }
    tally(1, true)
      .filter(r => r.plan !== 'base' && r.plan !== 'grade')
      .forEach(r => {
        const t = ty(r.id);
        add(
          r.plan === 'plant' ? 'plant' : 'mat',
          'g:' + r.id,
          r.name,
          t.look === 'fence'
            ? items()
                .filter(o => o.type === r.id && o.in && !o.from)
                .reduce((s, o) => s + posts(o).length, 0) +
                ' posts, up to ' +
                (t.spacing_ft || 8) +
                "' apart" +
                (finText(t) ? ', ' + finText(t) : '')
            : t.kind === 'line' && t.width_ft
              ? fmt(t.width_ft * 12) + ' wide' + (finText(t) ? ', ' + finText(t) : '')
              : r.plan === 'plant'
                ? [
                    t.botanical,
                    t.size,
                    t.root,
                    D.items.some(o => o.k === 'fill' && o.type === r.id) ? t.spacing_ft + "' apart" : ''
                  ]
                    .filter(Boolean)
                    .join(', ')
                : [layText(t), jText(t), finText(t), drainText(r.id)].filter(Boolean).join(', '),
          r.q,
          r.unit,
          r.ids,
          { plan: r.plan, cost: r.cost, layers: r.layers, rate: t.unit_cost, code: r.plan === 'plant' ? r.id : '' }
        );
        if (canF(t))
          finRows(t).forEach(x =>
            add(
              'mat',
              x.k,
              fName(x.n),
              (finTally()[x.k].w ? [...finTally()[x.k].w].map(w => fmt(w)).join(' and ') + ' band, part' : 'Part') +
                ' of the ' +
                tg(r.id).toLowerCase() +
                ' above',
              x.q,
              x.u,
              x.ids,
              { plan: r.plan, ...(getF(t, x.n).c ? { rate: getF(t, x.n).c, cost: x.q * getF(t, x.n).c } : {}) }
            )
          );
      });
    D.types.filter(counts).forEach(t => {
      const l = real(1).filter(o => o.in && !o.from && o.type === t.id);
      if (l.length)
        add(
          'mat',
          'g:' + t.id,
          t.name,
          '',
          l.length,
          'EA',
          l.map(o => o.id),
          { plan: t.plan, cost: l.length * t.unit_cost, rate: t.unit_cost, layers: [] }
        );
    });
    out.forEach(r => {
      if (/^(rm|mv):/.test(r.key) && r.ids.some(i => isET(byId(i)))) r.desc = treeSay(r.ids);
      r.kind = kindOf(r);
      r.sec = secOf(r);
    });
    return bidOrder(out).map(r => ({ ...r, n: r.code || rowTag(r.key) }));
  });
const rq = (q, u) => (u === 'CY' ? q.toFixed(1) : (u === 'EA' ? q : Math.round(q)).toLocaleString());
const onPaper = (p, o) => {
  const l = layOf(p),
    w = win(p, 1),
    t = rad(l.turn),
    c = V.rot(l.c, t),
    q = V.rot([o.x, o.y], t);
  return (
    Math.abs(q[0] - c[0]) <= ((w[2] - w[0]) / 2) * l.scale && Math.abs(q[1] - c[1]) <= ((w[3] - w[1]) / 2) * l.scale
  );
};
const inFocus = (p, r) => p.focus.includes(r.plan) || (p.focus.includes('plant') && r.key === 'g:meadow');
