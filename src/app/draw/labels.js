// Labels: what gets one, what it says, and where it settles
// labels taken off one sheet, and the way back
const hidOn = s => {
    const p = [s.id + ':', ...D.frames.filter(f => f.on === s.id && isD(f)).map(f => 'd' + f.id + ':')];
    return [...HID.values()].filter(l => (D.labs[l.key] || {}).off).filter(l => p.some(q => l.key.startsWith(q)));
  },
  hidName = l => (l.tag ? l.tag.join(' ') : l.l[0]),
  showLabs = l => commit(() => l.forEach(x => delete D.labs[x.key])),
  hideLab = () => {
    if (D.hl && !/:v/.test(lk)) {
      commit(() => {
        delete D.labs[lk];
        lk = null;
      });
      return say('Label deleted.');
    }
    commit(() => {
      D.labs[lk] = { off: true };
      lk = null;
    });
    say('Label hidden.');
  };
// labels write themselves from the record; only a moved or hidden one is remembered
function spotIn(ps, f0 = 0.5) {
  let b = null;
  const R_ = ps.map(frC),
    q = bbox(R_.flat());
  for (const f of [0.5, 0.35, 0.65, 0.2, 0.8]) {
    const y = q[1] + (q[3] - q[1]) * f,
      xs = [];
    R_.forEach(p =>
      p.forEach((a, i) => {
        const d = p[(i + 1) % p.length];
        if (a[1] > y !== d[1] > y) xs.push(a[0] + ((y - a[1]) * (d[0] - a[0])) / (d[1] - a[1]));
      })
    );
    xs.sort((a, b) => a - b);
    for (let i = 0; i + 1 < xs.length; i += 2)
      if (!b || xs[i + 1] - xs[i] > b.w * 1.3) b = { w: xs[i + 1] - xs[i], p: [xs[i] + (xs[i + 1] - xs[i]) * f0, y] };
  }
  return b && b.p;
}
function labels(set, A) {
  return inPar(scope(pg(set)), () => labels_(set, A));
}
function labels_(set, A) {
  return cached('l' + set + A + (RAWL ? 'r' : ''), () => {
    const p_ = pg(set),
      y_ = layOf(p_),
      t_ = rad(y_.turn),
      wn = win(p_),
      cm = sideOf(p_),
      cc = V.rot(y_.c, t_),
      hw = [((wn[2] - wn[0]) / 2) * A, ((wn[3] - wn[1]) / 2) * A],
      wb = [cc[0] - hw[0], cc[1] - hw[1], cc[0] + hw[0], cc[1] + hw[1]],
      on = p => inBox(V.rot(p, t_), wb),
      wp = [toC(corners(wb).map(p => V.rot(p, -t_)))],
      sp = ps => spotIn(op('ctIntersection', ps, wp)),
      sb = siteB(p => V.rot(p, t_)),
      b = [Math.max(sb[0], wb[0]), Math.max(sb[1], wb[1]), Math.min(sb[2], wb[2]), Math.min(sb[3], wb[3])];
    D.items.forEach(o => {
      if (o.k !== 'dim' || o.rad || o.only || o.set !== set) return;
      const g = dimGeo(o);
      [g.p, g.q].forEach(p => {
        const q = V.rot(p, t_);
        if (!inBox(q, wb)) return;
        if (q[0] > b[2] && q[0] < b[2] + 1.2 * A) b[2] = q[0];
        if (q[0] < b[0] && q[0] > b[0] - 1.2 * A) b[0] = q[0];
      });
    });
    const mx = (b[0] + b[2]) / 2,
      L = [],
      gone = {},
      add = (id, a, l, k, tall_) => {
        const o_ = byId(id),
          nt = o_ && o_.note;
        if (!a || !on(a) || (nt === '-' && !D.hl)) return;
        if (cm && !(o_ && isG(o_) && isShape(o_))) {
          const hs = k && !(W_ === 'after' && k.startsWith('mv:')) && inPar(null, bid).some(r => r.key === k),
            q =
              o_ &&
              !hs &&
              spotNotes(p_).find(x => x.o.type === o_.type && !x.o.from === !o_.from && x.o.k !== 'text');
          const l0 = l;
          l =
            o_ && o_.say
              ? [sayTag(o_, hs ? k : 0)]
              : hs
                ? k.startsWith('f:') && o_
                  ? [tg(o_.type), rowTag(k)]
                  : [rowTag(k)]
                : q
                  ? [q.tag]
                  : o_ && o_.type !== undefined
                    ? [isPlant(o_) ? l[0].replace(/ \(\d+\)$/, '') : tg(o_.type)]
                    : id === 'base'
                      ? [tg(D.base)]
                      : l.slice(0, 1);
          if (tall_) l = [...l, ...l0.slice(1)];
        } else {
          if (nt && nt !== '-') l = [...nt.split(' / '), ...l.filter(x => /^See page/.test(x || ''))];
          if (o_ && o_.say) l = [...l, o_.say];
        }
        l = l.filter(Boolean).flatMap((s, i) => wrapT(s, i ? 26 : 24));
        if (l.length) L.push({ key: set + ':' + id, id, a, u: V.rot(a, t_), l });
      },
      low = o => (isET(o) ? trN(o) : ty(o.type).name.toLowerCase()),
      lineSpot = o => {
        const q = flat(o.pts, o.closed).map(p => V.rot(p, t_)),
          x = bbox(q),
          g = near(
            o.pts,
            V.rot([(x[0] + x[2]) / 2 < mx ? x[0] : x[2], (x[1] + x[3]) / 2 + (x[3] - x[1]) * 0.12], -t_),
            o.closed
          ).p;
        if (on(g)) return g;
        for (const s of segs(o.pts, o.closed))
          for (const f of [0.5, 0.25, 0.75, 0.1, 0.9]) if (on(at(s, f))) return at(s, f);
        return null;
      },
      groups = l =>
        D.hl
          ? l.map(o => [o])
          : Object.values(
              l.reduce((m, o) => {
                const k =
                  o.type +
                  (o.sp || '') +
                  (isET(o) ? o.trunk || '' : '') +
                  ownF(o) +
                  (o.from ? 'm' : '') +
                  '|' +
                  parOf(o) +
                  (o.say ? '|' + o.id : '');
                (m[k] = m[k] || []).push(o);
                return m;
              }, {})
            ),
      pts = (l, f, k) =>
        groups(l).forEach(g => {
          gone[g[0].id] = g;
          add(g[0].id, [g[0].x, g[0].y], f(g[0], g.length), k && k(g[0]));
        }),
      reg = o => {
        if (isFoot(o)) return sp([toC(flat(o.pts, true))]);
        const x = resolve(ph_).find(r => r.o === o && !r.ring);
        return x && x.ps.length ? sp(bareR(o, x.ps)) : null;
      },
      W_ = p_.when,
      fo = k => p_.focus.includes(k),
      ph_ = phOf(set),
      vis = items().filter(
        o => !o.only && o.type !== undefined && !isG(o) && !hidden(o) && (o.k !== 'point' || on([o.x, o.y]))
      ),
      num = n => (n > 1 ? ' (' + n + ')' : '');
    if (W_ === 'before') {
      vis
        .filter(o => !o.in)
        .forEach(o => {
          if (o.k === 'area') add(o.id, reg(o), [ty(o.type).name]);
          if (o.k === 'line' && ty(o.type).plan !== 'base') add(o.id, lineSpot(o), [ty(o.type).name]);
        });
      pts(
        vis.filter(o => !o.in && o.k === 'point'),
        (o, n) => [cap1(low(o)) + num(n)]
      );
      const z = resolve(0)[0];
      add('base', sp(z.ps), [ty(D.base).name]);
    }
    if (W_ === 'remove') {
      vis
        .filter(o => o.out === 1 && o.pts)
        .forEach(o =>
          add(
            o.id,
            o.k === 'area' ? reg(o) : lineSpot(o),
            [(moveOf(o) ? 'Relocate ' : 'Remove ') + low(o), layText(ty(o.type))],
            (moveOf(o) ? 'mv:' : o.k === 'area' ? 'x:' : 'rm:') + o.type
          )
        );
      const m = vis.filter(o => o.out === 1 && o.k === 'point');
      pts(
        m.filter(moveOf),
        (o, n) => ['Relocate ' + low(o) + num(n)],
        o => 'mv:' + o.type
      );
      pts(
        m.filter(o => !moveOf(o)),
        (o, n) => ['Remove ' + low(o) + num(n)],
        o => 'rm:' + o.type
      );
      pts(
        vis.filter(o => !o.in && !o.out && isPlant(o) && o.k === 'point'),
        (o, n) => ['Protect ' + low(o) + num(n)]
      );
      const c = changes(1).filter(c => c.from === D.base);
      if (c.length)
        add('strip', sp(c[0].ps), ['Strip ' + ty(D.base).name.toLowerCase(), 'shaded areas'], 'x:' + D.base);
    }
    if (remOn(p_)) {
      vis
        .filter(o => o.out === 1 && o.pts && !moveOf(o))
        .forEach(o =>
          add(
            o.id,
            o.k === 'area' ? reg(o) || mean(o) : lineSpot(o),
            ['Remove ' + low(o)],
            o.k === 'area' ? 'x:' + o.type : 'rm:' + o.type
          )
        );
      pts(
        vis.filter(o => o.out === 1 && o.k === 'point' && !moveOf(o)),
        (o, n) => ['Remove ' + low(o) + num(n)],
        o => 'rm:' + o.type
      );
    }
    if (W_ === 'after') {
      const many = {};
      vis.forEach(o => {
        if (o.in && o.k === 'area' && !isFoot(o) && o.note !== '-')
          (many[[o.type, ownF(o), parOf(o), !!o.from]] ??= []).push(o);
      });
      const top_ = new Map(),
        ar = o => sf([toC(flat(o.pts, true))]);
      Object.values(many)
        .filter(l => !D.hl && l.length > 2)
        .forEach(l => {
          const w = l.filter(o => o.note),
            b = l.reduce((a, o) => (ar(o) > ar(a) ? o : a));
          l.forEach(o => top_.set(o, w.length ? !!o.note : o === b));
        });
      vis
        .filter(
          o =>
            o.in &&
            o.pts &&
            o.k !== 'fill' &&
            (fo(ty(o.type).plan) || HLK(set, o)) &&
            (top_.get(o) !== false || o.say)
        )
        .forEach(o =>
          add(
            o.id,
            o.k === 'area' ? reg(o) : lineSpot(o),
            [
              (o.from ? 'Relocated ' + low(o) : ty(o.type).name) +
                (ownF(o) ? ', ' + fName(ownF(o)).toLowerCase() : '') +
                (top_.get(o) ? ', typical' : ''),
              ty(o.type)
                .name.toLowerCase()
                .includes((layText(ty(o.type)) || '').toLowerCase())
                ? ''
                : layText(ty(o.type)),
              isBand(o) && !/\d['"]/.test(ty(o.type).name) ? fmt(wide(o) * 12) + ' wide' : '',
              o.edging ? 'steel edging' : '',
              refTo(o.type)
            ],
            o.from ? 'mv:' + o.type : fKey(o)
          )
        );
      if (fo('ground'))
        Object.entries(finTally()).forEach(([k, x]) =>
          Object.entries(x.at).forEach(([p, a]) => {
            if (vis.includes(a.o)) add(k + '@' + p, sp(a.ps), [fName(fSplit(k)[1])], k);
          })
        );
      if (fo('ground')) {
        const seen = {};
        vis
          .filter(o => o.in && o.k === 'area' && o.fins && (ownF(o) || usualF(ty(o.type))))
          .forEach(o => {
            const x = resolve(ph_).find(r => r.o === o && !r.ring);
            if (!x || !x.ps.length) return;
            const ps = bareR(o, x.ps),
              k = o.type + parOf(o);
            if (!seen[k] || sf(ps) > seen[k].q) seen[k] = { q: sf(ps), ps, o };
          });
        Object.entries(seen).forEach(([k, { ps, o }]) => {
          const m = sp(ps),
            l = m ? ps.filter(p => !inRings(m, [p])) : [];
          add('u:' + k, sp(l.length ? l : ps), [fName(ownF(o) || usualF(ty(o.type)))]);
        });
      }
      if (fo('furnish') || D.hl) {
        pts(
          vis.filter(o => o.in && o.k === 'point' && !isPlant(o)),
          (o, n) => [(o.from ? 'Relocated ' + low(o) : ty(o.type).name) + num(n)],
          o => (o.from ? 'mv:' + o.type : fKey(o))
        );
        vis
          .filter(o => o.in && o.k === 'fill' && !isPlant(o))
          .forEach(o => {
            const l = spots(o).filter(on);
            if (l.length) {
              const s = spots(o),
                d = s.length > 1 ? dist(s[0], s[1]) : 0;
              add(
                o.id,
                l[l.length >> 1],
                [ty(o.type).name + num(s.length), o.row && d ? fmt(d) + ' o.c.' : ''],
                'g:' + o.type
              );
            }
          });
      }
      const c = fo('ground') && changes(1).find(c => c.to === D.base);
      if (c) add('new', sp(c.ps), ['New ' + ty(D.base).name.toLowerCase()], 'g:' + D.base);
    }
    if (W_ === 'after' && (fo('plant') || D.hl)) {
      if (tagsOn(p_))
        vis
          .filter(o => o.in && isPlant(o) && o.say)
          .forEach(o => add(o.id, o.k === 'point' ? [o.x, o.y] : mean(o), []));
      if (!tagsOn(p_)) {
        pts(
          vis.filter(o => o.in && o.k === 'point' && isPlant(o)),
          (o, n) => [ty(o.type).name + num(n), ['tree', 'evergreen'].includes(ty(o.type).look) ? refTo('*tree') : ''],
          o => 'g:' + o.type
        );
        vis
          .filter(o => o.in && o.k === 'fill')
          .forEach(o =>
            add(o.id, mean(o), [spots(o).length + ' ' + low(o), ty(o.type).spacing_ft + "' apart"], 'g:' + o.type)
          );
      }
      if (!fo('ground'))
        vis
          .filter(o => o.in && o.k === 'area' && ['meadow', 'lawn'].includes(ty(o.type).look))
          .forEach(o => add(o.id, reg(o), [ty(o.type).name], 'g:' + o.type));
    }
    if (W_ === 'after' && fo('grade'))
      ground()
        .shapes.filter(x => PAR === null || parOf(x.o) === PAR)
        .forEach(x => {
          const o = x.o,
            pr_ = isShape(o),
            z = x.h != null ? (riseOf(o) < 0 && o.el == null ? 'Bottom ' : 'Top ') + fmtE(x.h) : '';
          if ((!pr_ && !fo('ground')) || pr_)
            add(
              o.id,
              pr_ && o.k === 'line' ? lineSpot(o) : sp([toC(flat(o.pts, true))]),
              [ty(o.type).name + (riseText(o, x) ? ', ' + riseText(o, x) : ''), z, x.run + ' to 1 slopes'],
              pr_ ? null : 'g:' + o.type,
              !pr_
            );
        });
    if (D.hl) {
      vis.forEach(o => {
        if (HLK(set, o) && !L.some(l => l.id === o.id) && !(tagsOn(p_) && isPlant(o) && o.in))
          add(o.id, tb_(o), [cap1(low(o))]);
      });
      const bl = D.labs[set + ':base'];
      if (!L.some(l => l.id === 'base') && (RAWL || bl))
        add('base', (bl && bl.p) || sp(resolve(ph_)[0].ps) || cc, [ty(D.base).name]);
    }
    callsOn(set).forEach(f => {
      const nm = f.title.toUpperCase();
      for (let i = L.length; i--;)
        if (L[i].l.length === 1 && L[i].l[0].toUpperCase() === nm && inSrc(f, L[i].a)) L.splice(i, 1);
      const q = srcPts(f).map(p => V.rot(p, t_)),
        c = q.find(p => inBox(p, wb));
      if (c)
        L.push({
          key: set + ':v' + f.id,
          id: f.id,
          a: V.rot(c, -t_),
          u: c,
          l: [...wrapT(f.title, 24), ...(f.on === set ? [] : ['See page ' + sheetNo(byId(f.on))])]
        });
    });
    const spotsOf = l => {
      const o = byId(l.id);
      if (!o) return [l.u];
      if (o.t === 'view') {
        const q = srcPts(o).map(p => V.rot(p, t_)),
          v = q
            .flatMap((a, i) => {
              const b = q[(i + 1) % 4];
              return [a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]];
            })
            .filter(p => inBox(p, wb));
        return v.length ? v : [l.u];
      }
      if (gone[l.id]) return gone[l.id].map(o => V.rot([o.x, o.y], t_)).filter(p => inBox(p, wb));
      if (!o.pts || o.k === 'fill') return [l.u];
      const src =
          o.k === 'area' && !isFoot(o)
            ? bareR(o, (resolve(ph_).find(r => r.o === o && !r.ring) || { ps: [] }).ps).map(frC)
            : isBand(o)
              ? bandC(o).map(frC)
              : [flat(o.pts, closed(o))],
        ps = [];
      src.forEach(q => {
        const c = closed(o) || isBand(o);
        q.forEach((a, i) => {
          if (!c && i === q.length - 1) return;
          const b = q[(i + 1) % q.length],
            n = Math.max(1, Math.min(14, Math.ceil(dist(a, b) / (0.45 * A))));
          for (let k = 0; k < n; k++)
            ps.push([a[0] + ((b[0] - a[0]) * (k + 0.5)) / n, a[1] + ((b[1] - a[1]) * (k + 0.5)) / n]);
        });
      });
      const v = ps.map(p => V.rot(p, t_)).filter(p => inBox(p, wb));
      return v.length ? v : [l.u];
    };
    if (D.hl) hlFix(L, set, A, t_);
    const out = [];
    L.forEach(l => {
      l.o = D.labs[l.key] || {};
      if (l.o.off) HID.set(l.key, l);
    });
    L.filter(l => !l.o.off && l.o.dx === undefined).forEach(l => out.push({ ...l, x: l.u[0], y: l.u[1], auto: 1 }));
    L.filter(l => !l.o.off && l.o.dx !== undefined).forEach(l => {
      const hc = (v, i) => (D.hl ? Math.max(wb[i] + 0.08 * A, Math.min(wb[i + 2] - 0.08 * A, v)) : v),
        x = hc(l.u[0] + l.o.dx * A, 0),
        y = hc(l.u[1] + l.o.dy * A, 1),
        c = [x, y - 0.02 * A],
        t = l.tipH || spotsOf(l).sort((a, b) => dist(a, c) - dist(b, c))[0];
      out.push({ ...l, x, y, ...(t ? { tip: t } : {}), ...(D.hl && t ? { side: x >= t[0] ? 1 : -1 } : {}) });
    });
    if (out.some(l => l.o.g)) {
      out.forEach(l => {
        if (!l.o.g || l.tag) return;
        const e = l.x < l.u[0] ? 0.3 : 0,
          k = wn[0] + (l.x - wb[0]) / A;
        l.x += (onX(k + e) - e - k) * A;
      });
    }
    const L_ = settle(
      out.map(l => boxOf(l, A)),
      A,
      wb,
      set,
      t_,
      spotsOf,
      p_
    );
    if (tagsOn(p_) && !RAWL)
      return [
        ...L_,
        ...tagsFor(
          set,
          A,
          t_,
          wb,
          L_.map(l => l.box)
        )
      ];
    return L_;
  });
}
// a label with a long way to reach, or sitting on something, looks for clear paper next to what it names
const cutsBox = (a, b, q) => {
  let t0 = 0,
    t1 = 1;
  const d = [b[0] - a[0], b[1] - a[1]];
  for (const [p, r] of [
    [-d[0], a[0] - q[0]],
    [d[0], q[2] - a[0]],
    [-d[1], a[1] - q[1]],
    [d[1], q[3] - a[1]]
  ]) {
    if (Math.abs(p) < 1e-9) {
      if (r < 0) return false;
    } else {
      const t = r / p;
      if (p < 0) t0 = Math.max(t0, t);
      else t1 = Math.min(t1, t);
      if (t0 > t1) return false;
    }
  }
  return true;
};
const segX = (a, b, c, d) => {
  const r0 = b[0] - a[0],
    r1 = b[1] - a[1],
    s0 = d[0] - c[0],
    s1 = d[1] - c[1],
    D_ = r0 * s1 - r1 * s0;
  if (Math.abs(D_) < 1e-9) return null;
  const t = ((c[0] - a[0]) * s1 - (c[1] - a[1]) * s0) / D_,
    u = ((c[0] - a[0]) * r1 - (c[1] - a[1]) * r0) / D_;
  return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? [a[0] + r0 * t, a[1] + r1 * t] : null;
};
function settle(L, A, wb, set, t_, spots_, P) {
  const R = p => V.rot(p, t_),
    seg = [],
    bx = [],
    line = (p, c) => {
      const q = flat(p, c).map(R);
      q.forEach((a, i) => {
        if (i < q.length - 1 || c) seg.push([a, q[(i + 1) % q.length]]);
      });
    };
  sites().forEach(s => line(s.pts, true));
  items().forEach(o => {
    if (o.only || hidden(o)) return;
    if (insetOf(o)) return;
    if (o.k === 'dim' && !o.rad) {
      if (o.set !== set && o.set !== 'all') return;
      const g = dimGeo(o);
      seg.push([R(g.p), R(g.q)]);
      [
        [g.a, g.p],
        [g.b, g.q]
      ].forEach(e => dist(...e) > 0.05 * A && seg.push(e.map(R)));
      bx.push(bbox(dimNum(o, A).box.map(R)));
    } else if (o.rad) {
      if (o.set !== set && o.set !== 'all') return;
      const a = R(dimEnds(o)[0]),
        b = R(o.to),
        k = b[0] >= a[0] ? 1 : -1;
      seg.push([a, b]);
      bx.push([
        Math.min(b[0], b[0] + k * 0.32 * A),
        b[1] - 0.08 * A,
        Math.max(b[0], b[0] + k * 0.32 * A),
        b[1] + 0.06 * A
      ]);
    } else if (o.type === undefined) {
      if (o.set === set || o.set === 'all') {
        const b = bbox(corners(bounds(o, A, t_)).map(R));
        bx.push(b);
      }
    } else if (o.pts) {
      if ((o.in || isG(o)) && !shownOn(o, P)) return;
      if (isBand(o))
        bandC(o)
          .map(frC)
          .forEach(q => line(q, true));
      else line(o.pts, closed(o));
    } else if (shownOn(o, P) && !isPlant(o)) {
      const r = wide(o) * 6,
        c = R([o.x, o.y]);
      bx.push([c[0] - r, c[1] - r, c[0] + r, c[1] + r]);
    }
  });
  const hit = (a, b, m) => a[0] < b[2] + m && a[2] > b[0] - m && a[1] < b[3] + m && a[3] > b[1] - m;
  if (P.when === 'after')
    falls()
      .filter(o => showFall(P, o))
      .forEach(o => {
        const c = R(fallAt(o, A)),
          u = R(dirOf(o.fa)).map(Math.abs);
        bx.push([
          c[0] - (0.24 * u[0] + 0.1) * A,
          c[1] - (0.24 * u[1] + 0.1) * A,
          c[0] + (0.24 * u[0] + 0.1) * A,
          c[1] + (0.24 * u[1] + 0.1) * A
        ]);
      });
  callsOn(set).forEach(f => line(srcPts(f), true));
  D.frames.forEach(f => {
    if (f.t !== 'section' || f.set !== set) return;
    const u = V.unit(V.sub(f.b, f.a));
    [V.add(f.a, u, -0.22 * A), V.add(f.b, u, 0.22 * A)].forEach(p => {
      const q = R(p);
      bx.push([q[0] - 0.18 * A, q[1] - 0.18 * A, q[0] + 0.18 * A, q[1] + 0.18 * A]);
    });
  });
  if (PAR === null && D.sites.length > 1)
    D.sites.forEach(x => {
      if (!x.name) return;
      const b = bbox(flat(x.pts, true).map(R));
      bx.push([b[0], b[1] - 0.22 * A, b[0] + lw_(x.name, S3) * A, b[1] - 0.06 * A]);
    });
  const pat =
      P.fills === false || !P.focus.includes('ground')
        ? []
        : resolve(phOf(set))
            .filter(r => r.ps.length && !r.band && (QUIET[ty(r.type).fill] || JN[ty(r.type).fill]))
            .map(r => r.ps),
    onPat = b => {
      const c = V.rot([(b[0] + b[2]) / 2, (b[1] + b[3]) / 2], -t_);
      return pat.some(p => inRings(c, p));
    };
  // Labels stand in columns on the sheet's grid lines. Each one tries every line near what it names, on both sides, and keeps the place that reads best:
  // clear paper, a short arrow, nothing crossed, and in line with its neighbors.
  const g_ = GR(),
    wn = win(P),
    lx = Array.from({ length: 2 * g_.n + 1 }, (_, i) => wb[0] + (g_.x0 + i * g_.h - wn[0]) * A),
    done = L.filter(l => !l.auto),
    todo = L.filter(l => l.auto);
  if (!todo.length) return done;
  const c_ = 0.08 * A,
    nx = Math.ceil((wb[2] - wb[0]) / c_) + 1,
    ny = Math.ceil((wb[3] - wb[1]) / c_) + 1,
    sum = fill => {
      const m = new Int32Array(nx * ny);
      fill((x, y) => {
        const i = Math.floor((x - wb[0]) / c_),
          j = Math.floor((y - wb[1]) / c_);
        if (i >= 0 && j >= 0 && i < nx && j < ny) m[j * nx + i] = 1;
      });
      const S = new Int32Array((nx + 1) * (ny + 1));
      for (let j = 0; j < ny; j++) {
        let r = 0;
        for (let i = 0; i < nx; i++) {
          r += m[j * nx + i];
          S[(j + 1) * (nx + 1) + i + 1] = S[j * (nx + 1) + i + 1] + r;
        }
      }
      return b => {
        const q = (v, o, n) => Math.max(0, Math.min(n, Math.floor((v - o) / c_))),
          x0 = q(b[0], wb[0], nx),
          y0 = q(b[1], wb[1], ny),
          x1 = Math.min(nx, q(b[2], wb[0], nx) + 1),
          y1 = Math.min(ny, q(b[3], wb[1], ny) + 1),
          w = nx + 1;
        return S[y1 * w + x1] - S[y0 * w + x1] - S[y1 * w + x0] + S[y0 * w + x0];
      };
    };
  const ink = sum(p =>
      seg.forEach(([a, b]) => {
        const n = Math.min(4000, Math.ceil((dist(a, b) / c_) * 1.5) + 1);
        for (let i = 0; i <= n; i++) p(a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n);
      })
    ),
    solid = sum(p =>
      bx.forEach(b => {
        const x0 = Math.max(b[0], wb[0]),
          x1 = Math.min(b[2], wb[2]),
          y0 = Math.max(b[1], wb[1]),
          y1 = Math.min(b[3], wb[3]);
        for (let y = y0; y <= y1 + c_; y += c_)
          for (let x = x0; x <= x1 + c_; x += c_) p(Math.min(x, x1), Math.min(y, y1));
      })
    );
  const lots = sites()
      .map(s => flat(s.pts, true).map(R))
      .filter(l => {
        const b = bbox(l);
        return b[0] >= wb[0] && b[2] <= wb[2] && b[1] >= wb[1] && b[3] <= wb[3];
      }),
    end_ = (x, s) => x - s * 0.22 * A;
  const lotE = sites().flatMap(s => {
    const l = flat(s.pts, true).map(R);
    return l.map((a, i) => [a, l[(i + 1) % l.length]]);
  });
  const cand = todo.map(l => {
    let sp = spots_(l);
    if (sp.length > 14) {
      const k = sp.length / 14;
      sp = Array.from({ length: 14 }, (_, i) => sp[Math.floor(i * k)]);
    }
    sp = [l.u, ...sp.filter(p => dist(p, l.u) > 1)];
    const edge = (o => (o && o.k === 'area' && !isFoot(o) ? 0.75 : 0.12))(byId(l.id)),
      amb = sp.map(
        (p, i) =>
          (i && edge > 0.5 && lotE.some(([a, b]) => segD(p, a, b) < 0.13 * A) ? 1.1 : 0) +
          (edge > 0.5 && bx.some(b => b[2] - b[0] < 1.2 * A && inBox(p, b)) ? 1.5 : 0) +
          (i ? Math.min(0.5, (0.2 * dist(p, l.u)) / A) : 0)
      );
    const q = bbox(sp),
      ys = new Set(sp.map(p => Math.round(p[1] * 10) / 10));
    for (let y = wb[1] + 0.3 * A; y < wb[3]; y += (g_.r / 2) * A)
      if (y > q[1] - 1.3 * A && y < q[3] + 1.3 * A) ys.add(y);
    const all = [];
    for (const s of [1, -1])
      for (const x0 of lx) {
        const x = s > 0 ? x0 : x0 - 0.3 * A;
        if (x < q[0] - 2.6 * A || x > q[2] + 2.6 * A) continue;
        for (const y of ys) {
          let t = null,
            tc = 1e9;
          for (let i = 0; i < sp.length; i++) {
            const p = sp[i],
              dx = (s * (x - p[0])) / A;
            if (dx < 0.27) continue;
            const dy = Math.abs(y - p[1]) / A,
              c =
                dx * 0.8 +
                dy * 0.75 +
                (dy > 0.004 && dy < 0.09 ? 0.5 : 0) +
                (dy > dx * 1.6 ? 0.5 : 0) +
                (dy > 0.004 && dy < dx * 0.16 ? 0.45 : 0) +
                (i ? edge : 0) +
                amb[i] +
                Math.max(0, Math.hypot(dx, dy) - 2) * 2;
            if (c < tc) {
              tc = c;
              t = p;
            }
          }
          if (!t || tc > 5) continue;
          const b = boxOf({ ...l, side: s, x, y }, A);
          if (
            b.box[0] < wb[0] + 0.04 * A ||
            b.box[2] > wb[2] - 0.04 * A ||
            b.box[1] < wb[1] + 0.04 * A ||
            b.box[3] > wb[3] - 0.04 * A
          )
            continue;
          const n = ink([b.box[0] - 0.05 * A, b.box[1] - 0.02 * A, b.box[2] + 0.05 * A, b.box[3] + 0.02 * A]),
            m = solid(b.box);
          let c = tc + (n ? 1.6 + 0.12 * n : 0) + (m ? 5 + 0.4 * m : 0);
          const mid = [(b.box[0] + b.box[2]) / 2, (b.box[1] + b.box[3]) / 2];
          if (lots.some(z => inside(mid, z))) c += 1.1;
          all.push({ c, b, t, s, x, y });
        }
      }
    all.sort((a, b) => a.c - b.c);
    const top = all.slice(0, 70);
    top.forEach(k => {
      const e = [end_(k.x, k.s), k.y];
      if (pat.length && onPat(k.b.box)) k.c += 1.6;
      let n = 0;
      for (const [a, b] of seg) {
        const z = segX(a, b, k.t, e);
        if (z && dist(z, k.t) > 0.04 * A) n++;
      }
      k.c += Math.min(1.6, n * 0.25);
      for (const o of bx) if (!inBox(k.t, o) && cutsBox(k.t, e, o)) k.c += 1.5;
      k.e = e;
    });
    top.sort((a, b) => a.c - b.c);
    return top.slice(0, 45);
  });
  const put = done.map(o => ({ b: o, t: o.tip || o.u, e: [end_(o.x, o.s), o.y], x: o.x, y: o.y, s: o.s })),
    pick = todo.map(() => null),
    cost = (k, i) => {
      let c = k.c,
        mates = 0,
        near_ = 0;
      const see = o => {
        if (!o) return;
        const a = k.b.box,
          b = o.b.box;
        if (hit(a, b, 0.05 * A)) c += 20;
        if (cutsBox(k.t, k.e, b)) c += 6;
        if (cutsBox(o.t, o.e, a)) c += 6;
        if (segX(k.t, k.e, o.t, o.e)) c += 5;
        if (o.s === k.s && Math.abs(o.y - k.y) < 4 * A) {
          const d = Math.abs(o.x - k.x) / A;
          if (d < 0.02) mates++;
          else if (d < 1.5) near_++;
        }
      };
      put.forEach(see);
      pick.forEach((o, j) => j !== i && see(o));
      const w = drag && LASTL.get(todo[i].key);
      if (w && w[0] === k.s && Math.abs(w[1] - k.x) < 0.02 * A) c -= 1.5;
      return c - 0.55 * Math.min(3, mates) + 0.35 * Math.min(3, near_);
    };
  const order = todo.map((_, i) => i).sort((a, b) => cand[a].length - cand[b].length || todo[a].u[1] - todo[b].u[1]);
  for (let pass = 0; pass < 6; pass++) {
    let ch = false;
    order.forEach(i => {
      let b = null,
        bc = 1e9;
      cand[i].forEach(k => {
        if (k.c - 3.2 >= bc) return;
        const c = cost(k, i);
        if (c < bc - 1e-6) {
          bc = c;
          b = k;
        }
      });
      if (b !== pick[i]) {
        pick[i] = b;
        ch = true;
      }
    });
    if (!ch) break;
  }
  if (!drag) todo.forEach((l, i) => pick[i] && LASTL.set(l.key, [pick[i].s, pick[i].x]));
  return [
    ...done,
    ...todo.map((l, i) => {
      const k = pick[i];
      return k
        ? { ...k.b, tip: k.t, bare: false }
        : boxOf({ ...l, side: 1, x: l.u[0] + 0.05 * A, y: l.u[1], bare: true }, A);
    })
  ];
}
const boxOf = (l, A) => {
    const R = l.side ? l.side > 0 : l.x >= l.u[0],
      s = R ? 1 : -1,
      w = Math.max(0, ...l.l.map(t => lw_(t, S2))) * A + 0.04 * A;
    return {
      ...l,
      R,
      s,
      box: R
        ? [l.x - 0.1 * A, l.y - 0.1 * A, l.x + w, l.y + Math.max(1, l.l.length) * 0.14 * A - 0.04 * A]
        : [l.x - w, l.y - 0.1 * A, l.x + 0.1 * A, l.y + Math.max(1, l.l.length) * 0.14 * A - 0.04 * A]
    };
  },
  curLabels = () =>
    ds ? dLabels(byId(ds)) : onDetail() ? [] : pg(cs).labels && !inSite() ? labels(cs, D.scale) : [];
const mean = o => {
  const b = bbox(flat(o.pts, true));
  return [(b[0] + b[2]) / 2, b[1] + (b[3] - b[1]) * 0.3];
};
function labelPrims(l, A, col = INK) {
  if (l.tag) return tagPrims(l, A, col);
  const out = [],
    e = [l.x - l.s * 0.04 * A, l.y];
  if (!l.bare) leader(out, [e, [e[0] - l.s * 0.12 * A, l.y], l.tip || l.u], A, col);
  l.l.forEach((t, i) =>
    out.push(
      text([l.x + l.s * 0.02 * A, l.y + 0.03 * A + i * 0.14 * A], t.toUpperCase(), S2 * A, l.R ? 'start' : 'end', {
        col,
        halo: 1
      })
    )
  );
  return out;
}
