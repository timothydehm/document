// The table beside the sheet: a row a thing, a column a fact. The full table has the same columns
const isPL = t => !!t && PLANTS.includes(t.look),
  isEX = t => !!t && isET({ type: t.id }),
  toFt = v => {
    const n = parseLen(v);
    return n > 0 ? r2(n / 12) : 0;
  },
  ftS = v => (v ? fmt(v * 12) : ''),
  cash = n => '$' + (n % 1 ? (+n).toFixed(2) : (+n).toLocaleString()),
  its = q => q.ids.map(byId).filter(Boolean);
let MB = true;
/* the trees a change is for: the ones selected, or the whole row. TROW: what the table was opened for */
let TROW = new Set();
const someT = q => {
    const l = its(q),
      s = l.filter(o => sel.has(o.id) || (!tabE.hidden && TROW.has(o.id)));
    return s.length ? s : l;
  },
  allSame = (q, f, say_) => {
    const l = its(q).map(f);
    return l.every(v => v === l[0]) ? say_(l[0]) : 'Mixed';
  },
  ofTree = (q, f, say_) => {
    const l = someT(q).map(f);
    return l.every(v => v === l[0]) ? say_(l[0]) : '';
  },
  inchS = v => (v ? inch(v) : '');
// a finish or a size every one of them was given by itself is what the row says
const shareO = (q, k) => {
    const l = its(q).map(o => o[k] || '');
    return l.length && l.every(v => v === l[0]) ? l[0] : '';
  },
  patternBy = v => {
    const l = Object.keys(FILLS),
      s = v.trim().toLowerCase();
    return l.find(k => FILLS[k].toLowerCase() === s) || l.find(k => FILLS[k].toLowerCase().startsWith(s));
  };
const COLS = () => [
  {
    k: 'name',
    h: 'Name',
    on: q => true,
    get: q => q.nm || (isEX(q.t) ? cap1((its(q)[0] || {}).sp || 'Tree') : q.t.name),
    ro: q => !!q.nm,
    put: (q, v) => {
      if (!v) return;
      if (isEX(q.t)) return nameTrees(someT(q), v);
      if (isSk(q.t)) return beIt(its(q), v);
      nameT(q.t, v);
    },
    save: (q, v) => (!isEX(q.t) && (q.pre || q.demo) && q.ids.length ? nameO(its(q), v) : null)
  },
  {
    k: 'botanical',
    h: 'Botanical name',
    on: q => !q.demo && (isPL(q.t) || (!!q.t && q.t.look === 'meadow' && MB)),
    get: q =>
      isEX(q.t)
        ? allSame(
            q,
            o => o.bot || '',
            v => v
          )
        : q.t.botanical || '',
    put: (q, v) => {
      if (isEX(q.t)) return botTrees(someT(q), v);
      q.t.botanical = v;
      reCode(q.t, q.t.name);
    },
    need: 1
  },
  {
    k: 'material',
    h: 'Material',
    on: q => !!q.t && !isPL(q.t) && hasM(q.t) && q.t.look !== 'lawn' && !(q.t.look === 'meadow' && MB) && !q.demo,
    get: q => (q.t.look === 'meadow' ? q.t.botanical : buildText(q.t) || ''),
    put: (q, v) => tieN(q.t, () => (q.t.look === 'meadow' ? (q.t.botanical = v) : builtOf(q.t, v))),
    list: q => [...(STD[q.t.kind] || []), ...MADEO],
    need: 1
  },
  {
    k: 'finish',
    h: 'Finish',
    on: q => canF(q.t) && !isPL(q.t) && !q.demo,
    get: q => shareO(q, 'fin') || finsOf(q.t)[0].n || '',
    put: (q, v) => {
      // one finish for all of them, whatever each was given before
      its(q).forEach(o => delete o.fin);
      const l = finsOf(q.t),
        i = l.findIndex(x => sameF(x.n, v.trim().replace(/\s+finish$/i, '')));
      if (i < 1) return setFin(q.t, 0, v);
      // it was one of the others: the two change places
      putFins(q.t, [l[i], ...l.filter((_, j) => j !== i)]);
    },
    list: q => sugF(q.t)
  },
  {
    k: 'pattern',
    h: 'Pattern',
    np: 1,
    on: q =>
      !!q.t &&
      !q.demo &&
      (isPL(q.t)
        ? !isEX(q.t)
        : q.t.plan !== 'base' && (q.t.kind === 'area' || (q.t.kind === 'line' && q.t.width_ft > 0))) &&
      q.t.look !== 'building',
    get: q => (isPL(q.t) ? cap1(q.t.look) : FILLS[patternOf(q.t)] || ''),
    put: (q, v) => {
      if (isPL(q.t)) {
        const l = PLANTS.find(k => k.startsWith(v.toLowerCase()));
        return l && v ? (q.t.look = l) : say('Choose one of the list: ' + PLANTS.join(', ') + '.');
      }
      const f = v ? patternBy(v) : 'none';
      f ? setPattern(q.t, f) : say('No pattern called ' + v + '.');
    },
    list: q =>
      isPL(q.t)
        ? PLANTS.map(cap1)
        : patternList().flatMap(l => (Array.isArray(l[1]) ? l.slice(1).map(x => x[1]) : [l[1]]))
  },
  {
    k: 'piece',
    h: 'Piece size',
    np: 1,
    on: q => !!q.t && !q.demo && isJ(q.t),
    get: q => shareO(q, 'pc') || sayJ(jSize(q.t), q.t.fill),
    put: (q, v) => {
      its(q).forEach(o => delete o.pc);
      const l = sizeJ(v, q.t.fill);
      q.t.piece = l ? sayJ(l, q.t.fill) : '';
    }
  },
  {
    k: 'size',
    h: 'Size',
    on: q => isPL(q.t) && !isEX(q.t) && !q.demo,
    get: q => q.t.size || '',
    put: (q, v) => (q.t.size = v),
    need: 1
  },
  {
    k: 'trunk',
    h: 'Trunk',
    n: 1,
    np: 1,
    on: q => isEX(q.t) && !q.demo,
    get: q => allSame(q, o => o.trunk || 0, inchS),
    raw: q => ofTree(q, o => o.trunk || 0, inchS),
    put: (q, v) => {
      const n = inches(v);
      if (v && !(n > 0)) return say('Type how thick the trunk is, like 14".');
      someT(q).forEach(o => {
        if (n > 0) o.trunk = n;
        else delete o.trunk;
      });
    }
  },
  {
    k: 'root',
    h: 'Root',
    on: q => isPL(q.t) && !isEX(q.t) && !q.demo,
    get: q => q.t.root || '',
    put: (q, v) => (q.t.root = v),
    list: () => ['Container', 'B&B', 'Bare root'],
    need: 1
  },
  {
    k: 'price',
    h: 'Price',
    n: 1,
    on: q => !!q.t && q.has,
    get: q => (q.t.unit_cost ? cash(q.t.unit_cost) + (q.unit && q.unit !== 'EA' ? '/' + q.unit : '') : ''),
    raw: q => q.t.unit_cost || '',
    put: (q, v) => (q.t.unit_cost = Math.max(0, parseFloat(String(v).replace(/[$,]/g, '')) || 0))
  },
  {
    k: 'total',
    h: 'Total',
    n: 1,
    on: q => q.cost > 0,
    get: q => usd(q.cost),
    raw: q => Math.round(q.cost),
    ro: () => true
  },
  {
    k: 'note',
    h: 'Note',
    area: 1,
    on: q => (!isEX(q.t) || q.demo) && !isSk(q.t),
    get: q => (q.t && !q.demo ? q.t.notes || '' : (D.kn || {})[q.kn] || ''),
    put: (q, v) => {
      if (q.t && !q.demo) return (q.t.notes = v);
      D.kn = D.kn || {};
      if (v) D.kn[q.kn] = v;
      else delete D.kn[q.kn];
    }
  },
  {
    k: 'width',
    h: 'Width',
    n: 1,
    on: q => !!q.t && !q.demo && q.t.plan !== 'base' && (q.t.kind === 'point' || q.t.kind === 'line'),
    get: q => (thin_(q.t) ? inch(thickOf(q.t)) : isEX(q.t) ? allSame(q, wide, ftS) : ftS(q.t.width_ft)),
    raw: q => (thin_(q.t) ? inch(thickOf(q.t)) : isEX(q.t) ? ofTree(q, wide, ftS) : ftS(q.t.width_ft)),
    put: (q, v) => {
      if (thin_(q.t)) return (q.t.thick_in = Math.max(0, inches(v) || 0));
      const n = toFt(v);
      if (isEX(q.t))
        return n ? someT(q).forEach(o => (o.w = Math.max(1, n))) : say("Type how wide it spreads, like 20'.");
      tieN(q.t, () => (q.t.width_ft = n));
    }
  },
  {
    k: 'height',
    h: 'Height',
    n: 1,
    // a deck or a bed has a height once it casts a shadow, each its own
    on: q => !!q.t && !q.demo && q.t.plan !== 'base' && (q.t.kind !== 'area' || its(q).some(o => o.shade || o.h > 0)),
    get: q => {
      if (isEX(q.t)) return allSame(q, tall, ftS);
      if (q.t.kind !== 'area') return ftS(q.t.height_ft);
      const l = its(q).map(shadeH);
      return l.every(h => h === l[0]) ? ftS(l[0]) : 'Mixed';
    },
    raw: q => {
      if (isEX(q.t)) return ofTree(q, tall, ftS);
      return q.t.kind === 'area' ? ofTree(q, shadeH, ftS) : ftS(q.t.height_ft);
    },
    put: (q, v) => {
      if (isEX(q.t)) return toFt(v) ? someT(q).forEach(o => (o.h = toFt(v))) : say("Type how tall it is, like 35'.");
      if (q.t.kind !== 'area') return tieN(q.t, () => (q.t.height_ft = toFt(v)));
      if (toFt(v)) its(q).forEach(o => (o.h = toFt(v)));
    }
  },
  {
    k: 'spacing',
    h: 'Spacing',
    n: 1,
    on: q => !!q.t && !q.demo && ((isPL(q.t) && !isEX(q.t)) || q.t.look === 'fence'),
    get: q => ftS(q.t.spacing_ft),
    put: (q, v) => (q.t.spacing_ft = toFt(v))
  },
  {
    k: 'gap',
    h: 'Mulch gap',
    n: 1,
    np: 1,
    full: 1,
    on: q => isPL(q.t) && !isEX(q.t) && q.t.mulch_ring_ft > 0,
    get: q => (q.t.clear_in ? inch(q.t.clear_in) : ''),
    put: (q, v) => (q.t.clear_in = Math.max(0, inches(v) || 0))
  },
  {
    k: 'tone',
    h: 'Tone',
    np: 1,
    full: 1,
    on: q => !!q.t && !q.demo && toned(q.t) && !hatched(q.t),
    get: q => TONE_NAMES[toneN(q.t)],
    put: (q, v) => {
      const i = TONE_NAMES.findIndex(n => n.toLowerCase() === v.toLowerCase());
      if (i >= 0) q.t.tone = i === usualTone(q.t) ? '' : String(i);
    },
    list: () => TONE_NAMES
  },
  {
    k: 'count',
    h: 'In the bid',
    np: 1,
    full: 1,
    on: q => !!q.t && !q.demo && q.t.look === 'footprint',
    get: q => (counts(q.t) ? 'Yes' : 'No'),
    put: (q, v) => (q.t.count = /^y/i.test(v) ? 'yes' : ''),
    list: () => ['Yes', 'No']
  },
  ...(D.cols || []).map(c => ({
    k: 'c:' + c,
    h: colName(c),
    on: q => !!q.t && !q.demo && !isSk(q.t),
    get: q => q.t[c] || '',
    put: (q, v) => (q.t[c] = v)
  })),
  {
    k: 'detail',
    h: 'Detail',
    on: q => !!q.t && !q.demo && !!refTo(q.t.id),
    get: q => cap1(refTo(q.t.id).replace(/^See /, '')),
    ro: () => true,
    go: q => {
      const f = aboutOf(q.t.id);
      if (f) goPage(byId(f.on));
    }
  }
];
/* which columns print. Every column is in the full table either way */
const PCOL = {
    layers: 'material',
    made: 'material',
    piece: 'material',
    drain: 'material',
    width_ft: 'width',
    spacing_ft: 'spacing',
    notes: 'note'
  },
  pKey = k => PCOL[k] || (/^fin/.test(k) ? 'finish' : k),
  pSet = k => (D.prt || {})[k];
const PRT = k => pSet(pKey(k)) !== 0;

const PRX = (t, r) => {
  const o = [],
    on = k => pSet(k) === 1,
    A = (k, s) => s && o.push([s, 'x:' + k]);
  if (on('width') && t.width_ft && t.kind === 'point') A('width', ftS(t.width_ft) + ' wide');
  if (on('height') && t.height_ft && t.kind !== 'area') A('height', ftS(t.height_ft) + ' high');
  if (on('spacing') && isPL(t) && t.spacing_ft && !r.ids.map(byId).some(x => x && x.k === 'fill'))
    A('spacing', ftS(t.spacing_ft) + ' apart');
  if (!isPL(t)) (D.cols || []).forEach(c => pSet('c:' + c) !== 0 && t[c] && A('c:' + c, colName(c) + ': ' + t[c]));
  if (on('price') && t.unit_cost) A('price', cash(t.unit_cost) + (r.unit === 'EA' ? ' each' : ' per ' + r.unit));
  if (on('total') && r.cost) A('total', usd(r.cost) + ' total');
  return o;
};

const printsC = (c, L) => {
    const p = pSet(c.k);
    if (p !== undefined) return !!p;
    if (/^(price|total|height)$/.test(c.k)) return false;
    if (c.k === 'width') return L.some(q => q.t && q.t.kind === 'line' && q.t.width_ft);
    if (c.k === 'spacing') return L.some(q => q.t && (q.t.look === 'fence' || its(q).some(o => o.k === 'fill')));
    return true;
  },
  boxE = (on, label, f) => {
    const b = E('button', {
      type: 'button',
      className: 'bx' + (on ? ' on' : ''),
      role: 'checkbox',
      ariaChecked: !!on,
      ariaLabel: label,
      title: label
    });
    b.onclick = e => {
      e.stopPropagation();
      f(!on);
    };
    return b;
  },
  headC = (c, L) => {
    const on = printsC(c, L),
      x =
        c.k === 'name'
          ? null
          : c.np
            ? null
            : boxE(on, (on ? 'Prints on the sheet: ' : 'Does not print: ') + c.h, v =>
                commit(() => (D.prt = { ...D.prt, [c.k]: v ? 1 : 0 }))
              );
    return x ? [x, c.h] : [c.h];
  };
/* a cell is typed in where it is. Tab goes along the row */
const saveC = (q, c, v) => {
  const l = isEX(q.t) ? someT(q) : [],
    n = q.ids.length;
  if (!(c.save && c.save(q, v) !== null)) commit(() => c.put(q, v));
  if (l.length && l.length < n && !q.demo) say('Changed ' + l.length + ' of ' + n + ' trees.');
};
function cellEdit(el, q, c, host) {
  if (dragging_ || (c.ro && c.ro(q))) return;
  const v0 = String(c.raw ? c.raw(q) : c.get(q)),
    F_ = host === otE ? fsO() : 11.5;
  if (F_ < 11.5) {
    const r = el.getBoundingClientRect(),
      h = cv.getBoundingClientRect(),
      a = Mw([r.left - h.left, r.top - h.top]),
      b = Mw([
        r.left - h.left + Math.max(6, Math.min(r.width, (String(c.get(q)).length || 1) * F_ * 0.6)),
        r.bottom - h.top
      ]);
    const z_ = editAt(
      [a[0], a[1], b[0], b[1]],
      v0,
      v => {
        saveC(q, c, v.trim());
        OT.sig = '';
        seat();
      },
      {
        name: c.h,
        area: !!c.area,
        list: c.list ? c.list(q) : null,
        now: 1,
        next: d => openCell(host, q.k, id0(q), c.k, d || 1)
      }
    );
    if (ed) {
      ed.focus({ preventScroll: true });
      ed.select();
    }
    return z_;
  }
  dragging_ = true;
  const i = E(c.area ? 'textarea' : 'input', {
      className: 'ci' + (c.n ? ' n' : ''),
      value: v0,
      ariaLabel: c.h,
      spellcheck: false
    }),
    r = el.getBoundingClientRect(),
    h = host.getBoundingClientRect();
  if (c.area) i.rows = 1;
  i.style.left = r.left - h.left + host.scrollLeft + 'px';
  i.style.top = r.top - h.top + host.scrollTop + 'px';
  i.style.minHeight = i.style.height = r.height + 'px';
  i.style.fontSize = F_ + 'px';
  i.style.lineHeight = Math.min(r.height, F_ * 1.5) - 2 + 'px';
  i.style.width = Math.max(r.width, (c.area ? 26 : c.list ? 17 : 0) * F_) + 'px';
  let dl = null;
  if (c.list) {
    dl = E('datalist', { id: 'dc_' + Date.now() });
    c.list(q).forEach(t => dl.append(new Option(t)));
    document.body.append(dl);
    i.setAttribute('list', dl.id);
  }
  const grow = () => {
    if (!c.area) return;
    i.style.lineHeight = F_ * 1.45 + 'px';
    i.style.height = '0';
    i.style.height = Math.max(r.height, i.scrollHeight) + 'px';
  };
  let over_ = false;
  const end = (ok, mv) => {
    if (over_) return;
    over_ = true;
    dragging_ = false;
    const v = i.value.trim(),
      id = id0(q),
      row = q.k;
    i.remove();
    dl && dl.remove();
    el.classList.remove('ed_');
    if (ok && v !== v0.trim()) saveC(q, c, v);
    if (host === tabE) drawTable();
    else {
      OT.sig = '';
      seat();
    }
    if (mv) openCell(host, row, id, c.k, mv);
  };
  i.onblur = () => end(true);
  i.oninput = grow;
  i.onkeydown = k => {
    k.stopPropagation();
    if (k.key === 'Escape') end(false);
    else if (k.key === 'Tab') {
      k.preventDefault();
      end(true, k.shiftKey ? -1 : 1);
    } else if (k.key === 'Enter' && !k.shiftKey) {
      k.preventDefault();
      end(true);
    }
  };
  el.classList.add('ed_');
  host.append(i);
  i.focus({ preventScroll: true });
  i.select();
  grow();
}
// the row follows the thing, whatever it is called now
const id0 = q => (isEX(q.t) && someT(q)[0] ? someT(q)[0].id : q.ids[0]);
function openCell(host, row, id, k, mv) {
  const all = [...host.querySelectorAll('.oc[data-e]')].filter(e => host === otE || e.offsetParent),
    of_ = id === undefined ? [] : all.filter(e => e.dataset.i.split(' ').includes(String(id))),
    L = of_.length ? of_ : all.filter(e => e.dataset.r === row),
    K = host === otE ? OT.C.map(c => c.k) : COLS().map(c => c.k),
    at = K.indexOf(k),
    n = mv
      ? L.filter(e => (K.indexOf(e.dataset.c) - at) * mv > 0).sort(
          (a, b) => (K.indexOf(a.dataset.c) - K.indexOf(b.dataset.c)) * mv
        )[0]
      : L.find(e => e.dataset.c === k);
  if (!n) return;
  if (host === otE) {
    const a = n.getBoundingClientRect(),
      s = stE.getBoundingClientRect(),
      d = a.right > s.right - 14 ? s.right - 14 - a.right : a.left < s.left + 14 ? s.left + 14 - a.left : 0;
    if (d) {
      off = [off[0] + d, off[1]];
      render();
    }
  }
  n.click();
}
const cellE = (q, c, host, miss) => {
  if (!c.on(q)) return E('div', { className: 'oc' + (c.n ? ' n' : '') });
  const v = String(c.get(q) ?? ''),
    ro = c.ro && c.ro(q),
    b = E(ro && !c.go ? 'div' : 'button', {
      className: 'oc' + (c.n ? ' n' : '') + (v ? '' : ' no') + (miss ? ' miss' : ''),
      textContent: v || (ro ? '' : '\u2014'),
      title: v.length > 12 ? v : ''
    });
  if (!ro) {
    b.dataset.e = 1;
    b.onclick = e => {
      e.stopPropagation();
      cellEdit(b, q, c, host);
    };
  } else if (c.go)
    b.onclick = e => {
      e.stopPropagation();
      c.go(q);
    };
  b.dataset.c = c.k;
  b.dataset.r = q.k;
  b.dataset.i = q.ids.join(' ');
  return b;
};
/* beside the sheet, and fixed to it: laid out in inches of paper, so it moves and scales with the page like the rest of the drawing */
const UO = 200,
  otE = E('div', { id: 'ot' }),
  otB = E('div', { id: 'otb' });
otE.append(otB);
stE.append(otE);
let rowsNow_ = [];
let OT = { sig: '', C: [], els: [] },
  RK = '',
  WASK = '',
  HK = '';
const WCOL_ = {
    name: 1.4,
    botanical: 2.05,
    material: 2.05,
    finish: 0.95,
    pattern: 1.15,
    piece: 0.8,
    size: 1.15,
    trunk: 0.8,
    root: 1,
    price: 0.76,
    total: 0.76,
    note: 2.1,
    width: 0.76,
    height: 0.8,
    spacing: 0.88,
    detail: 0.85
  },
  GO = 0.16,
  LO = 0.135,
  fsO = () => S2 * 1.35 * D.scale * Z;
/* which columns a sheet has comes from what the sheet is for, never from what happens to be on it */
const colsOn = p => {
  const f = p.focus || [],
    pl = f.includes('plant'),
    mt = f.some(k => k !== 'plant'),
    all = COLS(),
    no =
      p.when === 'remove'
        ? null
        : p.when === 'before'
          ? ['finish', 'size', 'root', 'price', 'total', 'spacing']
          : !pl
            ? ['botanical', 'size', 'root', 'trunk']
            : !mt
              ? ['material', 'finish', 'piece', 'trunk']
              : ['trunk'];
  return no ? all.filter(c => !c.full && !no.includes(c.k)) : all.filter(c => /^(name|note)$/.test(c.k));
};
const rowAt = (q, b) =>
    q.find(
      x =>
        b[1] + 0.02 * D.scale >= x.y0 - 1e-6 &&
        b[1] + 0.02 * D.scale < x.y1 &&
        b[0] >= x.x0 - 0.25 * D.scale &&
        b[0] < x.x1
    ),
  activeK = () => {
    if (sel.size || lk) {
      const l = picked(),
        o = heldO();
      if (!o || l.some(x => x.type !== o.type)) return '';
      const q = rowFor(o);
      return q ? q.k : '';
    }
    return RK;
  };
/* what is not in the drawing yet, at the foot of the table: one line that opens to all of it, faint, each with its texture. Click one to draw it */
let SPO = false,
  SPF = 1;
const SPIC = new Map(),
  // a wide piece of it, at a scale where its texture reads
  sample_ = t => {
    if (t.kind === 'point' || (t.kind === 'line' && !t.width_ft)) return swatch(t);
    const [w, h] = t.kind === 'line' ? [38, 9] : [38, 18],
      y = t.kind === 'line' ? 5.5 : 1,
      q = [
        [1, y],
        [1 + w, y],
        [1 + w, y + h],
        [1, y + h]
      ],
      out = [{ k: 'poly', R: [q], fill: '#ffffff' }];
    paint(out, [q], t, t.fill === 'tufts' ? 48 : 100, q, { mini: 1 });
    out.push(path(q, 'light', 65, { closed: true }));
    const e = E('span', { className: 'chip' });
    e.innerHTML = `<svg viewBox="0 0 40 20">${svg(out, p => p, 1)}</svg>`;
    return e;
  },
  // skip: what the table already lists as not drawn
  spareBox = (plants, cols, skip = new Set()) => {
    const G = spareOf(plants)
        .map(([h, l]) => [h, l.filter(q => !skip.has(q.t.id))])
        .filter(([, l]) => l.length),
      n = G.reduce((a, [, l]) => a + l.length, 0),
      b = E('button', {
        type: 'button',
        className: 'sph',
        textContent: 'Not in this drawing (' + n + ') ' + (SPO ? '\u2039' : '\u203a'),
        title: SPO ? 'Fold this away' : 'See everything else you can draw',
        ariaExpanded: SPO,
        onclick: () => {
          SPO = !SPO;
          b.blur();
          if (!tabE.hidden) return drawTable();
          // all of it at once, even where there is little room beside the page
          SPO ? SPF < 3 && toDesk() : offPage() && jump(ap);
          over();
        }
      });
    if (!n) return '';
    const one_ = q => {
      const k = JSON.stringify([
        q.t.name,
        q.t.kind,
        q.t.look,
        q.t.fill,
        q.t.tone,
        q.t.width_ft,
        q.t.made,
        q.t.layers
      ]);
      if (!SPIC.has(k)) SPIC.set(k, sample_(q.t));
      return E(
        'button',
        {
          type: 'button',
          className: 'spi',
          title: 'Draw ' + lowF(q.name),
          onclick: () => {
            SPO = false;
            hideTable();
            q.have ? drawT(q.t) : newThing(q.name);
          }
        },
        SPIC.get(k).cloneNode(true),
        E('span', { textContent: q.name })
      );
    };
    const g = E(
      'div',
      { className: 'spg' },
      ...G.map(([h, l]) => E('div', {}, E('b', { textContent: h }), ...l.map(one_)))
    );
    if (cols) g.style.columnCount = cols;
    return E('div', { className: 'sp' }, b, ...(SPO ? [g] : []));
  };
const missOf = q =>
  cks()
    .filter(c => c.ts.includes(q.id) && / has no (botanical|planting size|root type)/.test(c.t))
    .map(c => c.t)
    .join(' ');
function otable(r, pb) {
  const p = page();
  if (ds || phone() || REFV || !$('#home').hidden || p.kind !== 'plan' || !sideOf(p)) {
    otE.hidden = true;
    return '';
  }
  const L = rowsOut().filter(q => q.t),
    A = D.scale,
    flush = !underOf(p) && !(L[0] && L[0].N),
    R = flush ? L : L.slice().sort((a, b) => a.c - b.c || a.y0 - b.y0),
    A_ = activeK(),
    MS = R.map(missOf),
    top = MG + 0.2;
  MB = p.when !== 'after' || p.focus.includes('plant');
  const C = colsOn(p),
    Y = R.map((q, j) => (flush ? (q.y0 - p.y) / A : top + 0.05 + j * 0.215)),
    H = R.map((q, j) => (flush ? (q.y1 - q.y0) / A : 0.215)),
    // everything that was there before, in one go
    // as many columns of them as there is room to see
    plants_ = p.focus.includes('plant') && !p.focus.some(k => k !== 'plant'),
    fits_ = Math.max(1, Math.min(6, Math.floor(((r.width - pb[2]) / (A * Z) - 0.6) / 2.1))),
    old_ = p.when === 'after' && inPar(scope(p), () => real(1)).some(o => !o.in && o.type !== undefined),
    sig = JSON.stringify([
      p.id,
      C.map(c => [c.k, printsC(c, R), ...R.map(q => (c.on(q) ? c.get(q) : 0))]),
      MS,
      Y,
      H,
      R.map(q => q.k),
      D.eye,
      D.lock,
      old_,
      p.when !== 'remove' && [
        SPO,
        SPO && fits_,
        spareOf(plants_).map(([g, l]) => l.map(q => q.name + q.t.fill + q.t.tone))
      ],
      !!COARSE
    ]);
  SPF = fits_;
  rowsNow_ = R.map(q => q.k);
  if (sig !== OT.sig && !dragging_) {
    OT.sig = sig;
    OT.C = C;
    let x = 0;
    const X = C.map((c, i) => {
      if (i && C[i - 1].n && !c.n) x += 0.14;
      const a = x;
      x += WCOL_[c.k] || 1.2;
      return a;
    });
    OT.w = x;
    const put = (e, i, y, n) => {
      const s = E('span', { className: 'cl' });
      if (!e.querySelector('select') && !e.closest('.hh')) {
        s.textContent = e.textContent;
        s.style.setProperty('--n', n);
        e.replaceChildren(s);
      }
      e.style.left = X[i] * UO + 'px';
      e.style.width = ((WCOL_[C[i].k] || 1.2) - GO) * UO + 'px';
      return e;
    };
    const hd = E(
      'div',
      { className: 'or oh', style: `top:${(top - 0.17) * UO}px` },
      ...(R.length ? C : []).map((c, i) =>
        put(E('div', { className: 'oc hh' + (c.n ? ' n' : '') }, ...headC(c, R)), i)
      )
    );
    OT.els = R.map((q, j) => {
      const n = Math.max(1, Math.floor((H[j] - 0.03) / LO)),
        e = E(
          'div',
          { className: 'or', style: `top:${(flush ? (q.by - p.y) / A - 0.104 : Y[j] + 0.04) * UO}px` },
          ...C.map((c, i) =>
            put(
              cellE(
                q,
                c,
                otE,
                c.need &&
                  !c.get(q) &&
                  MS[j].includes(
                    { botanical: 'botanical', size: 'planting size', root: 'root type' }[c.k] || '\u0000'
                  )
              ),
              i,
              j,
              n
            )
          )
        );
      e.onpointerenter = () => {
        if (HK !== q.k) {
          HK = q.k;
          over();
        }
      };
      e.onpointerleave = () => {
        if (HK === q.k) {
          HK = '';
          over();
        }
      };
      e.onclick = () => pickRow(q);
      const keys = rowKeys(q);
      if (keys.some(k => (D.eye || []).includes(k))) e.classList.add('dim');
      e.append(eyeBtns(keys, c0(q)));
      return e;
    });
    const last = R.length ? Y[R.length - 1] + H[R.length - 1] : top;
    otB.replaceChildren(
      hd,
      ...OT.els,
      ...(old_
        ? [
            E(
              'div',
              { className: 'or ox', style: `top:${(last + 0.14) * UO}px` },
              E('div', { className: 'oc', textContent: 'Everything existing' }),
              eyeBtns(['*'], 'Everything existing')
            )
          ]
        : [])
    );
    if (p.when !== 'remove') {
      const e = spareBox(plants_, fits_);
      if (e) {
        e.style.top = (last + (old_ ? 0.4 : 0.14)) * UO + 'px';
        e.style.width = fits_ * 2.1 * UO + 'px';
        otB.append(e);
      }
    }
  }
  MB = true;
  const k = A * Z,
    x0 = pb[2] + 0.56 * k,
    Xr = x0 + (OT.w - GO) * k;
  otE.hidden = false;
  otB.style.transform = `translate(${x0}px,${pb[1]}px) scale(${k / UO})`;
  let s = '';
  const ln = (y, o) =>
    `<path d="M${r1(x0 - 0.06 * k)} ${r1(y)}H${r1(Xr)}" stroke="#161616" stroke-opacity="${o}" shape-rendering="crispEdges"/>`;
  R.forEach((q, j) => {
    const y = pb[1] + Y[j] * k,
      h = H[j] * k,
      on = q.k === A_,
      hv = q.k === HK || (hov && q.ids.includes(hov));
    if (on || hv) {
      const f = `fill="${on ? RED : '#161616'}" fill-opacity="${on ? 0.1 : 0.045}"`,
        a = Sw([q.x0, q.y0]),
        b = Sw([q.x1, q.y1]);
      s += flush
        ? `<rect x="${a[0]}" y="${y}" width="${Xr - a[0]}" height="${h}" ${f}/>`
        : `<rect x="${a[0]}" y="${a[1]}" width="${b[0] - a[0]}" height="${b[1] - a[1]}" ${f}/><rect x="${x0 - 0.06 * k}" y="${y}" width="${Xr - x0 + 0.06 * k}" height="${h}" ${f}/>`;
    }
    s += ln(y + h, 0.16);
  });
  return s + ln(pb[1] + (top + 0.005) * k, 0.75);
}
const c0 = q => String(q.t.name),
  // what the eye and the lock of a row act on
  rowKeys = q => {
    const l = [...new Set(its(q).map(eyeKey))];
    return l.length ? l : [q.id];
  };
const pickRow = q => {
  lk = null;
  const h = new Set(here().map(o => o.id));
  sel = new Set(q.ids.filter(i => h.has(i) && !held_(byId(i))));
  RK = sel.size ? '' : q.k;
  over();
  panel();
};
/* the wheel and the pan button work over the table as they do over the drawing */
const thru = (w, no) => {
  w.addEventListener(
    'wheel',
    e => {
      if (no && no()) return;
      e.preventDefault();
      const a = document.activeElement;
      if (a && a.matches('.ci')) a.blur();
      cv.dispatchEvent(new WheelEvent('wheel', e));
    },
    { passive: false }
  );
  w.addEventListener(
    'pointerdown',
    e => {
      if (e.button && !(no && no())) {
        e.preventDefault();
        cv.dispatchEvent(new PointerEvent('pointerdown', e));
      }
    },
    true
  );
  w.addEventListener('contextmenu', e => e.preventDefault());
};
thru(otE);
cv.addEventListener(
  'wheel',
  () => {
    const a = document.activeElement;
    if (a && a.matches('.ci')) a.blur();
  },
  { capture: true, passive: true }
);
/* double-click beside the page to read the table, and again to see the page */
const inDesk = e => !otE.hidden && e.clientX - cv.getBoundingClientRect().left > pageBox()[2];
cv.addEventListener(
  'dblclick',
  e => {
    if (T.k !== 'select' || sel.size || lk || ds || !inDesk(e)) return;
    e.stopImmediatePropagation();
    offPage() ? jump(ap) : toDesk();
  },
  true
);
// the table filling the window, with a sliver of the page at the left
function toDesk() {
  const r = stE.getBoundingClientRect(),
    z0 = Z,
    o0 = [...off],
    b = sBox(page());
  Z = Math.min((r.width - 24) / (OT.w + 0.71), 15 / (S2 * 1.35)) / D.scale;
  off = [12 - (b[2] - 0.12 * D.scale) * Z, BAR + 12 - b[1] * Z];
  render();
  fly(z0, o0);
}
// the page is out of sight, or nearly
function offPage() {
  if (REFV || ds || phone() || !$('#home').hidden) return false;
  const b = pageBox(),
    r = stE.getBoundingClientRect(),
    w = Math.min(b[2], r.width) - Math.max(b[0], 0),
    h = Math.min(b[3], r.height) - Math.max(b[1], BAR);
  return w < r.width * 0.12 || h < r.height * 0.12;
}
/* from a thing to its row, and back again. col: a cell to open there */
let ROWAT = null;
function toRow(col) {
  if (ROWAT && !col && (ROWAT.ids || offPage())) return offRow();
  ROWAT = null;
  const o = heldO();
  if (!o || o.type === undefined || isF(o) || isG(o) || ds) return o ? say('Not in the table.') : showTable();
  const q = !phone() && rowFor(o),
    ids = picked()
      .filter(x => x.type === o.type)
      .map(x => x.id);
  if (!q || otE.hidden) {
    TROW = new Set(ids.length ? ids : [o.id]);
    ROWAT = { ids: [...TROW] };
    showTable();
    const c = [...tabE.querySelectorAll('.oc[data-i]')].find(e => e.dataset.i.split(' ').includes(String(o.id)));
    if (!c) {
      ROWAT = null;
      return say(ty(o.type).name + ' is not in the table.');
    }
    c.closest('tr').classList.add('at_');
    c.closest('tr').scrollIntoView({ block: 'center' });
    if (col) openCell(tabE, '', o.id, col);
    else say('Shift+T goes back.');
    return;
  }
  if (col) return openCell(otE, q.k, o.id, col);
  ROWAT = { Z, off: [...off], ap };
  toDesk();
  const e = OT.els[rowsNow_.indexOf(q.k)],
    a = e && e.getBoundingClientRect(),
    r = stE.getBoundingClientRect();
  if (a && (a.bottom > r.bottom - 30 || a.top < r.top + BAR + 20)) {
    off = [off[0], off[1] + r.top + r.height / 2 - a.top];
    render();
  }
  say('Enter to type in it. Shift+T goes back.');
}
function offRow() {
  const w = ROWAT;
  ROWAT = null;
  if (w.ids) {
    hideTable();
    sel = new Set(w.ids.filter(byId));
    TROW = new Set();
    over();
    return panel();
  }
  if (w.ap !== ap) return;
  const z0 = Z,
    o0 = [...off];
  Z = w.Z;
  off = w.off;
  render();
  fly(z0, o0);
}
// a wide sheet leaves little room for the table, so one button goes to the rest of it and the same one comes back
const moreE = E('button', { id: 'more_', type: 'button' });
moreE.onclick = () => {
  moreE.blur();
  offPage() ? jump(ap) : toDesk();
};
stE.append(moreE);
function seatMore(r, pb) {
  const away = offPage(),
    cut = !otE.hidden && OT.els.length && pb[2] + (OT.w + 0.56) * D.scale * Z > r.width + 40;
  moreE.hidden = !(away || (cut && T.k === 'select' && pb[2] < r.width - 60));
  moreE.textContent = away ? '\u2039 Back to the page' : 'More \u203a';
  moreE.className = away ? 'back' : '';
}
addEventListener(
  'keydown',
  e => {
    if (e.key === 'Escape' && RK) {
      RK = '';
      panel();
    }
  },
  true
);

cv.addEventListener(
  'pointerdown',
  () => {
    WASK = activeK();
    RK = '';
  },
  true
);
