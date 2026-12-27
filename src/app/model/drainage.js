// Which way paving drains, and how steeply
// The percent belongs to the material, the direction to the piece. A piece can have its own percent when it needs one.
const drains = t => !!t && t.plan === 'ground' && layersOf(t.layers).length > 0 && !/soil|mulch/i.test(layText(t)),
  fallOf = o => +(o.fall ?? (ty(o.type).drain_pct || 1.5)),
  fmtP = p => Math.round(p * 10) / 10 + '%',
  falls = () => items().filter(o => o.fa != null && o.in && o.pts && drains(ty(o.type)) && !hidden(o)),
  dirOf = a => [Math.cos(rad(a)), Math.sin(rad(a))],
  showFall = (p, o) =>
    p.when === 'after' &&
    (p.focus.includes('grade') || p.focus.includes('ground')) &&
    (scope(p) === null || parOf(o) === scope(p));
const ringsOf = o =>
  cached('rg' + o.id, () => {
    const r = resolve(1).find(r => r.o && !r.ring && r.o.id === o.id);
    return r ? r.ps : [];
  });
// true to an edge, or straight across it, when the arrow is nearly there already
function trueDir(o, a) {
  let b = null;
  segs(o.pts, closed(o)).forEach(s => {
    if (s.k) return;
    const u = tan(s, 0.5),
      e = (Math.atan2(u[1], u[0]) * 180) / Math.PI;
    [0, 90, 180, 270].forEach(k => {
      const d = ((((e + k - a) % 360) + 540) % 360) - 180;
      if (Math.abs(d) < 9 && (!b || Math.abs(d) < Math.abs(b))) b = d;
    });
  });
  return r2((((b === null ? Math.round(a / 5) * 5 : a + b) % 360) + 360) % 360);
}
// first guess: the way the finished ground falls, or across the short side toward the nearer lot line
function autoDir(o) {
  const c = fallAt(o, 240),
    g = ground(),
    e = 60,
    gx = (g.newF(c[0] - e, c[1]) - g.newF(c[0] + e, c[1])) / (e / 6),
    gy = (g.newF(c[0], c[1] - e) - g.newF(c[0], c[1] + e)) / (e / 6);
  if (Math.hypot(gx, gy) > 0.006) return trueDir(o, (Math.atan2(gy, gx) * 180) / Math.PI);
  const s = segs(o.pts, closed(o)).sort((a, b) => slen(b) - slen(a))[0],
    u = tan(s, 0.5),
    l = sites().find(x => inside(c, flat(x.pts, true))) || sites()[0],
    reach = v => {
      let m = 1e9;
      const q = flat(l.pts, true);
      q.forEach((a, i) => {
        const z = segX(c, V.add(c, v, 1e5), a, q[(i + 1) % q.length]);
        if (z) m = Math.min(m, dist(c, z));
      });
      return m;
    },
    n = V.n(u),
    v = reach(n) <= reach(n.map(x => -x)) ? n : n.map(x => -x);
  return r2(((Math.atan2(v[1], v[0]) * 180) / Math.PI + 360) % 360);
}
// the clearest spot on the piece for its arrow
function fallAt(o, A) {
  return cached('fl' + o.id + '|' + A, () => {
    const R_ = ringsOf(o),
      E_ = R_.flatMap(q => {
        const l = frC(q);
        return l.map((a, i) => [a, l[(i + 1) % l.length]]);
      }),
      b = E_.length ? bbox(E_.map(e => e[0])) : bounds(o),
      m = mean(o),
      pts = items().filter(
        x =>
          x.k === 'point' &&
          (x.in || !x.out) &&
          !isPlant(x) &&
          !isG(x) &&
          x.x > b[0] - 60 &&
          x.x < b[2] + 60 &&
          x.y > b[1] - 60 &&
          x.y < b[3] + 60
      );
    const cuts = D.frames.filter(f => f.t === 'section').map(f => [f.a, f.b]);
    let best = null;
    const N = 22,
      W = b[2] - b[0],
      H = b[3] - b[1];
    for (let i = 0; i < N; i++)
      for (let j = 0; j < N; j++) {
        const p = [b[0] + (W * (i + 0.5)) / N, b[1] + (H * (j + 0.5)) / N];
        if (E_.length && !inRings(p, R_)) continue;
        let d = 0.3 * A;
        E_.forEach(e => {
          d = Math.min(d, segD(p, e[0], e[1]));
        });
        let k = 0.34 * A;
        pts.forEach(x => {
          k = Math.min(k, dist(p, [x.x, x.y]) - wide(x) * 6);
        });
        cuts.forEach(e => {
          k = Math.min(k, segD(p, e[0], e[1]) * 1.5);
        });
        const s = d * 2 + k * 1.9 - 6 * Math.max(0, 0.12 * A - d) - dist(p, m) * 0.12;
        if (!best || s > best.s) best = { s, p };
      }
    return best ? best.p : [m[0], m[1]];
  });
}
function fallPrims(A, set) {
  const p = pg(set),
    out = [];
  if (!p || p.kind !== 'plan') return out;
  falls()
    .filter(o => showFall(p, o))
    .forEach(o => {
      const c = fallAt(o, A),
        u = dirOf(o.fa),
        R_ = ringsOf(o),
        ob = items()
          .filter(x => x.k === 'point' && x.in && !isPlant(x) && !isG(x) && dist([x.x, x.y], c) < 0.6 * A)
          .map(x => corners(bounds(x))),
        run = v => {
          let t = 0.1;
          while (t < 0.22 && (q => inRings(q, R_) && !ob.some(b => inside(q, b)))(V.add(c, v, (t + 0.03) * A)))
            t += 0.015;
          return t;
        },
        L = Math.min(run(u), run(u.map(v => -v))) * A,
        a = V.add(c, u, -L),
        b = V.add(c, u, L);
      out.push(
        path([a, b], 'light', A, { col: INK }),
        tip(
          b,
          u.map(v => -v),
          A
        ),
        text(c, fmtP(fallOf(o)), S1 * A, 'middle', { along: u, halo: 1, d: [0, -0.04 * A] })
      );
    });
  return out;
}
const drainText = id => {
  const l = items().filter(o => o.type === id && o.fa != null && o.in && drains(ty(id)));
  if (!l.length) return '';
  const p = [...new Set(l.map(o => fmtP(fallOf(o))))].sort((a, b) => parseFloat(a) - parseFloat(b));
  return 'sloped ' + p.join(' or ') + ' to drain';
};
const setDrain = (o, a) =>
  commit(() => {
    o.fa = a ?? autoDir(o);
  });
function startDrain() {
  const o = one();
  if (onDetail()) return say('Open a plan sheet.');
  if (o && o.pts && o.in && drains(ty(o.type)) && !isF(o) && o.fa == null) {
    setDrain(o);
    return say('Slope set.');
  }
  setTool('fall');
  say('Pick high side, then low side.');
}
function drainFields(k, o) {
  if (!o.in || !drains(ty(o.type))) return;
  if (o.fa == null) return k.act('Slope', () => setDrain(o));
  k.text('Drains at', fmtP(fallOf(o)), v => {
    const n = parseFloat(v);
    commit(() => {
      if (!v.trim()) {
        delete o.fa;
        delete o.fall;
      } else if (n > 0) {
        if (Math.abs(n - (ty(o.type).drain_pct || 1.5)) < 0.001) delete o.fall;
        else o.fall = Math.min(25, r2(n));
      }
    });
  });
  k.act('Flip slope', () => setDrain(o, (o.fa + 180) % 360));
  k.act('Remove slope', () =>
    commit(() => {
      delete o.fa;
      delete o.fall;
    })
  );
}
function drainClick(p) {
  if (!dr.length) {
    const l = items().filter(o => o.in && o.pts && drains(ty(o.type))),
      o = T.id ? byId(T.id) : l.find(o => inRings(xy(p), ringsOf(o)));
    if (!o) return say('Pick a paved surface.');
    T.id = o.id;
    dr = [p];
    over();
    return say('Pick low side.');
  }
  const o = byId(T.id),
    a = xy(dr[0]),
    b = xy(p);
  if (dist(a, b) < 6) return say('Points too close.');
  const v = V.sub(b, a),
    d = (Math.atan2(v[1], v[0]) * 180) / Math.PI;
  setTool('select');
  sel = new Set([o.id]);
  setDrain(o, free_ ? r2((d + 360) % 360) : trueDir(o, d));
  say('Drains ' + fmtP(fallOf(o)) + ' slope set.');
}
// too steep to cross, too flat to drain, or pointing uphill
function drainChecks() {
  const out = [],
    at1 = l =>
      Object.assign(
        () => {
          sel = new Set(l.map(o => o.id));
          lk = LV = null;
          const s = plans().find(s => showFall(s, l[0]));
          if (s) goPage(s);
          over();
          panel();
        },
        { at: l }
      ),
    l = falls(),
    g = l.length ? ground() : null,
    nm = q => [...new Set(q.map(o => ty(o.type).name))].join(', ');
  if (!l.length) return out;
  const flat_ = l.filter(o => fallOf(o) < 1),
    st = l.filter(o => {
      const p = fallOf(o);
      if (p <= 2.09) return false;
      if (p > 5) return true;
      const s = segs(o.pts, closed(o)).sort((a, b) => slen(b) - slen(a))[0],
        b = bounds(o),
        long = o.k !== 'area' || Math.max(b[2] - b[0], b[3] - b[1]) > 2.5 * Math.min(b[2] - b[0], b[3] - b[1]);
      return !long || Math.abs(V.dot(tan(s, 0.5), dirOf(o.fa))) < 0.7;
    }),
    up = l.filter(o => {
      const c = fallAt(o, 240),
        u = dirOf(o.fa),
        z = g.newF(...V.add(c, u, 48)) - g.newF(...V.add(c, u, -48));
      return (z / 8) * 100 > 0.5;
    });
  if (flat_.length) out.push([nm(flat_) + ': slope under 1%', at1(flat_)]);
  if (st.length) out.push([nm(st) + ': exceeds accessible slope', at1(st)]);
  if (up.length) out.push([nm(up) + ': drains uphill', at1(up)]);
  return out;
}
