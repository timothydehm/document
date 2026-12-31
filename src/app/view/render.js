// Drawing the page, and what sits on top of it: handles, guides and measurements
let rZ = 1,
  rO = [0, 0],
  timer = 0;
// everything on one page, in order: the screen and the PDF both draw from this
function onSheet(s, put_) {
  const id = p => p;
  if (s.kind === 'plan') {
    const g = geo(s),
      A = layOf(s).scale,
      act = s.id === ap,
      site = act && inSite();
    {
      const a_ = site ? [] : pageAir(s);
      if (a_.length) put_('air', a_, g.out, g.k, g.box, A);
    }
    if (SCRN && act && SEEN.size && !site) put_('through', through(s, A), g.out, g.k, g.box, A);
    put_('plan', plan(A, { ...s, set: s.id }), g.out, g.k, g.box, A);
    put_('marks', [...marks(A, s.id), ...inPar(scope(s), () => fallPrims(A, s.id))], g.out, g.k, g.box, A);
    if (D.sites.length > 1 && scope(s) === null && (s.labels || (s.id === ap && T.par)))
      put_(
        'names',
        D.sites
          .filter(x => x.name)
          .map(x => {
            const b = bbox(flat(x.pts, true).map(p => V.rot(p, g.t)));
            return text([b[0], b[1] - 0.09 * A], x.name.toUpperCase(), S3 * A, 'start', { halo: 1 });
          }),
        g.u,
        g.k,
        g.box,
        A
      );
    if (s.labels && !site)
      put_(
        'labels',
        labels(s.id, A).flatMap(l => (labUnseen(l) ? [] : labelPrims(l, A))),
        g.u,
        g.k,
        g.box,
        A
      );
    if (sideOf(s)) put_('page', colPrims(s), id, 1, null, D.scale);
  }
  D.frames
    .filter(f => f.on === s.id)
    .forEach(f => {
      if (isP(f)) return put_('page', pagePrims(f), id, 1, null, D.scale);
      const g = geo(f);
      put_('draw', bodyPrims(f), g.out, g.k, f.t === 'view' ? g.box : null, f.scale, f);
      if (f.t === 'view')
        put_('edge', [path(corners(f.src), 'fine', f.scale, { closed: true })], g.u, g.k, null, f.scale);
      put_('head', [...headPrims(f), ...dLabels(f).flatMap(l => labelPrims(l, f.scale))], g.u, g.k, null, f.scale);
    });
  put_('block', sheetPrims(s), id, 1, null, D.scale);
}
// while a sketch line is in hand the rest of the drawing steps back, all but the other sketch lines and the aerial
const sketching = () => T.k === 'draw' && !T.par && opt.type === 'sketch' && !onDetail(),
  sketches = (s, A) =>
    inPar(scope(s), () => real())
      .filter(o => o.type === 'sketch' && !unseen(o))
      .flatMap(o => itemPrims(o, A, INK));
let rT = 0;
function render() {
  const t0_ = performance.now();
  render_();
  if (!drag) rT = performance.now() - t0_;
}
function render_() {
  SCRN = true;
  try {
    lensed(paintAll);
  } finally {
    SCRN = false;
  }
}
function paintAll() {
  clearTimeout(timer);
  rZ = Z;
  rO = [...off];
  $('#stat').removeAttribute('transform');
  let h = '';
  const r = cv.getBoundingClientRect(),
    vis = b => {
      const a = Sw(b),
        c = Sw([b[2], b[3]]);
      return c[0] > -r.width * 0.6 && a[0] < r.width * 1.6 && c[1] > -r.height * 0.6 && a[1] < r.height * 1.6;
    },
    air = D.field && D.field.on;
  let n = 0;
  [page()].forEach(s => {
    if (refPaint && inSite()) {
      h += refPaint(s);
      return;
    }
    const b = sBox(s),
      act = s.id === ap;
    if (!vis(b)) return;
    h += rect(b, 'fill="#fff" stroke="#b1b1b1"');
    if (!act && drag && drag.moved && drag.before) return;
    onSheet(s, (k, l, Tf, z, box, A_, f_) => {
      const T_ = p => Sw(Tf(p));
      if (box) {
        h += `<clipPath id="c${++n}">${rect(box, '')}</clipPath><g clip-path="url(#c${n})">`;
      }
      const back = act && sketching() && ['through', 'plan', 'marks', 'names', 'labels', 'draw', 'edge'].includes(k);
      if (back) h += '<g opacity=".3">';
      if (
        WIRE &&
        wirePaint &&
        ['air', 'names', 'plan', 'marks', 'labels', 'draw', 'edge'].includes(k) &&
        !(k === 'plan' && inSite())
      )
        h += k === 'edge' ? svg(l, T_, Z * z) : wirePaint(k, l, T_, Z * z, f_);
      else if (k === 'plan' && act && air && inSite())
        h += svg(aerial(), T_, Z * z) + `<g${inSite() ? ' opacity=".45"' : ''}>` + svg(l, T_, Z * z) + '</g>';
      else h += (k === 'plan' && refLit && refLit(s) ? casing(l, T_, Z * z) : '') + svg(l, T_, Z * z);
      if (back) h += '</g>' + (k === 'plan' ? svg(sketches(s, A_), T_, Z * z) : '');
      if (box) h += '</g>';
    });
  });
  if (ds) {
    const f = byId(ds),
      b = fBox(f).map((x, i) => x + (i < 2 ? -1 : 1) * 0.06 * D.scale),
      q = b_ =>
        corners(b_)
          .map(p => Sw(p).map(r1).join(' '))
          .join('L');
    h +=
      `<path d="M${q(sBox(page()))}ZM${q(b)}Z" fill="#fff" fill-opacity=".68" fill-rule="evenodd"/>` +
      rect(b, 'fill="none" stroke="#949494" stroke-width="1"');
  }
  $('#stat').innerHTML = WIRE ? h + wireKey() : h;
  over();
}
const one = () => (sel.size === 1 ? picked()[0] || null : null);
function handles(o) {
  if (!o || isF(o) || !o.pts || o.id < 0) return [];
  const h = nodesOf(o.pts).map(i => ({ k: 'v', i, p: xy(o.pts[i]) }));
  h.push(...cvHandles(o));
  segs(o.pts, closed(o)).forEach(s => {
    // a curve with handles is shaped by them
    if (s.cv) return;
    if (slen(s) * Z > 34 || bend) h.push({ k: 'e', i: s.i, p: at(s, 0.5) });
  });
  return h;
}
let RAW = [0, 0];
const M_cur = () => RAW;
const gridSvg = () => {
  const g = GR(),
    s = page(),
    A = D.scale,
    P = (x, y) => Sw([s.x + x * A, s.y + y * A]);
  let h = '';
  for (let i = 0; i < g.n; i++) {
    const a = P(g.x0 + i * g.c, MG),
      b = P(g.x0 + (i + 1) * g.c - 0.3, g.B + 0.15);
    h += `<rect x="${r1(a[0])}" y="${r1(a[1])}" width="${r1(b[0] - a[0])}" height="${r1(b[1] - a[1])}" fill="${RED}" fill-opacity=".045"/>`;
  }
  let d = '';
  for (let y = g.y0; y < g.B + 0.16; y += g.r) {
    const a = P(MG, y),
      b = P(g.R + 0.15, y);
    d += `M${r1(a[0])} ${r1(a[1])}H${r1(b[0])}`;
  }
  return h + `<path d="${d}" stroke="${RED}" stroke-opacity=".16" stroke-width="1" shape-rendering="crispEdges"/>`;
};

// what the piece being drawn measures: its length, and its angle when it isn't level or upright
function drSay() {
  const a = xy(dr[dr.length - 1]),
    c = xy(cur);
  if (T.k === 'draw' && opt.shape === 'tilt' && !T.par && dr.length === 2) {
    const q = tiltBox(dr[0], dr[1], c);
    return fmt(dist(q[0], q[1])) + ' x ' + fmt(dist(q[1], q[2]));
  }
  if (T.k === 'draw' && opt.shape === 'circle' && shp()) return 'R ' + fmt(dist(a, c));
  const b = T.k === 'draw' ? nextBulge(c) : 0;
  if (b) {
    const s = { a, b: c, k: b };
    return fmt(slen(s)) + ', R ' + fmt(arc(s).r) + (BOWS ? ', ' + BOWS : '');
  }
  const v = AX.R(V.sub(c, a)),
    g = Math.round((Math.atan2(-v[1], v[0]) * 1800) / Math.PI) / 10;
  return (
    fmt(dist(a, c)) +
    (['draw', 'measure', 'split'].includes(T.k) &&
    dist(a, c) * Z > 12 &&
    opt.shape !== 'curve' &&
    Math.abs(g % 90) > 0.05
      ? ' ' + (g < 0 ? g + 180 : g).toFixed(1).replace('.0', '') + '°'
      : '')
  );
}
let BOWS = '';
// everything on top of the page: what is picked, handles, labels, guides. The page itself is render()
// a thing lit up faintly, before anything is done to it
const litUp = o =>
  (o.pts && closed(o) ? `<path d="${dOf(o.pts, true, S, Z, r1)}" fill="${RED}" fill-opacity=".1"/>` : '') +
  '<g opacity=".6">' +
  svg(
    itemPrims({ ...o, quiet: 1, tr: AS.t }, siteA(), RED).filter(p => p.k !== 'poly' && p.k !== 'hatch'),
    S,
    Z,
    false,
    RED,
    0.5
  ) +
  '</g>';
function over() {
  guidesTold();
  HAIR = WIRE ? 1 : 0;
  try {
    overMain();
    seat();
    overSnap();
    overEdges();
  } finally {
    HAIR = 0;
  }
  overGuides();
  overFollow();
  overLens();
}
function overMain() {
  let h = (GRID || (drag && drag.moved && ['paper', 'size', 'label'].includes(drag.k))) && !ds ? gridSvg() : '';
  const ho = hov && !sel.has(hov) && T.k === 'select' && !drag && byId(hov);
  if (ho && !isF(ho))
    h +=
      '<g opacity=".5">' +
      svg(
        itemPrims({ ...ho, quiet: 1, tr: AS.t }, siteA(), RED).filter(p => p.k !== 'poly' && p.k !== 'hatch'),
        S,
        Z,
        false,
        RED,
        0.3
      ) +
      '</g>';
  // what "//" would select, faintly
  likeLit().forEach(id => {
    const o = !sel.has(id) && byId(id);
    if (o) h += litUp(o);
  });
  h += rowLit();
  if (ho && isF(ho) && isD(ho)) h += rect(fBox(ho), `fill="none" stroke="${RED}" stroke-width="1.2" opacity=".55"`);
  if (ds) {
    const v = lvOn();
    if (T.k === 'select' && LH && !drag) h += liveSvg(LH, 1, 0.55);
    h += liveSvg(v, 1.8, 1);
  }
  const away_ = dr.length && ['move', 'mirror', 'rotate'].includes(T.k);
  const gl_ = drag && drag.k === 'move' ? guide : T.k !== 'select' || (drag && drag.k === 'h') ? GL : [];
  gl_.forEach(([a, b]) => {
    const p = S(a),
      q = S(b);
    h += `<path d="M${p}L${q}" stroke="${RED}" stroke-width="1" stroke-dasharray="4 3"/>`;
  });
  const A = siteA(),
    lb = lk && curLabels().find(l => l.key === lk);
  if (lb && lb.tag)
    lb.ids
      .map(byId)
      .filter(Boolean)
      .forEach(o => (h += svg(itemPrims({ ...o, quiet: 1 }, A, RED), S, Z, false, RED, 0.4)));
  if (lb) h += svg(labelPrims(lb, A, RED), u => Sw(AS.u(u)), Z, false, RED, 0.5);
  picked().forEach(o => {
    if (o.t === 'section' && !onDetail()) {
      const a = S(o.a),
        b = S(o.b);
      h +=
        `<path d="M${a}L${b}" stroke="${RED}" stroke-width="2"/>` +
        [a, b]
          .map(
            q =>
              `<rect x="${q[0] - 6}" y="${q[1] - 6}" width="12" height="12" fill="#fff" stroke="${RED}" stroke-width="2"/>`
          )
          .join('');
      return;
    }
    if (isF(o)) {
      if (o.on === ap) h += rect(fBox(o), `fill="none" stroke="${RED}" stroke-width="2"`);
      if (o.t === 'view' && o.set === cs && !onDetail() && !o.map && !ds) {
        const q = srcPts(o).map(S);
        h +=
          `<path d="M${q.join('L')}Z" fill="none" stroke="${RED}" stroke-width="2"/>` +
          q
            .map(
              p =>
                `<rect x="${p[0] - 5}" y="${p[1] - 5}" width="10" height="10" fill="#fff" stroke="${RED}" stroke-width="1.5"/>`
            )
            .join('');
      }
      const pg_ = portGrip(o);
      if (pg_)
        h += `<rect x="${pg_[0] - 6}" y="${pg_[1] - 6}" width="12" height="12" fill="#fff" stroke="${RED}" stroke-width="2"/>`;
      if (isP(o)) {
        const q = Sw(pBox(o).slice(2));
        if (o.t === 'pic' && o.cap) q[1] -= 0.2 * D.scale * Z;
        h += `<rect x="${q[0] - 6}" y="${q[1] - 6}" width="12" height="12" fill="#fff" stroke="${RED}" stroke-width="2"/>`;
      }
      return;
    }
    const g_ = svg(
      itemPrims({ ...seeDim(o), tr: AS.t }, A, RED).filter(p => !(p.k === 'poly' && p.fill !== RED)),
      S,
      Z,
      false,
      RED,
      0.6
    );
    h += away_ ? '<g opacity=".3">' + g_ + '</g>' : g_;
  });
  if (T.k === 'trim') {
    const c = T.cut && T.cut !== 'all' ? [...T.cut].map(byId).filter(Boolean) : [];
    c.forEach(
      o =>
        (h += `<path d="M${flat(o.pts, closed(o)).map(S).join('L')}${closed(o) ? 'Z' : ''}" fill="none" stroke="${RED}" stroke-width="2"/>`)
    );
    const x = !touch && trimAim(M_cur());
    if (x) {
      const d = (x.area ? x.gone : flat(x.gone, false)).map(S);
      h += x.area
        ? `<path d="M${d.join('L')}Z" fill="${RED}" fill-opacity=".22" stroke="${RED}" stroke-dasharray="4 3"/>`
        : `<path d="M${d.join('L')}" fill="none" stroke="${RED}" stroke-width="4" opacity=".6"/>`;
    }
  }
  const pt_ = ptOn();
  if (T.k === 'select')
    handles(one()).forEach(q => {
      const p = S(q.p);
      if (q.k === 'c') {
        h += `<path d="M${S(q.at)}L${p}" stroke="${RED}" stroke-width="1"/><circle cx="${p[0]}" cy="${p[1]}" r="5" fill="#fff" stroke="${RED}" stroke-width="1.5"/>`;
        return;
      }
      h +=
        q.k === 'v' && pt_ && PT.i === q.i
          ? `<rect x="${p[0] - 6}" y="${p[1] - 6}" width="12" height="12" fill="${RED}"/>`
          : q.k === 'v'
            ? `<rect x="${p[0] - 5}" y="${p[1] - 5}" width="10" height="10" fill="#fff" stroke="${RED}" stroke-width="1.5"/>`
            : bend
              ? `<circle cx="${p[0]}" cy="${p[1]}" r="5.5" fill="#fff" stroke="${RED}" stroke-width="2"/>`
              : `<circle cx="${p[0]}" cy="${p[1]}" r="5" fill="${RED}"/>`;
    });
  {
    const o = T.k === 'select' && !ds && one();
    if (o && !isF(o) && o.k === 'area' && canF(ty(o.type))) h += finSvg(o, drag);
  }
  if (D.field && (inSite() || T.k === 'pin')) {
    const f = D.field,
      P = f.adj && !seeOrig ? f.adj.pts : f.pts,
      g = i => S(P[i]);
    f.d.forEach(d => {
      const a = f.pts.findIndex(p => p.id === d.a),
        b = f.pts.findIndex(p => p.id === d.b);
      if (a < 0 || b < 0 || !P[a] || !P[b]) return;
      const s = g(a),
        e = g(b);
      h +=
        `<path d="M${s}L${e}" stroke="${d.len ? RED : '#fff'}" stroke-width="1.4" ${d.len ? '' : 'stroke-dasharray="5 4"'}/>` +
        (d.len
          ? `<text x="${s[0] + (e[0] - s[0]) * 0.4}" y="${s[1] + (e[1] - s[1]) * 0.4 + 4}" font-size="12" font-weight="700" text-anchor="middle" fill="${RED}" stroke="#fff" stroke-width="3" paint-order="stroke">${measT(d)}</text>`
          : `<text x="${s[0] + (e[0] - s[0]) * 0.4}" y="${s[1] + (e[1] - s[1]) * 0.4 + 5}" font-size="14" font-weight="700" text-anchor="middle" fill="${RED}" stroke="#fff" stroke-width="4" paint-order="stroke">?</text>`);
    });
    f.pts.forEach((p, i) => {
      if (!P[i]) return;
      const q = g(i);
      h += `<circle cx="${q[0]}" cy="${q[1]}" r="9" fill="${RED}" stroke="#fff" stroke-width="1.5"/><text x="${q[0]}" y="${q[1] + 4}" font-size="11" text-anchor="middle" fill="#fff">${p.id}</text>`;
    });
  }
  if (PULL) {
    const [a, b] = [1, -1].map(k => S(V.add(PULL.at, PULL.h, k)));
    h +=
      `<path d="M${a}L${b}" stroke="${RED}" stroke-width="1"/>` +
      [a, b]
        .map(q => `<circle cx="${q[0]}" cy="${q[1]}" r="4.5" fill="#fff" stroke="${RED}" stroke-width="1.5"/>`)
        .join('');
  }
  if (T.k === 'adjust') h += ghostAdjust();
  else if ((T.k !== 'select' && !touch) || dr.length) {
    h += ghostSvg();
    const G = S,
      q = G(cur),
      dn_ = dimNow(xy(cur));
    if (dn_) h += svg(itemPrims({ ...dn_, tr: AS.t }, siteA(), RED), S, Z, false, RED, 0.5);
    else if (dr.length && !['rotate', 'label', 'guide', 'axis', 'align', 'straight', 'overlaps'].includes(T.k)) {
      let pts = [...dr];
      const box = T.k === 'view' || (T.k === 'draw' && opt.shape === 'box' && shp());
      if (box) pts = pbox(dr[0], cur);
      else if (T.k === 'draw' && opt.shape === 'circle' && shp())
        pts = circlePts(dr[0], Math.max(0.1, dist(dr[0], cur)));
      else if (T.k === 'draw' && !T.par && !rowNow() && opt.shape === 'curve') {
        const c_ = PULL ? Object.assign([...PULL.at], { h: PULL.h }) : cur;
        pts = dist(dr[dr.length - 1], c_) > 1e-6 ? [...dr, c_] : [...dr];
        if (pts.length > 2 || pts.some(q => q.h)) pts = curveVia(pts, false);
      } else if (T.k === 'draw' && !T.par && !rowNow() && opt.shape === 'tilt' && dr.length === 2) {
        pts = tiltBox(dr[0], dr[1], cur);
        pts.push(pts[0]);
      } else {
        const b = nextBulge(cur);
        pts = [...dr.slice(0, -1), b ? [...xy(dr[dr.length - 1]), b] : dr[dr.length - 1], cur];
      }
      const tb = traceNow(cur);
      if (tb)
        h += `<path d="${dOf(tb.pts, true, G, Z, r1)}" fill="${RED}" fill-opacity=".1"/><path d="${dOf(tb.back, false, G, Z, r1)}" fill="none" stroke="${RED}" stroke-width="4" opacity=".45"/>`;
      else if (T.k === 'draw' && ['area', 'fill'].includes(kindNow()) && !rowNow() && !shp() && pts.length > 2)
        h += `<path d="${dOf(pts, false, G, Z, r1)}Z" fill="${RED}" fill-opacity=".07"/><path d="M${G(xy(pts[pts.length - 1]))}L${G(xy(pts[0]))}" stroke="${RED}" stroke-dasharray="3 4" opacity=".7"/>`;
      h +=
        `<path d="${dOf(pts, box || (opt.shape === 'circle' && T.k === 'draw' && shp()), G, Z, r1)}" fill="none" stroke="${RED}" stroke-width="1.6"/><text x="${q[0] + 12}" y="${q[1] - 10}" font-size="13" fill="${RED}" stroke="#fff" stroke-width="3" paint-order="stroke">${box ? psize(dr[0], cur).map(fmt).join(' x ') : drSay()}</text>` +
        (T.k === 'draw' && !shp()
          ? dr
              .map(d => {
                const q = G(xy(d));
                return `<rect x="${q[0] - 3}" y="${q[1] - 3}" width="6" height="6" fill="#fff" stroke="${RED}"/>`;
              })
              .join('')
          : '');
    }
    h += ['knit', 'addpt', 'space', 'straight', 'overlaps', 'match'].includes(T.k)
      ? ''
      : snapAt
        ? `<rect x="${q[0] - 5}" y="${q[1] - 5}" width="10" height="10" fill="none" stroke="${RED}" stroke-width="1.6"/><text x="${q[0] + 9}" y="${q[1] + 18}" font-size="11" fill="${RED}">${snapAt}</text>`
        : `<circle cx="${q[0]}" cy="${q[1]}" r="3.5" fill="none" stroke="${RED}"/>`;
  }
  if (T.box) h += boxSvg(T.box);
  $('#over').innerHTML = axCross() + h;
  if (REFV) matchLook();
}
// an enlarged plan stays square to its sheet
const boxBy = () => (T.k === 'view' ? AS : AX);
const pbox = (a, b) => corners(bbox([boxBy().R(a), boxBy().R(b)])).map(boxBy().I),
  psize = (a, b) => {
    const q = bbox([boxBy().R(a), boxBy().R(b)]);
    return [q[2] - q[0], q[3] - q[1]];
  },
  fine = () => (ds ? (Z > 14 ? 0.25 : Z > 6 ? 0.5 : 1) : 3);
const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches,
  room = () => {
    const r = cv.getBoundingClientRect();
    return { width: r.width, height: Math.max(120, r.height - (ONTOP() ? 44 : 76)) };
  };

const fly = (z, o) => {
  if (CUT) return;
  const k = z / Z;
  if (!(k > 0.02 && k < 50)) return;
  soft(
    [{ transform: `translate(${o[0] - off[0] * k}px,${o[1] - off[1] * k}px) scale(${k})` }, { transform: 'none' }],
    rT > 150 ? 1 : 320
  );
};
function glide() {
  const k = Z / rZ;
  $('#stat').setAttribute('transform', `translate(${off[0] - rO[0] * k} ${off[1] - rO[1] * k}) scale(${k})`);
  over();
  clearTimeout(timer);
  timer = setTimeout(render, 110);
}
function bounds(o, A = D.scale, t = AS.t) {
  if (isF(o)) return fBox(o);
  if (o.pts) return bbox(flat(o.pts, closed(o)));
  if (o.k === 'point') {
    if (artOf(o)) {
      const b = blockBox(o);
      if (b) return b;
    }
    const r = wide(o) * 6,
      lk_ = ty(o.type).look;
    if (lk_ === 'person' || lk_ === 'seated' || lk_ === 'treeside')
      return [
        o.x - r,
        o.y -
          (lk_ === 'person' ? wide(o) * 34.2 : lk_ === 'seated' ? wide(o) * 20 : o.h ? o.h * 12.2 : wide(o) * 17.4),
        o.x + r,
        o.y
      ];
    return [o.x - r, o.y - r, o.x + r, o.y + r];
  }
  if (o.rad) {
    const a = dimEnds(o)[0],
      s = A,
      x = V.rot(o.to, t),
      y = V.rot(a, t),
      R = x[0] >= y[0],
      b = [R ? x[0] : x[0] - 0.4 * s, x[1] - 0.08 * s, R ? x[0] + 0.4 * s : x[0], x[1] + 0.05 * s];
    return bbox(corners(b).map(q => V.rot(q, -t)));
  }
  if (o.k === 'dim') {
    const d = dimNum(o, A),
      g = d.g;
    return bbox([g.a, g.b, g.p, g.q, ...d.box]);
  }
  o = asTag(o);
  const s = TXT[o.size] * A,
    l = noteL(o),
    p = V.rot([o.x, o.y], t),
    b = [
      p[0],
      p[1] - s * 1.1,
      p[0] + s * Math.max(...l.map(x => x.length)) * 0.8,
      p[1] + s * (0.3 + (l.length - 1) * 1.6)
    ];
  if (o.cloud) {
    b[0] -= 0.3 * A;
    b[1] -= 0.24 * A;
    b[2] += 0.24 * A;
    b[3] += 0.34 * A;
  }
  return t ? bbox(corners(b).map(q => V.rot(q, -t))) : b;
}
