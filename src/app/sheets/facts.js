// A material in a few plain lines. The schedule prints them and the table edits them
const lowF = x => String(x).toLowerCase().replace(/[.,]/g, '').trim(),
  sayLay = t => {
    const l = layersOf(t.layers);
    return l.length === 1 && sameF(l[0].name, madeOf(t)) && lowF(t.name).includes(lowF(l[0].name)) === false
      ? layText(t)
      : l.length === 1 && sameF(l[0].name, madeOf(t))
        ? l[0].d + '" thick'
        : layText(t);
  },
  readLay = (v, t) => {
    const old = layersOf(t.layers);
    return v
      .split(/\s+over\s+|\|/i)
      .map(x => x.trim())
      .filter(Boolean)
      .map((x, i) => {
        const c = /^([^:\d]+):\s*([\d./ ]+)$/.exec(x);
        if (c) x = c[2] + '" ' + c[1];
        const m = /^([\d][\d\s./]*)\s*(?:"|”|in\b\.?|inch(?:es)?\b)?\s*(.*)$/i.exec(x),
          d = m ? parseLen(m[1].trim() + '"') : 0,
          n =
            (m ? m[2] : x)
              .replace(/^of\s+/i, '')
              .replace(/\bthick$/i, '')
              .trim() ||
            (old[i] || {}).name ||
            madeOf(t) ||
            'Base',
          k = [...Object.keys(DM), ...old.map(o => o.name)].find(k => sameF(k, n));
        return (k || cap1(n)).replace(/[|:]/g, ' ') + ':' + (d > 0 ? r2(d) : (old[i] || { d: 4 }).d);
      })
      .join('|');
  };
// a size in the name is the size: change either and the other follows
const DIMN = /(\d+\s*'\s*-?\s*\d[\d./]*(?:\s\d+\/\d+)?|\d[\d./]*(?:\s\d+\/\d+)?)\s*(['"])/g,
  dimsT = t => {
    const l = layersOf(t.layers);
    return [
      ['l', t.kind === 'area' && l[0] ? l[0].d : 0],
      ['width_ft', (t.width_ft || 0) * 12],
      ['height_ft', (t.height_ft || 0) * 12]
    ];
  },
  numsN = n =>
    [...n.replace(/[’′]/g, "'").replace(/[”″]/g, '"').matchAll(DIMN)].map(m => ({
      u: /'/.test(m[1]) ? "'" : m[2],
      v: parseLen(m[1] + m[2]),
      i: m.index,
      s: m[0]
    })),
  eqD = (a, b) => a && b && Math.abs(a - b) < 0.06,
  tieN = (t, fn) => {
    const n0 = t.name,
      d0 = dimsT(t);
    fn();
    const d1 = dimsT(t);
    if (t.name !== n0) {
      const a = numsN(n0),
        b = numsN(t.name),
        done = new Set();
      if (!a.length && b.length === 1) {
        const l = layersOf(t.layers),
          q = b[0];
        if (t.kind === 'area' && q.u === '"' && l.length < 2) {
          const n = l[0] ? l[0].name : madeOf(t);
          if (n) t.layers = n + ':' + r2(q.v);
        } else if (t.look === 'fence') t.height_ft = r2(q.v / 12);
      }
      if (a.length !== b.length) return;
      a.forEach((x, i) => {
        const k = (d0.find(([k, v]) => !done.has(k) && eqD(v, x.v)) || [])[0];
        if (!k) return;
        done.add(k);
        const v = b[i].v;
        if (eqD(v, x.v) || !v) return;
        if (k === 'l') {
          const l = layersOf(t.layers);
          l[0].d = r2(v);
          t.layers = l.map(y => y.name + ':' + y.d).join('|');
        } else t[k] = r2(v / 12);
      });
      return;
    }
    const used = new Set(),
      w = [];
    numsN(n0).forEach(x => {
      const h = d0.find(([k, v]) => !used.has(k) && eqD(v, x.v));
      if (!h) return;
      used.add(h[0]);
      const v = (d1.find(y => y[0] === h[0]) || [])[1];
      if (v && !eqD(v, x.v))
        w.push([
          x,
          x.u === "'" && Math.abs(v / 12 - Math.round(v / 12)) > 0.004
            ? fmt(v)
            : (x.u === "'" ? Math.round(v / 12) : r2(v)) + x.u
        ]);
    });
    let n = n0;
    w.reverse().forEach(([x, s]) => (n = n.slice(0, x.i) + s + n.slice(x.i + x.s.length)));
    if (n !== n0) nameT_(t, n);
  };
const nameT = (t, v) => tieN(t, () => nameT_(t, v)),
  nameT_ = (t, v) => {
    const n0 = t.name;
    t.name = v.trim() || t.name;
    if (!isPL(t)) return;
    if (!t.botanical) t.botanical = latinOf(t.name);
    // the size of the plant it was, unless somebody chose another
    const was = sizeFor(n0),
      now = sizeFor(t.name);
    if (now && (plainT({ ...t, name: n0 }) || (was && was.width_ft === t.width_ft && was.height_ft === t.height_ft)))
      Object.assign(t, now);
  },
  setFin = (t, i, v) => {
    const q = finsOf(t);
    v = v.trim().replace(/\s+finish$/i, '');
    v = v && cap1(v);
    if (v && q.some((x, j) => j !== i && sameF(x.n, v))) return say(v + ' is already on the list.');
    const was = (q[i] || {}).n;
    if (!q[i]) return learnF(t, v);
    if (i && !v) {
      nameF(t, was, '');
      q.splice(i, 1);
    } else {
      if (was && i) nameF(t, was, v);
      q[i].n = v;
    }
    putFins(t, q);
  };
function factsOf(t, r) {
  const F = [],
    nm = lowF(t.name),
    put = (k, label, text, val, set, o = {}) => {
      text = text ? cap1(text) : '';
      F.push({
        k,
        label,
        text,
        val: val ?? '',
        set,
        ...(text && !o.sub && k !== 'note' && nm.includes(lowF(text)) ? { hid: 1 } : {}),
        ...o
      });
    },
    str = k => v => {
      t[k] = v;
    },
    pl = t.plan === 'plant' || t.look === 'meadow';
  if (pl) {
    put(
      'botanical',
      t.look === 'meadow' ? 'Seed mix' : 'Botanical name / cultivar',
      t.botanical,
      t.botanical,
      str('botanical')
    );
    put('size', 'Size at planting', t.size, t.size, str('size'));
    put('root', 'Root type', t.root, t.root, str('root'));
    D.cols.forEach(k => put('c:' + k, colName(k), t[k] ? colName(k) + ': ' + t[k] : '', t[k], str(k)));
    const f = r && t.plan === 'plant' && r.ids.map(byId).find(o => o && o.k === 'fill');
    if (f && t.spacing_ft)
      put(
        'spacing_ft',
        'Spacing',
        t.spacing_ft + "' apart",
        fmt(t.spacing_ft * 12),
        v => (t.spacing_ft = r2((parseLen(v) || 0) / 12))
      );
  } else {
    if (t.kind === 'area' && !counts(t)) {
      put(
        'layers',
        'Layers, top down',
        t.layers ? sayLay(t) : '',
        layText(t),
        v => tieN(t, () => (t.layers = v ? readLay(v, t) : '')),
        (nm.includes(lowF(layText(t))) && t.layers) ||
          (layersOf(t.layers).length === 1 && numsN(t.name).some(x => eqD(x.v, layersOf(t.layers)[0].d)))
          ? { hid: 1 }
          : {}
      );
      if (isJ(t))
        put('piece', JNAME[t.fill], jText(t), sayJ(jSize(t), t.fill), v => {
          const l = sizeJ(v, t.fill);
          if (l) t.piece = sayJ(l, t.fill);
          else {
            t.fill = 'none';
            delete t.piece;
          }
        });
      const d = drainText(t.id);
      if (d && r) put('drain', 'Drainage', d);
    }
    if (t.made && !t.layers && !nm.includes(lowF(t.made)) && !MADEO.includes(t.made))
      put('made', 'Made of', t.made, t.made, v => builtOf(t, v));
    if (t.look === 'fence') {
      const n = r
          ? items()
              .filter(o => o.type === t.id && o.in && !o.from)
              .reduce((s, o) => s + posts(o).length, 0)
          : 0,
        g = t.spacing_ft || 8;
      put(
        'spacing_ft',
        'Post spacing',
        (n ? n + ' posts, up to ' : 'Posts up to ') + g + "' apart",
        fmt(g * 12),
        v => {
          const n = parseLen(v);
          if (n > 0) t.spacing_ft = r2(n / 12);
        }
      );
    } else if (t.kind === 'line' && !thin_(t))
      put(
        'width_ft',
        'Width',
        t.width_ft ? fmt(t.width_ft * 12) + ' wide' : '',
        t.width_ft ? fmt(t.width_ft * 12) : '',
        v => tieN(t, () => (t.width_ft = r2(Math.max(0, parseLen(v) || 0) / 12))),
        t.width_ft && numsN(t.name).some(x => eqD(x.v, t.width_ft * 12)) ? { hid: 1 } : {}
      );
    if (canF(t)) {
      const l = finsOf(t),
        fr = r ? finRows(t) : [];
      if (fr.length) {
        const had = fr.reduce((a, x) => a + Math.round(x.q), 0),
          left = Math.round(r.q) - had;
        l.forEach((f, i) => {
          const x = i && fr.find(y => sameF(y.n, f.n)),
            q = i ? (x ? Math.round(x.q) : 0) : Math.max(0, left);
          put(
            'fin' + i,
            i ? 'Other finish' : 'Usual finish',
            f.n ? fName(f.n) : 'Finish TBD',
            f.n,
            v => setFin(t, i, v),
            { sub: 1, fi: i, q, off: !q, ...(x ? { key: x.k, band: (finTally()[x.k] || {}).w } : {}) }
          );
        });
      } else
        l.forEach((f, i) =>
          put('fin' + i, i ? 'Other finish' : 'Usual finish', f.n ? fName(f.n) : '', f.n, v => setFin(t, i, v), {
            fi: i,
            ...(i ? { off: 1 } : {})
          })
        );
    }
  }
  put('note', 'Note', t.notes, t.notes, str('notes'));
  return F;
}
const factRow = t => inPar(null, bid).find(x => x.key === 'g:' + t.id) || null;
const bandSay = b => [...b].map(w => fmt(w)).join(' and ') + ' band along the edge';
function editRow(h) {
  const q = rowAt(rowsOut(), h.b);
  if (!q) {
    const s = h.k === 'notes' && byId(h.id);
    return (h.k === 'notes' && !(s && s.notes)) ||
      (h.k === 'row' && !(D.kn || {})[h.id]) ||
      (h.k === 'loose' && !(byId(h.id) || {}).note)
      ? 0
      : typeInRow(h);
  }
  if (WASK !== q.k) return pickRow(q);
  pickRow(q);
  if (isEX(q.t) && !q.demo && h.fk && h.fk !== 'q')
    return openCell(otE, q.k, undefined, /^(botanical|trunk)$/.test(h.fk) ? h.fk : 'name');
  if (!h.fk || /^(q|drain|x:)/.test(h.fk) || isEX(q.t)) return;
  if (h.fk === 'note' && !q.t.notes) return;
  if (h.fk === 'tag' && isPL(q.t) && !isEX(q.t) && !q.pre)
    return editAt(h.fb, tg(q.t.id), v => setTag(q.t, v), { name: 'Plant tag' });
  return typeInRow(h);
}
function typeInRow(h) {
  if (h.fk && h.fk !== 'note') {
    const t = ty(h.tid || h.id),
      f =
        h.fk === 'tag' && t.tag
          ? { label: 'Tag', val: t.tag || tg(t.id), set: v => setTag(t, v), own: 1 }
          : h.fk === 'name' || h.fk === 'tag'
            ? { label: 'Name', val: t.name, set: v => nameT(t, v) }
            : factsOf(t, factRow(t)).find(f => f.k === h.fk);
    if (f && f.set)
      return editAt(h.fb, f.val, v => (f.own ? f.set(v) : commit(() => f.set(v.trim()))), { name: f.label, say: '' });
  }
  const go = (v, f, o = {}) =>
    editAt(h.b, v || '', v => commit(() => f(v.trim())), {
      below: !v,
      area: 1,
      lines: 1,
      name: 'Note',
      ph: 'Note',
      ...o
    });
  const o = byId(h.id);
  if (h.k === 'type') {
    const t = ty(h.id);
    return go(t.notes, v => (t.notes = v));
  }
  if (h.k === 'row')
    return go((D.kn || {})[h.id], v => {
      D.kn = D.kn || {};
      if (v) D.kn[h.id] = v;
      else delete D.kn[h.id];
    });
  if (h.k === 'say' && o) return go(o.say, v => setSay(o, v));
  if (h.k === 'text' && o)
    return go(o.str, v => {
      if (v) o.str = v;
    });
  if (h.k === 'loose' && o)
    return go(o.note, v => {
      if (v) o.note = v;
      else delete o.note;
    });
  const s = byId(h.id) || page();
  go(s.notes, v => (s.notes = v), { name: 'Notes', say: 'One note per line.' });
}
// how much room the drawing needs, and moving it so all of it shows
function layBox(l) {
  return inPar(l.par ?? null, () => {
    const t = rad(l.turn),
      R = p => V.rot(p, t),
      ids = new Set(
        plans()
          .filter(p => p.lay === l.id)
          .map(p => p.id)
      ),
      b = bbox([
        ...sites().flatMap(s => flat(s.pts, true).map(R)),
        ...items()
          .filter(o => o.k === 'dim' && !o.rad && !o.only && ids.has(o.set))
          .flatMap(o => {
            const g = dimGeo(o);
            return [R(g.p), R(g.q)];
          })
      ]),
      m = 0.05 * l.scale;
    return [b[0] - m, b[1] - m, b[2] + m, b[3] + m];
  });
}
const layFits = l => {
  const w = winOf(l),
    b = layBox(l);
  return (b[2] - b[0]) / l.scale <= w[2] - w[0] && (b[3] - b[1]) / l.scale <= w[3] - w[1];
};
function layShow(l) {
  if (l.auto) return;
  const w = winOf(l),
    b = layBox(l),
    t = rad(l.turn),
    c = V.rot(l.c, t);
  [0, 1].forEach(i => {
    const h = ((w[i + 2] - w[i]) / 2) * l.scale,
      lo = b[i + 2] - h,
      hi = b[i] + h;
    if (lo <= hi) c[i] = Math.min(hi, Math.max(lo, c[i]));
  });
  l.c = V.rot(c, -t).map(r2);
}
function setSide(s, on) {
  const l = layOf(s),
    whole = layFits(l);
  let ok = true;
  commit(() => {
    if (on) s.side = on === true ? 1 : on;
    else delete s.side;
    memo = new Map();
    ok = layFits(l);
    if (whole) layShow(l);
  });
  jump(ap);
  const z =
    whole && !ok && !l.auto && SCALES.filter(x => x[1] > l.scale && x[1] >= 48 && ![96, 192].includes(x[1]))[0];
  say(on ? (z ? 'Too wide for this scale. Fits at ' + z[0] + '.' : 'Schedule on.') : 'Schedule off.');
}
// earlier projects had tables that could sit anywhere. Their facts move into the column where the drawing still fits.
function toColumn() {
  const P = plans();
  if (!D.frames.some(f => f.t === 'table') && !P.some(p => p.table !== undefined)) return;
  D.frames = D.frames.filter(f => f.t !== 'table');
  delete D.keys;
  D.lays.forEach(l => {
    const ps = P.filter(p => p.lay === l.id),
      on = ps.filter(p => p.labels || p.table || p.notes);
    if (!on.length) return;
    delete l.mode;
    const whole = !l.auto && layFits(l);
    on.forEach(p => (p.side = 1));
    memo = new Map();
    if (whole) {
      if (layFits(l)) layShow(l);
      else on.forEach(p => delete p.side);
    }
  });
  P.forEach(p => ['table', 'tab', 'words', 'nums', 'skip', 'color'].forEach(k => delete p[k]));
  memo = new Map();
}
