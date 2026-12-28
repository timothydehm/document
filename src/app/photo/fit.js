// Fitting a photo to distances measured on the ground
function solveN(A, b) {
  const n = b.length;
  for (let i = 0; i < n; i++) {
    let m = i;
    for (let r = i + 1; r < n; r++) if (Math.abs(A[r][i]) > Math.abs(A[m][i])) m = r;
    [A[i], A[m]] = [A[m], A[i]];
    [b[i], b[m]] = [b[m], b[i]];
    const d = A[i][i] || 1e-12;
    for (let r = i + 1; r < n; r++) {
      const f = A[r][i] / d;
      if (!f) continue;
      for (let c = i; c < n; c++) A[r][c] -= f * A[i][c];
      b[r] -= f * b[i];
    }
  }
  for (let i = n - 1; i >= 0; i--) {
    for (let c = i + 1; c < n; c++) b[i] -= A[i][c] * b[c];
    b[i] /= A[i][i] || 1e-12;
  }
  return b;
}
// which tapes to pull: tie each new point to the three nearest before it, so there is always a check
function plan2(f) {
  const P = f.pts,
    want = [];
  P.forEach((p, i) =>
    P.slice(0, i)
      .map(q => [q, dist(p, q)])
      .sort((a, b) => a[1] - b[1])
      .slice(0, 3)
      .forEach(([q]) => want.push([q.id, p.id]))
  );
  want.forEach(([a, b]) => {
    if (!f.d.some(d => (d.a === a && d.b === b) || (d.a === b && d.b === a))) f.d.push({ a, b, len: 0 });
  });
  f.d = f.d.filter(d => P.some(p => p.id === d.a) && P.some(p => p.id === d.b));
}
function fitPoints(pts, ds) {
  const ix = Object.fromEntries(pts.map((p, i) => [p.id, i])),
    m = ds.filter(d => d.len > 0),
    rs = m.map(d => d.len / dist(pts[ix[d.a]], pts[ix[d.b]])).sort((a, b) => a - b),
    s = rs[rs.length >> 1],
    c = [0, 1].map(j => pts.reduce((t, p) => t + p[j], 0) / pts.length),
    P0 = pts.map(p => [c[0] + (p[0] - c[0]) * s, c[1] + (p[1] - c[1]) * s]),
    X = P0.map(p => [...p]),
    n = pts.length * 2,
    w = 1e-4;
  for (let it = 0; it < 60; it++) {
    const A = Array.from({ length: n }, () => new Array(n).fill(0)),
      b = new Array(n).fill(0);
    for (let i = 0; i < n; i++) {
      A[i][i] += w;
      b[i] += w * (P0[i >> 1][i & 1] - X[i >> 1][i & 1]);
    }
    m.forEach(d => {
      const i = ix[d.a],
        j = ix[d.b],
        v = V.sub(X[i], X[j]),
        L = V.len(v) || 1,
        g = [v[0] / L, v[1] / L, -v[0] / L, -v[1] / L],
        q = [i * 2, i * 2 + 1, j * 2, j * 2 + 1],
        e = d.len - L;
      for (let r = 0; r < 4; r++) {
        b[q[r]] += g[r] * e;
        for (let c = 0; c < 4; c++) A[q[r]][q[c]] += g[r] * g[c];
      }
    });
    const dx = solveN(A, b);
    let mx = 0;
    dx.forEach((v, i) => {
      X[i >> 1][i & 1] += v;
      mx = Math.max(mx, Math.abs(v));
    });
    if (mx < 1e-4) break;
  }
  return { X, s };
}
// thin-plate warp: exact at the points, as smooth as possible between them
function warp(src, dst) {
  const n = src.length,
    sc = 1000,
    U = r => (r ? r * r * Math.log(r) : 0),
    s = src.map(p => [p[0] / sc, p[1] / sc]);
  if (n === 2) {
    const a = V.sub(src[1], src[0]),
      b = V.sub(dst[1], dst[0]),
      k = V.len(b) / V.len(a),
      t = ang(a, b);
    return p => V.add(dst[0], V.rot(V.sub(p, src[0]), t), k);
  }
  const mk = () => {
      const A = Array.from({ length: n + 3 }, () => new Array(n + 3).fill(0));
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) A[i][j] = U(dist(s[i], s[j]));
        [1, s[i][0], s[i][1]].forEach((v, j) => {
          A[i][n + j] = v;
          A[n + j][i] = v;
        });
      }
      return A;
    },
    c = [0, 1].map(j => solveN(mk(), [...dst.map(p => p[j]), 0, 0, 0]));
  return p => {
    const q = [p[0] / sc, p[1] / sc];
    return c.map(w => {
      let v = w[n] + w[n + 1] * q[0] + w[n + 2] * q[1];
      for (let i = 0; i < n; i++) v += w[i] * U(dist(q, s[i]));
      return v;
    });
  };
}
const loadImg = u =>
  new Promise((ok, no) => {
    const i = new Image();
    i.onload = () => ok(i);
    i.onerror = no;
    i.src = u;
  });

async function adjust() {
  const f = D.field,
    used = f.pts.filter(p => f.d.some(d => d.len > 0 && (d.a === p.id || d.b === p.id)));
  if (used.length < 2) return say('Enter a distance.');
  const ds = f.d.filter(d => d.len > 0),
    { X } = fitPoints(used, ds);
  let turn = 0;
  if (f.level && used.length > 1) {
    const a = Math.atan2(X[1][1] - X[0][1], X[1][0] - X[0][0]),
      q = Math.PI / 2;
    turn = Math.round(a / q) * q - a;
    const c = [0, 1].map(j => X.reduce((t, p) => t + p[j], 0) / X.length);
    X.forEach((p, i) => (X[i] = V.add(c, V.rot(V.sub(p, c), turn))));
  }
  const sus = suspect(used, ds),
    W = warp(used, X),
    im = await loadImg(IMG[f.img]),
    G = 28,
    g = [];
  for (let j = 0; j <= G; j++) for (let i = 0; i <= G; i++) g.push(W([f.x + (f.w * i) / G, f.y + (f.h * j) / G]));
  const b = bbox(g),
    k = Math.min(3000 / Math.max(b[2] - b[0], b[3] - b[1]), (im.width / f.w) * 1.2),
    c = document.createElement('canvas');
  c.width = Math.round((b[2] - b[0]) * k);
  c.height = Math.round((b[3] - b[1]) * k);
  const x = c.getContext('2d');
  x.fillStyle = '#fff';
  x.fillRect(0, 0, c.width, c.height);
  const tri = (a, q, e, A, B, C) => {
    const m = [(A[0] + B[0] + C[0]) / 3, (A[1] + B[1] + C[1]) / 3],
      gw = p => V.add(p, V.unit(V.sub(p, m)), 0.9),
      d = (q[0] - a[0]) * (e[1] - a[1]) - (e[0] - a[0]) * (q[1] - a[1]);
    if (!d) return;
    x.save();
    x.beginPath();
    [A, B, C].map(gw).forEach((p, i) => (i ? x.lineTo(...p) : x.moveTo(...p)));
    x.closePath();
    x.clip();
    const h = i => [
        ((B[i] - A[i]) * (e[1] - a[1]) - (C[i] - A[i]) * (q[1] - a[1])) / d,
        ((C[i] - A[i]) * (q[0] - a[0]) - (B[i] - A[i]) * (e[0] - a[0])) / d
      ],
      [p, r] = h(0),
      [s, t] = h(1);
    x.transform(p, s, r, t, A[0] - p * a[0] - r * a[1], A[1] - s * a[0] - t * a[1]);
    x.drawImage(im, 0, 0);
    x.restore();
  };
  const P = (i, j) => {
      const q = g[j * (G + 1) + i];
      return [(q[0] - b[0]) * k, (q[1] - b[1]) * k];
    },
    Q = (i, j) => [(im.width * i) / G, (im.height * j) / G];
  for (let j = 0; j < G; j++)
    for (let i = 0; i < G; i++) {
      tri(Q(i, j), Q(i + 1, j), Q(i + 1, j + 1), P(i, j), P(i + 1, j), P(i + 1, j + 1));
      tri(Q(i, j), Q(i + 1, j + 1), Q(i, j + 1), P(i, j), P(i + 1, j + 1), P(i, j + 1));
    }
  const name = f.img.replace(/\.jpg$/, '') + '-adjusted.jpg';
  IMG[name] = c.toDataURL('image/jpeg', 0.88);
  commit(() => {
    f.adj = { img: name, x: b[0], y: b[1], w: b[2] - b[0], h: b[3] - b[1], pts: f.pts.map(p => W(p)), sus };
    if (f.level) D.loc.north = Math.round((turn * 1800) / Math.PI) / 10;
    seeOrig = false;
  });
  say(
    sus
      ? sus.length === 1
        ? 'Adjusted. Check point ' + sus[0].a + ' to ' + sus[0].b + '. Others suggest ' + fmt(sus[0].want) + '.'
        : 'Adjusted. Check the ' + sus.length + ' marked measurements.'
      : 'Adjusted to ' + ds.length + ' measurement' + (ds.length > 1 ? 's' : '') + '.'
  );
}
// leave one out: if dropping a single tape makes the rest agree, that tape is the suspect
function suspect(pts, ds) {
  const miss = (X, l) =>
      Math.max(
        0,
        ...l.map(d =>
          Math.abs(dist(X[pts.findIndex(p => p.id === d.a)], X[pts.findIndex(p => p.id === d.b)]) - d.len)
        )
      ),
    all = miss(fitPoints(pts, ds).X, ds);
  if (all < 3 || ds.length < 2 * pts.length - 2) return null;
  const c = [];
  ds.forEach(d => {
    const l = ds.filter(x => x !== d);
    if ([d.a, d.b].some(i => l.filter(x => x.a === i || x.b === i).length < 2)) return;
    const X = fitPoints(pts, l).X,
      m = miss(X, l);
    if (m < Math.max(1.5, all / 5))
      c.push({
        m,
        a: d.a,
        b: d.b,
        want: dist(X[pts.findIndex(p => p.id === d.a)], X[pts.findIndex(p => p.id === d.b)])
      });
  });
  return c.length ? c : null;
}
const fitOff = d => {
  const f = D.field;
  if (!f.adj || !d.len) return null;
  const i = f.pts.findIndex(p => p.id === d.a),
    j = f.pts.findIndex(p => p.id === d.b);
  return dist(f.adj.pts[i], f.adj.pts[j]) - d.len;
};
async function addPhoto(file) {
  say('Reading ' + file.name + '…');
  let c = document.createElement('canvas'),
    inch = 0; // how wide a PDF's sheet is
  const g = () => {
    const x = c.getContext('2d');
    x.fillStyle = '#fff';
    x.fillRect(0, 0, c.width, c.height);
    return x;
  };
  if (/pdf$/i.test(file.type) || /\.pdf$/i.test(file.name)) {
    const U = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';
    if (!window.pdfjsLib) {
      await script(U + 'pdf.min.js');
      await script(U + 'pdf.worker.min.js');
    }
    const pg = await (
        await pdfjsLib.getDocument({ data: await file.arrayBuffer(), isEvalSupported: false }).promise
      ).getPage(1),
      v = pg.getViewport({ scale: 1 }),
      w = pg.getViewport({ scale: 3000 / Math.max(v.width, v.height) });
    inch = v.width / 72;
    c.width = w.width;
    c.height = w.height;
    await pg.render({ canvasContext: g(), viewport: w }).promise;
  } else {
    const im = await createImageBitmap(file),
      k = Math.min(1, 3000 / Math.max(im.width, im.height));
    c.width = im.width * k;
    c.height = im.height * k;
    g().drawImage(im, 0, 0, c.width, c.height);
  }
  const name = slug(file.name.replace(/\.[^.]+$/, '')) + '.jpg';
  IMG[name] = c.toDataURL('image/jpeg', 0.88);
  const b = siteB(),
    h = D.field ? (D.field.adj || D.field).h : (b[3] - b[1]) * 1.4,
    w = (h * c.width) / c.height,
    m = mid();
  if (onDetail()) goto(pg(cs));
  {
    const f = D.field;
    if (f) {
      const a = f.adj || f;
      m[0] = a.x + a.w / 2;
      m[1] = a.y + a.h / 2;
    }
  }
  commit(() => {
    if (D.field) D.more = [D.field, ...(D.more || [])];
    D.field = {
      ...NEWR,
      ...(inch ? { per: w / inch } : {}),
      img: name,
      on: true,
      x: m[0] - w / 2,
      y: m[1] - h / 2,
      w,
      h,
      pts: [],
      d: [],
      adj: null
    };
  });
  sel.clear();
}

// a measurement is typed on its line
const measures = () => {
  const f = D.field;
  if (!f) return [];
  const P = f.adj && !seeOrig ? f.adj.pts : f.pts;
  return f.d
    .map(d => {
      const a = f.pts.findIndex(p => p.id === d.a),
        b = f.pts.findIndex(p => p.id === d.b);
      if (a < 0 || b < 0 || !P[a] || !P[b]) return null;
      const s = S(P[a]),
        e = S(P[b]);
      return { d, s, e, m: [s[0] + (e[0] - s[0]) * 0.4, s[1] + (e[1] - s[1]) * 0.4] };
    })
    .filter(Boolean);
};
const measT = d => {
  if (!d.len) return '?';
  const f = D.field,
    o = fitOff(d),
    us = f.adj && f.adj.sus,
    u = us && us.find(x => x.a === d.a && x.b === d.b);
  return (
    fmt(d.len) +
    (us
      ? u
        ? ', maybe ' + fmt(u.want) + '?'
        : ''
      : o !== null && Math.abs(o) > Math.max(3, d.len * 0.015)
        ? ', off ' + fmt(Math.abs(o)) + '?'
        : '')
  );
};

function typeM(m) {
  const p = Mw([m.m[0] - 60, m.m[1] - 16]);
  editAt(
    [p[0], p[1], p[0], p[1]],
    m.d.len ? fmt(m.d.len) : '',
    v =>
      commit(() => {
        m.d.len = Math.max(0, parseLen(v) || 0);
        D.field.adj = null;
      }),
    { pt: 1, name: 'Point ' + m.d.a + ' to ' + m.d.b, say: "Distance, like 42'6" }
  );
}
cv.addEventListener(
  'pointerdown',
  e => {
    if (T.k !== 'select' || e.button || ds) return;
    const r = cv.getBoundingClientRect(),
      q = [e.clientX - r.left, e.clientY - r.top];
    if (inSite()) {
      const m = measures()
        .map(m => [m, Math.min(dist(m.m, q), segD(q, m.s, m.e) + (dist(q, m.s) < 14 || dist(q, m.e) < 14 ? 99 : 0))])
        .sort((a, b) => a[1] - b[1])[0];
      if (m && m[1] < 9) {
        e.preventDefault();
        e.stopImmediatePropagation();
        return typeM(m[0]);
      }
    }
    const p = page();
    if (!REFV && p.kind === 'plan' && D.sites.length > 1 && scope(p) === null) {
      const u = AS.iu(Mw(q)),
        A = D.scale && layOf(p) ? siteA() : 1;
      for (const x of D.sites) {
        if (!x.name) continue;
        const b = bbox(flat(x.pts, true).map(AS.R)),
          bx = [b[0], b[1] - 0.24 * A, b[0] + lw_(x.name, S3) * A, b[1] - 0.04 * A];
        if (inBox(u, bx)) {
          e.preventDefault();
          e.stopImmediatePropagation();
          sel.clear();
          lk = null;
          over();
          panel();
          return editAt(bbox(corners(bx).map(AS.u)), x.name, v => commit(() => (x.name = v.trim() || x.name)), {
            name: 'Site name',
            say: ''
          });
        }
      }
    }
  },
  true
);
