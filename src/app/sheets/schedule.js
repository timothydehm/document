// The schedule beside or below a plan
const COL = {
    id: ['Plant key', 7],
    botanical: ['Botanical name / cultivar', 27],
    name: ['Common name', 18],
    size: ['Size at planting', 18],
    root: ['Root type', 14],
    spacing_ft: ['Spacing', 9],
    width_ft: ['Mature width', 9],
    height_ft: ['Mature height', 9],
    qty: ['Quantity', 9],
    notes: ['Notes', 22]
  },
  cap1 = s => s[0].toUpperCase() + s.slice(1);
const colName = k => (COL[k] ? COL[k][0] : cap1(k)),
  schedCols = () => [
    'id',
    'botanical',
    'name',
    'size',
    'root',
    ...(D.cols || []).filter(k => D.types.some(t => PLANTS.includes(t.look) && t[k])),
    'qty',
    'notes'
  ];
const tagsOn = s => s.kind === 'plan' && s.when === 'after' && s.focus.includes('plant') && s.tags !== false;
const plantRows = () =>
    bid()
      .filter(r => r.set === 'plant' || (r.key.startsWith('g:') && ty(r.key.slice(2)).look === 'meadow'))
      .sort((a, b) => (a.set !== 'plant') - (b.set !== 'plant')),
  cell = (r, k) => {
    const t = ty(r.key.slice(2));
    if (k === 'id') return r.n;
    if (k === 'qty') return rq(r.q, r.unit) + (r.unit === 'EA' ? '' : ' ' + r.unit);
    if (['spacing_ft', 'width_ft', 'height_ft'].includes(k)) return r.code && t[k] ? t[k] + "'" : '';
    return String(t[k] || '');
  };
/* the column: what has a place gets a tag on the drawing, and everything there is to say about it goes in the column */
// A tag is a word or two from the name. If two materials would share one, the part that tells them apart is added.
const TAGSTOP = new Set(
    'a,an,the,of,and,or,to,in,on,at,for,by,with,per,see,all,any,new,existing,approx,approximate,location,typical'.split(
      ','
    )
  ),
  TAGWEAK = new Set('area,zone,plan,item,feature,surface,piece,unit,type,section,space'.split(','));
function tagWords(name) {
  const [m, ...r] = String(name).split(/\s*[,(]\s*|\s+-\s+/),
    w = m.toLowerCase().split(/\s+/).filter(Boolean),
    num = w.filter(x => /^\d/.test(x) && !/^\d+x/.test(x)),
    t = w.filter(x => !/^\d/.test(x) && !TAGSTOP.has(x));
  let head = t.pop() || w[w.length - 1] || 'item',
    adj = t.reverse();
  if (TAGWEAK.has(head) && adj.length) head = adj.shift();
  const join = (a, b) => a + ' ' + b;
  return {
    head,
    one: adj[0] && (adj[0] + ' ' + head).length <= 11 && !TAGWEAK.has(adj[0]) ? join(adj[0], head) : head,
    parts: [
      ...r
        .flatMap(x => x.split(/\s+/))
        .filter(x => !TAGSTOP.has(x.toLowerCase()))
        .slice(0, 1),
      ...num.slice(0, 1),
      ...adj
    ].map(x => join(x.toLowerCase(), head))
  };
}
const tagMap = () =>
  cached('tagMap', () => {
    const M = new Map(),
      T_ = D.types.filter(t => !PLANTS.includes(t.look) && t.plan !== 'detail'),
      use = T_.filter(t => usedT().has(t.id)),
      rest = T_.filter(t => !usedT().has(t.id)),
      had = new Set();
    use.concat(rest).forEach(t => {
      if (t.tag) {
        M.set(t.id, t.tag.toUpperCase());
        had.add(t.tag.toUpperCase());
      }
    });
    [use, rest].forEach(l => {
      const L = l.filter(t => !t.tag).map(t => ({ t, w: tagWords(t.name) }));
      L.forEach(q => {
        const same = L.filter(o => o !== q && o.w.head === q.w.head);
        let k = q.w.one;
        if (same.length) {
          const c = q.w.parts.find(p => !same.some(o => o.w.parts.includes(p)));
          k = c || q.w.head;
        }
        q.k = k.toUpperCase();
      });
      L.forEach(q => {
        let k = q.k,
          n = 2;
        if (had.has(k))
          k = [...q.w.parts.map(p => p.toUpperCase()), q.t.name.toUpperCase()].find(p => !had.has(p)) || k;
        const b = k;
        while (had.has(k)) k = b + ' ' + n++;
        had.add(k);
        M.set(q.t.id, k);
      });
    });
    return M;
  });
/* a plant is tagged with two letters of its genus and two of its species, COFL for Cornus florida, or four letters of its common name until
   it has a botanical one. When two would get the same tag, a cultivar adds its initials and anything else a number */
const plantCode = n => {
    const w = lettersOf(n).filter(x => !/^(X|SP|SPP|VAR|SSP|SUBSP)$/.test(x)),
      [a = 'PLANT', b] = w;
    return b ? a.slice(0, 2) + b.slice(0, 2) : a.slice(0, 4);
  },
  cultivarOf = n => {
    const m = /['‘"“]([^'’"”]+)['’"”]/.exec(String(n || ''));
    return m
      ? m[1]
          .split(/\s+/)
          .map(x => x[0])
          .join('')
          .toUpperCase()
      : '';
  },
  plantCodes = () =>
    cached('plantCodes', () => {
      const M = new Map(),
        l = D.types.filter(t => PLANTS.includes(t.look)),
        had = new Set();
      l.filter(t => t.tag || isET({ type: t.id })).forEach(t => {
        const k = (t.tag || t.id).toUpperCase();
        M.set(t.id, k);
        had.add(k);
      });
      // the ones in the drawing choose first
      [1, 0].forEach(used =>
        l
          .filter(t => !M.has(t.id) && +usedT().has(t.id) === used)
          .forEach(t => {
            const n = t.botanical || t.name,
              b = plantCode(n);
            let k = had.has(b) ? b + cultivarOf(n) : b;
            for (let i = 2; had.has(k); i++) k = b + i;
            had.add(k);
            M.set(t.id, k);
          })
      );
      return M;
    });
const tg = id =>
    inPar(null, () => (PLANTS.includes(ty(id).look) ? plantCodes() : tagMap())).get(id) ||
    String(ty(id).name).toUpperCase(),
  rowTag = k => {
    if (k === 'dig') return 'DIG';
    if (k.startsWith('f:')) return fName(fSplit(k)[1]).toUpperCase();
    if (k.startsWith('gr:')) return k.slice(3).toUpperCase();
    const [a, id] = [k.slice(0, k.indexOf(':')), k.slice(k.indexOf(':') + 1)];
    if (a === 'g') return tg(id);
    // what comes out is called what it is called on the plan
    return (a === 'mv' ? 'MOVE ' : 'REMOVE ') + ty(id).name.toUpperCase();
  },
  sayTag = (o, k) => (k ? rowTag(k) : tg(o.type)) + ' ' + (o.ks || '').toUpperCase();
function setTag(t, v) {
  v = v.trim().toUpperCase().slice(0, 16);
  if (v && D.types.some(x => x !== t && usedT().has(x.id) && tg(x.id) === v)) {
    panel();
    return say('Tag in use: ' + v + '.');
  }
  commit(() => {
    if (v) t.tag = v;
    else delete t.tag;
  });
  say(tg(t.id) + ' everywhere ' + t.name.toLowerCase() + ' shows.');
}
// a long note on the drawing becomes a tag, and its words go in the column
const sideOf = s => !!s && s.kind === 'plan' && !!s.side,
  longText = o => o.k === 'text' && !o.only && (!!o.cloud || String(o.str).length > 24);
const noteTag = o => {
  if (o.tag) return o.tag.toUpperCase();
  const w = String(o.str || o.note || 'note')
    .toLowerCase()
    .replace(/[^a-z0-9'" -]/g, ' ')
    .split(/\s+/)
    .filter(x => x && !TAGSTOP.has(x));
  return (w[0] || 'note').toUpperCase();
};
const spotNotes = s =>
  cached('sn' + s.id, () => {
    const had = new Set(),
      out = [],
      add = (o, k, name, lines, ids) => {
        const b = k;
        let n = 2;
        while (had.has(k)) k = b + ' ' + n++;
        had.add(k);
        out.push({ o, tag: k, name, lines, ids });
      },
      P = scope(s);
    inPar(P, () => {
      const keys = new Set(D.types.filter(t => usedT().has(t.id)).map(t => tg(t.id)));
      keys.forEach(k => had.add(k));
      const loose = {};
      if (s.when === 'after')
        real(1)
          .filter(
            o =>
              o.in &&
              o.type !== undefined &&
              !isG(o) &&
              !isPlant(o) &&
              s.focus.includes(ty(o.type).plan) &&
              !hidden(o) &&
              o.note !== '-' &&
              (o.from || !bid().some(r => r.key === 'g:' + o.type)) &&
              sees(s, 'o:' + (ty(o.type).look === 'footprint' ? o.type : 'bench'), [o.id]) > 0
          )
          .forEach(o => {
            const k = o.type + (o.from ? '|m' : '');
            (loose[k] = loose[k] || []).push(o);
          });
      Object.values(loose).forEach(l => {
        const id = l[0].type,
          m = l[0].from,
          k = (bid().some(r => r.key === 'g:' + id) ? 'MOVED ' : '') + tg(id);
        had.delete(k);
        add(
          l[0],
          k,
          (m ? 'Relocated ' : '') + (m ? ty(id).name.toLowerCase() : ty(id).name),
          [
            ...new Set(
              [
                ...l
                  .map(o => (o.note || '').replace(/ \/ /g, ' '))
                  .filter(x => x && x.toLowerCase() !== ty(id).name.toLowerCase()),
                ty(id).notes || '',
                refTo(id)
              ].filter(Boolean)
            )
          ],
          l.map(o => o.id)
        );
      });
      items()
        .filter(o => longText(o) && (o.set === s.id || o.set === 'all') && !hidden(o))
        .forEach(o => add(o, noteTag(o), '', [o.str]));
    });
    return out;
  });
let CX = null;
const asTag = o => {
  const s = CX || page();
  if (!longText(o) || !sideOf(s)) return o;
  const q = spotNotes(s).find(x => x.o === o || x.o.id === o.id);
  return { ...o, str: q ? q.tag : noteTag(o), cloud: 0, size: 'Note' };
};
// 2 when all of a row is on this sheet, 1 when some of it is, 0 when none is
let FORCE = null;
const cutPoly = s => {
    if (FORCE && FORCE.id === s.id) return FORCE.poly;
    return cached('cp' + s.id, () => {
      if (s.kind !== 'plan' || s.when !== 'after') return null;
      return inPar(scope(s), () =>
        on_(s, () => {
          const l = layOf(s),
            t = rad(l.turn),
            c = V.rot(l.c, t),
            w0 = win(s, 1),
            b = siteB(p => V.rot(p, t)),
            hx = ((w0[2] - w0[0]) / 2) * l.scale,
            hy = ((w0[3] - w0[1]) / 2) * l.scale,
            e = 0.1 * l.scale;
          if (b[0] >= c[0] - hx - e && b[2] <= c[0] + hx + e && b[1] >= c[1] - hy - e && b[3] <= c[1] + hy + e)
            return null;
          const keep = memo,
            poly = () => {
              const w = win(s),
                x = ((w[2] - w[0]) / 2) * l.scale,
                y = ((w[3] - w[1]) / 2) * l.scale;
              return toC(
                [
                  [c[0] - x, c[1] - y],
                  [c[0] + x, c[1] - y],
                  [c[0] + x, c[1] + y],
                  [c[0] - x, c[1] + y]
                ].map(p => V.rot(p, -t))
              );
            };
          try {
            for (let i = 0; i < 2; i++) {
              FORCE = { id: s.id, poly: FORCE && FORCE.id === s.id ? FORCE.poly : null };
              memo = new Map([...keep].filter(([k]) => !/^(cr|cg|sn|ir|in)/.test(k)));
              FORCE.poly = poly();
            }
            return FORCE.poly;
          } finally {
            FORCE = null;
            memo = keep;
          }
        })
      );
    });
  },
  sees = (s, key, ids) => {
    const poly = cutPoly(s);
    if (!poly) return 2;
    const id = key.startsWith('f:') ? fSplit(key)[0] : key.slice(2),
      t = ty(id),
      frame = [poly];
    if (t.kind === 'area' && t.look !== 'footprint') {
      const ps = resolve(1)
        .filter(x => x.type === id)
        .flatMap(x => x.ps);
      if (!ps.length) return 2;
      const a = sf(op('ctIntersection', ps, frame)),
        b = sf(ps);
      return a < 0.5 ? 0 : a > b * 0.99 ? 2 : 1;
    }
    const P_ = ids
      .map(byId)
      .filter(Boolean)
      .flatMap(o =>
        o.k === 'fill'
          ? spots(o)
          : o.pts
            ? (l =>
                l.flatMap((p, i) =>
                  i
                    ? [0.25, 0.5, 0.75, 1].map(k => [
                        l[i - 1][0] + (p[0] - l[i - 1][0]) * k,
                        l[i - 1][1] + (p[1] - l[i - 1][1]) * k
                      ])
                    : [p]
                ))(flat(o.pts, closed(o)))
            : [[o.x, o.y]]
      )
      .filter(p => !isNaN(p[0]));
    if (!P_.length) return 2;
    const n = P_.filter(p => inRings(p, frame)).length;
    return !n ? 0 : n === P_.length ? 2 : 1;
  };
// every row says the same things in the same order: name and quantity, then one fact to a line
function colRows(s) {
  return cached('cr' + s.id, () =>
    inPar(scope(s), () => {
      const sec = [],
        say_ = r =>
          spoken(r)
            .filter(o => o.k !== 'point' || onPaper(s, o))
            .map(o => ({ tag: sayTag(o, r.key), name: '', q: '', lines: [o.say], hit: { k: 'say', id: o.id } })),
        low = x => String(x).toLowerCase().replace(/[.,]/g, '').trim(),
        qt = r => rq(r.q, r.unit) + (r.unit === 'EA' ? '' : ' ' + r.unit);
      if (s.when === 'before') {
        const l = tally(0)
          .filter(r => r.plan !== 'base')
          .flatMap(r =>
            r.ids.some(i => isET(byId(i)))
              ? treeSum(r.ids).map(([n, k]) => {
                  const o = r.ids.map(byId).find(o => isET(o) && trN(o) === n);
                  return {
                    tag: n.toUpperCase(),
                    name: cap1(o.sp || 'Tree'),
                    q: rq(k, 'EA'),
                    ...(P_ => ({ lines: P_.map(p => p[0]), lk: P_.map(p => p[1]) }))(
                      [
                        [(PRT('botanical') && o.bot) || '', 'botanical'],
                        [o.trunk ? inch(o.trunk) + ' trunk' : 'Trunk not measured', 'trunk']
                      ].filter(p => p[0])
                    ),
                    hit: { k: 'type', id: r.id }
                  };
                })
              : [
                  {
                    tag: PLANTS.includes(ty(r.id).look) ? tagWords(r.name).one.toUpperCase() : tg(r.id),
                    name: r.name,
                    q: qt(r),
                    ...(P_ => ({ lines: P_.map(p => p[0]), lk: P_.map(p => p[1]) }))(
                      [
                        [
                          (PLANTS.includes(ty(r.id).look) && PRT('botanical') && ty(r.id).botanical) || '',
                          'botanical'
                        ],
                        [(PRT('note') && ty(r.id).notes) || '', 'note']
                      ].filter(p => p[0])
                    ),
                    hit: { k: 'type', id: r.id }
                  }
                ]
          );
        if (l.length) sec.push({ h: 'Existing', rows: l });
      } else {
        const L = bid().filter(
            r =>
              (s.when === 'remove' ? r.set === 'demo' : r.set === 'demo' ? remOn(s) : inFocus(s, r)) &&
              (r.set === 'demo' || r.set === 'grade' || sees(s, r.key, r.ids) > 0)
          ),
          pl = L.filter(
            r =>
              r.key.startsWith('g:') &&
              (isPl(r) || r.sec === 'Plants' || ['meadow', 'lawn'].includes(ty(r.key.slice(2)).look))
          ),
          mt = L.filter(r => !pl.includes(r));
        const G_ = new Map();
        mt.filter(r => !r.key.startsWith('f:')).forEach(r => {
          const t = r.key.startsWith('g:') ? ty(r.key.slice(2)) : null,
            FA = t ? factsOf(t, r) : [],
            FL = FA.filter(f => f.text && !f.hid && !f.sub && !f.off),
            desc = !t && r.desc && !low(r.name).includes(low(r.desc)) ? r.desc : '',
            nt = rowNote(r),
            has = [low(r.name), low(desc), low(nt), ...FL.map(f => low(f.text))],
            more = t
              ? [
                  ...new Set(
                    r.ids
                      .map(byId)
                      .filter(o => o && o.note && o.note !== '-')
                      .flatMap(o => o.note.split(' / '))
                      .map(x => x.replace(/\s*\(\d+\)$/, ''))
                  )
                ].filter(x => !has.some(h => h.includes(low(x))) && !low(x).includes(low(t.name)))
              : [];
          const kit = FA.filter(f => f.sub && !f.off && PRT('fin')).map(f => ({
              sub: 1,
              tag: '',
              name: f.text,
              fk: f.k,
              q: f.q.toLocaleString(),
              lines: [f.band ? bandSay(f.band) : '', f.key ? rowNote({ key: f.key }) : ''].filter(Boolean),
              hit: f.key ? { k: 'row', id: f.key, tid: t.id } : { k: 'type', id: t.id }
            })),
            PR = t
              ? [
                  ...FL.filter(f => PRT(f.k)).map(f => [f.text, f.set ? f.k : '']),
                  ...PRX(t, r),
                  ...more.map(x => [x, '']),
                  ...(refTo(t.id) && PRT('detail') ? [[refTo(t.id), '']] : [])
                ]
              : [desc, nt && !low(r.name).includes(low(nt)) ? nt : ''].filter(Boolean).map(x => [x, '']);
          const res = [
            {
              tag: r.key === 'dig' ? '' : rowTag(r.key),
              name: r.name,
              q: qt(r) + (t && sees(s, r.key, r.ids) === 1 ? ' total' : ''),
              lines: PR.map(p => p[0]),
              lk: PR.map(p => p[1]),
              hit: t ? { k: 'type', id: t.id } : { k: 'row', id: r.key }
            },
            ...kit,
            ...say_(r)
          ];
          if (!G_.has(r.sec)) G_.set(r.sec, []);
          G_.get(r.sec).push(...res);
        });
        if (showG(s)) {
          if (!G_.has('Grading')) G_.set('Grading', []);
          G_.get('Grading').push({
            tag: '',
            name: 'Contours, dashed is existing',
            q: ivT(layOf(s).scale),
            lines: []
          });
        }
        [...G_]
          .sort(([a], [b]) => secRank(a) - secRank(b))
          .forEach(([m, l]) => {
            const own = !['Demolition', 'Grading'].includes(m),
              hit = own ? { k: 'row', id: 'm:' + m } : null,
              v = own && (D.kn || {})['m:' + m];
            sec.push({ h: m, hit, rows: [...(v ? [{ text: v, hit }] : []), ...l] });
          });
        if (pl.length) {
          const F_ = [
            ['botanical', x => x],
            ['size', x => x],
            ['root', x => x],
            ...D.cols.map(k => [k, x => colName(k) + ': ' + x])
          ].filter(([k]) => pl.some(r => ty(r.key.slice(2))[k]));
          const T_ = pl
              .map(r => {
                const t = ty(r.key.slice(2)),
                  fill = r.ids.map(byId).find(o => o && o.k === 'fill');
                return [
                  {
                    tag: tg(t.id),
                    name: t.name,
                    q: qt(r) + (sees(s, r.key, r.ids) === 1 ? ' total' : ''),
                    ...(P_ => ({ lines: P_.map(p => p[0]), lk: P_.map(p => p[1]) }))(
                      [
                        ...F_.map(([k, f]) => [
                          t[k] && PRT(D.cols.includes(k) ? 'c:' + k : k) ? f(t[k]) : '',
                          D.cols.includes(k) ? 'c:' + k : k
                        ]),
                        [
                          fill && r.code && t.spacing_ft && PRT('spacing_ft') ? t.spacing_ft + "' apart" : '',
                          'spacing_ft'
                        ],
                        ...PRX(t, r),
                        [(PRT('note') && t.notes) || '', 'note']
                      ].filter(p => p[0])
                    ),
                    hit: { k: 'type', id: t.id }
                  },
                  ...say_(r)
                ];
              })
              .flat(),
            tr = refTo('*tree');
          if (tr && pl.some(r => ['tree', 'evergreen'].includes(ty(r.key.slice(2)).look)))
            T_.push({ tag: '', name: 'Planting detail', q: tr.replace('See ', ''), lines: [] });
          sec.push({ h: 'Plants', rows: T_ });
        }
      }
      const n = spotNotes(s).map(x => ({
          tag: x.tag,
          name: x.name,
          q: x.o.k !== 'text' && !x.o.from ? 'Not in bid' : '',
          lines: x.lines,
          hit: { k: x.o.k === 'text' ? 'text' : 'loose', id: x.o.id, ids: x.ids }
        })),
        g = String(s.notes || '')
          .split('\n')
          .map(x => x.trim())
          .filter(Boolean)
          .map(x => ({ text: x, hit: { k: 'notes', id: s.id } }));
      if (n.length || g.length) sec.push({ h: 'Notes', rows: [...n, ...g] });
      sec.forEach(x =>
        x.rows.forEach(r => {
          if (r.tag && r.name && !r.sub && sameF(r.tag, r.name)) r.name = '';
        })
      );
      sec.forEach(x => {
        if (x.h === 'Notes') x.rows = x.rows.filter(r => r.text || r.name || r.q || (r.lines || []).length);
      });
      return sec.filter(x => x.rows.length);
    })
  );
}
const isPl = r => r.set === 'plant',
  underOf = s =>
    s.side === 'under' ||
    (s.side !== 'beside' &&
      cached('uo' + s.id, () =>
        on_(s, () => {
          const l = layOf(s),
            [W, H] = paperOf(s),
            g = GR(),
            b = inPar(l.par ?? null, () => siteB(p => V.rot(p, rad(l.turn)))),
            w = b[2] - b[0],
            h = b[3] - b[1];
          if (!l.auto && (w / l.scale > W || h / l.scale > H)) return W < H;
          const a = Math.max(w / (W - 0.9 - (g.n >= 10 ? 5 : 4) * g.h), h / (H - 1.7)),
            u = Math.max(w / (W - 0.9), h / (H - 1.7 - (W < H ? 2.6 : 2.1)));
          return u < a * (W < H ? 1.03 : 0.97);
        })
      )),
  COLK = s => {
    const g = GR();
    return underOf(s) ? (g.n * g.c) / Math.max(1, Math.round(g.n / 3)) : (g.n >= 10 ? 5 : 4) * g.h;
  };
// where each row lands: down the column, and into another one when the first is full
const flowCol = (s, Y0, B_) => {
  const W = COLK(s) - 0.3,
    S = colRows(s),
    tags = S.flatMap(x => x.rows)
      .map(r => r.tag)
      .filter(Boolean),
    cap = W * 0.36,
    ind = r2(Math.min(cap, Math.max(0.3, ...tags.map(t => lw_(t, S2)).filter(w => w <= cap - 0.12)) + 0.14)),
    nq = (w, z) => Math.max(6, Math.floor(w / CH / z)),
    out = [];
  let y = Y0,
    c = 0;
  const head = (h, x) => {
    out.push({ k: 'head', t: h, c, y, h: 0.25, hit: x.hit });
    y += 0.27;
  };
  S.forEach((x, i) => {
    if (i && y > Y0) y += 0.16;
    let on = false;
    x.rows.forEach((r, j) => {
      let b;
      if (r.text) {
        const l = wrapT(r.text, nq(W, S2));
        b = { k: 'text', l, h: l.length * 0.145 + 0.05 };
      } else {
        const wide_ = r.tag && lw_(r.tag, S2) > ind - 0.1,
          q = lw_(r.q || '', S2),
          nm = r.name ? wrapT(r.name, nq(W - ind - (q ? q + 0.12 : 0), S2)) : [],
          ln = r.lines.flatMap((t, i) => wrapT(t, nq(W - ind - (!i && !r.name && q && !r.sub ? q + 0.12 : 0), S1))),
          up = wide_ ? 0.14 : 0;
        b = r.sub
          ? (m => ({
              k: 'row',
              sub: 1,
              tag: r.tag,
              nm: m,
              q: r.q,
              ln,
              up,
              h: up + (m.length + ln.length) * 0.12 + (x.rows[j + 1] && x.rows[j + 1].sub ? 0.012 : 0.075)
            }))(wrapT(r.name, nq(W - ind - 0.5, S1)))
          : {
              k: 'row',
              tag: r.tag,
              nm,
              q: r.q,
              ln,
              up,
              h:
                up +
                Math.max(1, nm.length + (nm.length ? 0 : (ln.length * 0.12) / 0.14)) * 0.14 +
                (nm.length ? ln.length * 0.12 : 0) +
                (x.rows[j + 1] && x.rows[j + 1].sub ? 0.02 : 0.075)
            };
      }
      let tail = 0;
      if (!r.sub) for (let k = j + 1; x.rows[k] && x.rows[k].sub; k++) tail += 0.14;
      const need = (on ? 0 : 0.27) + b.h + tail;
      if (y + need > B_ + 0.12 && y > Y0) {
        c++;
        y = Y0;
        on = false;
      }
      if (!on) {
        head(on === false && j ? x.h + ', continued' : x.h, x);
        on = true;
      }
      out.push({
        ...b,
        ...(r.text
          ? {}
          : {
              lnk: r.lines.flatMap((t, i) =>
                wrapT(t, nq(W - ind - (!i && !r.name && r.q && !r.sub ? lw_(r.q, S2) + 0.12 : 0), S1)).map(() =>
                  r.lk ? r.lk[i] : ''
                )
              ),
              fk: r.fk
            }),
        c,
        y,
        hit: r.hit,
        first: out[out.length - 1].k === 'head'
      });
      y += b.h;
    });
  });
  return { W, ind, n: c + 1, rows: out, end: y, over: out.some(b => b.y + b.h > B_ + 0.2) };
};
const colGeo = s =>
  cached('cg' + s.id, () =>
    on_(s, () => {
      const g = GR();
      if (!underOf(s)) return flowCol(s, g.y0, g.B);
      const m = Math.max(1, Math.round(g.n / 3)),
        one = flowCol(s, 0, 1e4),
        top = (paperOf(s)[1] - 2) * 0.62;
      for (let h = Math.max(0.3, one.end / m - 0.1); h < top; h += 0.08) {
        const q = flowCol(s, g.B - h, g.B);
        if (q.n <= m && !q.over) return { ...q, h: h + 0.3 };
      }

      return { ...flowCol(s, g.B - top, g.B), h: top + 0.3, over: true };
    })
  );
const sideW = s => (sideOf(s) && !underOf(s) ? on_(s, () => colGeo(s).n * COLK(s)) : 0),
  winOf = l => {
    const w = plans()
      .filter(p => p.lay === l.id)
      .map(p => win(p));
    return [MG, MG, Math.min(...w.map(x => x[2])), Math.min(...w.map(x => x[3]))];
  };
const colX = (s, c) => on_(s, () => (underOf(s) ? GR().x0 : GR().R + 0.3 - sideW(s)) + c * COLK(s));
function colPrims(s) {
  if (!sideOf(s)) return [];
  const A = D.scale,
    g = GR(),
    G = colGeo(s),
    out = [],
    P = (x, y) => [s.x + x * A, s.y + y * A],
    n = Math.round(sideW(s) / COLK(s));
  if (underOf(s)) {
    const y = g.B + 0.15 - G.h;
    out.push(path([P(MG, y), P(g.R + 0.15, y)], 'light', A));
  }
  for (let c = 0; c < n; c++) {
    const x = colX(s, c) - 0.15;
    out.push(path([P(x, MG), P(x, g.B + 0.15)], c ? 'fine' : 'light', A));
  }
  G.rows.forEach(r => {
    const x = colX(s, r.c),
      y = r.y;
    if (r.k === 'head')
      return out.push(
        text(P(x, y + 0.11), r.t.toUpperCase(), S2 * A, 'start'),
        path([P(x, y + 0.17), P(x + G.W, y + 0.17)], 'light', A)
      );
    if (r.k === 'text') return r.l.forEach((l, i) => out.push(text(P(x, y + 0.1 + i * 0.145), l, S2 * A, 'start')));
    if (r.sub) {
      const yy = y + r.up + 0.09;
      if (r.tag) out.push(text(P(x, y + 0.09), r.tag, S2 * A, 'start'));
      r.nm.forEach((l, i) => out.push(text(P(x + G.ind, yy + i * 0.12), l, S1 * A, 'start')));
      if (r.q) out.push(text(P(x + G.W, yy), r.q, S1 * A, 'end'));
      r.ln.forEach((l, i) => out.push(text(P(x + G.ind, yy + (r.nm.length + i) * 0.12), l, S1 * A, 'start')));
      return;
    }
    if (!r.first) out.push(path([P(x, y - 0.035), P(x + G.W, y - 0.035)], 'fine', A, { col: '#c4c4c4' }));
    if (r.tag) out.push(text(P(x, y + 0.1), r.tag, S2 * A, 'start'));
    const y0 = y + r.up + 0.1,
      x1 = x + G.ind;
    r.nm.forEach((l, i) => out.push(text(P(x1, y0 + i * 0.14), l, S2 * A, 'start')));
    if (r.q) out.push(text(P(x + G.W, y0), r.q, S2 * A, 'end'));
    r.ln.forEach((l, i) =>
      out.push(text(P(x1, y0 + (r.nm.length ? r.nm.length * 0.14 - 0.01 : 0) + i * 0.12), l, S1 * A, 'start'))
    );
  });
  return out;
}
// click a row to add to what it says
function colHit(w) {
  const s = page();
  if (!sideOf(s)) return null;
  const A = D.scale,
    p = [(w[0] - s.x) / A, (w[1] - s.y) / A],
    g = GR();
  if (underOf(s) && p[1] < g.B + 0.15 - colGeo(s).h) return null;
  if (p[0] < colX(s, 0) - 0.15 || p[0] > g.R + 0.15 || p[1] < MG || p[1] > g.B + 0.15) return null;
  const G = colGeo(s),
    c = Math.floor((p[0] - colX(s, 0) + 0.15) / COLK(s)),
    r = G.rows.find(r => r.c === c && r.hit && p[1] >= r.y - 0.04 && p[1] < r.y + r.h - 0.03);
  if (!r) return null;
  const q = r,
    x = colX(s, q.c),
    b = [x, q.y, x + G.W, q.y + q.h].map((n, i) => (i % 2 ? s.y : s.x) + n * A);
  let fk = '',
    fb = b;
  if (r && r.k === 'row' && (r.hit.k === 'type' || r.hit.tid)) {
    const px = p[0] - x,
      yy = r.y + r.up,
      on = (l, z) => px >= G.ind - 0.05 && px <= G.ind + lw_(l, z) + 0.08,
      box = (x0, y0, h) => [x + x0, y0, x + G.W, y0 + h].map((n, i) => (i % 2 ? s.y : s.x) + n * A),
      lh = r.sub ? 0.12 : 0.14;
    if (r.q && px >= G.W - lw_(r.q, r.sub ? S1 : S2) - 0.05 && p[1] >= yy - 0.02 && p[1] < yy + 0.15) {
      fk = 'q';
      fb = box(G.W - lw_(r.q, S2), yy - 0.02, 0.15);
    } else if (!r.sub && r.tag && px <= lw_(r.tag, S2) + 0.05 && p[1] < r.y + 0.14) {
      fk = 'tag';
      fb = box(0, r.y - 0.02, 0.16);
    } else {
      const i = Math.floor((p[1] - yy) / lh);
      if (i >= 0 && i < r.nm.length) {
        if (on(r.nm[i], r.sub ? S1 : S2)) {
          fk = r.sub ? r.fk : 'name';
          fb = box(G.ind, yy - 0.02, 0.16);
        }
      } else {
        const j = Math.floor((p[1] - yy - r.nm.length * lh) / 0.12);
        if (j >= 0 && j < r.ln.length && on(r.ln[j], S1) && r.lnk[j]) {
          fk = r.lnk[j];
          fb = box(G.ind, yy + r.nm.length * lh + j * 0.12 - 0.02, 0.14);
        }
      }
    }
  }
  if (r && r.k === 'row' && !fk && r.q && p[0] - x >= G.W - lw_(r.q, S2) - 0.05 && p[1] < r.y + r.up + 0.15) {
    fk = 'q';
    fb = b;
  }
  return { ...q.hit, b, W: G.W, ...(fk ? { fk, fb } : {}) };
}
