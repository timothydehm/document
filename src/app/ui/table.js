// The table beside the sheet: a row a thing, a column a fact. The full table has the same columns
/* beside the sheet, and fixed to it: laid out in inches of paper, so it moves and scales with the page like the rest of the drawing */
const UO = 200,
  otE = E('div', { id: 'ot' }),
  otB = E('div', { id: 'otb' });
otE.append(otB);
stE.append(otE);
let rowsNow_ = [];
let OT = { sig: '', C: [], els: [] },
  RK = '',
  WASK = '',
  HK = '';
const WCOL_ = {
    name: 1.4,
    botanical: 2.05,
    material: 2.05,
    finish: 0.95,
    pattern: 1.15,
    piece: 0.8,
    size: 1.15,
    trunk: 0.8,
    root: 1,
    price: 0.76,
    total: 0.76,
    note: 2.1,
    width: 0.76,
    height: 0.8,
    spacing: 0.88,
    detail: 0.85
  },
  GO = 0.16,
  LO = 0.135,
  fsO = () => S2 * 1.35 * D.scale * Z;
/* which columns a sheet has comes from what the sheet is for, never from what happens to be on it */
const colsOn = p => {
  const f = p.focus || [],
    pl = f.includes('plant'),
    mt = f.some(k => k !== 'plant'),
    all = COLS(),
    no =
      p.when === 'remove'
        ? null
        : p.when === 'before'
          ? ['finish', 'size', 'root', 'price', 'total', 'spacing']
          : !pl
            ? ['botanical', 'size', 'root', 'trunk']
            : !mt
              ? ['material', 'finish', 'piece', 'trunk']
              : ['trunk'];
  return no ? all.filter(c => !c.full && !no.includes(c.k)) : all.filter(c => /^(name|note)$/.test(c.k));
};
const rowAt = (q, b) =>
    q.find(
      x =>
        b[1] + 0.02 * D.scale >= x.y0 - 1e-6 &&
        b[1] + 0.02 * D.scale < x.y1 &&
        b[0] >= x.x0 - 0.25 * D.scale &&
        b[0] < x.x1
    ),
  activeK = () => {
    if (sel.size || lk) {
      const l = picked(),
        o = heldO();
      if (!o || l.some(x => x.type !== o.type)) return '';
      const q = rowFor(o);
      return q ? q.k : '';
    }
    return RK;
  };
const missOf = q =>
  cks()
    .filter(c => c.ts.includes(q.id) && / has no (botanical|planting size|root type)/.test(c.t))
    .map(c => c.t)
    .join(' ');
function otable(r, pb) {
  const p = page();
  if (ds || phone() || REFV || !$('#home').hidden || p.kind !== 'plan' || !sideOf(p)) {
    otE.hidden = true;
    return '';
  }
  const L = rowsOut().filter(q => q.t),
    A = D.scale,
    flush = !underOf(p) && !(L[0] && L[0].N),
    R = flush ? L : L.slice().sort((a, b) => a.c - b.c || a.y0 - b.y0),
    A_ = activeK(),
    MS = R.map(missOf),
    top = MG + 0.2;
  MB = p.when !== 'after' || p.focus.includes('plant');
  const C = colsOn(p),
    Y = R.map((q, j) => (flush ? (q.y0 - p.y) / A : top + 0.05 + j * 0.215)),
    H = R.map(q => (flush ? (q.y1 - q.y0) / A : 0.215)),
    // everything that was there before, in one go
    // as many columns of them as there is room to see
    plants_ = p.focus.includes('plant') && !p.focus.some(k => k !== 'plant'),
    fits_ = Math.max(1, Math.min(6, Math.floor(((r.width - pb[2]) / (A * Z) - 0.6) / 2.1))),
    old_ = p.when === 'after' && inPar(scope(p), () => real(1)).some(o => !o.in && o.type !== undefined),
    sig = JSON.stringify([
      p.id,
      C.map(c => [c.k, printsC(c, R), ...R.map(q => (c.on(q) ? c.get(q) : 0))]),
      MS,
      Y,
      H,
      R.map(q => q.k),
      D.eye,
      D.lock,
      old_,
      p.when !== 'remove' && [
        SPO,
        SPO && fits_,
        spareOf(plants_).map(([, l]) => l.map(q => q.name + q.t.fill + q.t.tone))
      ],
      !!COARSE
    ]);
  SPF = fits_;
  rowsNow_ = R.map(q => q.k);
  if (sig !== OT.sig && !dragging_) {
    OT.sig = sig;
    OT.C = C;
    let x = 0;
    const X = C.map((c, i) => {
      if (i && C[i - 1].n && !c.n) x += 0.14;
      const a = x;
      x += WCOL_[c.k] || 1.2;
      return a;
    });
    OT.w = x;
    const put = (e, i, y, n) => {
      const s = E('span', { className: 'cl' });
      if (!e.querySelector('select') && !e.closest('.hh')) {
        s.textContent = e.textContent;
        s.style.setProperty('--n', n);
        e.replaceChildren(s);
      }
      e.style.left = X[i] * UO + 'px';
      e.style.width = ((WCOL_[C[i].k] || 1.2) - GO) * UO + 'px';
      return e;
    };
    const hd = E(
      'div',
      { className: 'or oh', style: `top:${(top - 0.17) * UO}px` },
      ...(R.length ? C : []).map((c, i) =>
        put(E('div', { className: 'oc hh' + (c.n ? ' n' : '') }, ...headC(c, R)), i)
      )
    );
    OT.els = R.map((q, j) => {
      const n = Math.max(1, Math.floor((H[j] - 0.03) / LO)),
        e = E(
          'div',
          { className: 'or', style: `top:${(flush ? (q.by - p.y) / A - 0.104 : Y[j] + 0.04) * UO}px` },
          ...C.map((c, i) =>
            put(
              cellE(
                q,
                c,
                otE,
                c.need &&
                  !c.get(q) &&
                  MS[j].includes(
                    { botanical: 'botanical', size: 'planting size', root: 'root type' }[c.k] || '\u0000'
                  )
              ),
              i,
              j,
              n
            )
          )
        );
      e.onpointerenter = () => {
        if (HK !== q.k) {
          HK = q.k;
          over();
        }
      };
      e.onpointerleave = () => {
        if (HK === q.k) {
          HK = '';
          over();
        }
      };
      e.onclick = () => pickRow(q);
      const keys = rowKeys(q);
      if (keys.some(k => (D.eye || []).includes(k))) e.classList.add('dim');
      e.append(eyeBtns(keys, c0(q)));
      return e;
    });
    const last = R.length ? Y[R.length - 1] + H[R.length - 1] : top;
    otB.replaceChildren(
      hd,
      ...OT.els,
      ...(old_
        ? [
            E(
              'div',
              { className: 'or ox', style: `top:${(last + 0.14) * UO}px` },
              E('div', { className: 'oc', textContent: 'Everything existing' }),
              eyeBtns(['*'], 'Everything existing')
            )
          ]
        : [])
    );
    if (p.when !== 'remove') {
      const e = spareBox(plants_, fits_);
      if (e) {
        e.style.top = (last + (old_ ? 0.4 : 0.14)) * UO + 'px';
        e.style.width = fits_ * 2.1 * UO + 'px';
        otB.append(e);
      }
    }
  }
  MB = true;
  const k = A * Z,
    x0 = pb[2] + 0.56 * k,
    Xr = x0 + (OT.w - GO) * k;
  otE.hidden = false;
  otB.style.transform = `translate(${x0}px,${pb[1]}px) scale(${k / UO})`;
  let s = '';
  const ln = (y, o) =>
    `<path d="M${r1(x0 - 0.06 * k)} ${r1(y)}H${r1(Xr)}" stroke="#161616" stroke-opacity="${o}" shape-rendering="crispEdges"/>`;
  R.forEach((q, j) => {
    const y = pb[1] + Y[j] * k,
      h = H[j] * k,
      on = q.k === A_,
      hv = q.k === HK || (hov && q.ids.includes(hov));
    if (on || hv) {
      const f = `fill="${on ? RED : '#161616'}" fill-opacity="${on ? 0.1 : 0.045}"`,
        a = Sw([q.x0, q.y0]),
        b = Sw([q.x1, q.y1]);
      s += flush
        ? `<rect x="${a[0]}" y="${y}" width="${Xr - a[0]}" height="${h}" ${f}/>`
        : `<rect x="${a[0]}" y="${a[1]}" width="${b[0] - a[0]}" height="${b[1] - a[1]}" ${f}/><rect x="${x0 - 0.06 * k}" y="${y}" width="${Xr - x0 + 0.06 * k}" height="${h}" ${f}/>`;
    }
    s += ln(y + h, 0.16);
  });
  return s + ln(pb[1] + (top + 0.005) * k, 0.75);
}
const c0 = q => String(q.t.name),
  // what the eye and the lock of a row act on
  rowKeys = q => {
    const l = [...new Set(its(q).map(eyeKey))];
    return l.length ? l : [q.id];
  };
const pickRow = q => {
  lk = null;
  const h = new Set(here().map(o => o.id));
  sel = new Set(q.ids.filter(i => h.has(i) && !held_(byId(i))));
  RK = sel.size ? '' : q.k;
  over();
  panel();
};
/* the wheel and the pan button work over the table as they do over the drawing */
const thru = (w, no) => {
  w.addEventListener(
    'wheel',
    e => {
      if (no && no()) return;
      e.preventDefault();
      const a = document.activeElement;
      if (a && a.matches('.ci')) a.blur();
      cv.dispatchEvent(new WheelEvent('wheel', e));
    },
    { passive: false }
  );
  w.addEventListener(
    'pointerdown',
    e => {
      if (e.button && !(no && no())) {
        e.preventDefault();
        cv.dispatchEvent(new PointerEvent('pointerdown', e));
      }
    },
    true
  );
  w.addEventListener('contextmenu', e => e.preventDefault());
};
thru(otE);
cv.addEventListener(
  'wheel',
  () => {
    const a = document.activeElement;
    if (a && a.matches('.ci')) a.blur();
  },
  { capture: true, passive: true }
);
/* double-click beside the page to read the table, and again to see the page */
const inDesk = e => !otE.hidden && e.clientX - cv.getBoundingClientRect().left > pageBox()[2];
cv.addEventListener(
  'dblclick',
  e => {
    if (T.k !== 'select' || sel.size || lk || ds || !inDesk(e)) return;
    e.stopImmediatePropagation();
    offPage() ? jump(ap) : toDesk();
  },
  true
);
// the table filling the window, with a sliver of the page at the left
function toDesk() {
  const r = stE.getBoundingClientRect(),
    z0 = Z,
    o0 = [...off],
    b = sBox(page());
  Z = Math.min((r.width - 24) / (OT.w + 0.71), 15 / (S2 * 1.35)) / D.scale;
  off = [12 - (b[2] - 0.12 * D.scale) * Z, BAR + 12 - b[1] * Z];
  render();
  fly(z0, o0);
}
// the page is out of sight, or nearly
function offPage() {
  if (REFV || ds || phone() || !$('#home').hidden) return false;
  const b = pageBox(),
    r = stE.getBoundingClientRect(),
    w = Math.min(b[2], r.width) - Math.max(b[0], 0),
    h = Math.min(b[3], r.height) - Math.max(b[1], BAR);
  return w < r.width * 0.12 || h < r.height * 0.12;
}
/* from a thing to its row, and back again. col: a cell to open there */
let ROWAT = null;
function toRow(col) {
  if (ROWAT && !col && (ROWAT.ids || offPage())) return offRow();
  ROWAT = null;
  const o = heldO();
  if (!o || o.type === undefined || isF(o) || isG(o) || ds) return o ? say('Not in the table.') : showTable();
  const q = !phone() && rowFor(o),
    ids = picked()
      .filter(x => x.type === o.type)
      .map(x => x.id);
  if (!q || otE.hidden) {
    TROW = new Set(ids.length ? ids : [o.id]);
    ROWAT = { ids: [...TROW] };
    showTable();
    const c = [...tabE.querySelectorAll('.oc[data-i]')].find(e => e.dataset.i.split(' ').includes(String(o.id)));
    if (!c) {
      ROWAT = null;
      return say(ty(o.type).name + ' is not in the table.');
    }
    c.closest('tr').classList.add('at_');
    c.closest('tr').scrollIntoView({ block: 'center' });
    if (col) openCell(tabE, '', o.id, col);
    else say('Shift+T goes back.');
    return;
  }
  if (col) return openCell(otE, q.k, o.id, col);
  ROWAT = { Z, off: [...off], ap };
  toDesk();
  const e = OT.els[rowsNow_.indexOf(q.k)],
    a = e && e.getBoundingClientRect(),
    r = stE.getBoundingClientRect();
  if (a && (a.bottom > r.bottom - 30 || a.top < r.top + BAR + 20)) {
    off = [off[0], off[1] + r.top + r.height / 2 - a.top];
    render();
  }
  say('Enter to type in it. Shift+T goes back.');
}
function offRow() {
  const w = ROWAT;
  ROWAT = null;
  if (w.ids) {
    hideTable();
    sel = new Set(w.ids.filter(byId));
    TROW = new Set();
    over();
    return panel();
  }
  if (w.ap !== ap) return;
  const z0 = Z,
    o0 = [...off];
  Z = w.Z;
  off = w.off;
  render();
  fly(z0, o0);
}
// a wide sheet leaves little room for the table, so one button goes to the rest of it and the same one comes back
const moreE = E('button', { id: 'more_', type: 'button' });
moreE.onclick = () => {
  moreE.blur();
  offPage() ? jump(ap) : toDesk();
};
stE.append(moreE);
function seatMore(r, pb) {
  const away = offPage(),
    cut = !otE.hidden && OT.els.length && pb[2] + (OT.w + 0.56) * D.scale * Z > r.width + 40;
  moreE.hidden = !(away || (cut && T.k === 'select' && pb[2] < r.width - 60));
  moreE.textContent = away ? '\u2039 Back to the page' : 'More \u203a';
  moreE.className = away ? 'back' : '';
}
addEventListener(
  'keydown',
  e => {
    if (e.key === 'Escape' && RK) {
      RK = '';
      panel();
    }
  },
  true
);

cv.addEventListener(
  'pointerdown',
  () => {
    WASK = activeK();
    RK = '';
  },
  true
);
