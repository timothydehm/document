// What is done to a surface or its edges: borders, bands, caps and textures
const fName = n => (/finish(ed)?$/i.test(n) ? n : n + ' finish'),
  finsOf = t => {
    const l = String(t.finish || '')
      .split('|')
      .map(x => {
        const [n, f, c] = x.split(':');
        return { n: (n || '').trim(), f: FILLS[f] && !JN[f] ? f : 'none', ...(+c > 0 ? { c: +c } : {}) };
      })
      .filter((x, i) => !i || x.n);
    return l.length ? l : [{ n: '', f: 'none' }];
  },
  putFins = (t, l) => {
    const v = l
      .map(
        x =>
          x.n.replace(/[|:]/g, ' ').trim() +
          ((x.f && x.f !== 'none') || x.c ? ':' + (x.f || 'none') : '') +
          (x.c ? ':' + x.c : '')
      )
      .join('|');
    t.finish = v;
  },
  sameF = (a, b) => String(a || '').toLowerCase() === String(b || '').toLowerCase(),
  usualF = t => finsOf(t)[0].n,
  getF = (t, n) => finsOf(t).find(x => sameF(x.n, n)) || { n, f: 'none' },
  ownF = o => (o && o.fin && o.type !== undefined && !sameF(o.fin, usualF(ty(o.type))) ? o.fin : ''),
  canF = t => !!t && (hardT(t) || (t.plan === 'furnish' && t.group !== 'Reference')),
  fKey = o => (ownF(o) ? 'f:' + o.type + '|' + getF(ty(o.type), ownF(o)).n : 'g:' + o.type),
  fSplit = k => {
    const q = k.slice(2),
      i = q.indexOf('|');
    return [q.slice(0, i), q.slice(i + 1)];
  };
const FSUG = [
    [/concrete|curb|slab/i, ['Broom', 'Tined', 'Exposed aggregate', 'Trowel', 'Sandblasted']],
    [/wood|timber|cedar|deck|board|bench|fence|lumber/i, ['Rough sawn', 'Sanded', 'Oiled', 'Stained', 'Charred']],
    [/steel|metal|alumin|iron|edging|bollard/i, ['Galvanized', 'Powder coated', 'Weathered', 'Brushed']],
    [/stone|granite|slate|paver|brick/i, ['Thermal', 'Honed', 'Split face', 'Natural cleft']]
  ],
  sugF = t => [
    ...new Set([
      ...finsOf(t)
        .map(x => x.n)
        .filter(Boolean),
      ...(FSUG.find(([r]) => r.test(t.name + ' ' + (t.layers || '') + ' ' + t.look)) || [
        0,
        FSUG.flatMap(x => x[1])
      ])[1]
    ])
  ],
  drawF = n =>
    /tin|rake|groov|comb/i.test(n)
      ? 'across'
      : /aggreg|sandblast|seed|pebble/i.test(n)
        ? 'stipple'
        : /trowel|broom|smooth/i.test(n)
          ? 'none'
          : 'gray';
// one order for every list: what a thing is made of, from the slab up. The sheet, the bid form, the table and the library all read it
const OTHER = 'Other materials',
  MADEO = ['Concrete', 'Asphalt', 'Brick', 'Stone', 'Wood', 'Metal', 'Fixtures', 'Soil and mulch'],
  MADE = [
    ['Fixtures', /\blights?\b|\blighting|solar|\blamp|fixture|hydrant|spigot|irrigation|catch basin/i],
    ['Asphalt', /asphalt/i],
    ['Concrete', /concrete|\bcurb|\bslab|^(garden|low) wall$/i],
    ['Soil and mulch', /mulch|wood ?chip|compost|\bsoil|topsoil|\bsand\b/i],
    ['Brick', /brick|paver/i],
    ['Stone', /stone|limestone|granite|slate|boulder|gravel|rip ?-?rap/i],
    ['Wood', /wood|timber|cedar|lumber|\bdeck|^(bench|fence)$/i],
    ['Metal', /steel|chain.?link|metal|alumin|\biron|^bollard$/i]
  ],
  counts = t => !!t && t.look === 'footprint' && t.count === 'yes',
  hasM = t =>
    !!t &&
    (t.plan === 'ground' || t.plan === 'furnish') &&
    (!['Reference', 'Sketch', 'Base'].includes(t.group) || counts(t)),
  guessM = t =>
    !hasM(t)
      ? ''
      : ['lawn', 'meadow'].includes(t.look) || (t.look === 'mulch' && plantedOf(t.name))
        ? 'Plants'
        : (MADE.find(([, r]) => r.test(t.name) || r.test((layersOf(t.layers)[0] || { name: '' }).name)) || [''])[0],
  madeOf = t => (hasM(t) ? t.made || guessM(t) : ''),
  secOf = r =>
    r.set === 'demo'
      ? 'Demolition'
      : r.set === 'grade'
        ? 'Grading'
        : r.plan === 'plant'
          ? 'Plants'
          : catOf(madeOf(ty(r.key.startsWith('f:') ? fSplit(r.key)[0] : r.key.slice(2)))) || OTHER,
  secRank = n => {
    const i = ['Demolition', 'Grading', ...MADEO].indexOf(n);
    return i >= 0 ? i : n === 'Plants' ? 99 : n === OTHER ? 98 : 50;
  },
  // inside a material, ground comes before what stands on it, and things of one kind stay together
  bidOrder = l => {
    const top = l.filter(r => !r.key.startsWith('f:')),
      hd = new Map(),
      head = r =>
        r.key.startsWith('g:') && r.plan !== 'plant' ? r.sec + tagWords(ty(r.key.slice(2)).name).head : r.key;
    top.forEach((r, i) => {
      const k = head(r);
      if (!hd.has(k)) hd.set(k, i);
    });
    return top
      .map((r, i) => ({
        r,
        k: [secRank(r.sec), secRank(r.sec) === 50 ? r.sec : '', r.plan === 'furnish' ? 1 : 0, hd.get(head(r)), i]
      }))
      .sort((a, b) => {
        for (let i = 0; i < 5; i++) if (a.k[i] !== b.k[i]) return a.k[i] < b.k[i] ? -1 : 1;
        return 0;
      })
      .flatMap(({ r }) => [
        r,
        ...(r.key.startsWith('g:') ? l.filter(x => x.key.startsWith('f:' + r.key.slice(2) + '|')) : [])
      ]);
  };
const learnF = (t, n) => {
  const l = finsOf(t);
  if (!n || l.some(x => sameF(x.n, n))) return;
  l.push({ n, f: hardT(t) ? drawF(n) : 'none' });
  putFins(t, l);
};
// how far along a path something is. A run of finish is tied to the edge beside it, measured from the end nearer the start, so it keeps its place when a corner moves
const pathOf = o =>
  o && o.k === 'area' && o.pts ? cached('jx' + o.id, () => crossings(flat(o.pts, true).map(xy))) : null;
const sideAt = (x, p) => {
    let b = null;
    const S = x.S;
    for (let i = 0; i + 1 < S.length; i++)
      for (const k of ['a', 'b']) {
        const u = S[i][k],
          d = V.sub(S[i + 1][k], u),
          l = V.dot(d, d);
        if (l < 1e-6) continue;
        const t = Math.max(0, Math.min(1, V.dot(V.sub(p, u), d) / l)),
          e = dist(p, V.add(u, d, t));
        if (!b || e < b.e - 1e-6) b = { e, s: S[i].s + (S[i + 1].s - S[i].s) * t };
      }
    return b ? b.s : 0;
  },
  spotAt = (x, p) => {
    const S = x.S;
    let i = 0,
      b = 1 / 0;
    S.forEach((q, j) => {
      const d = segD(p, q.a, q.b);
      if (d < b) {
        b = d;
        i = j;
      }
    });
    const n = [i - 1, i + 1]
      .filter(j => S[j])
      .map(j => [segD(p, S[j].a, S[j].b), j])
      .sort((a, b) => a[0] - b[0])[0];
    return b + n[0] > 1e-6 ? (S[i].s * n[0] + S[n[1]].s * b) / (b + n[0]) : S[i].s;
  },
  crossAt = (x, v) => {
    const S = x.S;
    let h = 1;
    while (h < S.length - 1 && S[h].s < v) h++;
    const p = S[h - 1],
      q = S[h],
      t = q.s - p.s > 1e-6 ? Math.max(0, Math.min(1, (v - p.s) / (q.s - p.s))) : 1;
    return { a: V.add(p.a, V.sub(q.a, p.a), t), b: V.add(p.b, V.sub(q.b, p.b), t) };
  },
  endsOf = (o, x) =>
    cached('fe' + o.id, () => {
      const P = [flat(o.pts, true)],
        l = x.S.filter(q => inR(q.c, P));
      return l.length ? [l[0].s, l[l.length - 1].s] : [0, 0];
    }),
  tieAt = (o, x, v, side, near_) => {
    const c = crossAt(x, v),
      sg = segs(o.pts, true);
    return (side ? [c[side]] : [c.a, c.b])
      .map(p => {
        const q = near(o.pts, p, true),
          l = slen(q.s),
          i = sg.findIndex(z => z.i === q.s.i),
          back = sideAt(x, q.s.b) < sideAt(x, q.s.a),
          d = back ? l * (1 - q.t) : l * q.t;
        return { r: [i, r2(d), back ? 1 : 0], e: Math.abs(sideAt(x, q.p) - v) };
      })
      .map(q => ({ ...q, e: q.e + (near_ != null && q.r[0] !== near_ ? 0.5 : 0) }))
      .sort((a, b) => a.e - b.e)[0].r;
  },
  tiePair = (o, x, a, b) =>
    ['a', 'b']
      .map(s => {
        const u = tieAt(o, x, a, s),
          v = tieAt(o, x, b, s);
        return { u, v, e: Math.abs(tiedAt(o, x, u) - a) + Math.abs(tiedAt(o, x, v) - b) + (u[0] !== v[0] ? 1 : 0) };
      })
      .sort((p, q) => p.e - q.e)
      .map(q => ({ a: q.u, b: q.v }))[0],
  tiedAt = (o, x, r) => {
    const g = segs(o.pts, true)[r[0]];
    if (!g) return null;
    const l = slen(g) || 1,
      t = Math.max(0, Math.min(1, r[1] / l));
    return sideAt(x, at(g, r[2] ? 1 - t : t));
  };
const spansOf = o =>
    !o || !o.fins || !o.fins.length
      ? []
      : cached('fs' + o.id, () => {
          const x = pathOf(o);
          if (!x) return [];
          return o.fins
            .map((f, i) => {
              if (f.w) return null;
              const a = tiedAt(o, x, f.a),
                b = tiedAt(o, x, f.b);
              return a == null || b == null || Math.abs(a - b) < 3
                ? null
                : { n: f.n, a: Math.min(a, b), b: Math.max(a, b), i, sw: a > b };
            })
            .filter(Boolean)
            .sort((a, b) => a.a - b.a);
        }),
  ringAt = (o, x, a, b) => {
    const [e0, e1] = endsOf(o, x),
      S = x.S;
    if (a < e0 + 2) a = S[0].s;
    if (b > e1 - 2) b = S[S.length - 1].s;
    const m = S.filter(q => q.s > a + 0.01 && q.s < b - 0.01),
      u = crossAt(x, a),
      v = crossAt(x, b),
      l = [u, ...m, v];
    return [...l.map(q => q.a), ...l.map(q => q.b).reverse()];
  },
  bandsOf = o =>
    !o || !o.fins || !o.fins.some(f => f.w)
      ? []
      : cached('bn' + o.id, () => {
          const x = pathOf(o);
          if (!x) return [];
          const P = [flat(o.pts, true).map(xy)],
            E_ = endsOf(o, x),
            sg = segs(o.pts, true),
            off = (p, k) => {
              let b = 1 / 0;
              for (let i = 0; i + 1 < x.S.length; i++) b = Math.min(b, segD(p, x.S[i][k], x.S[i + 1][k]));
              return b;
            };
          return o.fins
            .map((f, i) => {
              if (!f.w) return null;
              const g = sg[f.a[0]];
              if (!g) return null;
              const l = slen(g) || 1,
                p = at(g, Math.max(0, Math.min(1, (f.a[2] ? l - f.a[1] : f.a[1]) / l))),
                q = at(g, 0.5),
                side = off(q, 'a') + off(p, 'a') <= off(q, 'b') + off(p, 'b') ? 'a' : 'b',
                ot = side === 'a' ? 'b' : 'a',
                u = tiedAt(o, x, f.a),
                v = tiedAt(o, x, f.b);
              if (u == null || v == null || Math.abs(u - v) < 3) return null;
              const a = Math.min(u, v),
                b = Math.max(u, v),
                a_ = a < E_[0] + 2 ? x.S[0].s : a,
                b_ = b > E_[1] - 2 ? x.S[x.S.length - 1].s : b,
                L = [crossAt(x, a_), ...x.S.filter(q => q.s > a_ + 0.01 && q.s < b_ - 0.01), crossAt(x, b_)],
                inn = L.map(q => {
                  const d = V.sub(q[ot], q[side]),
                    m = Math.hypot(...d) || 1;
                  return V.add(q[side], d, Math.min(f.w, m * 0.9) / m);
                }),
                ln = [];
              inn.slice(1).forEach((q, k) =>
                clipSeg(inn[k], q, P).forEach(([c, d]) => {
                  const z = ln[ln.length - 1],
                    y = ln[ln.length - 2];
                  if (!z) return ln.push(c, d);
                  if (y && segD(z, y, d) < 0.03) ln[ln.length - 1] = d;
                  else ln.push(d);
                })
              );
              if (u > v) ln.reverse();
              return {
                n: f.n,
                w: f.w,
                i,
                side,
                a,
                b,
                sw: u > v,
                ln,
                ring: [...L.map(q => q[side]), ...inn.reverse()],
                cap: [a > E_[0] + 2 ? crossAt(x, a) : null, b < E_[1] - 2 ? crossAt(x, b) : null]
                  .filter(Boolean)
                  .map(q => {
                    const d = V.sub(q[ot], q[side]),
                      m = Math.hypot(...d) || 1;
                    return [q[side], V.add(q[side], d, Math.min(f.w, m * 0.9) / m)];
                  })
              };
            })
            .filter(Boolean);
        }),
  lineAt = (l, t) => {
    const D_ = l.slice(1).map((p, i) => dist(l[i], p)),
      L = D_.reduce((a, b) => a + b, 0);
    let d = t * L;
    for (let i = 0; i < D_.length; i++) {
      if (d <= D_[i] + 1e-6) return V.add(l[i], V.sub(l[i + 1], l[i]), D_[i] ? d / D_[i] : 0);
      d -= D_[i];
    }
    return l[l.length - 1];
  },
  lessBands = (o, ps) => {
    const l = bandsOf(o);
    return l.length
      ? op(
          'ctDifference',
          ps,
          l.map(b => toC(b.ring))
        )
      : ps;
  },
  cutTo = (R_, ring) => op('ctIntersection', R_.map(toC), [toC(ring)]).map(frC),
  shownR = (o, p) => {
    const r = resolve(p).find(r => r.o === o && !r.ring);
    return r ? r.ps.map(frC) : [];
  };
const panelsOf = o =>
    cached('pn' + o.id, () => {
      const x = pathOf(o);
      if (!x) return [];
      const t = ty(o.type),
        sp = t.fill === 'joints' ? jSize(t, o)[0] : 60;
      return runsOf(
        shownR(o, o.out ? 0 : 1),
        x,
        sp,
        spansOf(o).flatMap(s => [s.a, s.b])
      ).flatMap(r => r.k.slice(1).map((v, i) => ({ a: r.k[i], b: v })));
    }),
  panF = (o, m) => {
    const s = spansOf(o).find(s => m > s.a && m < s.b);
    return s ? s.n : ownF(o) || usualF(ty(o.type));
  },
  setPanF = (o, mids, n) => {
    const x = pathOf(o),
      t = ty(o.type),
      base = ownF(o) || usualF(t),
      l = panelsOf(o).map(p => {
        const m = (p.a + p.b) / 2;
        return { ...p, n: mids.some(v => v > p.a && v < p.b) ? n : panF(o, m) };
      }),
      out = [];
    learnF(t, n);
    l.forEach(p => {
      if (sameF(p.n, base)) return;
      const q = out[out.length - 1];
      if (q && sameF(q.n, p.n) && Math.abs(q.b - p.a) < 1) q.b = p.b;
      else out.push({ ...p });
    });
    o.fins = [...(o.fins || []).filter(f => f.w), ...out.map(q => ({ n: q.n, ...tiePair(o, x, q.a, q.b) }))];
    if (!o.fins.length) delete o.fins;
  };
let PAN = null;
const panNow = () => {
    const o = PAN && sel.size === 1 && sel.has(PAN.id) ? byId(PAN.id) : null;
    if (!o || !pathOf(o)) {
      PAN = null;
      return null;
    }
    if (PAN.band != null) {
      const b = bandsOf(o).find(b => b.i === PAN.band);
      if (!b) {
        PAN = null;
        return null;
      }
      return { o, band: b, l: [] };
    }
    const l = panelsOf(o).filter(p => PAN.m.some(m => m > p.a && m < p.b));
    if (!l.length) {
      PAN = null;
      return null;
    }
    return { o, l };
  },
  tapPan = (o, p) => {
    const x = pathOf(o);
    if (!x || !canF(ty(o.type))) return false;
    const bd = bandsOf(o).find(b => inR(p, [b.ring]));
    if (bd) {
      PAN = PAN && PAN.id === o.id && PAN.band === bd.i ? null : { id: o.id, m: [], band: bd.i };
      return true;
    }
    if (PAN && PAN.band != null) PAN = null;
    const v = spotAt(x, p),
      q = panelsOf(o).find(k => v >= k.a && v <= k.b);
    if (!q) return false;
    const m = (q.a + q.b) / 2;
    if (!PAN || PAN.id !== o.id) PAN = { id: o.id, m: [] };
    const h = PAN.m.filter(k => !(k > q.a && k < q.b));
    PAN.m = h.length < PAN.m.length ? h : [...h, m];
    if (!PAN.m.length) PAN = null;
    return true;
  };
// the pattern of a finish turns with each panel
function finEdges(out, R_, t, A, o) {
  if (!o || !t.finish || o.id == null || !o.fins) return;
  const x = pathOf(o),
    S = [],
    B_ = bandsOf(o),
    R2_ = B_.length ? lessBands(o, R_.map(toC)).map(frC) : R_;
  spansOf(o).forEach(s =>
    [s.a, s.b].forEach(v => {
      const c = crossAt(x, v),
        u = V.unit(V.sub(c.b, c.a));
      S.push(...clipSeg(V.add(c.a, u, -1), V.add(c.b, u, 1), R2_));
    })
  );
  B_.forEach(b => [b.ln, ...b.cap].forEach(l => l.slice(1).forEach((p, i) => S.push(...clipSeg(l[i], p, R_)))));
  if (S.length) out.push({ k: 'hatch', S, g: 60, A, col: INK, pen: 'fine' });
}
function finPrims(out, R_, t, A, o) {
  if (!o || !t.finish || o.id == null) return;
  {
    const B_ = bandsOf(o);
    if (B_.length) {
      B_.forEach(b => {
        const f = getF(t, b.n).f,
          q = f !== 'none' && cutTo(R_, b.ring);
        if (!q || !q.length) return;
        const c = flatFill({ fill: f }),
          u = V.sub(...[b.ln[b.ln.length - 1], b.ln[0]]);
        if (c) out.push({ k: 'poly', R: q, fill: c });
        else hatch(out, q, f, A, (Math.atan2(u[1], u[0]) * 180) / Math.PI);
      });
      R_ = lessBands(o, R_.map(toC)).map(frC);
      if (!R_.length) return;
    }
  }
  const x = pathOf(o),
    sp = spansOf(o),
    bf = getF(t, ownF(o) || usualF(t)).f,
    put = (r, f, d) => {
      const c = flatFill({ fill: f });
      if (c) out.push({ k: 'poly', R: r, fill: c });
      else hatch(out, r, f, A, d + turnO(o));
    };
  if (bf !== 'none') {
    let r = R_;
    if (sp.length)
      r = op(
        'ctDifference',
        R_.map(toC),
        sp.map(s => toC(ringAt(o, x, s.a, s.b)))
      ).map(frC);
    if (r.length) put(r, bf, jDir(o));
  }
  if (!sp.length) return;
  const l = cached('fp' + o.id + '|' + R_.map(r => r.length + ':' + Math.round(r[0][0])).join(), () =>
    sp.map(s => ({
      s,
      q: panelsOf(o)
        .filter(p => p.a > s.a - 1 && p.b < s.b + 1)
        .map(p => {
          const c = crossAt(x, (p.a + p.b) / 2),
            u = V.sub(c.b, c.a);
          return { r: cutTo(R_, ringAt(o, x, p.a, p.b)), d: (Math.atan2(u[1], u[0]) * 180) / Math.PI + 90 };
        })
    }))
  );
  l.forEach(({ s, q }) => {
    const f = getF(t, s.n).f;
    if (f !== 'none') q.forEach(k => k.r.length && put(k.r, f, k.d));
  });
}
// how much of each other finish there is, and where the biggest piece of it lies
const finTally = () =>
    cached('ft', () => {
      const m = {},
        put = (o, n, q, u, ps, part, w) => {
          const t = ty(o.type),
            k = 'f:' + t.id + '|' + getF(t, n).n,
            r = m[k] || (m[k] = { q: 0, u, ids: new Set(), at: {} });
          r.q += q;
          if (part) r.part = 1;
          if (w) (r.w = r.w || new Set()).add(w);
          r.ids.add(o.id);
          const a = r.at[parOf(o)];
          if (ps && (!a || q > a.q)) r.at[parOf(o)] = { q, ps, o };
        };
      resolve(1).forEach(r => {
        const o = r.o;
        if (!o || r.ring || r.band || !r.ps.length || !o.in || o.from || !canF(ty(o.type))) return;
        const x = pathOf(o);
        let left = sf(r.ps);
        bandsOf(o).forEach(b => {
          const ps = op('ctIntersection', r.ps, [toC(b.ring)]),
            q = sf(ps);
          left -= q;
          if (q > 0.05) put(o, b.n, q, 'SF', ps, 1, b.w);
        });
        const ps_ = lessBands(o, r.ps);
        spansOf(o).forEach(s => {
          const ps = op('ctIntersection', ps_, [toC(ringAt(o, x, s.a, s.b))]),
            q = sf(ps);
          left -= q;
          if (q > 0.05) put(o, s.n, q, 'SF', ps, 1);
        });
        if (ownF(o) && left > 0.05) put(o, ownF(o), left, 'SF');
      });
      real(1).forEach(o => {
        if (o.type !== undefined && o.k !== 'area' && o.in === 1 && !o.from && ownF(o) && canF(ty(o.type)))
          put(o, ownF(o), ...amount(o));
      });
      return m;
    }),
  finRows = t => {
    const m = finTally();
    return finsOf(t)
      .slice(1)
      .map(f => ({ k: 'f:' + t.id + '|' + f.n, n: f.n }))
      .filter(x => m[x.k])
      .map(x => ({ ...x, ...m[x.k], ids: [...m[x.k].ids] }));
  },
  finText = t => {
    if (!canF(t)) return '';
    const n = usualF(t);
    return n ? fName(n).toLowerCase() + (finRows(t).length ? ' except where tagged' : '') : '';
  },
  bareR = (o, ps) => {
    const s = spansOf(o);
    ps = lessBands(o, ps);
    return s.length
      ? op(
          'ctDifference',
          ps,
          s.map(q => toC(ringAt(o, pathOf(o), q.a, q.b)))
        )
      : ps;
  };
const nameF = (t, was, n) => {
  D.items.forEach(o => {
    if (o.type !== t.id) return;
    if (o.fin && sameF(o.fin, was)) {
      if (n) o.fin = n;
      else delete o.fin;
    }
    if (o.fins) {
      o.fins = n ? o.fins.map(f => (sameF(f.n, was) ? { ...f, n } : f)) : o.fins.filter(f => !sameF(f.n, was));
      if (!o.fins.length) delete o.fins;
    }
  });
};
// a loose patch lying across a path can become a finish of that path
const hostOf = o => {
    if (!o || o.k !== 'area' || o.only || o.out || !hardT(ty(o.type))) return null;
    const f = flat(o.pts, true).map(xy),
      c = mean(o),
      a = sf([toC(f)]) * 144;
    return (
      D.items.find(
        q =>
          q !== o &&
          q.k === 'area' &&
          !q.only &&
          !q.out &&
          q.type !== undefined &&
          !!q.in === !!o.in &&
          hardT(ty(q.type)) &&
          rank(q) < rank(o) &&
          inR(c, [flat(q.pts, true)]) &&
          (x => {
            if (!x) return false;
            const v = f.map(p => sideAt(x, p)),
              l = Math.max(...v) - Math.min(...v),
              b = sf(cutTo([flat(q.pts, true)], ringAt(q, x, Math.min(...v), Math.max(...v))).map(toC)) * 144;
            return l > 6 && a > b * 0.8 && a < b * 1.25;
          })(pathOf(q))
      ) || null
    );
  },
  wordF = t => {
    const m =
      /([a-z-]+(?: aggregate)?)\s+finish/i.exec(t.name + ' , ' + (t.notes || '')) || /,\s*([a-z -]+)$/i.exec(t.name);
    return cap1((m ? m[1] : t.name).trim().toLowerCase());
  },
  foldIn = (o, h) => {
    const x = pathOf(h),
      v = flat(o.pts, true).map(p => sideAt(x, p)),
      t = ty(h.type),
      q = ty(o.type),
      n = wordF(q),
      a = Math.min(...v),
      b = Math.max(...v),
      l = finsOf(t);
    if (!l.some(k => sameF(k.n, n))) {
      l.push({ n, f: JN[q.fill] || q.fill === 'none' ? drawF(n) : q.fill });
      putFins(t, l);
    }
    h.fins = [...(h.fins || []), { n, ...tiePair(h, x, a, b) }];
    D.items = D.items.filter(k => k !== o);
    if (!D.items.some(k => k.type === q.id)) q.project = 'no';
    return n;
  };
const finEnds = o => {
    const x = pathOf(o);
    if (!x) return [];
    const E_ = endsOf(o, x);
    return spansOf(o)
      .flatMap(q =>
        ['a', 'b'].map(k => {
          const c = crossAt(x, q[k]);
          return { q, k, c, p: [(c.a[0] + c.b[0]) / 2, (c.a[1] + c.b[1]) / 2] };
        })
      )
      .filter(h => h.q[h.k] > E_[0] + 2 && h.q[h.k] < E_[1] - 2)
      .concat(
        PAN && PAN.id === o.id && PAN.band != null
          ? bandsOf(o)
              .filter(b => b.i === PAN.band)
              .flatMap(q =>
                ['a', 'b'].map(k => {
                  const c = crossAt(x, q[k]),
                    u = V.unit(V.sub(c[q.side === 'a' ? 'b' : 'a'], c[q.side])),
                    e = V.add(c[q.side], u, q.w);
                  return { q, k, c: { a: c[q.side], b: e }, p: V.add(c[q.side], u, q.w / 2) };
                })
              )
          : []
      );
  },
  setEnd = (o, i, k, v, g = 0) => {
    const x = pathOf(o),
      bq = bandsOf(o).find(z => z.i === i),
      l = bq ? [bq] : spansOf(o),
      q = l.find(z => z.i === i);
    if (!q) return;
    const E_ = endsOf(o, x),
      j = l.indexOf(q),
      lo = k === 'a' ? (j ? l[j - 1].b : E_[0]) : q.a + 12,
      hi = k === 'a' ? q.b - 12 : l[j + 1] ? l[j + 1].a : E_[1],
      r = k === 'a' ? q.b : q.a;
    if (g) {
      const n = Math.round(Math.abs(v - r) / g) * g;
      v = k === 'a' ? r - n : r + n;
    }
    v = Math.max(lo, Math.min(hi, v));
    o.fins = o.fins.map((f, n) =>
      n === i
        ? { ...f, [(k === 'a') !== q.sw ? 'a' : 'b']: tieAt(o, x, v, q.side, f[(k === 'a') !== q.sw ? 'b' : 'a'][0]) }
        : f
    );
  };

const finField = (k, l, t, P) => {
  const vs = P ? P.l.map(p => panF(P.o, (p.a + p.b) / 2)) : l.map(o => ownF(o) || usualF(t));
  k.text(
    P ? 'Finish, ' + P.l.length + ' panel' + (P.l.length > 1 ? 's' : '') : 'Finish',
    vs.every(v => sameF(v, vs[0])) ? vs[0] : '',
    v =>
      commit(() => {
        v = v.trim().replace(/\s+finish$/i, '');
        v = v && getF(t, v).n;
        if (v) v = cap1(v);
        if (P)
          return setPanF(
            P.o,
            P.l.map(p => (p.a + p.b) / 2),
            v || ownF(P.o) || usualF(t)
          );
        if (v && !usualF(t) && !finsOf(t).some(x => sameF(x.n, v))) {
          const q = finsOf(t);
          q[0].n = v;
          return putFins(t, q);
        }
        learnF(t, v);
        l.forEach(o => {
          if (!v || sameF(v, usualF(t))) delete o.fin;
          else o.fin = v;
        });
      }),
    sugF(t)
  );
};
const wholePath = k =>
  k.act('Back to the whole path', () => {
    PAN = null;
    over();
    panel();
  });
const addBand = (o, t) => {
  commit(() => {
    const x = pathOf(o),
      E_ = endsOf(o, x),
      n = (
        finsOf(t)
          .slice(1)
          .find(f => bandsOf(o).some(b => b.n === f.n)) || {
          n: madeOf(t) === 'Concrete' ? 'Trowel' : (finsOf(t)[1] || { n: sugF(t)[0] }).n
        }
      ).n,
      sd = bandsOf(o).some(b => b.side === 'a') ? 'b' : 'a';
    learnF(t, n);
    o.fins = [...(o.fins || []), { n: getF(t, n).n, w: 12, a: tieAt(o, x, E_[0], sd), b: tieAt(o, x, E_[1], sd) }];
    PAN = { id: o.id, m: [], band: o.fins.length - 1 };
  });
  say('Edge band added: 1\'-0" wide.');
};
// what one of the finishes looks like
const finLook = (k, t, n) =>
  hardT(t) &&
  k.pick(
    'Drawn as',
    patternList(f => !JN[f]),
    getF(t, n).f,
    v =>
      commit(() => {
        const q = finsOf(t),
          x = q.find(x => sameF(x.n, n));
        if (!x) return;
        x.f = v;
        putFins(t, q);
      })
  );
const finUI = (k, l) => {
  const t = ty(l[0].type);
  if (!canF(t)) return;
  const P = l.length === 1 ? panNow() : null;
  if (P && P.band) return bandUI(k, P, t);
  // a finish they all share belongs to the material, and is set in the table
  if (P || D.items.filter(o => o.type === t.id && !o.only).length > l.length) finField(k, l, t, P);
  if (P) {
    const o = P.o,
      q = spansOf(o).find(s => P.l.every(p => p.a > s.a - 1 && p.b < s.b + 1));
    if (q)
      k.text('Length', fmt(q.b - q.a), v => {
        const n = parseLen(v);
        if (n >= 12)
          commit(() => {
            const e = endsOf(o, pathOf(o))[1];
            if (q.b > e - 2) setEnd(o, q.i, 'a', q.b - n);
            else setEnd(o, q.i, 'b', q.a + n);
          });
      });
    wholePath(k);
  } else if (l.length === 1 && pathOf(l[0]) && hardT(t)) k.act('Edge finish', () => addBand(l[0], t));
};
const bandUI = (k, P, t) => {
  const o = P.o,
    b = P.band,
    set = v =>
      commit(() => {
        o.fins = o.fins.map((f, i) => (i === b.i ? { ...f, ...v } : f));
      });
  k.text(
    'Finish of this band',
    b.n,
    v => {
      v = cap1(v.trim().replace(/\s+finish$/i, ''));
      if (!v) return;
      commit(() => {
        learnF(t, v);
        o.fins = o.fins.map((f, i) => (i === b.i ? { ...f, n: getF(t, v).n } : f));
      });
    },
    sugF(t)
  );
  finLook(k, t, b.n);
  k.text('Width', fmt(b.w), v => {
    const n = inches(v);
    if (n >= 1) set({ w: Math.min(n, pathOf(o).w * 0.8) });
  });
  k.act('Move to the other edge', () => {
    const x = pathOf(o),
      sd = b.side === 'a' ? 'b' : 'a';
    set({ a: tieAt(o, x, b.a, sd), b: tieAt(o, x, b.b, sd) });
  });
  k.act('Remove band', () => {
    PAN = null;
    commit(() => {
      o.fins = o.fins.filter((f, i) => i !== b.i);
      if (!o.fins.length) delete o.fins;
    });
  });
  wholePath(k);
};
const finGrips = o => {
  const x = pathOf(o);
  return finEnds(o).filter(e => {
    const [u, v] = [e.q.a, e.q.b].map(k => {
      const c = crossAt(x, k);
      return S([(c.a[0] + c.b[0]) / 2, (c.a[1] + c.b[1]) / 2]);
    });
    return dist(u, v) > (touch || phone() ? 64 : 26);
  });
};
const finSvg = (o, d) => {
  const x = pathOf(o);
  if (!x) return '';
  let h = '';
  const P = panNow(),
    pg_ = r => 'M' + r.map(q => S(q).map(r1).join(' ')).join('L') + 'Z';
  if (P && P.band)
    h += `<path d="${cutTo([flat(o.pts, true).map(xy)], P.band.ring)
      .map(pg_)
      .join('')}" fill="${RED}" fill-opacity=".16" stroke="${RED}" stroke-width="1.5"/>`;
  if (P)
    h += P.l
      .map(
        p =>
          `<path d="${pg_(ringAt(o, x, p.a, p.b))}" fill="${RED}" fill-opacity=".16" stroke="${RED}" stroke-width="1.5"/>`
      )
      .join('');
  finGrips(o).forEach(e => {
    const a = S(e.c.a),
      b = S(e.c.b),
      q = S(e.p);
    h += `<path d="M${a}L${b}" stroke="${RED}" stroke-width="1.6"/><path d="M${q[0] - 7} ${q[1]}L${q[0]} ${q[1] - 7}L${q[0] + 7} ${q[1]}L${q[0]} ${q[1] + 7}Z" fill="#fff" stroke="${RED}" stroke-width="1.6"/>`;
  });
  if (d && d.k === 'fin' && d.moved) {
    const q = [...spansOf(o), ...bandsOf(o)].find(z => z.i === d.i);
    if (q) {
      const c = crossAt(x, (q.a + q.b) / 2),
        m = S([(c.a[0] + c.b[0]) / 2, (c.a[1] + c.b[1]) / 2]);
      h += `<text x="${m[0]}" y="${m[1] + 5}" font-size="14" text-anchor="middle" fill="${RED}" stroke="#fff" stroke-width="4" paint-order="stroke">${fmt(q.b - q.a)}</text>`;
    }
  }
  return h;
};
