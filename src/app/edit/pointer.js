// The pointer: press, drag, let go, wheel and pinch
const ptr = new Map();
let drag = null;
const loc = e => {
  const r = cv.getBoundingClientRect();
  return [e.clientX - r.left, e.clientY - r.top];
};
// things you move settle into line with their neighbors
function lineUp(d, free) {
  guide = [];
  if (free || (ds && !drag.o.pts)) return d;
  const mv = picked().filter(o => !isF(o) && o.k !== 'site' && o.k !== 'dim');
  if (!mv.length) return d;
  const bx = o =>
    o.k === 'point'
      ? [...AS.R([o.x, o.y]), ...AS.R([o.x, o.y])]
      : o.pts
        ? bbox(flat(o.pts, closed(o)).map(AS.R))
        : null;
  if (!drag.bb) {
    const l = mv.map(bx).filter(Boolean);
    if (!l.length) return d;
    drag.bb = bbox(
      l.flatMap(b => [
        [b[0], b[1]],
        [b[2], b[3]]
      ])
    ).map((n, i) => n - AS.R(drag.done)[i % 2]);
    drag.nb = [
      ...real().filter(
        o => !sel.has(o.id) && !unseen(o) && !isG(o) && o.k !== 'dim' && (ds ? o.only === ds : !o.only)
      ),
      ...(ds ? [] : sites())
    ]
      .map(bx)
      .filter(Boolean);
  }
  const D_ = AS.R(d),
    me = drag.bb.map((n, i) => n + D_[i % 2]),
    lim = 6 / Z,
    ks = (b, i) => (b[i] === b[i + 2] ? [b[i]] : [b[i], (b[i] + b[i + 2]) / 2, b[i + 2]]),
    best = [null, null];
  drag.nb.forEach(b =>
    [0, 1].forEach(i =>
      ks(me, i).forEach((m, a) =>
        ks(b, i).forEach((n, c) => {
          const e = Math.abs(m - n);
          if (e >= lim) return;
          const f = Math.max(0, Math.max(b[1 - i], me[1 - i]) - Math.min(b[3 - i], me[3 - i])),
            w = e * Z * 30 + f * Z * 0.2 + ((a === 1) !== (c === 1) ? 40 : 0);
          if (!best[i] || w < best[i].w) best[i] = { w, m, n, b };
        })
      )
    )
  );
  const out = [D_[0], D_[1]];
  best.forEach((x, i) => {
    if (x) out[i] += x.n - x.m;
  });
  const my = drag.bb.map((n, i) => n + out[i % 2]);
  best.forEach((x, i) => {
    if (!x) return;
    const lo = Math.min(x.b[1 - i], my[1 - i]),
      hi = Math.max(x.b[3 - i], my[3 - i]),
      pt = v => AS.I(i ? [v, x.n] : [x.n, v]);
    guide.push([pt(lo), pt(hi)]);
  });
  return AS.I(out);
}
function nudge(x, y, far) {
  const l = picked().filter(o => o.k !== 'site' && !isF(o) && o.k !== 'dim');
  if (!l.length) return false;
  const k = ds ? (far ? 1 : 0.25) : far ? 12 : 1;
  commit(() =>
    link5(
      'move',
      l.map(o => o.id),
      0,
      () => {
        const q = carry(l);
        q.forEach(o => shiftItem(o, AS.I([x * k, y * k])));
        unmove(q);
      }
    )
  );
  return true;
}
function paste() {
  if (!clipb) return;
  const l = JSON.parse(clipb).filter(o => !ds === !o.only);
  if (!l.length) return say('Place in a ' + (ds ? 'plan' : 'detail') + '.');
  const pts = l.flatMap(o => (o.pts ? flat(o.pts, closed(o)) : [[o.x ?? o.a[0], o.y ?? o.a[1]]])),
    b = bbox(pts),
    c = [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2],
    d = V.sub(touch ? V.add(c, [24, 24]) : cur, c).map(Math.round);
  commit(() => (sel = new Set(l.map(o => shiftItem(dupe(o), d).id))));
}
function zoom(s, k) {
  const p = Mw(s);
  Z = Math.max(5 / D.scale, Math.min(4000 / D.scale, Z * k));
  off = [s[0] - p[0] * Z, s[1] - p[1] * Z];
  glide();
}
const aim = s => snap(M(s));
let hov = 0,
  guide = [],
  clipb = null;
/* on a picture's own page the site outline is the one thing that can be changed: its points, its edges and their curves. Everything else is only to look at */
const siteAt = s => {
    const p = M(s),
      l = sites()
        .map(o => ({ o, d: near(o.pts, p, true).d * Z }))
        .sort((a, b) => a.d - b.d)[0];
    return l && l.d < (touch ? 16 : 9) ? l.o : null;
  },
  grabSite = s => {
    const o = one(),
      p = M(s),
      base = { s, p, before: JSON.stringify(D) },
      hs = o ? handles(o) : [],
      pt0 = PT;
    PT = null;
    if (o) {
      const h = hs.map(h => [h, dist(S(h.p), s)]).sort((a, b) => a[1] - b[1])[0];
      if (h && h[1] < (touch ? 20 : 10)) {
        if (h[0].k === 'c') PT = pt0;
        return { ...base, k: 'h', h: h[0], o: clone(o) };
      }
    }
    return { k: 'pan', s, p, tap: siteAt(s) || sites().find(x => inside(p, flat(x.pts, true))) };
  };
const lbAt = w => {
  const u = AS.iu(w);
  return curLabels().find(l => inBox(u, l.box, (touch ? 10 : 3) / Z));
};
cv.onpointerdown = e => {
  e.preventDefault();
  FIRED = '';
  BOW = null;
  BOWS = '';
  touch = e.pointerType === 'touch';
  if (buf) codes_().includes(buf) ? fire(buf) : dropBuf();
  document.activeElement?.blur?.();
  cv.setPointerCapture(e.pointerId);
  const s = loc(e);
  let p;
  ptr.set(e.pointerId, s);
  if (T.k === 'select' && !bend) $('#hint').classList.remove('on');
  if (ptr.size > 1) {
    if (drag?.before && drag.moved) {
      D = JSON.parse(drag.before);
      memo = new Map();
      sel = new Set([...sel].filter(byId));
    }
    drag = { k: 'pinch' };
    T.box = null;
    return;
  }
  if (e.button) {
    drag = { k: 'pan', s, rc: e.button === 2 };
    return;
  }
  if (T.k === 'adjust') {
    adjDone();
    drag = { k: 'adjust', s, before: JSON.stringify(D), w: Mw(s) };
    return;
  }
  if (T.k !== 'select') {
    if (!dr.length) enter(s);
    drag = { k: 'tap', s };
    if (!touch) cur = aim(s);
    return;
  }
  // on a picture's own page there is nothing to pick or change
  if (REFV) {
    drag = grabSite(s);
    return;
  }
  // on the demolition plan things are marked, never reshaped
  const demo = onDemo(),
    o1 = demo && !(one() && one().t) ? null : one(),
    base = { s, before: JSON.stringify(D) };
  p = M(s);
  base.p = p;
  if (o1 && o1.fins && !ds) {
    const h = finGrips(o1)
      .map(h => [h, dist(S(h.p), s)])
      .sort((a, b) => a[1] - b[1])[0];
    if (h && h[1] < (touch ? 20 : 10)) {
      drag = { ...base, k: 'fin', i: h[0].q.i, e: h[0].k };
      return;
    }
  }
  const hs = o1 && !isF(o1) ? handles(o1) : [],
    pt0 = PT;
  PT = null;
  if (o1 && !isF(o1)) {
    const l = o1.pts ? flat(o1.pts, closed(o1)) : null,
      b = l && bbox(l),
      small = l && closed(o1) && inside(p, l) ? 0.4 * Z * Math.min(b[2] - b[0], b[3] - b[1]) : 99,
      h = hs.map(h => [h, dist(S(h.p), s)]).sort((a, b) => a[1] - b[1])[0];
    if (h && h[1] < Math.min(h[0].k === 'c' ? 99 : Math.max(small, 5), touch ? 20 : 10)) {
      if (h[0].k === 'c') PT = pt0;
      drag = { ...base, k: 'h', h: h[0], o: clone(o1) };
      return;
    }
    const e5 = !e.shiftKey && !e.altKey && edge5(o1, p);
    if (e5) {
      drag = { ...base, k: 'h', h: e5, o: clone(o1) };
      return;
    }
  }
  if (o1 && portGrip(o1) && dist(portGrip(o1), s) < 12) {
    drag = { ...base, k: 'port', w: Mw(s), o: o1, src: [...o1.src] };
    return;
  }
  if (o1 && isP(o1) && o1.on === ap) {
    const q = Sw(pBox(o1).slice(2));
    if (o1.t === 'pic' && o1.cap) q[1] -= 0.2 * D.scale * Z;
    if (dist(q, s) < (touch ? 22 : 12)) {
      drag = { ...base, k: 'size', w: Mw(s), o: o1, w0: o1.w, h0: o1.h };
      return;
    }
  }
  LV = LH = null;
  {
    const w_ = Mw(s),
      q_ = sheetAt(w_);
    if (q_ && q_.id !== ap) {
      BACK = 0;
      goto(q_);
    } else if (ds && !inDs(w_)) {
      if (touch) {
        drag = { k: 'pan', s, out: 1 };
        return;
      }
      goto(page());
    }
  }
  p = M(s);
  base.p = p;
  base.before = JSON.stringify(D);
  const w = Mw(s),
    s0 = sheetAt(w),
    fh = frameHit(w);
  if (s0 && !inDs(w) && w[1] > s0.y + (paperOf()[1] - MG - TBH) * D.scale) {
    drag = { k: 'pan', s, block: s0, p: w };
    return;
  }
  const u = AS.iu(w),
    lb = curLabels().find(l => inBox(u, l.box, (touch ? 10 : 3) / Z)),
    tb =
      !lb &&
      (D.frames
        .filter(f => isP(f) && f.on === ap)
        .reverse()
        .find(f => inBox(w, pBox(f))) ||
        fh ||
        (f => (f && inBox(w, headBox(f)) ? f : null))(frameAt(w)));
  if (lb) {
    const ag = lk === lb.key;
    lk = lb.key;
    sel.clear();
    over();
    panel();
    drag = { ...base, w, k: 'label', l: lb, again: ag };
    return;
  }
  lk = null;
  {
    const ch = !tb && colHit(w);
    if (ch) {
      drag = touch ? { k: 'pan', s, col: ch } : { k: 'still', s, col: ch };
      return;
    }
  }
  if (tb) {
    const had = sel.has(tb.id);
    if (touch && fh && !had) {
      drag = { k: 'pan', s, tap: tb };
      return;
    }
    sel = new Set([tb.id]);
    over();
    panel();
    drag = { ...base, w, k: 'paper', o: tb, px: tb.px, py: tb.py, again: had };
    return;
  }
  const f1 = o1 && o1.t === 'section' && !onDetail() ? o1 : null,
    R_ = (touch ? 20 : 10) / Z,
    end = f1 && (dist(p, f1.a) < R_ ? 'a' : dist(p, f1.b) < R_ ? 'b' : '');
  if (end) {
    drag = { ...base, k: 'cut', end, o: f1 };
    return;
  }
  {
    const ca = callAt(p, (touch ? 13 : 6) / Z);
    if (ca && !e.shiftKey) {
      sel = new Set([ca.f.id]);
      over();
      panel();
      drag = { ...base, k: 'call', o: ca.f, end: ca.end, src: [...ca.f.src] };
      return;
    }
  }
  const o0 = (!e.shiftKey && !demo && grabEdge(p)) || pick(p),
    cu = (!o0 || o0.k === 'area' || o0.k === 'site' || (showG(pg(cs)) && !isG(o0))) && cutAt(p, (touch ? 12 : 6) / Z);
  if (cu && !e.shiftKey) {
    sel = new Set([cu.id]);
    over();
    panel();
    drag = { ...base, k: 'cut', end: '', o: cu, a0: xy(cu.a), b0: xy(cu.b) };
    return;
  }
  if (!o0 && ds && !e.shiftKey) {
    const v = liveAt(p);
    if (v) {
      const o_ = v.id && byId(v.id);
      setLive(v);
      drag = o_ && !v.cut && o_.k !== 'fill' ? { ...base, k: 'live', v, o0: clone(o_) } : { k: 'pan', s, live: 1 };
      if (!touch && drag.k === 'pan') drag = { k: 'still', s };
      return;
    }
  }
  const o = o0;
  if (demo && canGo(o)) {
    drag = touch ? { k: 'pan', s, gone: o } : { k: 'box', s, p, gone: o };
    return;
  }
  if (demo && !o && (D.lock || []).some(k => k === '*' || k.startsWith('x:')))
    say('Some existing things are locked. The lock is beside the table.');
  if (!o || (o.k === 'site' && !e.shiftKey)) {
    const t = o || (ds ? byId(ds) : null);
    drag = touch ? { k: 'pan', s, tap: t } : { k: 'box', s, p, tap: t, add: e.shiftKey };
    return;
  }
  const had = sel.has(o.id);
  if (e.shiftKey) {
    had ? sel.delete(o.id) : sel.add(o.id);
  } else if (!had) sel = new Set([o.id]);
  over();
  panel();
  if (sel.size === 1 && onNum(o, p))
    drag = { ...base, k: 'num', o, again: had, d: V.sub(dimNum(seeDim(o), D.scale).c, p) };
  else drag = { ...base, k: 'move', o, again: had, done: [0, 0], dup: e.altKey && o.k !== 'site' };
};
cv.onpointermove = e => {
  const s = loc(e),
    old = ptr.get(e.pointerId);
  if (old) {
    ptr.set(e.pointerId, s);
    if (drag?.k === 'pinch') {
      if (ptr.size < 2) return;
      const o = [...ptr].find(([k]) => k !== e.pointerId)[1];
      off = [off[0] + (s[0] - old[0]) / 2, off[1] + (s[1] - old[1]) / 2];
      return zoom([(s[0] + o[0]) / 2, (s[1] + o[1]) / 2], dist(s, o) / (dist(old, o) || 1));
    }
  }
  if (!drag) {
    if (e.pointerType === 'touch') return;
    if (T.k !== 'select') {
      RAW = M(s);
      if (rawTool(T.k)) {
        snapAt = null;
        cur = RAW;
      } else cur = aim(s);
      return over();
    }
    cur = M(s);
    if (REFV) {
      if (!HV) cv.style.cursor = siteAt(s) ? 'pointer' : '';
      return;
    }
    const w = Mw(s),
      pgd = sheetAt(w),
      o = pgd && pgd.id === ap && rT < 200 ? (lbAt(w) ? null : frameHit(w) || pick(cur)) : null,
      h = o && o.k !== 'site' ? o.id : 0,
      lh = !h && ds && inDs(w) && rT < 200 && !lbAt(w) ? liveAt(cur) : null,
      k_ = v => (v ? v.id + v.type + (v.box ? v.box[0] : '') : '');
    if (h !== hov || k_(lh) !== k_(LH)) {
      hov = h;
      LH = lh;
      cv.style.cursor = h || lh ? 'pointer' : '';
      over();
    }
    return;
  }
  if (drag.k === 'tap') {
    const pen =
      T.k === 'draw' && !T.par && !rowNow() && opt.shape === 'curve' && ['line', 'area'].includes(kindNow());
    if (touch && dist(s, drag.s) > 9 && !pen) drag = { k: 'pan', s };
    else {
      if (
        !touch &&
        !drag.rub &&
        !drag.bow &&
        !dr.length &&
        !['curve', 'tilt', 'free', 'cell'].includes(T.k === 'draw' && !T.par ? opt.shape : '') &&
        dist(s, drag.s) > 8 &&
        (['view', 'section'].includes(T.k) ||
          (T.k === 'draw' && !rowNow() && !arcOn && ['area', 'line'].includes(kindNow())))
      ) {
        drag.rub = opt.shape;
        const a = aim(drag.s);
        if (T.k === 'draw')
          opt.shape =
            opt.shape === 'path' && kindNow() === 'line' ? 'path' : opt.shape === 'path' ? 'box' : opt.shape;
        dr = [a];
      } else if (pen && (PULL || dist(s, drag.s) > 8)) {
        // press and pull: the point is where you pressed, and the curve leaves it toward the pointer
        PULL = PULL || { at: xy(aim(drag.s)), h: [1, 0] };
        PULL.h = V.sub(M(s), PULL.at);
        if (shift || ortho) {
          const v = AS.R(PULL.h);
          PULL.h = AS.I(Math.abs(v[0]) > Math.abs(v[1]) ? [v[0], 0] : [0, v[1]]);
        }
        snapAt = null;
        GL = [];
        cur = PULL.at;
        return over();
      } else if (
        !touch &&
        !drag.rub &&
        T.k === 'draw' &&
        !T.r &&
        dr.length &&
        (T.par || opt.shape === 'path') &&
        dist(s, drag.s) > 8
      ) {
        if (!drag.bow) {
          drag.bow = aim(drag.s);
          drag.sn = snapAt;
        }
        const a = xy(dr[dr.length - 1]),
          c = xy(drag.bow),
          L = dist(a, c);
        if (L > 1e-6) {
          const k = (-2 * V.dot(V.sub(M(s), M(drag.s)), V.n(V.unit(V.sub(c, a))))) / L,
            q = bendTo(a, c, k, [...dr, c], false, dr.length - 1);
          BOW = q[0];
          BOWS = q[1];
        }
        snapAt = null;
        GL = [];
        cur = drag.bow;
        return over();
      }
      cur = aim(s);
      return over();
    }
  }
  if (drag.k === 'pan') {
    if (!drag.moved && dist(s, drag.s) < 4) return;
    drag.moved = true;
    off = [off[0] + s[0] - old[0], off[1] + s[1] - old[1]];
    return glide();
  }
  if (!drag.moved && dist(s, drag.s) < 5) return;
  if (!drag.moved) takeGen(drag);
  if (!drag.moved && drag.k === 'move' && !drag.dup) carry(picked());
  drag.moved = true;
  const p = M(s);
  if (drag.k === 'box') {
    if (!T.box || boxLeft(T.box) !== boxLeft([drag.s, s]))
      say(boxLeft([drag.s, s]) ? 'Everything the box touches.' : 'Only what is fully inside.');
    T.box = [drag.s, s];
    return over();
  }
  const w = Mw(s),
    A_ = D.scale;
  if (drag.k === 'still') return;
  if (drag.k === 'fin') {
    const o = one();
    if (PAN && PAN.band == null) {
      PAN = null;
      panel();
    }
    if (o) setEnd(o, drag.i, drag.e, spotAt(pathOf(o), p), fine());
    memo = new Map();
    return rT > 120 ? over() : render();
  }
  if (drag.k === 'num') {
    const o = byId(drag.o.id);
    if (o) slideNum(o, V.add(p, drag.d), D.scale, free_ || noSnap);
    memo = new Map();
    return render();
  }
  if (drag.k === 'live') {
    const o = byId(drag.o0.id),
      q = n => Math.round(n / 3) * 3,
      d = V.sub(p, drag.p);
    if (!o) return;
    Object.assign(o, shiftItem(clone(drag.o0), drag.v.free ? d.map(q) : V.add([0, 0], drag.v.dir, q(d[0]))));
    if (LV && LV.box) LV.box = drag.v.box.map((n, i) => (i % 2 ? n : n + q(d[0])));
    memo = new Map();
    if (rT > 90) over();
    else render();
    return;
  }
  if (drag.k === 'call') {
    dragCall(drag, p);
    memo = new Map();
    arrange();
    return rT > 120 ? over() : render();
  }
  if (drag.k === 'cut') {
    const f = byId(drag.o.id);
    if (drag.end) {
      const q = snap(p),
        o = f[drag.end === 'a' ? 'b' : 'a'];
      if (dist(q, o) > 24) f[drag.end] = xy(q);
    } else {
      const d = V.sub(p, drag.p).map(n => Math.round(n / 3) * 3);
      f.a = V.add(drag.a0, d);
      f.b = V.add(drag.b0, d);
    }
    memo = new Map();
    return render();
  }
  if (drag.k === 'turn') {
    const l = layOf(page()),
      q = win(page()),
      c = [WO[0] + ((q[0] + q[2]) / 2) * A_, WO[1] + ((q[1] + q[3]) / 2) * A_],
      a = drag.t0 + spinA(c, drag.w, w),
      n = Math.round(a / 15) * 15;
    l.turn = r2((((Math.abs(a - n) < 2 ? n : a) + 540) % 360) - 180);
    memo = new Map();
    arrange();
    return render();
  }
  if (drag.k === 'adjust') {
    adjBy(...V.sub(w, drag.w).map(n => n / D.scale));
    drag.w = w;
    memo = new Map();
    arrange();
    return render();
  }
  if (drag.k === 'label') {
    const X = labX([drag.l.x + w[0] - drag.w[0], drag.l.y + w[1] - drag.w[1]], drag.l, free_ || noSnap);
    D.labs[drag.l.key] = {
      ...D.labs[drag.l.key],
      g: undefined,
      dx: r2((X - drag.l.u[0]) / A_),
      dy: r2((drag.l.y + w[1] - drag.w[1] - drag.l.u[1]) / A_)
    };
    memo = new Map();
    return render();
  }
  if (drag.k === 'size') {
    const f = byId(drag.o.id),
      n_ = Math.max(0.4, Math.round((drag.w0 + (w[0] - drag.w[0]) / A_) * 16) / 16),
      n = !(free_ || noSnap) ? r2(nearW(n_)) : n_;
    if (f.h) f.h = r2((drag.h0 * n) / drag.w0);
    f.w = n;
    memo = new Map();
    return render();
  }
  if (drag.k === 'port') {
    dragPort(drag, w);
    memo = new Map();
    return render();
  }
  if (drag.k === 'paper') {
    const f = byId(drag.o.id),
      q = n => Math.round((n / A_) * 16) / 16;
    f.px = drag.px + q(w[0] - drag.w[0]);
    f.py = drag.py + q(w[1] - drag.w[1]);
    {
      const m = magnet(seeBox(f), free_ || noSnap);
      f.px += m[0];
      f.py += m[1];
      if (isD(f)) {
        if (free_ || noSnap) delete f.sp;
        else f.sp = f.sp || 1;
      }
    }
    f.hand = 1;
    arrange();
    return render();
  }
  if (drag.k === 'move') {
    const st_ = fine(),
      q = n => Math.round(n / st_) * st_,
      d = lineUp([q(p[0] - drag.p[0]), q(p[1] - drag.p[1])], free_ || noSnap),
      st = V.sub(d, drag.done);
    if (!st[0] && !st[1]) return;
    drag.done = d;
    const l = new Set(picked().filter(o => o.k !== 'site'));
    l.forEach(o => {
      if (o.k === 'dim' && [...l].every(x => x.k === 'dim')) {
        if (o.rad) o.to = V.add(o.to, st);
        else o.off += V.dot(st, dimGeo(o).n);
        return;
      }
      const to = o.to;
      shiftItem(o, st);
      if (to && l.size === 1) o.to = to;
    });
  } else {
    const t = one(),
      o = drag.o,
      i = drag.h.i,
      n = o.pts.length,
      pts = clone(o.pts);
    if (drag.h.k === 'c') {
      GL = [];
      const say_ = pullHandle(t, o, drag.h, p, e.altKey),
        h = cvHandles(t).find(q => q.w === drag.h.w && q.j === drag.h.j);
      drag.say = say_;
      drag.at = h && S(h.p);
      memo = new Map();
      return rT > 90 ? over() : render();
    }
    if (drag.h.k === 'v') {
      const c = closed(o),
        N_ = nodesOf(o.pts),
        m_ = N_.length,
        i_ = N_.indexOf(i),
        nb = [c || i_ ? N_[(i_ + m_ - 1) % m_] : -1, c || i_ < m_ - 1 ? N_[(i_ + 1) % m_] : -1].filter(j => j >= 0);
      VP = o.pts.map((q, j) => ({ q: xy(q), r: AS.R(xy(q)), j })).filter(q => q.j !== i);
      let w = snap(p, t);
      VP = [];
      drag.say = snapAt && snapAt !== 'in line' ? snapAt : '';
      const on_ = !drag.ins && !free_ && !noSnap && m_ > (c ? 3 : 2) && nb.find(j => dist(p, o.pts[j]) * Z < 9);
      if (on_ !== undefined && on_ !== false) {
        w = xy(o.pts[on_]);
        GL = [];
        drag.say = 'Let go to merge';
      } else if (e.shiftKey) {
        if (isRect(o)) {
          const q = o.pts[(i + 2) % 4],
            u = V.unit(V.sub(o.pts[(i + 1) % 4], q)),
            v = V.unit(V.sub(o.pts[(i + 3) % 4], q)),
            d = V.sub(w, q);
          pts[(i + 1) % 4] = V.add(q, u, V.dot(d, u));
          pts[(i + 3) % 4] = V.add(q, v, V.dot(d, v));
          drag.say = 'Stays square';
        } else {
          const f = xy(o.pts[i]),
            d = AS.R(V.sub(p, f)),
            g = fine();
          w = V.add(
            f,
            AS.I(Math.abs(d[0]) > Math.abs(d[1]) ? [Math.round(d[0] / g) * g, 0] : [0, Math.round(d[1] / g) * g])
          );
          GL = [[f, w]];
        }
      } else if (isRect(o)) drag.say = drag.say || 'Shift: stay square';
      if (hasCv(o)) {
        setPath(t, movePts(o.pts, c, [[i, w]]));
        linkD(drag);
        memo = new Map();
        return rT > 90 ? over() : render();
      }
      pts[i] = [...w, ...o.pts[i].slice(2)];
    } else {
      const sg = segs(o.pts, closed(o))[i],
        u = V.n(V.unit(V.sub(sg.b, sg.a)));
      if (bend || !!sg.k !== e.altKey) {
        const m = V.dot(V.sub(p, [(sg.a[0] + sg.b[0]) / 2, (sg.a[1] + sg.b[1]) / 2]), u),
          [b, ws] = bendTo(sg.a, sg.b, (-2 * m) / dist(sg.a, sg.b), o.pts, closed(o), i);
        drag.arc = 1;
        drag.say = ws;
        pts[i] = Math.abs(b) < 1e-4 ? sg.a : [...sg.a, b];
      } else {
        const d = Math.round(V.dot(V.sub(p, drag.p), u) / fine()) * fine();
        drag.arc = 0;
        drag.say = '';
        const to = [i, (i + 1) % n].map(k => [k, V.add(xy(o.pts[k]), u, d)]);
        if (hasCv(o)) {
          setPath(t, movePts(o.pts, closed(o), to));
          if (!ds) linkD(drag);
          memo = new Map();
          return rT > 90 ? over() : render();
        }
        to.forEach(([k, w]) => (pts[k] = [...w, ...o.pts[k].slice(2)]));
      }
    }
    t.pts = pts;
  }
  linkD(drag);
  memo = new Map();
  if (rT > 90) over();
  else render();
};
cv.onpointerup = cv.onpointercancel = e => {
  ptr.delete(e.pointerId);
  const d = drag;
  if (!ptr.size) drag = null;
  if (e.type === 'pointercancel') PULL = null;
  if (!d || d.k === 'pinch') return;
  if (d.col && !d.moved && e.type === 'pointerup') return editRow(d.col);
  if (d.gone && !d.moved) {
    if (e.type === 'pointerup') {
      sel.clear();
      markGone([d.gone]);
    }
    return;
  }
  // Shift-click beside a handle is for the shape under it, not the handle
  if (d.k === 'h' && !d.moved && e.shiftKey && e.type === 'pointerup' && !d.ins) {
    const o = pick(d.p);
    if (o && o.k !== 'site' && !sel.has(o.id)) {
      sel.add(o.id);
      over();
      return panel();
    }
  }
  if (d.k === 'h' && !d.moved && d.h.k === 'c') return;
  if (d.k === 'h' && !d.moved && d.h.k === 'v' && !bend && e.type === 'pointerup' && one()) {
    if (d.ins) {
      undoStep(d.before);
      changed();
    }
    pickPt(one().id, d.h.i);
    if (d.ins) say('Point added. Drag it, or A to round it.');
    return;
  }
  if (d.k === 'h' && d.moved && d.h.k === 'v' && one()) {
    const o = one(),
      N_ = nodesOf(o.pts),
      n = N_.length,
      // a curve can have more or fewer pieces now
      i = nodesOf(d.o.pts).indexOf(d.h.i),
      j = [(i + 1) % n, (i + n - 1) % n].find(
        j => j !== i && (closed(o) || Math.abs(i - j) === 1) && dist(o.pts[N_[i]], o.pts[N_[j]]) < 1e-6
      );
    if (j !== undefined && dropPt(o, N_[i])) say('Points merged.');
  }
  if (
    !d.moved &&
    e.type === 'pointerup' &&
    !e.shiftKey &&
    !bend &&
    T.k === 'select' &&
    ((d.k === 'h' && d.h.k === 'e') ||
      (d.k === 'move' && d.again) ||
      (['box', 'pan'].includes(d.k) && d.p && d.tap && d.tap === one())) &&
    edgeTap(d.p)
  )
    return;
  if (
    !d.moved &&
    ((d.k === 'move' && d.again) ||
      ((d.k === 'fin' || d.k === 'h') && one() && one().pts && inside(d.p, flat(one().pts, true)))) &&
    e.type === 'pointerup' &&
    !e.shiftKey &&
    !bend &&
    !ds &&
    one() &&
    one().k === 'area' &&
    tapPan(one(), d.p)
  ) {
    over();
    return panel();
  }
  if (d.k === 'label' && !d.moved && (byId(d.l.id) || {}).t === 'view') {
    lk = null;
    sel = new Set([d.l.id]);
    over();
    return panel();
  }
  if (d.rc && !d.moved) done_();
  else if (d.k === 'tap' && e.type === 'pointerup') {
    cur = PULL ? PULL.at : d.bow ? d.bow : rawTool(T.k) ? M(loc(e)) : aim(loc(e));
    click([...cur]);
    BOW = null;
    BOWS = '';
    if (d.bow || PULL) {
      PULL = null;
      over();
    }
    if (d.rub) {
      opt.shape = d.rub;
      if (T.k === 'draw' && dr.length > 1) finish(false);
      opts();
      over();
    }
  } else if (d.k === 'turn' && !d.moved) levelTo(M(loc(e)));
  else if (d.before && d.moved) {
    undoStep(d.before);
    if (d.dup) {
      const was = JSON.parse(d.before).items,
        ids = new Set(sel);
      was
        .filter(o => ids.has(o.id))
        .forEach(o => {
          const k = D.next++;
          const mv = D.items.find(x => x.id === o.id),
            i = D.items.indexOf(mv);
          D.items.splice(i, 0, o);
          mv.id = k;
          delete mv.from;
          // a copy of something that is there is new
          if (mv.type !== undefined && !ds) {
            mv.in = ph;
            delete mv.out;
          }
          sel.delete(o.id);
          sel.add(k);
        });
    }
    if (d.k === 'move') unmove(picked());
    changed();
  } else if (d.k === 'box' && d.moved) {
    T.box = null;
    const l = boxHits([d.s, loc(e)]);
    say('');
    if (onDemo()) {
      over();
      return markGone(l);
    }
    sel = new Set([...(d.add ? sel : []), ...l.map(o => o.id)]);
    if (sel.size) over();
    panel();
  } else if (!d.moved && d.block) tapBlock(d.block, d.p);
  else if (!d.moved && d.k === 'label' && d.again && !d.l.tag && byId(d.l.id)) {
    const o = byId(d.l.id);
    if (sideOf(page()) && !ds) {
      const t = ty(o.type);
      if (o.type === undefined || (isG(o) && isShape(o))) return;
      if (isET(o)) {
        sel = new Set(d.l.ids || [o.id]);
        lk = null;
        over();
        panel();
        return openCell(otE, '', o.id, 'name');
      }
      return editAt(
        bbox(corners(d.l.box).map(AS.u)),
        t.name,
        v =>
          nameO(
            D.items.filter(x => x.type === o.type),
            v
          ),
        { name: 'Name', say: '' }
      );
    }
    if (o.type !== undefined && !ds && !isG(o))
      return isET(o)
        ? 0
        : editAt(
            bbox(corners(d.l.box).map(AS.u)),
            ty(o.type).name,
            v =>
              nameO(
                D.items.filter(x => x.type === o.type),
                v
              ),
            { name: 'Name', say: '' }
          );
    editAt(
      bbox(corners(d.l.box).map(AS.u)),
      o.note && o.note !== '-' ? o.note : d.l.l.join(' '),
      v =>
        commit(() => {
          if (v.trim()) o.note = v.trim();
          else delete o.note;
        }),
      { name: 'Label', say: 'Blank: automatic. Slash: new line.' }
    );
  } else if (!d.moved && d.k === 'paper' && d.again) {
    const o = d.o;
    if (isP(o)) {
      if (o.t === 'words') return editWords(o);
      if (!phone()) toField(barFields()[0]);
    } else if (isD(o) && !ds && !inBox(d.w, headBox(o))) goIn(o);
    else if (!scaleHit(o, d.w))
      editAt(headBox(o), o.title, v => commit(() => (o.title = v.trim() || o.title)), { name: 'Title' });
  } else if (!d.moved && (d.k === 'move' || d.k === 'num') && d.again && sel.size === 1) {
    const o = d.o,
      q = bbox(corners(bounds(o)).map(AS.out));
    if (isBlock(o)) return editBlock(o);
    if (isG(o) && (o.k === 'point' || ty(o.type).look === 'contour')) askH(o);
    else if (o.k === 'text')
      editAt(q, o.str, v => commit(() => (o.str = v.trim() || o.str)), { area: longText(o), name: 'Note' });
    else if (o.k === 'dim') {
      const l = itemPrims(o, D.scale, INK).find(x => x.k === 'text'),
        c = AS.out(l.p).map((n, i) => n - (i ? 18 : 40) / Z);
      editAt(
        [...c, ...c],
        l.str,
        v => {
          const n = parseLen(v);
          n > 0 ? setDim(o, n) : say('Invalid length.');
        },
        { name: 'Length', say: 'Type a new length and the edge moves to match.' }
      );
    }
  } else if (!d.moved && d.out) goOut();
  else if (!d.moved && d.live);
  else if (!d.moved && (d.k === 'box' || d.k === 'pan')) {
    sel = d.tap ? new Set([d.tap.id]) : new Set();
    over();
    panel();
  }
  if (!d.moved && sel.size) clear_();
  guide = [];
};
// a mouse wheel zooms; two fingers on a trackpad slide the page, and a pinch zooms
cv.onwheel = e => {
  e.preventDefault();
  const pad = !e.ctrlKey && e.deltaMode === 0 && (e.deltaX !== 0 || Math.abs(e.deltaY) < 50);
  if (T.k === 'adjust') return adjWheel(e, pad);
  if (pad) {
    off = [off[0] - e.deltaX, off[1] - e.deltaY];
    return glide();
  }
  zoom(loc(e), Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015)));
};
cv.onpointerleave = () => {
  if (hov) {
    hov = 0;
    over();
  }
};
cv.oncontextmenu = e => e.preventDefault();
cv.ondblclick = e => {
  if (T.k === 'draw' && dr.length) return finish(false);
  if (T.k === 'select' && !sel.size && !lk && !ds && !frameHit(Mw(loc(e)))) fitView();
};
