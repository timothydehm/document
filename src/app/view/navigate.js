// Going from sheet to sheet without the ground moving, and zooming to things
let LASTP = 0;
// a copy, or something being moved on site, comes along to any plan
const inHand = k => ['copy', 'relocate'].includes(k);
function flipKeep(s) {
  if (!s || s.id === ap) return;
  if (
    dr.length &&
    !T.chain &&
    !(
      s.kind === 'plan' &&
      !onDetail() &&
      (inHand(T.k) || (s.when === page().when && ['draw', 'text', 'dim', 'radius', 'measure'].includes(T.k)))
    )
  )
    return say('Finish or press Esc.');
  const o = page(),
    k = T,
    d = dr,
    both = s.kind === 'plan' && o.kind === 'plan',
    se = [...sel],
    bk = BACK;
  goPage(s);
  if (both && !bk && inHand(k.k)) {
    T = k;
    dr = d;
    sel = new Set(se);
    opts();
    render();
    say(k.k === 'copy' && !d.length ? 'Pick base point, then destination.' : 'Click where it goes. Esc to cancel.');
  } else if (
    both &&
    s.when === o.when &&
    !bk &&
    ['draw', 'text', 'dim', 'radius', 'measure'].includes(k.k) &&
    !k.par
  ) {
    T = k;
    dr = d;
    if (k.k === 'draw') borrow(ty(opt.type));
    opts();
    render();
  } else if (both) {
    sel = new Set(
      se.filter(i => {
        const q = D.items.find(o => o.id === i);
        return q && q.type !== undefined && shownOn(q, s) && (s.when === 'after' || !q.in);
      })
    );
    if (sel.size) {
      over();
      panel();
    }
  }
}
// Tab: the sheet you were on before this one, and back again
function lastSheet() {
  const l = sheets(),
    s = l.find(x => x.id === LASTP && x.id !== ap) || l[(l.findIndex(x => x.id === ap) + 1) % l.length];
  flipKeep(s);
  if (ap === s.id) say(sheetNo(s) + '  ' + s.title);
}
/* moving between pages without the ground moving */
// every page opens where you left it; pages that share a layout share a view
const VW = new Map(),
  vk = s => (s.kind === 'plan' ? 'L' + s.lay : s.id),
  keepView = () => {
    if (WA) VW.set(vk(page()), { q: Z * WA, p: Sw(WO), w: room().width });
  },
  restore = s => {
    const v = VW.get(vk(s));
    if (!v || Math.abs(v.w - room().width) > 2) return false;
    Z = v.q / WA;
    off = [v.p[0] - WO[0] * Z, v.p[1] - WO[1] * Z];
    render();
    return true;
  };
function flip(s, f) {
  CUT = 1;
  try {
    goto(s, f);
    restore(s) || jump(s.id);
  } finally {
    CUT = 0;
  }
  soft([{ opacity: 0.4 }, { opacity: 1 }], 140);
}
// a tool that belongs on another page borrows that page, then brings you back
function lend(s) {
  const b = ap;
  flip(s);
  BACK = b;
}
function goBack() {
  const b = byId(BACK);
  BACK = 0;
  if (!b || b.id === ap) return;
  flip(b);
  say('Back on ' + b.title + '.');
}
const fitView = () => {
  const b = sBox(page()),
    r = room(),
    z = Math.min((r.width - 36) / (b[2] - b[0]), (r.height - 44) / (b[3] - b[1]));
  jump(Math.abs(Z / z - 1) < 0.05 ? 'site' : page().id);
};
// flipping lays the next page over this one, so linked pages line up exactly
function goPage(s) {
  const was = REFV;
  outRef();
  showPage(s);
  if (was) {
    jump(ap);
    render();
    strip();
    panel();
  }
}
// while the whole page is in view it stays put from sheet to sheet. Zoomed in, the ground stays put instead
function showPage(s) {
  const o = page(),
    r = stE.getBoundingClientRect(),
    b = pageBox(),
    same =
      o.kind === 'plan' &&
      s.kind === 'plan' &&
      s.lay === o.lay &&
      s !== o &&
      !REFV &&
      b[3] - b[1] <= r.height &&
      b[1] >= 0 &&
      b[3] <= r.height + 4 &&
      String(paperOf(o)) === String(paperOf(s));
  T = { k: 'select' };
  dr = [];
  BACK = 0;
  if (s.id === ap && s.kind === 'detail') {
    goto(s);
    jump(s.id);
  } else if (s.kind === 'plan' && o.kind === 'plan' && s.lay === o.lay) {
    goto(s);
    soft([{ opacity: 0.35 }, { opacity: 1 }], 180);
  } else flip(s);
  if (same) {
    const n = pageBox();
    if (Math.abs(n[0] - b[0]) + Math.abs(n[1] - b[1]) > 0.5) {
      off = [off[0] + b[0] - n[0], off[1] + b[1] - n[1]];
      render();
    }
  }
}
// a site without a name, or else the first
function pickSite() {
  sel = new Set([(D.sites.find(s => !s.name) || D.sites[0]).id]);
  over();
  panel();
}
function nameProject() {
  nameIt(D.tb.address || D.name === 'New project' ? 'name' : 'address');
}
function newPage(v) {
  let f;
  commit(() => {
    f = putF({
      t: 'sheet',
      ...pageFrom(v),
      x: 0,
      y: 0,
      ...(['Details', 'Sections', 'Cover Sheet'].includes(v) ? {} : { lay: pg(cs).lay })
    });
    addPage(f);
    if (f.cover) {
      D.frames.splice(D.frames.indexOf(f), 1);
      D.frames.unshift(f);
    }
  });
  goPage(f);
  panel();
}
// a sheet for part of a plan: say which part, and it is made to fit
function enlargeNew() {
  toPg = 'new';
  needPlan('view');
}
function pageTo(id, to) {
  if (id === to) return;
  commit(() => {
    const a = D.frames,
      x = byId(id),
      k = sheets(),
      fwd = k.indexOf(x) < k.indexOf(byId(to));
    a.splice(a.indexOf(x), 1);
    a.splice(a.indexOf(byId(to)) + (fwd ? 1 : 0), 0, x);
  });
}

function jump(v = 'site') {
  if (REFV && (v === 'site' || v === ap)) return fitRef();
  if (v === '' || v === null) return;
  if (v === 'site') {
    if (onDetail()) v = ap;
    else {
      const g = geo(page()),
        b = inPar(scope(page()), () => siteB(g.out)),
        A = D.scale,
        m = (page().labels ? 2.1 : 0.3) * A,
        w = g.box;
      return fitTo([
        Math.max(w[0], b[0] - m),
        Math.max(w[1], b[1] - 0.3 * A),
        Math.min(w[2], b[2] + m),
        Math.min(w[3], b[3] + 0.3 * A)
      ]);
    }
  }
  if (v === 'all') v = ap;
  const o = byId(+v);
  if (!o) return;
  const b = fBox(o),
    m = o.t === 'sheet' ? 0 : 0.15 * D.scale;
  fitTo([b[0] - m, b[1] - m, b[2] + m, b[3] + m]);
}

/* the page holds still from sheet to sheet, with room for names on the left and notes on the right */
let REFK = 1; // the list beside a picture, in proportion to it
function fitTo(b) {
  const r = stE.getBoundingClientRect(),
    z0 = Z,
    o0 = [...off],
    w0 = b[2] - b[0],
    h0 = b[3] - b[1],
    ph_ = phone(),
    t = BAR + 12,
    H = r.height - t - (COARSE ? 100 : ONTOP() ? 14 : 48),
    E0 = ph_ ? 8 : 12,
    P_ = paperOf(),
    // beside a picture the list is the size it is beside a sheet
    lk_ = Math.min((r.width - 248) / (P_[0] + LIN()), H / P_[1]),
    ref = REFV && !ph_,
    LI = ph_ || ref ? 0 : LIN() * D.scale,
    side = ref ? LIN() * lk_ : 0;
  const k = Math.min((r.width - E0 - side - (ph_ || ref ? 8 : 236)) / (w0 + LI), H / h0) || 0.3,
    left = E0 + side + LI * k;
  Z = k;
  REFK = lk_ / k;
  off = [left - b[0] * Z, t + (ph_ ? 6 : Math.max(0, (H - h0 * Z) / 2)) - b[1] * Z];
  render();
  fly(z0, o0);
}

/* the table beside the sheet moves with the sheet */
function soft(k, ms) {
  if (calm() || !$('#stat').animate) return;
  ['#stat', '#ot', '#lead', '#lw'].forEach(s =>
    $(s).animate(k, { duration: ms, easing: 'cubic-bezier(.32,.72,0,1)' })
  );
}
