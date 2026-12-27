// Edges and points, with no mode to go into. Click one, and what it can do is in the bar
let EDG = null,
  HV = null,
  NUD = null,
  TAPT = 0,
  TAPP = [0, 0];
const edOn = () => {
  const o = one();
  return EDG && !PT && T.k === 'select' && o && o.pts && EDG.id === o.id && EDG.i < segs(o.pts, closed(o)).length
    ? o
    : (EDG = null);
};
const editable = o => !!o && !isF(o) && !!o.pts && o.id >= 0 && !bend,
  fresh_ = () => {
    memo = new Map();
    opts();
    over();
    panel();
  };
const edgeNear = (o, p) => {
  const n = near(o.pts, p, closed(o));
  return n && n.d < Math.max((touch ? 16 : 8) / Z, isBand(o) ? wide(o) * 6 : 0) ? n : null;
};
const grabEdge = p => {
  const o = one();
  return editable(o) && o.k !== 'site' && edgeNear(o, p) ? o : null;
};

const edgeTap = p => {
  const o = one();
  if (!editable(o) || (isG(o) && ty(o.type).look === 'contour')) return false;
  const n = edgeNear(o, p);
  if (!n) return false;
  PT = null;
  EDG = { id: o.id, i: n.s.i };
  fresh_();
  say('A: ' + (n.s.k ? 'straight' : 'curve') + '. Double-click: add a point. Or type a length.');
  return true;
};

const pickPt = (id, i) => {
  EDG = null;
  PT = { id, i };
  fresh_();
  const o = byId(id);
  if (o) say(roundable(o, i) ? 'A: round this corner. Delete removes it.' : 'Delete removes this point.');
};

const roundable = (o, i) => {
  const p = o.pts,
    n = p.length,
    c = closed(o);
  return (c || (i > 0 && i < n - 1)) && !p[i][2] && !p[(i + n - 1) % n][2];
};
// a curve starts as a quarter circle, bowed away from the shape, or carries on from the edge before it
function flipEdge() {
  const o = edOn();
  if (!o) return;
  const s = segs(o.pts, closed(o))[EDG.i];
  setBend(s.k ? 0 : -0.414 * outSide(o, s));
  say(s.k ? 'Straight.' : 'Curve. Drag its middle to shape it.');
}
const setBend = k => {
  const o = edOn(),
    i = EDG.i;
  commit(() =>
    link5('edge', [o.id], i, () => {
      const p = clone(o.pts);
      p[i] = Math.abs(k) > 1e-4 ? [...xy(p[i]), k] : xy(p[i]);
      o.pts = p;
    })
  );
};
function roundPt(R) {
  const o = ptOn();
  if (!o) return;
  const i = PT.i,
    p = o.pts,
    n = p.length;
  if (!roundable(o, i)) return say('This point has a curve beside it.');
  const a = p[(i + n - 1) % n],
    c = p[(i + 1) % n],
    lim = Math.min(dist(a, p[i]), dist(p[i], c)) / 2,
    t = Math.acos(Math.max(-1, Math.min(1, V.dot(V.unit(V.sub(a, p[i])), V.unit(V.sub(c, p[i])))))) / 2,
    r = R || Math.min(ds ? 3 : 36, Math.max(ds ? 0.25 : 1, Math.floor(lim * Math.tan(t)))),
    q = filletAt(p, closed(o), i, r);
  if (!q) return say(R ? 'Radius too large: ' + fmt(R) + '.' : 'Too tight to round.');
  PT = null;
  EDG = { id: o.id, i };
  commit(() => {
    o.pts = q;
    eachRef(o.id, z => {
      if (z.i === i && z.k === 'v') return false;
      if ((z.i >= i && z.k !== 'v') || z.i > i) z.i++;
    });
  });
  say('Rounded, ' + fmt(r) + ' radius. Type a radius to change it.');
}
function sharpen() {
  const o = edOn();
  if (!o) return;
  const i = EDG.i,
    w = cornerOf(o.pts, closed(o), i);
  if (!w) return;
  EDG = null;
  commit(() => {
    const p = clone(o.pts),
      j = (i + 1) % p.length;
    p[i] = w;
    p.splice(j, 1);
    o.pts = p;
    PT = { id: o.id, i: j < i ? i - 1 : i };
    eachRef(o.id, z => {
      if (z.i === j || (z.i === i && z.k !== 'v')) return false;
      if (z.i > j) z.i--;
    });
  });
  fresh_();
}
function edgeLen(L) {
  const o = edOn();
  if (!o || !(L > 0)) return;
  const c = closed(o),
    i = EDG.i,
    S_ = segs(o.pts, c),
    s = S_[i],
    n = o.pts.length,
    j = (i + 1) % n;
  if (s.k) {
    const q = L / slen(s);
    if (q <= 0) return;
    commit(() =>
      link5('edge', [o.id], i, () => {
        const p = clone(o.pts),
          b = V.add(s.a, V.sub(s.b, s.a), q);
        p[j] = [...b, ...p[j].slice(2)];
        o.pts = p;
      })
    );
    return say('Set to ' + fmt(L) + '.');
  }
  const u = V.unit(V.sub(s.b, s.a)),
    d = u.map(x => x * (L - slen(s))),
    nx = S_[(i + 1) % S_.length],
    sq = nx && (c || i < S_.length - 1) && !nx.k && Math.abs(V.dot(tan(nx, 0), u)) < 0.01 && n > 2;
  commit(() =>
    link5('edge', [o.id], i, () => {
      const p = clone(o.pts),
        mv = k => (p[k] = [...V.add(p[k], d), ...p[k].slice(2)]);
      mv(j);
      if (sq && !(n === 3 && c)) mv((j + 1) % n);
      o.pts = p;
    })
  );
  say('Set to ' + fmt(L) + '.');
}
// a new radius for an arc between two straight edges keeps it smooth; any other keeps its ends
function edgeRad(R) {
  const o = edOn();
  if (!o || !(R > 0)) return;
  const c = closed(o),
    i = EDG.i,
    s = segs(o.pts, c)[i],
    w = cornerOf(o.pts, c, i),
    n = o.pts.length,
    j = (i + 1) % n;
  if (w) {
    const u = V.unit(V.sub(s.a, w)),
      v = V.unit(V.sub(s.b, w)),
      t = Math.acos(Math.max(-1, Math.min(1, V.dot(u, v)))) / 2,
      d = R / Math.tan(t),
      a = o.pts[(i + n - 1) % n],
      b = o.pts[(j + 1) % n];
    if (Math.abs(dist(w, s.a) - dist(w, s.b)) < 0.1) {
      if (d > dist(w, a) + 0.01 || d > dist(w, b) + 0.01) return say('Radius too large: ' + fmt(R) + '.');
      commit(() =>
        link5('edge', [o.id], i, () => {
          const p = clone(o.pts);
          p[i] = [...V.add(w, u, d), s.k];
          p[j] = [...V.add(w, v, d), ...p[j].slice(2)];
          o.pts = p;
        })
      );
      return say(fmt(R) + ' radius.');
    }
  }
  const h = dist(s.a, s.b) / 2;
  if (R < h - 0.01) return say('The smallest radius here is ' + fmt(h) + '.');
  setBend((Math.sign(s.k) || -outSide(o, s)) * Math.tan(Math.asin(Math.min(1, h / R)) / 2));
  say(fmt(R) + ' radius.');
}
const addMid = () => {
  const o = edOn();
  if (!o) return;
  let k;
  const i = EDG.i;
  EDG = null;
  commit(() => {
    k = addPt(o, i, 0.5);
  });
  pickPt(o.id, k);
  say('Point added. Drag it.');
};
/* the second press of a double-click adds the point, and dragging on moves it */
cv.addEventListener(
  'pointerdown',
  e => {
    if (T.k !== 'select' || e.button || e.shiftKey || bend) return;
    const s = loc(e),
      o = one(),
      now = performance.now(),
      twice = now - TAPT < 420 && dist(s, TAPP) < 6;
    TAPT = twice ? 0 : now;
    TAPP = s;
    if (!twice || !editable(o) || (ds && o.gr) || handles(o).some(h => h.k === 'v' && dist(S(h.p), s) < 8)) return;
    const n = edgeNear(o, M(s));
    if (!n || n.t <= 0.001 || n.t >= 0.999) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    touch = e.pointerType === 'touch';
    ptr.set(e.pointerId, s);
    cv.setPointerCapture(e.pointerId);
    const before = JSON.stringify(D),
      i = addPt(o, n.s.i, n.t);
    EDG = null;
    PT = { id: o.id, i };
    drag = { k: 'h', h: { k: 'v', i, p: n.p }, o: clone(o), s, p: M(s), before, ins: 1 };
    memo = new Map();
    over();
  },
  true
);
/* what the pointer is over, on the shape in hand */
const hvKey = h => (h ? h.k + h.i + (h.k === 's' ? Math.round(h.t * 400) : '') : '');
cv.addEventListener('pointermove', e => {
  if (drag || e.pointerType === 'touch') return;
  let h = null;
  const o = T.k === 'select' && one();
  if (editable(o)) {
    const s = loc(e),
      q = handles(o)
        .map(x => [x, dist(S(x.p), s)])
        .sort((a, b) => a[1] - b[1])[0];
    if (q && q[1] < 10) h = { k: q[0].k, i: q[0].i, p: q[0].p };
    else {
      const n = edgeNear(o, M(s));
      if (n && n.t > 0.001 && n.t < 0.999) h = { k: 's', i: n.s.i, t: n.t, p: n.p };
    }
  }
  if (hvKey(h) !== hvKey(HV)) {
    HV = h;
    if (h) cv.style.cursor = 'pointer';
    over();
  }
});
const tag_ = (p, t, dx = 12, dy = -10, an = 'start') =>
  `<text x="${r1(p[0] + dx)}" y="${r1(p[1] + dy)}" font-size="12" text-anchor="${an}" fill="${RED}" stroke="#fff" stroke-width="3.5" paint-order="stroke">${t}</text>`;
const edgeSay = s => (s.k ? fmt(slen(s)) + ', R ' + fmt(arc(s).r) : fmt(slen(s))),
  line_ = (pts, c, w, x = '') =>
    `<path d="${dOf(pts, c, S, Z, r1)}" fill="none" stroke="${RED}" stroke-width="${w}" ${x}/>`;
// a length sits just off the middle of its edge, on the outside
const edgeTag = (o, s) => {
  const m = at(s, 0.5),
    u = S(V.add(m, V.n(tan(s, 0.5)), 1)),
    q = S(m),
    k = outSide(o, s) * (closed(o) ? 1 : -1),
    v = V.unit(V.sub(u, q)).map(x => x * k);
  return tag_(q, edgeSay(s), v[0] * 13, v[1] * 13 + 4, v[0] > 0.4 ? 'start' : v[0] < -0.4 ? 'end' : 'middle');
};

function overEdges() {
  let h = '';
  const o = one();
  if (T.k === 'select' && editable(o)) {
    const S_ = segs(o.pts, closed(o)),
      n = S_.length;
    if (drag && drag.k === 'h' && drag.moved) {
      const i = drag.h.i,
        l =
          drag.h.k === 'v'
            ? [closed(o) ? (i + n - 1) % n : i - 1, i]
            : drag.arc
              ? [i]
              : [(i + n - 1) % n, (i + 1) % n];
      [...new Set(l)].forEach(j => S_[j] && (h += edgeTag(o, S_[j])));
      if (drag.say) h += tag_(S(drag.h.k === 'v' ? o.pts[i] : at(S_[i], 0.5)), drag.say, 14, 24);
    } else if (!drag) {
      if (HV) {
        const l =
          HV.k === 'v' ? o.pts[HV.i] : HV.k === 'e' ? S_[HV.i] && at(S_[HV.i], 0.5) : S_[HV.i] && at(S_[HV.i], HV.t);
        if (!l || dist(l, HV.p) * Z > 3) HV = null;
      }
      const e = edOn();
      if (e) {
        const s = S_[EDG.i];
        h += line_(rejoin([s], false), false, 4) + edgeTag(o, s);
      }
      if (HV && HV.i < (HV.k === 'v' ? o.pts.length : n)) {
        const q = S(HV.p);
        if (HV.k === 'v')
          h += `<rect x="${q[0] - 7}" y="${q[1] - 7}" width="14" height="14" fill="#fff" stroke="${RED}" stroke-width="2.5"/>`;
        else {
          const s = S_[HV.i];
          if (!e || EDG.i !== HV.i) h += line_(rejoin([s], false), false, 3, 'opacity=".55"') + edgeTag(o, s);
          h +=
            HV.k === 's'
              ? `<circle cx="${q[0]}" cy="${q[1]}" r="6.5" fill="#fff" stroke="${RED}" stroke-width="1.5"/><path d="M${q[0] - 3} ${q[1]}h6M${q[0]} ${q[1] - 3}v6" stroke="${RED}" stroke-width="1.5"/>`
              : `<circle cx="${q[0]}" cy="${q[1]}" r="7" fill="${RED}"/>`;
        }
      }
    }
  }
  if (h) $('#over').innerHTML += h;
}

function typedEdge(v) {
  if (edOn()) {
    const r = /^r/i.test(v),
      n = parseLen(v.replace(/^r\s*/i, ''));
    if (!(n > 0)) return say('Invalid length.');
    const o = edOn();
    return r || (segs(o.pts, closed(o))[EDG.i].k && cornerOf(o.pts, closed(o), EDG.i)) ? edgeRad(n) : edgeLen(n);
  }
  if (T.k === 'addpt') {
    const n = parseLen(v);
    return n > 0 ? ptClick(RAW, n) : say('Invalid length.');
  }
}
