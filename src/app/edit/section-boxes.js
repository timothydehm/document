// Drawing in a section: boxes, each taking its space from what is under it
const grF = () => {
    const f = ds && byId(ds);
    return f && (f.own || f.t === 'draw') ? f : null;
  },
  ownOf = () => {
    const f = ds && byId(ds);
    return f && f.own ? f : null;
  };
const simp = (l, e = 0.4) => {
  if (l.length < 3) return l;
  let m = 0,
    k = 0;
  const a = l[0],
    b = l[l.length - 1];
  l.forEach((p, i) => {
    const d = segD(p, a, b);
    if (d > m) {
      m = d;
      k = i;
    }
  });
  return m <= e ? [a, b] : [...simp(l.slice(0, k + 1), e).slice(0, -1), ...simp(l.slice(k), e)];
};
const profOf = (s, a, b) =>
  simp([
    [a, -s.Pz(a + 0.01)],
    ...s.P.filter(q => q[0] > a + 0.5 && q[0] < b - 0.5).map(q => [q[0], -q[1]]),
    [b, -s.Pz(b - 0.01)]
  ]).map(p => p.map(r2));
/* what the cut line crosses on the plan, kept up to date with it */
const gds = f =>
  cached('gd' + f.id, () => {
    const s = section(f),
      n = {},
      key = id => id + '/' + (n[id] = (n[id] || 0) + 1),
      had = new Set(D.items.filter(o => o.only === f.id && o.gk).map(o => o.gk));
    return [
      ...s.cuts.map(c => ({ c, a: c.a, b: c.b, t: ty(c.type), k: 'c' + key(c.type) })),
      ...s.up
        .filter(u => !u.far)
        .map(u => ({ u, a: u.s - u.w / 2, b: u.s + u.w / 2, t: ty(u.id), k: 'u' + key(u.id) }))
    ].map(g => ({ ...g, on: had.has(g.k), n: g.u && isET(g.u.o) ? cap1(g.u.o.sp || 'Tree') : g.t.name }));
  });
const GPT = () => {
  const f = ownOf();
  if (!f) return [];
  const s = section(f);
  return gds(f).flatMap(g =>
    [g.a, g.b].map(x => {
      const q = [r2(x), r2(-s.Pz(Math.max(0.01, Math.min(s.L - 0.01, x))))];
      return { q, r: q };
    })
  );
};

const u_ = g => g.u.look !== 'wall';
/* one thing from the plan, as shapes to work on */
function piecesOf(f, g) {
  const s = section(f),
    o = [],
    K = () => 1 + Math.max(0, ...D.items.filter(x => x.only === f.id && x.k === 'area').map(rank)) + o.length,
    A = (type, pts, note) =>
      o.push({ k: 'area', type, pts: pts.map(p => p.map(r2)), key: K(), ...(note ? { note } : {}) }),
    bx = (type, a, y0, b, y1, note) =>
      A(
        type,
        [
          [a, y0],
          [b, y0],
          [b, y1],
          [a, y1]
        ],
        note
      ),
    t = g.t,
    nm = g.n;
  if (g.c) {
    if (t.look === 'building') {
      const y = -s.Pz((g.a + g.b) / 2);
      bx('dother', g.a, y - (t.height_ft || 10) * 12, g.b, y, nm);
    } else {
      const P = profOf(s, g.a, g.b),
        l = layersOf(t.layers).filter(x => x.d > 0),
        L = l.length
          ? l
          : [{ name: t.made || (['lawn', 'meadow'].includes(t.look) ? 'Topsoil' : buildText(t) || t.name), d: 4 }];
      let y = 0;
      L.forEach((x, i) => {
        A(
          DM[x.name] || matD(x.name),
          [
            ...P.map(p => [p[0], p[1] + y]),
            ...P.slice()
              .reverse()
              .map(p => [p[0], p[1] + y + x.d])
          ],
          i ? LN[x.name] || x.name : nm
        );
        y += x.d;
      });
    }
  } else {
    const u = g.u,
      c = u.s,
      w = u.w / 2,
      h = u.h || 12,
      y = -u.g,
      wd = /wood|cedar|timber/i.test((t.made || '') + (t.layers || '') + (buildText(t) || '')) ? 'dwood' : 'dother';
    if ((D.blocks[u.id] || {}).side) o.push({ k: 'point', type: u.id, x: r2(c), y: r2(y) });
    else if (u.look === 'tree')
      o.push({ k: 'point', type: 'dtree', x: r2(c), y: r2(y), w: u.w / 12, h: h / 12, note: nm });
    else if (u.look === 'evergreen')
      A(
        'dother',
        [
          [c - w, y - h * 0.08],
          [c, y - h],
          [c + w, y - h * 0.08]
        ],
        nm
      );
    else if (['shrub', 'perennial', 'boulder'].includes(u.look))
      A(
        'dother',
        [
          [c - w, y, 0.2],
          [c - w * 0.72, y - h * 0.7, 0.2],
          [c, y - h, 0.2],
          [c + w * 0.72, y - h * 0.7, 0.2],
          [c + w, y]
        ],
        nm
      );
    else if (u.look === 'bench') {
      bx(wd, c - w + 3, y - h + 3, c - w + 7, y);
      bx(wd, c + w - 7, y - h + 3, c + w - 3, y);
      bx(wd, c - w, y - h, c + w, y - h + 3, nm);
    } else if (u.look === 'wall')
      bx(
        matD(t.made || buildText(t) || 'concrete') === 'dother'
          ? 'dconc'
          : matD(t.made || buildText(t) || 'concrete'),
        c - w,
        y - h,
        c + w,
        y + 12,
        nm
      );
    else bx(wd, c - w, y - h, c + w, y, nm);
  }
  return o.map(x => ({
    ...x,
    ...(g.u && x.k === 'area' && u_(g) ? { pen: 'light' } : {}),
    id: D.next++,
    in: 1,
    only: f.id,
    gk: g.k
  }));
}
const ground_ = f => {
  const s = section(f),
    P = profOf(s, 0, s.L);
  D.items.push(
    {
      id: D.next++,
      k: 'area',
      type: 'dsub',
      pts: [...P, [r2(s.L), r2(s.down)], [0, r2(s.down)]],
      in: 1,
      only: f.id,
      gr: 1,
      key: 0,
      note: 'Undisturbed soil'
    },
    { id: D.next++, k: 'line', type: 'dgrade', pts: P, in: 1, only: f.id, gr: 1 }
  );
  f.own = [0, -r2(Math.max(s.top, 96)), r2(s.L), r2(s.down)];
};
const secOwn = () => {
  const f = D.frames.filter(f => f.t === 'section').pop(),
    n = edits;
  commit(() => {
    ground_(f);
    memo = new Map();

    place(f);
  });
  if (edits > n) undo.pop();
  goIn(f);
  jump(f.id);
  say('Click a name to place it, or draw boxes.');
};

const toShapes = f => {
  commit(() => {
    const G = gds(f);
    ground_(f);
    delete f.deep;
    delete f.vx;
    memo = new Map();
    G.forEach(g => {
      D.items.push(...piecesOf(f, g));
      memo = new Map();
    });
  });
  if (f.on !== ap) flip(byId(f.on));
  goIn(byId(f.id));
  jump(f.id);
  say('Section converted to shapes.');
};
let GHB = [],
  GHV = '';
const gName = (x, y, g) => {
    const n = g.n,
      w = n.length * 6.7 + 8;
    GHB.push({ g, b: [x - w / 2, y - 12, x + w / 2, y + 5] });
    return `<text x="${r1(x)}" y="${r1(y)}" font-size="11" text-anchor="middle" fill="${GHV === g.k ? RED : g.on ? '#161616' : '#8a8a8a'}">${escHtml(n)}</text>`;
  },
  escHtml = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const guideS = () => {
  GHB = [];
  const f = ownOf();
  if (!f || !$('#home').hidden) return '';
  const s = section(f),
    G = gds(f),
    c = core(f),
    y0 = S([0, c[3]])[1] + 16,
    yT = S([0, f.own[1]])[1] + 12,
    rows = [],
    rowT = [];
  let h = '';
  const lane = (R, x, w) => {
    let i = R.findIndex(e => x - w / 2 > e + 8);
    if (i < 0) {
      i = R.length;
      R.push(0);
    }
    R[i] = x + w / 2;
    return i;
  };
  G.filter(g => g.c).forEach(g => {
    const a = S([g.a, -s.Pz(g.a + 0.01)]),
      b = S([g.b, -s.Pz(g.b - 0.01)]),
      x = (a[0] + b[0]) / 2,
      i = lane(rows, x, g.n.length * 6.7 + 8),
      y = y0 + i * 16;
    h +=
      [a, b]
        .map(
          q =>
            `<path d="M${r1(q[0])} ${r1(q[1])}V${r1(y0 - 14)}" stroke="#8a8a8a" stroke-width=".7" stroke-dasharray="2 3"/>`
        )
        .join('') + gName(x, y, g);
  });
  G.filter(g => g.u)
    .sort((a, b) => a.u.s - b.u.s)
    .forEach(g => {
      const x = S([g.u.s, 0])[0],
        i = lane(rowT, x, g.n.length * 6.7 + 8),
        y = yT + i * 16,
        gy = S([0, -g.u.g])[1] - 5;
      h +=
        `<path d="M${r1(x)} ${r1(y + 5)}V${r1(gy)}" stroke="#8a8a8a" stroke-width=".7" stroke-dasharray="2 3"/><path d="M${r1(S([g.a, 0])[0])} ${r1(gy)}H${r1(S([g.b, 0])[0])}" stroke="${GHV === g.k ? RED : '#8a8a8a'}" stroke-width="${GHV === g.k ? 3 : 1.5}"/>` +
        gName(x, y, g);
    });
  return h;
};

function overSnap() {
  const h = guideS();
  if (h) $('#over').innerHTML = h + $('#over').innerHTML;
}

const ghAt = e => {
  const r = cv.getBoundingClientRect(),
    p = [e.clientX - r.left, e.clientY - r.top];
  return GHB.find(x => inBox(p, x.b));
};
cv.addEventListener('pointermove', e => {
  if (!GHB.length || e.buttons) return;
  const g = ghAt(e),
    k = g ? g.g.k : '';
  if (k !== GHV) {
    GHV = k;
    over();
  }
  if (k) cv.style.cursor = 'pointer';
});
let DWN = null;
cv.addEventListener(
  'pointerdown',
  e => {
    DWN = null;
    const f = grF();
    if (!f || e.button || dr.length) return;
    const x = ghAt(e);
    if (x && ['select', 'draw'].includes(T.k)) {
      e.preventDefault();
      e.stopImmediatePropagation();
      const g = x.g;
      if (g.on) {
        if (T.k !== 'select') setTool('select');
        sel = new Set(D.items.filter(o => o.only === f.id && o.gk === g.k).map(o => o.id));
        lk = null;
        over();
        return panel();
      }
      commit(() => D.items.push(...piecesOf(f, g)));
      return;
    }
    if (T.k === 'select') DWN = [e.clientX, e.clientY];
  },
  true
);
/* the ground is picked with a click, and left alone by a drag */
cv.addEventListener('pointerup', e => {
  const d = DWN,
    f = grF();
  DWN = null;
  if (
    !d ||
    !f ||
    (sel.size && !(sel.size === 1 && sel.has(f.id))) ||
    lk ||
    T.k !== 'select' ||
    dist(d, [e.clientX, e.clientY]) > 3
  )
    return;
  const r = cv.getBoundingClientRect(),
    p = M([e.clientX - r.left, e.clientY - r.top]),
    o = D.items.find(o => o.only === f.id && o.gr && o.k === 'area' && inside(p, o.pts));
  if (o) {
    sel = new Set([o.id]);
    over();
    panel();
  }
});
