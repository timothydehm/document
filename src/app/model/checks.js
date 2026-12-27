// What is worth a look before the set goes out
// how tidy each sheet is: things off the lines, things on top of each other, arrows that cross
const messy = s =>
    on_(s, () => [
      ...onPg(s)
        .filter(f => !isIns(f) || f.hand)
        .filter(offGrid),
      ...(s.kind === 'plan' && s.labels
        ? labels(s.id, layOf(s).scale).filter(l => l.o && l.o.dx !== undefined && !l.o.g && labOff(s, l))
        : [])
    ]),
  labOff = (s, l) => {
    const A = layOf(s).scale,
      k = (geo(s).u([l.x, l.y])[0] - s.x) / D.scale,
      e = l.R ? 0 : 0.3;
    return Math.abs(l.tag ? tagOff(k, l.w / A) : onX(k + e) - e - k) > 0.04;
  };

let NOK = [];
function checks() {
  return inPar(null, () => {
    const out = drainChecks(),
      tbd_ = v => /finish[^.]*\b(tbd|to be determined)|\btbd\b[^.]*finish|determine[^.]*finish/i.test(v || ''),
      go = (p, l) =>
        Object.assign(
          () => {
            if (p && p.id !== ap) goPage(p);
            const q = l || [];
            sel = new Set(q.map(o => o.id));
            if (q.length && !onDetail()) {
              const b = bbox(q.flatMap(o => corners(bounds(o))).map(AS.out)),
                m = 1.2 * D.scale;
              fitTo([b[0] - m, b[1] - m, b[2] + m, b[3] + m]);
            }
            over();
            panel();
          },
          { at: l, pg: p && p.id }
        ),
      whole = f =>
        plans().find(p => p.when === 'after' && scope(p) === null && f(p)) ||
        plans().find(p => p.when === 'after') ||
        pg(cs),
      lib = t => Object.assign(() => deskOpen(t.id), { t: t.id }),
      n = (k, s) => k + ' ' + s + (k > 1 ? 's' : ''),
      new_ = real(1).filter(o => o.in && o.type !== undefined && !isG(o)),
      pl = new_.filter(isPlant),
      pp = whole(p => p.focus.includes('plant')),
      mp = whole(p => p.focus.includes('ground'));
    D.types
      .filter(
        t =>
          usedT().has(t.id) &&
          canF(t) &&
          usualF(t) &&
          (tbd_(t.notes) || D.items.some(o => o.type === t.id && (tbd_(o.note) || tbd_(o.say))))
      )
      .forEach(t => out.push([t.name + ': finish set, note says undecided', lib(t)]));
    const used = [...new Set(pl.map(o => o.type))].map(ty);
    used.forEach(t => {
      const m = [
        ['botanical', 'botanical name'],
        ['size', 'planting size'],
        ['root', 'root type']
      ]
        .filter(([k]) => schedCols().includes(k) && !t[k])
        .map(x => x[1]);
      if (m.length) out.push([t.name + ' (' + t.id + ') has no ' + m.join(' or '), lib(t)]);
    });
    used.forEach((t, i) => {
      const d = used
        .slice(0, i)
        .find(x => x.botanical && x.botanical.toLowerCase() === String(t.botanical).toLowerCase());
      if (d) out.push([d.id + ' and ' + t.id + ': duplicate plant', lib(t)]);
    });
    const pts = new_.filter(o => o.k === 'point'),
      dup = pts.filter((o, i) => pts.some((x, j) => j < i && x.type === o.type && dist([x.x, x.y], [o.x, o.y]) < 6));
    if (dup.length) out.push([n(dup.length, 'item') + ' duplicated in place', go(isPlant(dup[0]) ? pp : mp, dup)]);
    const lots = D.sites.map(s => flat(s.pts, true)),
      out_ = new_.filter(
        o =>
          (o.k === 'point' && !lots.some(l => inside([o.x, o.y], l))) ||
          (o.pts &&
            ty(o.type).plan !== 'base' &&
            !flat(o.pts, closed(o)).some(p => lots.some(l => inside(p, l) || near([...l, l[0]], p, false).d < 6)))
      );
    if (out_.length)
      out.push([n(out_.length, 'item') + ' outside the property line', go(isPlant(out_[0]) ? pp : mp, out_)]);
    const hard = resolve(1).filter(
        r => (r.o && ty(r.type).group === 'Hardscape') || (r.o && ty(r.type).look === 'building')
      ),
      inh = pl.filter(o => o.k === 'point' && hard.some(r => inRings([o.x, o.y], r.ps)));
    if (inh.length) out.push([n(inh.length, 'plant') + ' in paving or a building', go(pp, inh)]);
    // nothing comes out by itself any more, so say when new paving lies on old paving that stays
    {
      const old = resolve(0).filter(r => r.o && !r.o.out && !r.ring && !r.band && hardT(ty(r.type))),
        over_ = resolve(1).filter(
          r => r.o && r.o.in && !r.ring && !r.band && hardT(ty(r.type)) && ty(r.type).fill !== 'boards'
        ),
        l = old.filter(r =>
          over_.some(
            q =>
              r.ps.length &&
              q.ps.length &&
              meet(boxP(r.ps), boxP(q.ps), 0) &&
              sf(op('ctIntersection', r.ps, q.ps)) > 4
          )
        ),
        dp = plans().find(p => p.when === 'remove');
      if (l.length && dp)
        out.push([
          'Existing ' +
            [...new Set(l.map(r => ty(r.type).name.toLowerCase()))].join(', ') +
            ' under new work, not marked to remove',
          go(
            dp,
            l.map(r => r.o)
          )
        ]);
    }
    const loose = D.items.filter(o => o.k === 'dim' && !o.only && (!o.ra || (!o.rb && !o.rad)));
    if (loose.length)
      out.push([
        n(loose.length, 'dimension') +
          ' not tied to anything, so ' +
          (loose.length > 1 ? 'they' : 'it') +
          ' won’t follow a change',
        go(
          plans().find(p => p.id === loose[0].set) || mp,
          loose.filter(o => o.set === loose[0].set)
        )
      ]);
    const nd = wants().filter(k => !aboutOf(k));
    NOK = nd.slice();
    const A = D.scale;
    D.frames
      .filter(f => f.on && isD(f) && !isIns(f))
      .forEach(f => {
        const s = byId(f.on),
          b = fBox(f),
          w = win(s);
        if (
          b[0] < s.x + (w[0] - 0.02) * A ||
          b[1] < s.y ||
          b[2] > s.x + (w[2] + 0.02) * A ||
          b[3] > s.y + (w[3] + 0.02) * A
        )
          out.push([
            f.title + ' exceeds sheet ' + sheetNo(s),
            () => {
              goPage(s);
              sel = new Set([f.id]);
              over();
              panel();
            }
          ]);
      });
    {
      const g = ground(),
        e = earth(),
        gp = plans().find(p => showG(p) && p.when === 'after'),
        at1 = l => go(gp || mp, l);
      if (e.spill > 10)
        out.push([
          'Grading runs ' + Math.round(e.spill).toLocaleString() + ' SF past the property line',
          at1(g.shapes.map(x => x.o))
        ]);
      const st = g.shapes.filter(x => x.run < 3 && (x.h != null || x.rise));
      if (st.length)
        out.push([
          [...new Set(st.map(x => ty(x.o.type).name))].join(', ') + ': slope steeper than 3:1',
          at1(st.map(x => x.o))
        ]);
      g.walls
        .filter(w => ty(w.o.type).look === 'wall' && w.o.in)
        .forEach(w => {
          let m = 0;
          segs(w.o.pts, w.o.closed).forEach(s => {
            const n = Math.max(2, Math.ceil(slen(s) / 48));
            for (let i = 1; i < n; i++) {
              const p = at(s, i / n),
                u = V.n(tan(s, i / n));
              m = Math.max(m, Math.abs(g.newF(...V.add(p, u, w.w + 3)) - g.newF(...V.add(p, u, -w.w - 3))));
            }
          });
          const h = ty(w.o.type).height_ft;
          if (m > h + 0.1)
            out.push([ty(w.o.type).name + ' is ' + fmt(h * 12) + ' tall but holds back ' + fmt(m * 12), at1([w.o])]);
        });
    }
    if (used.length && !plans().some(p => p.when === 'after' && p.focus.includes('plant') && sideOf(p)))
      out.push([
        'No planting schedule',
        () => {
          goPage(pp);
          showSetting('Notes', 'Turn on Schedule.');
        }
      ]);
    if (D.sites.length > 1 && D.sites.some(s => !s.name)) out.push(['Site has no name', pickSite]);
    if (bid().some(r => /^(rm|mv):/.test(r.key)) && !plans().some(q => q.when === 'remove' || remOn(q)))
      out.push([
        'Demolition not shown on any sheet',
        () => {
          goPage(mp);
          showSetting('Demolition', 'Turn on Demolition, or add a demolition plan.');
        }
      ]);
    if (D.hide.length)
      out.push(['Hidden: ' + D.hide.join(', '), () => showSetting('Hidden', 'Check a box to show.')]);
    if (!D.tb.address) out.push(['No address', nameProject]);
    return out;
  });
}
const marks = (A, set) => [
  ...calls(A, set),
  ...D.frames
    .filter(f => f.t === 'section' && f.set === set)
    .flatMap(f => {
      const u = V.unit(V.sub(f.b, f.a)),
        e = 0.18 * A;
      const n_ = [u[1], -u[0]];
      return [
        path([V.add(f.a, u, -e), f.b.map((x, i) => x + u[i] * e)], 'light', A, {
          dash: [0.2 * A, 0.06 * A, 0.05 * A, 0.06 * A],
          col: INK
        }),
        ...[V.add(f.a, u, -e), V.add(f.b, u, e)].flatMap(p => [
          path([p, V.add(p, n_, 0.2 * A)], 'light', A),
          tip(
            V.add(p, n_, 0.2 * A),
            n_.map(v => -v),
            A
          )
        ]),
        ...[f.a, f.b].map((p, i) =>
          text(V.add(p, u, i ? e * 1.7 : -e * 1.7), f.mark || 'A', S3 * A, 'middle', { col: INK, d: [0, 0.04 * A] })
        )
      ];
    })
];
