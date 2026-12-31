// The axis: which way "straight" runs. It is the page's own until another is chosen, such as square to an angled site.
// Lines, boxes, typed sizes, dimensions, lining up and the arrow keys all follow it, and the view stays as it is
let AXU = '', // the one in use
  AXP = 0, // and the project it belongs to
  AXWAS = ''; // the one to come back to
const fold = d => {
    const a = ((d % 90) + 90) % 90;
    return a > 45 ? a - 90 : a;
  },
  degOf = u => (Math.atan2(u[1], u[0]) * 180) / Math.PI,
  // the longest straight edge says which way a site runs
  longest = pts =>
    segs(pts, true)
      .filter(s => !s.k && !s.cv)
      .sort((a, b) => slen(b) - slen(a))[0];
// each site that is not square to the page is here without being asked for, then the ones that were set
const axList = () =>
    cached('ax' + AS.t, () => {
      const out = [],
        add = (id, n, a, own) => {
          const r = fold(a + (AS.t * 180) / Math.PI);
          if (Math.abs(r) < 0.05 || out.some(x => Math.abs(fold(x.r - r)) < 0.05)) return;
          out.push({ id, n, r, own, t: AS.t - rad(r) });
        };
      D.sites.forEach(s => {
        const e = s.pts && s.pts.length > 2 && longest(s.pts);
        if (e) add('s' + s.id, s.name || 'Site', degOf(V.sub(e.b, e.a)));
      });
      (D.axes || []).forEach(x => add(x.id, x.n || 'Axis', x.a, true));
      return out;
    }),
  axCan = () => !!AS && !ds && !REFV && !onDetail(),
  axNow = () => (AXU && AXP === PID && axCan() && axList().find(x => x.id === AXU)) || null,
  axDeg = r => +Math.abs(r).toFixed(1) + '°',
  axName = x => (x.n === 'Axis' ? 'Axis ' : x.n + ' ') + axDeg(x.r);
// the sheet's turn, or the axis in its place
const AX = {
  get t() {
    return (axNow() || AS).t;
  },
  R: p => {
    const x = axNow();
    return x ? V.rot(p, x.t) : AS.R(p);
  },
  I: p => {
    const x = axNow();
    return x ? V.rot(p, -x.t) : AS.I(p);
  }
};
// a round number of inches, counted along the axis from the last point
const roundTo = (p, g, a) => {
    if (!axNow()) return p.map(n => Math.round(n / g) * g);
    const o = a ? xy(a) : [0, 0];
    return V.add(o, AX.I(AX.R(V.sub(p, o)).map(n => Math.round(n / g) * g)));
  },
  // a bench or a stall is set down square to it
  axRot = () => (axNow() && !PLANTS.includes(ty(opt.type).look) ? { rot: r2((-AX.t * 180) / Math.PI) } : {});
function useAxis(id) {
  if (AXU && AXP === PID && AXU !== id) AXWAS = AXU;
  AXU = id;
  AXP = PID;
  if (id) AXWAS = id;
  const x = axNow();
  T.dir = null;
  axChip();
  over();
  say(x ? 'Square to ' + axName(x) + '. Shift+X goes back.' : 'Square to the page.');
}
// back and forth between the page and the last one. With none yet, it asks for one
function flipAxis() {
  if (!axCan()) return say('An axis is for plans.');
  if (axNow()) return useAxis('');
  const l = axList(),
    x = l.find(x => x.id === AXWAS && AXP === PID) || l[0];
  return x ? useAxis(x.id) : askAxis();
}
const askAxis = () => (axCan() ? setTool('axis') : say('An axis is for plans.'));
function setAxis(u, n) {
  const a = degOf(u),
    r = fold(a + (AS.t * 180) / Math.PI);
  setTool('select');
  if (Math.abs(r) < 0.05) {
    useAxis('');
    return say('That is square to the page already.');
  }
  let x = axList().find(x => Math.abs(fold(x.r - r)) < 0.05);
  if (!x) {
    const id = 'a' + D.next;
    commit(() => {
      D.next++;
      (D.axes = D.axes || []).push({ id, n, a: Math.round(fold(a) * 1e4) / 1e4 });
    });
    x = { id };
  }
  useAxis(x.id);
}
const dropAxis = id => {
  if (AXU === id) AXU = '';
  if (AXWAS === id) AXWAS = '';
  commit(() => (D.axes = D.axes.filter(x => x.id !== id)));
};
/* setting one: click an edge that runs that way, or two points */
const axEdge = p => {
  if (['end', 'corner', 'center', 'crossing'].includes(snapAt)) return null;
  let b = null;
  [...base().filter(o => o.pts && (!o.id || !unseen(o))), ...gdSegs()].forEach(o =>
    segs(o.pts, closed(o)).forEach(s => {
      if (s.k || s.cv || slen(s) < 6) return;
      const d = segD(p, s.a, s.b);
      if (d < 9 / Z && (!b || d < b.d)) b = { d, s, o };
    })
  );
  return b;
};
function axisClick(p) {
  if (dr.length) {
    if (dist(xy(dr[0]), xy(p)) * Z < 8) return;
    return setAxis(V.sub(xy(p), xy(dr[0])), '');
  }
  const e = axEdge(p);
  if (e) return setAxis(V.sub(e.s.b, e.s.a), e.o.k === 'site' ? e.o.name : (e.o.type && ty(e.o.type).name) || '');
  dr = [p];
  over();
  say('Click a second point along it.');
}
// two lines across the whole window, square to each other
const axLines = (c, u, x) =>
  [u, V.n(u)]
    .map(v => {
      const a = V.add(c, v, -9e3),
        b = V.add(c, v, 9e3);
      return `<path d="M${r1(a[0])} ${r1(a[1])}L${r1(b[0])} ${r1(b[1])}" fill="none" stroke="${RED}" ${x}/>`;
    })
    .join('');
function axGhost() {
  const c = S(dr.length ? xy(dr[0]) : cur),
    e = dr.length ? null : axEdge(cur),
    v = e ? V.sub(e.s.b, e.s.a) : dr.length && dist(xy(dr[0]), xy(cur)) * Z > 8 ? V.sub(xy(cur), xy(dr[0])) : null;
  if (!v) return dr.length ? `<circle cx="${c[0]}" cy="${c[1]}" r="4" fill="${RED}"/>` : '';
  const u = V.unit(AS.R(v)),
    at_ = S(cur);
  return (
    axLines(c, u, 'stroke-width="1" stroke-dasharray="7 4"') +
    (e ? `<path d="M${S(e.s.a)}L${S(e.s.b)}" stroke="${RED}" stroke-width="3" fill="none"/>` : '') +
    `<text x="${r1(at_[0] + 14)}" y="${r1(at_[1] - 12)}" font-size="13" fill="${RED}" stroke="#fff" stroke-width="3" paint-order="stroke">${axDeg(fold(degOf(u)))}</text>`
  );
}
// while one is on, whatever is drawn has it crossing at the pointer
const axCross = () =>
  axNow() && T.k !== 'select' && T.k !== 'axis' && !touch && PTR
    ? axLines(S(cur), V.unit(AS.R(AX.I([1, 0]))), 'stroke-width="1" opacity=".45"')
    : '';
/* the mark at the foot of the page: which way it runs, and the short list to change it */
const axE = E('div', { id: 'axis' });
stE.append(axE);
let axSig = '',
  axOpen = false;
function axChip() {
  const can = axCan() && ONTOP() && $('#home').hidden,
    l = can ? axList() : [],
    x = can ? axNow() : null,
    sg = JSON.stringify([can, x && x.id, l.map(q => [q.id, q.n, q.r]), axOpen]);
  if (sg === axSig) return;
  axSig = sg;
  axE.hidden = !can;
  if (!can) return;
  axE.classList.toggle('on', !!x);
  const b = E('button', {
      type: 'button',
      className: 'axb',
      title: 'Axis: which way straight runs. Shift+X switches',
      ariaLabel: 'Axis: ' + (x ? axName(x) : 'the page'),
      ariaExpanded: axOpen
    }),
    row = (t, h, on, f, cut) => {
      const r = E(
        'button',
        { type: 'button', className: on ? 'on' : '' },
        E('span', { textContent: t }),
        E('span', { className: 'mute', textContent: h })
      );
      r.onclick = () => {
        axOpen = false;
        axSig = '';
        f();
        axChip();
      };
      return E(
        'div',
        {},
        r,
        ...(cut ? [Object.assign(B('×', cut), { ariaLabel: 'Remove ' + t, className: 'axx' })] : [])
      );
    };
  b.innerHTML = `<svg viewBox="0 0 30 30"><g transform="rotate(${x ? r1(x.r) : 0} 15 15)"><path d="M8 5V22H25M5.5 8 8 4.5 10.5 8M22 19.5 25.5 22 22 24.5"/></g></svg>`;
  if (x) b.append(E('span', { textContent: axName(x) }));
  b.onclick = () => {
    axOpen = !axOpen;
    axChip();
  };
  axE.replaceChildren(
    ...(axOpen
      ? [
          E(
            'div',
            { className: 'axm' },
            row('Page', 'level', !x, () => useAxis('')),
            ...l.map(q =>
              row(q.n, axDeg(q.r), x && q.id === x.id, () => useAxis(q.id), q.own && (() => dropAxis(q.id)))
            ),
            row('Set another', 'click an edge', false, askAxis)
          )
        ]
      : []),
    b
  );
}
addEventListener(
  'pointerdown',
  e => {
    if (!axOpen || axE.contains(e.target)) return;
    axOpen = false;
    axChip();
  },
  true
);
