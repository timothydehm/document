// The columns of both tables: which fact each one is, what may be typed in it, and whether it prints
const isPL = t => !!t && PLANTS.includes(t.look),
  isEX = t => !!t && isET({ type: t.id }),
  toFt = v => {
    const n = parseLen(v);
    return n > 0 ? r2(n / 12) : 0;
  },
  ftS = v => (v ? fmt(v * 12) : ''),
  cash = n => '$' + (n % 1 ? (+n).toFixed(2) : (+n).toLocaleString()),
  its = q => q.ids.map(byId).filter(Boolean);
// whether what is listed has plants, so a meadow's mix goes in their column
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
    on: () => true,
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
