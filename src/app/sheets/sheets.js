// Sheets and the drawings on them: size, order, grid and lining up
// a layout is where a plan page looks: a center, a scale and a turn. Pages that share one always line up.
let SHC = null;
const on_ = (s, fn) => {
  const q = SHC;
  SHC = s || null;
  try {
    return fn();
  } finally {
    SHC = q;
  }
};
const sheets = () => D.frames.filter(f => f.t === 'sheet'),
  paperOf = s => PAPER[(s || SHC || page() || {}).paper] || PAPER[D.tb.paper] || PAPER['8.5x11'],
  sBox = s => {
    const [w, h] = paperOf(s);
    return [s.x, s.y, s.x + w * D.scale, s.y + h * D.scale];
  },
  sheetAt = w => {
    const s = page();
    return inBox(w, sBox(s)) ? s : undefined;
  },
  sheetNo = s => {
    const l = sheets(),
      st = D.tb.num;
    if (st === 'std') {
      const k = l.filter(x => x.kind === s.kind);
      return 'L-' + (s.kind === 'detail' ? 5 : 1) + String(k.indexOf(s) + 1).padStart(2, '0');
    }
    return (st === 'L' ? 'L' : '') + (l.indexOf(s) + 1);
  },
  chip = s => s.title.replace(/\s+(plan|conditions)$/i, '');
const MG = 0.2,
  TBH = 0.8,
  rad = d => ((+d || 0) * Math.PI) / 180,
  wrapT = (s, n) => {
    const out = [];
    String(s || '')
      .split('\n')
      .forEach(l => {
        let c = '';
        l.split(/\s+/).forEach(w => {
          if ((c + ' ' + w).trim().length > n && c) {
            out.push(c);
            c = w;
          } else c = (c + ' ' + w).trim();
        });
        if (c) out.push(c);
      });
    return out;
  };
const page = () => byId(ap) || pg(cs),
  onDetail = () => page().kind === 'detail',
  layOf = s => D.lays.find(l => l.id === s.lay) || D.lays[0],
  mates = s => plans().filter(p => p.lay === s.lay && p !== s),
  win = (s, one_) => {
    const [W, H] = paperOf(s),
      y = H - MG - TBH;
    if (!s || one_ || s.kind !== 'plan') return [MG, MG, W - MG, y];
    const u = sideOf(s) && underOf(s),
      q = insRoom(s);
    return [MG, MG, W - MG - sideW(s) - q[0], y - (u ? colGeo(s).h : 0) - q[1]];
  };
// the grid every sheet shares. Half columns are the smallest step across; the title block sits on the same lines
const GR = () => {
    const [W, H] = paperOf(),
      L = W - 2 * MG,
      n = 2 * Math.max(3, Math.round(L / 2.8)),
      c = L / n;
    return { n, c, h: c / 2, r: c / 4, x0: MG + 0.15, y0: MG + 0.15, R: W - MG - 0.15, B: H - MG - TBH - 0.15 };
  },
  spanW = w => {
    const g = GR();
    return Math.min(2 * g.n, Math.max(1, Math.ceil((w + 0.3) / g.h - 0.01))) * g.h - 0.3;
  },
  nearW = w => {
    const g = GR();
    return Math.min(2 * g.n, Math.max(1, Math.round((w + 0.3) / g.h))) * g.h - 0.3;
  },
  onX = x => {
    const g = GR();
    return g.x0 + Math.max(0, Math.min(2 * g.n - 1, Math.round((x - g.x0) / g.h))) * g.h;
  },
  onY = y => {
    const g = GR();
    return g.y0 + Math.max(0, Math.round((y - g.y0) / g.r)) * g.r;
  };
let GRID = false;
const seeBox = f => {
    if (isP(f)) return [f.px, f.py, f.w, f.t === 'pic' ? f.h + (f.cap ? 0.2 : 0) : wordsL(f).h];
    const b = full(f),
      z = base0(f),
      A = f.scale;
    return [f.px + (b[0] - z[0]) / A, f.py + (b[1] - z[1]) / A, (b[2] - b[0]) / A, (b[3] - b[1]) / A];
  },
  putBox = (f, x, y) => {
    const b = seeBox(f);
    f.px = r2(f.px + x - b[0]);
    f.py = r2(f.py + y - b[1]);
  },
  offGrid = f =>
    on_(byId(f.on), () => {
      const b = seeBox(f);
      return (
        Math.min(Math.abs(onX(b[0]) - b[0]), Math.abs(onX(b[0] + b[2] + 0.3) - b[0] - b[2] - 0.3)) > 0.03 ||
        Math.abs(onY(b[1]) - b[1]) > 0.03
      );
    }),
  onPg = s => D.frames.filter(f => f.on === s.id && (isD(f) || isP(f)));
// what you drag lands on the lines: either edge across, the top edge down. Hold Ctrl to put it anywhere
function magnet(b, free) {
  if (free) return [0, 0];
  const L = onX(b[0]) - b[0],
    R = onX(b[0] + b[2] + 0.3) - 0.3 - b[0] - b[2],
    x = Math.abs(L) <= Math.abs(R) ? L : R,
    y = onY(b[1]) - b[1];
  return [x, y];
}
// drawings stacked in one column get title rules of one length, where there is room
function fitViews(s) {
  on_(s, () =>
    onPg(s)
      .filter(f => f.t === 'view')
      .forEach(f => {
        memo = new Map();
        const A = f.scale,
          c = core(f),
          b = full(f),
          d = b[2] - c[2];
        if (
          d < 0.02 * A ||
          Math.abs(b[0] - c[0]) > 0.01 * A ||
          dLabels(f).some(l => l.box[0] < c[0] || l.box[2] > c[2])
        )
          return;
        const q = onPg(s).some(o => {
          if (o === f) return false;
          const x = seeBox(o),
            y = seeBox(f);
          return x[0] < y[0] + y[2] && x[0] + x[2] > y[0] && x[1] < y[1] + y[3] && x[1] + x[3] > y[1];
        });
        if (q) return;
        f.src = [r2(f.src[0] - d / 2), f.src[1], r2(f.src[2] + d / 2), f.src[3]];
      })
  );
  memo = new Map();
}
function sameWidth(s) {
  sameWidth_(s);
  fitViews(s);
}
function sameWidth_(s) {
  memo = new Map();
  const g = GR(),
    l = onPg(s).filter(isD);
  l.forEach(f => {
    const b = seeBox(f),
      W = Math.max(
        ...l
          .map(seeBox)
          .filter(q => Math.abs(q[0] - b[0]) < 0.03)
          .map(q => q[2])
      );
    if (W - b[2] < 0.1 || W - b[2] > 1.5 * g.h || b[0] + W > g.R + 0.02) return;
    if (
      onPg(s).some(o => {
        if (o === f) return false;
        const q = seeBox(o);
        return b[0] < q[0] + q[2] && b[0] + W + 0.1 > q[0] && b[1] < q[1] + q[3] && b[1] + b[3] > q[1];
      })
    )
      return;
    f.sp = Math.round((W + 0.3) / g.h);
    memo = new Map();
  });
  // a rule that would run into its neighbor stays as long as its drawing
  onPg(s)
    .filter(f => isD(f) && f.sp)
    .forEach(f => {
      const b = seeBox(f);
      if (
        b[0] + b[2] > g.R + 0.02 ||
        onPg(s).some(o => {
          if (o === f) return false;
          const q = seeBox(o);
          return (
            q[0] > b[0] + 0.1 &&
            b[0] + b[2] > q[0] - 0.05 &&
            b[0] < q[0] + q[2] &&
            b[1] < q[1] + q[3] - 0.05 &&
            b[1] + b[3] > q[1] + 0.05
          );
        })
      ) {
        delete f.sp;
        memo = new Map();
      }
    });
}
// put everything on a sheet on the nearest lines, keeping the arrangement
function lineUpSheet(s) {
  const l = onPg(s),
    g = GR(),
    done = [];
  if (s.kind === 'plan')
    Object.keys(D.labs).forEach(k => {
      if (k.startsWith(s.id + ':') && D.labs[k].dx !== undefined) D.labs[k].g = 1;
    });
  l.filter(isD).forEach(f => (f.sp = 1));
  l.filter(isP).forEach(f => {
    const w = nearW(f.w);
    if (f.h) f.h = r2((f.h * w) / f.w);
    f.w = r2(w);
  });
  memo = new Map();
  const q = l.map(f => ({ f, b: seeBox(f) })).sort((a, b) => a.b[1] - b.b[1] || a.b[0] - b.b[0]);
  let row = null;
  q.forEach(o => {
    if (row === null || o.b[1] - row > 0.36) row = o.b[1];
    o.y = onY(row);
  });
  // a row of three or more pictures is spread evenly
  new Set(q.map(o => o.y)).forEach(y => {
    const l = q.filter(o => o.y === y).sort((a, b) => a.b[0] - b.b[0]),
      n = l.length;
    if (n < 4 || !l.every(o => o.f.t === 'pic')) return;
    const at_ = o => Math.round((onX(o.b[0]) - g.x0) / g.h),
      a = at_(l[0]),
      need_ = Math.max(...l.slice(0, -1).map(o => Math.ceil((o.b[2] + 0.3) / g.h - 0.01))),
      mx = Math.floor((2 * g.n - Math.ceil((l[n - 1].b[2] + 0.3) / g.h - 0.01) - a) / (n - 1));
    const k = Math.max(need_, Math.min(mx, Math.ceil((at_(l[n - 1]) - a) / (n - 1) - 0.01)));
    if (k <= mx) l.forEach((o, i) => (o.x = g.x0 + (a + i * k) * g.h));
  });
  q.sort((a, b) => a.y - b.y || a.b[0] - b.b[0]).forEach(({ f, b, y, x: X0 }) => {
    let W = b[2],
      H = b[3],
      x = X0 ?? onX(b[0]);
    if (x + W > g.R + 0.02) x = onX(g.R - W);
    const hit = (X, Y) =>
      X < g.x0 - 0.02 ||
      X + W > g.R + 0.02 ||
      done.some(o => X < o[0] + o[2] + 0.1 && X + W > o[0] - 0.1 && Y < o[1] + o[3] + 0.04 && Y + H > o[1] - 0.04);
    let Y = y;
    if (hit(x, Y)) {
      const k = [1, -1].find(k => !hit(x + k * g.h, Y));
      if (k) x += k * g.h;
      else {
        let ok = false;
        if (f.t === 'words' && W > 2 * g.h) {
          const w0 = f.w;
          f.w = r2(W - g.h);
          memo = new Map();
          W = f.w;
          H = wordsL(f).h;
          const k = [0, 1].find(k => !hit(x + k * g.h, Y));
          if (k !== undefined) {
            x += k * g.h;
            ok = true;
          } else {
            f.w = w0;
            memo = new Map();
            W = w0;
            H = b[3];
          }
        }
        let n = 0;
        if (!ok) {
          while (hit(x, Y) && n++ < 60) Y += g.r;
          if (Y + H > g.B + 0.16) {
            Y = y;
            for (let i = 0; i < 2 * g.n && hit(x, Y); i++) if (!hit(g.x0 + i * g.h, Y)) x = g.x0 + i * g.h;
          }
        }
      }
    }
    putBox(f, x, Y);
    done.push([x, Y, W, H]);
  });
  sameWidth(s);
}
const PF = ['view', 'section', 'draw'],
  isD = f => PF.includes(f.t);
// how a drawing's own space lands on the paper: turn, scale, then place
const spaceOf = (o, k, t, A, box) => {
  const R = t ? p => V.rot(p, t) : xy,
    I = t ? p => V.rot(p, -t) : xy,
    u = q => [o[0] + q[0] * k, o[1] + q[1] * k],
    iu = w => [(w[0] - o[0]) / k, (w[1] - o[1]) / k];
  return { A, k, t, o, box, R, I, u, iu, out: p => u(R(p)), into: w => I(iu(w)) };
};
function geo(v) {
  const A = D.scale;
  if (v.t === 'sheet' && v.kind === 'plan') {
    const l = layOf(v),
      w = win(v),
      k = A / l.scale,
      t = rad(l.turn),
      c = V.rot(l.c, t);
    return spaceOf(
      [v.x + ((w[0] + w[2]) / 2) * A - c[0] * k, v.y + ((w[1] + w[3]) / 2) * A - c[1] * k],
      k,
      t,
      A,
      w.map((n, i) => (i % 2 ? v.y : v.x) + n * A)
    );
  }
  if (!isD(v)) return spaceOf([v.x, v.y], 1, 0, A, sBox(v));
  const k = A / v.scale,
    o = base0(v).map((n, i) => [v.x, v.y][i] - n * k),
    b = core(v);
  return spaceOf(
    o,
    k,
    rad(v.turn),
    A,
    b.map((n, i) => o[i % 2] + n * k)
  );
}
const base0 = f => (f.t === 'view' ? [f.src[0], f.src[1]] : [0, 0]),
  size0 = f => f.size || [4 * F, 3 * F];
const TYP_ = 'Typical. Confirm for site.',
  typ_ = f => f.t === 'draw' && f.typ !== 0 && !!(f.key || f.typ);
const core = f =>
  cached('core' + f.id, () => {
    if (f.t === 'view') return f.src;
    if (f.own)
      return bbox([
        [f.own[0], f.own[1]],
        [f.own[2], f.own[3]],
        ...parts(f)
          .filter(o => o.k !== 'dim')
          .flatMap(o => corners(bounds(o, f.scale, 0)))
      ]);
    if (f.t === 'section') {
      const s = section(f);
      return [Math.min(s.x0, s.any ? -0.5 * f.scale : 0), -s.top, s.x1, s.down + 0.42 * f.scale].map((n, i, b) => {
        const q = D.items.filter(o => o.only === f.id && isFig(o)).map(o => bounds(o, f.scale, 0)[i]);
        return (i < 2 ? Math.min : Math.max)(n, ...q);
      });
    }
    const l = parts(f);
    if (!l.length) return [0, 0, ...size0(f)];
    if (f.t === 'draw' && l.every(o => o.gr)) return [0, -18, 48, 18];
    return bbox(l.flatMap(o => corners(bounds(o, f.scale, 0))));
  });
const factLines = (f, w) => {
    if (f.t !== 'view' || !f.about || f.key || f.labels === false || isIns(f) || aboutOf(f.about) !== f) return [];
    const t = D.types.find(t => t.id === f.about);
    if (!t || !hasM(t)) return [];
    const n = Math.max(12, Math.floor(w / CH / S1));
    return [
      ...(lowF(f.title) === lowF(t.name) ? [] : [t.name]),
      ...factsOf(t, factRow(t))
        .filter(x => x.text && !x.hid && !x.off)
        .map(x => x.text)
    ].flatMap(x => wrapT(x, n));
  },
  factH = n => (n ? 0.1 + n * 0.125 : 0);
const full = f =>
  cached('full' + f.id + '|' + (f.sp || 0) + '|' + f.on, () =>
    on_(byId(f.on), () => {
      const A = f.scale,
        c = core(f),
        l = dLabels(f),
        b = bbox([
          [c[0], c[1]],
          [c[2], c[3]],
          ...l.flatMap(x => [
            [x.box[0], x.box[1]],
            [x.box[2], x.box[3]]
          ])
        ]);
      const w = Math.max(
        (b[2] - b[0]) / A,
        1.7,
        lw_(f.title, S3) + lw_(scaleName(f.scale), S1) + (typ_(f) ? lw_(TYP_, S1) + 0.15 : 0) + 0.2
      );
      const w_ = f.sp ? Math.max(w, spanW(w), f.sp * GR().h - 0.3) : w;
      return [b[0], b[1] - 0.42 * A, b[0] + w_ * A, b[3] + (0.06 + factH(factLines(f, w_).length)) * A];
    })
  );
const fBox = f => {
    if (f.t === 'sheet') return sBox(f);
    if (isP(f)) return pBox(f);
    const g = geo(f),
      b = full(f);
    return [...g.u([b[0], b[1]]), ...g.u([b[2], b[3]])];
  },
  headBox = f => {
    const b = fBox(f);
    return [b[0], b[1], b[2], b[1] + 0.38 * D.scale];
  },
  frameAt = w => {
    const l = D.frames.filter(isD),
      q = l.find(f => f.id === ds && inBox(w, fBox(f)));
    return q || l.reverse().find(f => inBox(w, fBox(f)));
  };
// the largest scale that fits, on whatever paper, with the site turned however it is
function autoLay(l) {
  const ps = plans().filter(p => p.lay === l.id),
    w = winOf(l),
    W = w[2] - w[0] - 0.3,
    H = w[3] - w[1] - 0.35,
    b = inPar(l.par, () => siteB(p => V.rot(p, rad(l.turn)))),
    LAB = Math.max(0.15, ...ps.filter(p => p.labels).map(p => (p.side ? 0.85 : 2.3)));
  let q = 1200;
  for (const [, z] of SCALES.filter(x => x[1] >= 48 && ![96, 192].includes(x[1])))
    if ((b[2] - b[0]) / z + LAB * 2 <= W && (b[3] - b[1]) / z + 0.5 <= H) {
      q = z;
      break;
    }
  l.scale = q;
  l.c = V.rot([(b[0] + b[2]) / 2, (b[1] + b[3]) / 2], -rad(l.turn)).map(r2);
}
