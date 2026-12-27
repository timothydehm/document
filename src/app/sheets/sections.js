// Sections: cut a line and read the project along it
const section = f =>
  cached('s' + f.id, () =>
    inPar(null, () => {
      const p = phOf(f.set),
        L = dist(f.a, f.b),
        line = { a: f.a, b: f.b, k: 0 },
        R_ = resolve(p),
        ts = [0, 1],
        g = ground(),
        X = f.vx || 1,
        u = V.unit(V.sub(f.b, f.a)),
        lk_ = [u[1], -u[0]],
        deep = (f.deep || 0) * 12,
        ref = Math.round(g.exF(...at(line, 0.5)));
      R_.forEach(r =>
        r.ps.forEach(q => {
          const w = frC(q);
          w.forEach((a, i) =>
            cross(line, { a, b: w[(i + 1) % w.length], k: 0 }).forEach(x =>
              ts.push(Math.max(0, Math.min(1, param(line, x))))
            )
          );
        })
      );
      ts.sort((a, b) => a - b);
      const cuts = [];
      for (let i = 1; i < ts.length; i++) {
        if ((ts[i] - ts[i - 1]) * L < 0.5) continue;
        const r = R_.find(r => inRings(at(line, (ts[i] + ts[i - 1]) / 2), r.ps));
        if (!r) continue;
        const z = cuts[cuts.length - 1];
        if (z && z.type === r.type && Math.abs(z.b - ts[i - 1] * L) < 0.6) z.b = ts[i] * L;
        else cuts.push({ type: r.type, a: ts[i - 1] * L, b: ts[i] * L });
      }
      const zs = (s, q = p) => heightAt(q, at(line, Math.max(0, Math.min(1, s / L)))),
        h_ = z => (z - ref) * 12 * X,
        up = [],
        wl = [];
      real(p).forEach(o => {
        if (isG(o) || hidden(o)) return;
        const t_ = ty(o.type);
        if (o.k === 'point' || o.k === 'fill')
          at_(o).forEach(q => {
            const t = param(line, q),
              w = wide(o) * 12,
              v = V.dot(V.sub(q, f.a), lk_),
              near_ = Math.abs(v) <= w / 2;
            if (t >= 0 && t <= 1 && (near_ || (v > 0 && v <= deep)))
              up.push({
                look: t_.look,
                s: t * L,
                w,
                h: tall(o) * 12,
                d: Math.abs(v),
                far: !near_,
                id: o.type,
                o,
                g: h_(heightAt(p, q))
              });
          });
        if (o.k === 'line' && t_.height_ft) {
          segs(o.pts, o.closed).forEach(s =>
            cross(line, s).forEach(x => {
              const c = param(line, x) * L,
                wd = isBand(o) ? (wide(o) * 12) / Math.max(0.25, Math.abs(V.x(tan(s, 0), u))) : 4,
                q = wd / 2 + 2,
                a = zs(c - q),
                b = zs(c + q);
              if (t_.look === 'wall') {
                wl.push({ a: c - wd / 2, b: c + wd / 2, za: a, zb: b });
                up.push({
                  look: 'wall',
                  s: c,
                  w: wd,
                  h: t_.height_ft * 12,
                  d: 0,
                  g: h_(Math.min(a, b)),
                  top: Math.min(a, b) + t_.height_ft,
                  id: o.type,
                  o
                });
              } else up.push({ look: t_.look, s: c, w: wd, h: t_.height_ft * 12, d: 0, g: h_(zs(c)), id: o.type, o });
            })
          );
          if (deep && !isBand(o))
            segs(flat(o.pts, o.closed), o.closed).forEach(s => {
              const k = q => [V.dot(V.sub(q, f.a), u), V.dot(V.sub(q, f.a), lk_)];
              let [a, b] = [k(s.a), k(s.b)];
              if (Math.abs(b[0] - a[0]) < 24) return;
              if (a[0] > b[0]) [a, b] = [b, a];
              const y = x => a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]),
                x0 = Math.max(0, a[0]),
                x1 = Math.min(L, b[0]);
              if (x1 - x0 < 12 || y(x0) < 2 || y(x1) < 2 || y(x0) > deep || y(x1) > deep) return;
              const n = Math.max(1, Math.ceil((x1 - x0) / ((t_.spacing_ft || 8) * 12)));
              up.push({
                look: 'run',
                s: (x0 + x1) / 2,
                w: x1 - x0,
                h: t_.height_ft * 12,
                d: (y(x0) + y(x1)) / 2,
                far: true,
                id: o.type,
                o,
                g: 0,
                P: Array.from({ length: n + 1 }, (_, i) => {
                  const x = x0 + ((x1 - x0) * i) / n;
                  return [x, h_(heightAt(p, V.add(V.add(f.a, u, x), lk_, y(x))))];
                })
              });
            });
        }
      });
      up.sort((a, b) => b.d - a.d);
      const n = Math.max(2, Math.min(400, Math.ceil(L / 9))),
        S_ = [...Array.from({ length: n + 1 }, (_, i) => (L * i) / n), ...cuts.flatMap(c => [c.a, c.b])]
          .filter(s => !wl.some(w => s > w.a - 1 && s < w.b + 1))
          .sort((a, b) => a - b),
        P = [
          ...S_.map(s => [s, h_(zs(s))]),
          ...wl.flatMap(w => [
            [w.a, h_(w.za)],
            [w.b, h_(w.zb)]
          ])
        ].sort((a, b) => a[0] - b[0]),
        E_ = g.shapes.length && p ? S_.map(s => [s, h_(zs(s, 0))]) : null,
        on = l => s => {
          let i = 1;
          while (i < l.length - 1 && l[i][0] < s) i++;
          const a = l[i - 1],
            b = l[i];
          return a[1] + (b[1] - a[1]) * Math.max(0, Math.min(1, (s - a[0]) / (b[0] - a[0] || 1)));
        },
        Pz = on(P),
        Ez = E_ && on(E_),
        gap = E_ ? Math.max(...E_.map(q => Math.abs(q[1] - Pz(q[0])))) : 0;
      let back = null;
      if (deep && g.any) {
        back = S_.map(s => {
          let m = -1 / 0;
          const q = at(line, s / L);
          for (let k = 1; k <= 8; k++) m = Math.max(m, h_(heightAt(p, V.add(q, lk_, (deep * k) / 8))));
          return [s, m];
        });
        if (!back.some(q => q[1] > Pz(q[0]) + 1.5 * X)) back = null;
      }
      const lo = Math.min(0, ...P.map(q => q[1]), ...(E_ || []).map(q => q[1])),
        hi = Math.max(0, ...P.map(q => q[1]), ...(E_ || []).map(q => q[1]), ...(back || []).map(q => q[1])),
        top =
          Math.max(
            18 + hi,
            ...up.map(k => (k.P ? Math.max(...k.P.map(q => q[1])) : k.g) + k.h * (k.look === 'wall' ? X : 1)),
            ...cuts.map(c => (ty(c.type).look === 'building' ? Pz((c.a + c.b) / 2) + ty(c.type).height_ft * 12 : 0))
          ) + 12;
      const x0 = Math.min(0, ...up.map(k => k.s - k.w / 2)),
        x1 = Math.max(L, ...up.map(k => k.s + k.w / 2));
      return {
        L,
        x0,
        x1,
        cuts,
        up,
        top,
        down: 30 * Math.max(1, X * 0.7) - lo,
        P,
        Pz,
        E: gap > 0.6 ? E_ : null,
        Ez,
        back,
        ref,
        X,
        any: g.any,
        lo,
        hi
      };
    })
  );
const secPage = () => {
    const n = sheets().filter(x => x.secs).length,
      x = putF({ t: 'sheet', ...pageFrom('Sections'), x: 0, y: 0 });
    if (n) x.title += ' ' + (n + 1);
    const l = D.frames,
      k = sheets()
        .filter(y => y !== x && (y.kind === 'plan' || y.secs))
        .pop();
    l.splice(l.indexOf(x), 1);
    l.splice(l.indexOf(k) + 1, 0, x);
    return x;
  },
  reSec = (x, fn) => {
    commit(() => {
      fn();
      refit(x);
    });
    if (x.on !== ap && onDetail()) {
      flip(byId(x.on));
      sel = new Set([x.id]);
      over();
      panel();
    }
  };
// make one where the drawing needs it, on the sections page
function addSection(a, b, set) {
  const n = D.frames.filter(f => f.t === 'section').length,
    m = String.fromCharCode(65 + (n % 26)),
    W = paperOf()[0] - 1.9,
    L = dist(a, b),
    t = { id: 't' + Math.random(), t: 'section', a: xy(a), b: xy(b), set },
    s = section(t),
    z = (SCALES.find(x => x[1] >= 24 && L / x[1] <= W && (s.top + s.down) / x[1] <= 4.4) ||
      SCALES[SCALES.length - 1])[1];
  addDetail({ t: 'section', a: xy(a), b: xy(b), scale: z, title: 'Section ' + m, mark: m, set }, 1);
  if (secOwn) return secOwn();
  say(onDetail() ? 'Section ' + m + ' added.' : 'Section ' + m + ' added to the Sections sheet.');
}
const flipCut = f => {
    [f.a, f.b] = [f.b, f.a];
  },
  refit = f => {
    memo = new Map();
    const w = win(byId(f.on)),
      W = w[2] - w[0] - 0.4,
      H = w[3] - w[1] - 0.4,
      ok = () => {
        memo = new Map();
        const b = full(f);
        return (b[3] - b[1]) / f.scale <= H && (b[2] - b[0]) / f.scale <= W;
      },
      l = SCALES.map(x => x[1]).filter(z => z >= f.scale);
    for (const z of l) {
      f.scale = z;
      if (ok()) break;
    }
    if (f.hand) return;
    if (!place(f) && D.frames.some(o => o !== f && o.on === f.on && isD(o))) {
      f.on = secPage().id;
      memo = new Map();
      place(f);
    }
  },
  cutAt = (p, tol) =>
    onDetail() || ds
      ? null
      : D.frames
          .filter(f => f.t === 'section' && f.set === cs)
          .map(f => ({ f, d: segD(p, f.a, f.b) }))
          .filter(x => x.d < tol)
          .sort((a, b) => a.d - b.d)
          .map(x => x.f)[0] || null,
  isFig = o => o.k === 'point' && o.type !== undefined && ['person', 'seated', 'treeside'].includes(ty(o.type).look);
