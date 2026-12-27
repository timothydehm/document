// Shadows: how far each thing's shadow reaches follows from its height, the hour and which way is north
const SHADE = 0.2,
  SEASONS = { summer: ['Summer', 172], spring: ['Spring and fall', 80], winter: ['Winter', 355] },
  HOURS = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18],
  hourName = h => (h > 12 ? h - 12 : h) + (h < 12 ? ' am' : ' pm'),
  sunOf = () => ({ hour: 16, season: 'summer', ...D.sun });
// where the sun is: degrees above the horizon, and clockwise from north
function sunAt({ hour, season }) {
  const lat = rad(+D.loc.lat || 40),
    lon = +D.loc.lon || 0,
    tilt = rad(23.45) * Math.sin((2 * Math.PI * (SEASONS[season][1] - 80)) / 365),
    // the clock runs an hour ahead except in winter, and the sun is late toward the west of a time zone
    late = (season === 'winter' ? 0 : 1) - (lon / 15 - Math.round(lon / 15)),
    turn = rad((hour - late - 12) * 15),
    up = Math.asin(Math.sin(lat) * Math.sin(tilt) + Math.cos(lat) * Math.cos(tilt) * Math.cos(turn)),
    az = Math.atan2(
      -Math.sin(turn) * Math.cos(tilt),
      Math.sin(tilt) * Math.cos(lat) - Math.cos(tilt) * Math.sin(lat) * Math.cos(turn)
    );
  return { up: (up * 180) / Math.PI, az: ((az * 180) / Math.PI + 360) % 360 };
}
// how far the shadow of something one inch high reaches on the plan
const shadeV = () => {
  const s = sunAt(sunOf()),
    a = rad(s.az + 180 + (+D.loc.north || 0)),
    // a sun on the horizon would throw shadows across the whole sheet
    l = 1 / Math.tan(rad(Math.max(s.up, 12)));
  return [Math.sin(a) * l, -Math.cos(a) * l];
};
const canShade = o =>
    o.type !== undefined &&
    !o.only &&
    !isG(o) &&
    !['base', 'detail', 'grade'].includes(ty(o.type).plan) &&
    !['lawn', 'edging'].includes(ty(o.type).look),
  // a bed is as tall as what grows in it
  isBed = o => o.k === 'area' && ty(o.type).look === 'mulch',
  growsIn = o =>
    cached('gi' + o.id, () => {
      const l = flat(o.pts, true);
      return D.items.filter(
        x => !x.only && isPlant(x) && !x.in === !o.in && circlesOf(x).some(c => inside([c[0], c[1]], l))
      );
    }),
  // feet. One with no height of its own gets what is usual for its kind
  shadeH = o => {
    const t = ty(o.type);
    return (
      tall(o) ||
      { meadow: 2, mulch: 1.5, footprint: 9, building: 12, bench: 1.5 }[t.look] ||
      (o.k === 'area' ? 0.5 : 3)
    );
  },
  hasSize = o => canShade(o) && (tall(o) > 0 || isFoot(o)),
  shaded = () => D.items.some(o => o.shade && !o.only);
function setShade(l, on) {
  commit(() =>
    l.filter(canShade).forEach(o => {
      if (on) o.shade = 1;
      else delete o.shade;
    })
  );
}
// everything that stands up, or nothing
function shadeAll() {
  const on = !shaded(),
    l = D.items.filter(o => (on ? hasSize(o) : o.shade));
  if (!l.length) return say('Nothing here has a height yet.');
  setShade(l, on);
  say(on ? 'Shadows on for ' + l.length + (l.length === 1 ? ' thing.' : ' things.') : 'Shadows off.');
}
const shadeCmd = () => {
  const l = picked().filter(canShade);
  if (!l.length) return shadeAll();
  setShade(l, !l.every(o => o.shade));
};
const slid = (p, v) => p.map(q => ({ X: Math.round(q.X + v[0] * K), Y: Math.round(q.Y + v[1] * K) })),
  // what an outline covers while it slides from one place to another
  swept = (ps, a, b) => {
    const A = ps.map(p => slid(p, a)),
      B_ = ps.map(p => slid(p, b)),
      out = [...A, ...B_];
    A.forEach((p, i) =>
      p.forEach((q, j) => {
        const n = (j + 1) % p.length,
          r = [q, p[n], B_[i][n], B_[i][j]];
        if (CL.Clipper.Area(r) < 0) r.reverse();
        out.push(r);
      })
    );
    return op('ctUnion', out, []);
  },
  disc = (c, r, n = 48) => toC(Array.from({ length: n }, (_, i) => V.add(c, V.rot([r, 0], (i * 2 * Math.PI) / n)))),
  // a crown is an egg on a trunk. Its shadow is an oval, longer as the sun drops
  crown = ([x, y, r], h, tree, v, z) => {
    const mid = h * (tree ? 0.62 : 0.5) - z,
      half = h * (tree ? 0.38 : 0.5),
      l = Math.hypot(...v),
      u = l ? [v[0] / l, v[1] / l] : [1, 0],
      long = Math.hypot(r, half * l),
      c = V.add([x, y], v, Math.max(0, mid)),
      out = [
        toC(
          Array.from({ length: 48 }, (_, i) => {
            const a = (i * Math.PI) / 24;
            return V.add(V.add(c, u, Math.cos(a) * long), V.n(u), Math.sin(a) * r);
          })
        )
      ];
    if (tree) {
      const w = Math.max(3, r * 0.045),
        n = V.n(u);
      out.push(toC([V.add([x, y], n, w), V.add(c, n, w), V.add(c, n, -w), V.add([x, y], n, -w)]));
    }
    return out;
  },
  // an evergreen comes to a point
  spire = ([x, y, r], h, v, z) => {
    const k = Math.max(0, h - z),
      tip = V.add([x, y], v, k),
      q = Array.from({ length: 48 }, (_, i) => V.add([x, y], V.rot([r * Math.min(1, k / h), 0], (i * Math.PI) / 24)));
    return op('ctUnion', [toC(q), ...q.map((a, i) => toC([a, q[(i + 1) % 48], tip]))], []);
  };
// the outline something stands on. Of a shape partly under another, only what shows. seen: what each shape is cut down to on this sheet
function footOf(o, seen) {
  const t = ty(o.type);
  if (seen && seen.has(o.id)) return seen.get(o.id);
  if (o.k === 'area') return op('ctUnion', [toC(flat(o.pts, true))], []);
  if (o.k === 'line')
    return isBand(o) ? bandC(o) : op('ctUnion', faces2(o, Math.max(2, thickOf(t, o) || 0)).map(toC), []);
  const l = [];
  itemPrims({ ...o, quiet: 1 }, 24, INK).forEach(p => {
    if (p.k === 'circ') l.push(disc(p.c, p.r));
    else if (p.k === 'path' && p.closed) l.push(toC(flat(p.pts, true)));
  });
  return op('ctUnion', l.length ? l : [disc([o.x, o.y], wide(o) * 6)], []);
}
// each thing that casts a shadow: its outline from above, its height, and what it darkens at a given height
function casters(l, v, seen) {
  const on = new Set(l.filter(o => o.shade && canShade(o))),
    grown_ = new Set([...on].filter(isBed).flatMap(growsIn));
  return (
    l
      .filter(o => on.has(o) || grown_.has(o) || ty(o.type).look === 'building')
      // on a sheet without its plants, a bed stands for them
      .filter(o => !(isBed(o) && growsIn(o).some(x => l.includes(x))))
      .map(o => {
        const h = shadeH(o) * 12,
          casts = on.has(o) || grown_.has(o),
          look = ty(o.type).look;
        if (joins(o)) {
          const C = circlesOf(o);
          return {
            h,
            casts,
            foot: C.map(c => disc(c, c[2])),
            at: z => C.flatMap(c => (look === 'evergreen' ? spire(c, h, v, z) : crown(c, h, look === 'tree', v, z)))
          };
        }
        const foot = footOf(o, seen),
          // a roof on posts lets the light in under it
          low = isFoot(o) ? h - 10 : 0;
        return {
          h,
          casts,
          foot,
          at: z =>
            swept(
              foot,
              V.rot(v, 0).map(q => q * Math.max(0, low - z)),
              v.map(q => q * (h - z))
            )
        };
      })
  );
}
// A shadow lands on the ground, or on whatever lower thing it meets, a little shorter there
function shadowPrims(l, key, seen) {
  if (!l.some(o => o.shade)) return [];
  const v = shadeV(),
    k = [
      'sh',
      key,
      v,
      ...l
        .filter(canShade)
        .map(o => [
          o.id,
          o.shade,
          (o.shade && seen && seen.get(o.id)) || 0,
          o.pts || [o.x, o.y],
          o.closed,
          o.rot,
          shadeH(o),
          wide(o),
          o.type,
          ty(o.type).look,
          o.sp
        ])
    ];
  const R = NAT_.keep(JSON.stringify(k), () => {
    const C = casters(l, v, seen),
      levels = [...new Set(C.map(c => c.h))].sort((a, b) => b - a),
      out = [];
    let above = [];
    [...levels, 0].forEach(z => {
      const from = C.filter(c => c.casts && c.h > z + 0.5),
        here = z
          ? op(
              'ctUnion',
              C.filter(c => c.h === z).flatMap(c => c.foot),
              []
            )
          : null;
      if (from.length) {
        let s = op(
          'ctUnion',
          from.flatMap(c => c.at(z)),
          []
        );
        if (here) s = op('ctIntersection', s, here);
        if (above.length) s = op('ctDifference', s, above);
        out.push(...s);
      }
      if (here) above = above.length ? op('ctUnion', above, here) : here;
    });
    return op('ctUnion', out, []).map(frC);
  });
  return R.length ? [{ k: 'poly', R, fill: '#141414', op: SHADE, clear: 1 }] : [];
}
